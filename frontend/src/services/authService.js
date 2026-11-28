import api from './api';

export const authService = {
  initiateRegister: (payload) => api.post('/auth/register/initiate', payload).then((r) => r.data),
  verifyRegisterOTP: (payload) => api.post('/auth/register/verify-otp', payload).then((r) => r.data),
  resendOTP: (payload) => api.post('/auth/otp/resend', payload).then((r) => r.data),
  login: (payload) => api.post('/auth/login', payload).then((r) => r.data),
  forgotPassword: (payload) => api.post('/auth/forgot-password', payload).then((r) => r.data),
  resetPassword: (payload) => api.post('/auth/reset-password', payload).then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  updateProfile: (payload) => api.put('/auth/profile', payload).then((r) => r.data),
  changePassword: (payload) => api.put('/auth/change-password', payload).then((r) => r.data)
};
