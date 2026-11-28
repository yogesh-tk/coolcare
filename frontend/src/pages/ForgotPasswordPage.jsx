import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, KeyRound, RefreshCw, Send, Snowflake } from 'lucide-react';
import { toast } from 'react-toastify';
import { authService } from '../services/authService';

const ForgotPasswordPage = () => {
  const [step, setStep] = useState('request'); // 'request' | 'reset'
  const [identifier, setIdentifier] = useState('');
  const [channel, setChannel] = useState('email');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [devPreview, setDevPreview] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleRequestOTP = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) return toast.error('Please enter your email or mobile number.');
    setLoading(true);
    try {
      const res = await authService.forgotPassword({ identifier: identifier.trim(), channel });
      toast.success(res.message);
      setCooldown(res.data?.cooldownSeconds || 30);
      setDevPreview(res.data?.devOtpPreview || '');
      setStep('reset');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword.length < 6) return toast.error('Password must be at least 6 characters.');
    if (newPassword !== confirmPassword) return toast.error('Passwords do not match.');
    setLoading(true);
    try {
      const res = await authService.resetPassword({
        identifier: identifier.trim(),
        otp: otp.trim(),
        newPassword,
        confirmPassword
      });
      toast.success(res.message);
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setLoading(true);
    try {
      const res = await authService.resendOTP({
        identifier: identifier.trim(),
        purpose: 'reset-password',
        channel
      });
      setCooldown(res.data?.cooldownSeconds || 30);
      setDevPreview(res.data?.devOtpPreview || '');
      toast.success('OTP resent.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cc-hero-gradient flex min-h-screen items-center justify-center p-6">
      <div className="cc-surface w-full max-w-md rounded-3xl p-8 shadow-2xl">
        <div className="mb-2 flex items-center gap-2 font-display text-xl font-extrabold">
          <Snowflake className="h-6 w-6 text-blue-600" />
          <span>CoolCare</span>
        </div>

        {step === 'request' ? (
          <>
            <h2 className="font-display mt-3 text-2xl font-bold">Reset Password</h2>
            <p className="cc-text-muted mt-1 text-sm">Enter your registered email or mobile number to receive an OTP.</p>
            <form onSubmit={handleRequestOTP} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">Email or Mobile Number</label>
                <input
                  className="cc-input"
                  placeholder="you@example.com or 9876543210"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Receive OTP via</label>
                <select className="cc-input" value={channel} onChange={(e) => setChannel(e.target.value)}>
                  <option value="email">Email OTP (Brevo)</option>
                  <option value="sms">Mobile SMS OTP (Twilio)</option>
                </select>
              </div>
              <button
                type="submit"
                disabled={loading}
                className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
              >
                <Send className="h-4 w-4" /> {loading ? 'Sending...' : 'Send Reset OTP'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h2 className="font-display mt-3 text-2xl font-bold">Enter OTP & New Password</h2>
            <p className="cc-text-muted mt-1 text-sm">Verify the 6-digit code sent to your selected channel.</p>

            {devPreview && (
              <div className="cc-frost cc-border mt-3 rounded-xl border px-3.5 py-2 text-xs text-blue-700">
                Dev mode preview: <strong>{devPreview}</strong>
              </div>
            )}

            <form onSubmit={handleReset} className="mt-5 space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold">6-Digit OTP</label>
                <input
                  className="cc-input text-center font-display text-lg tracking-widest"
                  maxLength={6}
                  placeholder="000000"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">New Password</label>
                <input
                  type="password"
                  className="cc-input"
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Confirm New Password</label>
                <input
                  type="password"
                  className="cc-input"
                  placeholder="Re-enter password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
              >
                <KeyRound className="h-4 w-4" /> {loading ? 'Updating...' : 'Reset Password'}
              </button>
            </form>

            <button
              type="button"
              disabled={cooldown > 0 || loading}
              onClick={handleResend}
              className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-600 disabled:opacity-50"
            >
              <RefreshCw className="h-3.5 w-3.5" /> {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
            </button>
          </>
        )}

        <div className="mt-6 text-center">
          <Link to="/login" className="cc-text-muted inline-flex items-center gap-1.5 text-xs font-semibold hover:text-blue-600">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to login
          </Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
