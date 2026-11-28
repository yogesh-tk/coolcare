const crypto = require('crypto');
const OTPVerification = require('../models/OTPVerification');
const { sendOTPEmail } = require('./brevoService');
const { sendSMSOTP } = require('./twilioService');

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes
const RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
const MAX_OTP_ATTEMPTS = 5;

const generateOTPCode = () => String(crypto.randomInt(100000, 999999));

const hashOTP = (otp) => crypto.createHash('sha256').update(String(otp)).digest('hex');

const issueOTP = async ({ identifier, channel, purpose, recipientName, payload = {} }) => {
  const normalizedId = String(identifier).trim().toLowerCase();
  const existing = await OTPVerification.findOne({ identifier: normalizedId, purpose, verified: false }).sort({ createdAt: -1 });

  if (existing && Date.now() - new Date(existing.lastSentAt).getTime() < RESEND_COOLDOWN_MS) {
    const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - (Date.now() - new Date(existing.lastSentAt).getTime())) / 1000);
    const err = new Error(`Please wait ${waitSeconds} seconds before requesting another OTP.`);
    err.statusCode = 429;
    throw err;
  }

  const otp = generateOTPCode();
  const otpHash = hashOTP(otp);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MS);

  await OTPVerification.deleteMany({ identifier: normalizedId, purpose });

  const record = await OTPVerification.create({
    identifier: normalizedId,
    channel,
    purpose,
    otpHash,
    attempts: 0,
    maxAttempts: MAX_OTP_ATTEMPTS,
    expiresAt,
    lastSentAt: now,
    verified: false,
    payload
  });

  let delivery;
  if (channel === 'email') {
    delivery = await sendOTPEmail({ toEmail: payload.email || normalizedId, toName: recipientName, otp, purpose });
  } else {
    delivery = await sendSMSOTP({ mobile: payload.mobile || normalizedId, otp, purpose });
  }

  return {
    otpId: record._id,
    expiresAt,
    cooldownSeconds: RESEND_COOLDOWN_MS / 1000,
    delivery,
    // Only expose devOtp when NODE_ENV is 'test' or external provider isn't configured in development
    ...(process.env.NODE_ENV === 'test' || (!delivery.delivered && process.env.NODE_ENV === 'development')
      ? { devOtpPreview: otp }
      : {})
  };
};

const verifyOTP = async ({ identifier, purpose, otp }) => {
  const normalizedId = String(identifier).trim().toLowerCase();
  const record = await OTPVerification.findOne({
    identifier: normalizedId,
    purpose,
    verified: false
  }).sort({ createdAt: -1 });

  if (!record) {
    const err = new Error('OTP session not found or already used. Please request a new OTP.');
    err.statusCode = 400;
    throw err;
  }

  if (new Date() > record.expiresAt) {
    const err = new Error('OTP has expired. Please request a new OTP.');
    err.statusCode = 400;
    throw err;
  }

  if (record.attempts >= record.maxAttempts) {
    const err = new Error('Maximum OTP verification attempts exceeded. Please request a new OTP.');
    err.statusCode = 429;
    throw err;
  }

  const candidateHash = hashOTP(String(otp).trim());
  if (candidateHash !== record.otpHash) {
    record.attempts += 1;
    await record.save();
    const remaining = Math.max(0, record.maxAttempts - record.attempts);
    const err = new Error(
      remaining > 0
        ? `Invalid OTP. ${remaining} attempt(s) remaining.`
        : 'Maximum OTP verification attempts exceeded. Please request a new OTP.'
    );
    err.statusCode = 400;
    throw err;
  }

  record.verified = true;
  await record.save();
  return record;
};

module.exports = {
  issueOTP,
  verifyOTP,
  OTP_EXPIRY_MS,
  RESEND_COOLDOWN_MS,
  MAX_OTP_ATTEMPTS
};
