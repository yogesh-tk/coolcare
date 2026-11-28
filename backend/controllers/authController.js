const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const WorkerProfile = require('../models/WorkerProfile');
const { issueOTP, verifyOTP } = require('../services/otpService');
const { sendWelcomeEmail } = require('../services/brevoService');
const { notifyAdmins } = require('../services/notificationService');
const { isValidEmail, isValidMobile } = require('../utils/sanitize');

const LOCKOUT_MESSAGE = 'Too many failed login attempts. Please try again after 15 minutes.';
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
  });

const initiateRegistration = async (req, res, next) => {
  try {
    const { fullName, email, mobile, password, confirmPassword, address, channel } = req.body;

    if (!fullName || String(fullName).trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Full name must be at least 2 characters.' });
    }
    if (!isValidEmail(email)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid email address.' });
    }
    if (!isValidMobile(mobile)) {
      return res.status(400).json({ success: false, message: 'Please enter a valid 10-digit mobile number.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    if (password !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }
    if (!address || String(address).trim().length < 5) {
      return res.status(400).json({ success: false, message: 'Please provide a valid address.' });
    }
    if (!['email', 'sms'].includes(channel)) {
      return res.status(400).json({ success: false, message: 'Please select Email OTP or Mobile SMS OTP.' });
    }

    const cleanEmail = String(email).trim().toLowerCase();
    const cleanMobile = String(mobile).trim();

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const existingMobile = await User.findOne({ mobile: cleanMobile });
    if (existingMobile) {
      return res.status(409).json({ success: false, message: 'An account with this mobile number already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const identifier = channel === 'email' ? cleanEmail : cleanMobile;

    const otpResult = await issueOTP({
      identifier,
      channel,
      purpose: 'register',
      recipientName: String(fullName).trim(),
      payload: {
        fullName: String(fullName).trim(),
        email: cleanEmail,
        mobile: cleanMobile,
        passwordHash,
        address: String(address).trim()
      }
    });

    return res.status(200).json({
      success: true,
      message: `OTP sent via ${channel === 'email' ? 'Email' : 'Mobile SMS'}. Valid for 5 minutes.`,
      data: {
        identifier,
        channel,
        expiresAt: otpResult.expiresAt,
        cooldownSeconds: otpResult.cooldownSeconds,
        deliveryMode: otpResult.delivery.mode,
        ...(otpResult.devOtpPreview ? { devOtpPreview: otpResult.devOtpPreview } : {})
      }
    });
  } catch (err) {
    next(err);
  }
};

const verifyRegistrationOTP = async (req, res, next) => {
  try {
    const { identifier, otp } = req.body;
    if (!identifier || !otp) {
      return res.status(400).json({ success: false, message: 'Identifier and OTP are required.' });
    }

    const record = await verifyOTP({ identifier, purpose: 'register', otp });
    const { fullName, email, mobile, passwordHash, address } = record.payload || {};

    if (!email || !mobile || !passwordHash) {
      return res.status(400).json({ success: false, message: 'Registration session expired. Please register again.' });
    }

    const duplicate = await User.findOne({ $or: [{ email }, { mobile }] });
    if (duplicate) {
      return res.status(409).json({ success: false, message: 'An account with this email or mobile already exists.' });
    }

    const user = await User.create({
      fullName,
      email,
      mobile,
      password: passwordHash,
      role: 'customer',
      address,
      isVerified: true,
      isActive: true
    });

    try {
      await sendWelcomeEmail({ toEmail: user.email, toName: user.fullName });
    } catch (emailErr) {
      console.warn('[Welcome Email Error]', emailErr.message);
    }

    await notifyAdmins({
      type: 'NEW_CUSTOMER',
      title: 'New Customer Registered',
      message: `${user.fullName} (${user.email}) created a new customer account.`,
      relatedModel: 'User',
      relatedId: String(user._id)
    });

    return res.status(201).json({
      success: true,
      message: 'Account verified and created successfully! Please log in.',
      data: { user }
    });
  } catch (err) {
    next(err);
  }
};

const resendOTP = async (req, res, next) => {
  try {
    const { identifier, purpose, channel, pendingData } = req.body;
    if (!identifier || !['register', 'reset-password'].includes(purpose)) {
      return res.status(400).json({ success: false, message: 'Valid identifier and purpose are required.' });
    }

    const normalizedId = String(identifier).trim().toLowerCase();
    const OTPVerification = require('../models/OTPVerification');
    const prev = await OTPVerification.findOne({ identifier: normalizedId, purpose }).sort({ createdAt: -1 });

    let resolvedChannel = channel;
    let payload = prev?.payload || {};
    let recipientName = payload.fullName || 'Customer';

    if (purpose === 'register' && (!payload.email || !payload.passwordHash)) {
      if (!pendingData) {
        return res.status(400).json({ success: false, message: 'Registration session expired. Please re-submit the form.' });
      }
      resolvedChannel = resolvedChannel || pendingData.channel;
      const passwordHash = await bcrypt.hash(pendingData.password, 12);
      payload = {
        fullName: pendingData.fullName,
        email: pendingData.email.toLowerCase(),
        mobile: pendingData.mobile,
        passwordHash,
        address: pendingData.address
      };
      recipientName = pendingData.fullName;
    }

    if (purpose === 'reset-password') {
      const user = await User.findOne({
        $or: [{ email: normalizedId }, { mobile: normalizedId }]
      });
      if (!user) {
        return res.status(200).json({
          success: true,
          message: 'If an account matches that contact, a new OTP has been sent.'
        });
      }
      resolvedChannel = resolvedChannel || (isValidEmail(normalizedId) ? 'email' : 'sms');
      payload = { userId: String(user._id), email: user.email, mobile: user.mobile };
      recipientName = user.fullName;
    }

    const otpResult = await issueOTP({
      identifier: normalizedId,
      channel: resolvedChannel || prev?.channel || 'email',
      purpose,
      recipientName,
      payload
    });

    return res.status(200).json({
      success: true,
      message: 'A new OTP has been sent.',
      data: {
        expiresAt: otpResult.expiresAt,
        cooldownSeconds: otpResult.cooldownSeconds,
        ...(otpResult.devOtpPreview ? { devOtpPreview: otpResult.devOtpPreview } : {})
      }
    });
  } catch (err) {
    next(err);
  }
};

const login = async (req, res, next) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ success: false, message: 'Email or mobile number and password are required.' });
    }

    const rawId = String(identifier).trim();
    const user = await User.findOne({
      $or: [{ email: rawId.toLowerCase() }, { mobile: rawId }]
    }).select('+password');

    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    if (user.isLocked()) {
      return res.status(423).json({ success: false, message: LOCKOUT_MESSAGE });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      const nextAttempts = (user.failedLoginAttempts || 0) + 1;
      user.failedLoginAttempts = nextAttempts;
      if (nextAttempts >= MAX_FAILED_ATTEMPTS) {
        user.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
        await user.save();
        return res.status(423).json({ success: false, message: LOCKOUT_MESSAGE });
      }
      await user.save();
      return res.status(401).json({ success: false, message: 'Invalid credentials.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Your account is deactivated. Please contact admin.' });
    }

    if (!user.isVerified) {
      return res.status(403).json({ success: false, message: 'Account is not verified yet.' });
    }

    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    user.lastLoginAt = new Date();
    await user.save();

    let workerProfile = null;
    if (user.role === 'worker') {
      workerProfile = await WorkerProfile.findOne({ userId: user._id });
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: `Welcome back, ${user.fullName}!`,
      data: {
        token,
        user: user.toJSON(),
        workerProfile
      }
    });
  } catch (err) {
    next(err);
  }
};

const forgotPassword = async (req, res, next) => {
  try {
    const { identifier, channel } = req.body;
    if (!identifier) {
      return res.status(400).json({ success: false, message: 'Please enter your registered email or mobile number.' });
    }

    const rawId = String(identifier).trim();
    const user = await User.findOne({
      $or: [{ email: rawId.toLowerCase() }, { mobile: rawId }]
    });

    if (!user) {
      // Do not expose whether email or mobile exists
      return res.status(200).json({
        success: true,
        message: 'If an account matches your details, an OTP has been dispatched.'
      });
    }

    const chosenChannel = ['email', 'sms'].includes(channel)
      ? channel
      : isValidEmail(rawId)
        ? 'email'
        : 'sms';

    const otpTarget = chosenChannel === 'email' ? user.email : user.mobile;

    const otpResult = await issueOTP({
      identifier: rawId.toLowerCase(),
      channel: chosenChannel,
      purpose: 'reset-password',
      recipientName: user.fullName,
      payload: {
        userId: String(user._id),
        email: user.email,
        mobile: user.mobile,
        targetUsed: otpTarget
      }
    });

    return res.status(200).json({
      success: true,
      message: 'If an account matches your details, an OTP has been dispatched.',
      data: {
        identifier: rawId.toLowerCase(),
        channel: chosenChannel,
        expiresAt: otpResult.expiresAt,
        cooldownSeconds: otpResult.cooldownSeconds,
        ...(otpResult.devOtpPreview ? { devOtpPreview: otpResult.devOtpPreview } : {})
      }
    });
  } catch (err) {
    next(err);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    const { identifier, otp, newPassword, confirmPassword } = req.body;
    if (!identifier || !otp || !newPassword) {
      return res.status(400).json({ success: false, message: 'Identifier, OTP, and new password are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'Passwords do not match.' });
    }

    const record = await verifyOTP({ identifier, purpose: 'reset-password', otp });
    const userId = record.payload?.userId;
    const user = await User.findById(userId).select('+password');
    if (!user) {
      return res.status(404).json({ success: false, message: 'Account not found.' });
    }

    user.password = newPassword;
    user.failedLoginAttempts = 0;
    user.lockUntil = null;
    await user.save();

    return res.status(200).json({
      success: true,
      message: 'Password reset successful. You can now log in with your new password.'
    });
  } catch (err) {
    next(err);
  }
};

const getMe = async (req, res, next) => {
  try {
    let workerProfile = null;
    if (req.user.role === 'worker') {
      workerProfile = await WorkerProfile.findOne({ userId: req.user._id });
    }
    res.status(200).json({
      success: true,
      data: { user: req.user, workerProfile }
    });
  } catch (err) {
    next(err);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const { fullName, mobile, address, availability, specialization, experience } = req.body;
    const user = await User.findById(req.user._id);

    if (fullName) user.fullName = String(fullName).trim();
    if (address !== undefined) user.address = String(address).trim();
    if (mobile && mobile !== user.mobile) {
      if (!isValidMobile(mobile)) {
        return res.status(400).json({ success: false, message: 'Enter a valid 10-digit mobile number.' });
      }
      const exists = await User.findOne({ mobile: String(mobile).trim(), _id: { $ne: user._id } });
      if (exists) {
        return res.status(409).json({ success: false, message: 'Mobile number already in use.' });
      }
      user.mobile = String(mobile).trim();
    }
    await user.save();

    let workerProfile = null;
    if (user.role === 'worker') {
      workerProfile = await WorkerProfile.findOneAndUpdate(
        { userId: user._id },
        {
          ...(availability ? { availability } : {}),
          ...(specialization ? { specialization } : {}),
          ...(experience !== undefined ? { experience: Number(experience) } : {})
        },
        { new: true }
      );
    }

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user, workerProfile }
    });
  } catch (err) {
    next(err);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body;
    if (!currentPassword || !newPassword) {
      return res.status(400).json({ success: false, message: 'Current and new passwords are required.' });
    }
    if (String(newPassword).length < 6) {
      return res.status(400).json({ success: false, message: 'New password must be at least 6 characters.' });
    }
    if (newPassword !== confirmPassword) {
      return res.status(400).json({ success: false, message: 'New passwords do not match.' });
    }

    const user = await User.findById(req.user._id).select('+password');
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(400).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  initiateRegistration,
  verifyRegistrationOTP,
  resendOTP,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
  changePassword
};
