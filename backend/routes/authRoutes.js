const express = require('express');
const router = express.Router();
const {
  initiateRegistration,
  verifyRegistrationOTP,
  resendOTP,
  login,
  forgotPassword,
  resetPassword,
  getMe,
  updateProfile,
  changePassword
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { authLimiter, otpLimiter } = require('../middleware/rateLimitMiddleware');

router.post('/register/initiate', otpLimiter, initiateRegistration);
router.post('/register/verify-otp', authLimiter, verifyRegistrationOTP);
router.post('/otp/resend', otpLimiter, resendOTP);
router.post('/login', authLimiter, login);
router.post('/forgot-password', otpLimiter, forgotPassword);
router.post('/reset-password', authLimiter, resetPassword);

router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfile);
router.put('/change-password', protect, changePassword);

module.exports = router;
