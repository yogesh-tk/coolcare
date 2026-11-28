import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, MessageSquare, RefreshCw, ShieldCheck, Snowflake, UserPlus } from 'lucide-react';
import { toast } from 'react-toastify';
import { authService } from '../services/authService';
import { isValidEmail, isValidMobile } from '../utils/formatters';

const RegisterPage = () => {
  const [step, setStep] = useState('details'); // 'details' | 'channel' | 'otp'
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    address: ''
  });
  const [channel, setChannel] = useState('email');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [devPreview, setDevPreview] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const handleDetailsSubmit = (e) => {
    e.preventDefault();
    if (form.fullName.trim().length < 2) return toast.error('Full name must be at least 2 characters.');
    if (!isValidEmail(form.email)) return toast.error('Please enter a valid email address.');
    if (!isValidMobile(form.mobile)) return toast.error('Please enter a valid 10-digit mobile number.');
    if (form.password.length < 6) return toast.error('Password must be at least 6 characters.');
    if (form.password !== form.confirmPassword) return toast.error('Passwords do not match.');
    if (form.address.trim().length < 5) return toast.error('Please enter your complete address.');
    setStep('channel');
  };

  const handleSendOTP = async (chosenChannel) => {
    setChannel(chosenChannel);
    setLoading(true);
    try {
      const res = await authService.initiateRegister({ ...form, channel: chosenChannel });
      setIdentifier(res.data.identifier);
      setCooldown(res.data.cooldownSeconds || 30);
      setDevPreview(res.data.devOtpPreview || '');
      toast.success(res.message);
      setStep('otp');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    if (!otp.trim()) return toast.error('Please enter the 6-digit OTP.');
    setLoading(true);
    try {
      const res = await authService.verifyRegisterOTP({ identifier, otp: otp.trim() });
      toast.success(res.message);
      navigate('/login');
    } catch (err) {
      toast.error(err.response?.data?.message || 'OTP verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setLoading(true);
    try {
      const res = await authService.resendOTP({
        identifier,
        purpose: 'register',
        channel,
        pendingData: { ...form, channel }
      });
      setCooldown(res.data?.cooldownSeconds || 30);
      setDevPreview(res.data?.devOtpPreview || '');
      toast.success('A new OTP has been sent.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to resend OTP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="cc-hero-gradient flex min-h-screen">
      <div className="vent-texture hidden flex-1 flex-col justify-between p-14 text-white lg:flex">
        <div>
          <div className="flex items-center gap-3 font-display text-2xl font-extrabold">
            <Snowflake className="h-7 w-7 text-sky-300" />
            <span>CoolCare</span>
          </div>
          <h1 className="font-display mt-10 max-w-md text-4xl font-extrabold leading-tight">
            Join thousands who trust CoolCare with their comfort.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
            Verify via Email OTP or Mobile SMS OTP in under a minute and manage every AC unit from your customer dashboard.
          </p>
        </div>
        <div className="flex gap-8">
          <div>
            <strong className="font-display block text-2xl font-bold">15+ Brands</strong>
            <span className="text-xs text-white/75">Supported Catalog</span>
          </div>
          <div>
            <strong className="font-display block text-2xl font-bold">6-Month</strong>
            <span className="text-xs text-white/75">Auto Reminders</span>
          </div>
          <div>
            <strong className="font-display block text-2xl font-bold">24/7</strong>
            <span className="text-xs text-white/75">Complaint Support</span>
          </div>
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center p-6">
        <div className="cc-surface w-full max-w-lg rounded-3xl p-8 shadow-2xl">
          <div className="mb-2 flex items-center gap-2 font-display text-xl font-extrabold">
            <Snowflake className="h-6 w-6 text-blue-600" />
            <span>CoolCare</span>
          </div>

          {step === 'details' && (
            <>
              <h2 className="font-display mt-3 text-2xl font-bold">Create your account</h2>
              <p className="cc-text-muted mt-1 text-sm">Register as a customer to book and track AC services</p>
              <form onSubmit={handleDetailsSubmit} className="mt-5 space-y-3.5">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Full Name</label>
                  <input
                    className="cc-input"
                    placeholder="e.g. Priya Sharma"
                    value={form.fullName}
                    onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                    required
                  />
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Mobile Number</label>
                    <input
                      type="tel"
                      maxLength={10}
                      className="cc-input"
                      placeholder="10-digit number"
                      value={form.mobile}
                      onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Email Address</label>
                    <input
                      type="email"
                      className="cc-input"
                      placeholder="you@example.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Password</label>
                    <input
                      type="password"
                      className="cc-input"
                      placeholder="Minimum 6 characters"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Confirm Password</label>
                    <input
                      type="password"
                      className="cc-input"
                      placeholder="Re-enter password"
                      value={form.confirmPassword}
                      onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Address</label>
                  <textarea
                    rows="2"
                    className="cc-input"
                    placeholder="House / Street / Area / City"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                    required
                  />
                </div>
                <button type="submit" className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold">
                  <UserPlus className="h-4 w-4" /> Continue to OTP Verification
                </button>
              </form>
            </>
          )}

          {step === 'channel' && (
            <div className="mt-4 space-y-5">
              <h2 className="font-display text-2xl font-bold">Where would you like to receive your OTP?</h2>
              <p className="cc-text-muted text-sm">Choose your preferred verification channel. The code expires in 5 minutes.</p>

              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSendOTP('email')}
                  className="cc-surface-2 cc-border flex flex-col items-center gap-2 rounded-2xl border p-5 text-center transition hover:border-blue-600"
                >
                  <Mail className="h-8 w-8 text-blue-600" />
                  <span className="font-display font-bold">Email OTP</span>
                  <span className="cc-text-muted text-xs break-all">{form.email}</span>
                </button>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => handleSendOTP('sms')}
                  className="cc-surface-2 cc-border flex flex-col items-center gap-2 rounded-2xl border p-5 text-center transition hover:border-blue-600"
                >
                  <MessageSquare className="h-8 w-8 text-sky-500" />
                  <span className="font-display font-bold">Mobile SMS OTP</span>
                  <span className="cc-text-muted text-xs">{form.mobile}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setStep('details')}
                className="cc-text-muted inline-flex items-center gap-1.5 text-xs font-semibold hover:text-blue-600"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Edit registration details
              </button>
            </div>
          )}

          {step === 'otp' && (
            <div className="mt-4 space-y-4">
              <h2 className="font-display text-2xl font-bold">Verify OTP</h2>
              <p className="cc-text-muted text-sm">
                Enter the 6-digit code sent to <strong>{identifier}</strong> via {channel === 'email' ? 'Email' : 'Mobile SMS'}.
              </p>

              {devPreview && (
                <div className="cc-frost cc-border rounded-xl border px-3.5 py-2 text-xs text-blue-700">
                  Dev mode preview (provider key not set): <strong>{devPreview}</strong>
                </div>
              )}

              <form onSubmit={handleVerifyOTP} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold">6-Digit OTP</label>
                  <input
                    type="text"
                    maxLength={6}
                    className="cc-input text-center font-display text-xl tracking-[0.4em]"
                    placeholder="000000"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    required
                  />
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
                >
                  <ShieldCheck className="h-4 w-4" /> {loading ? 'Verifying...' : 'Verify & Create Account'}
                </button>
              </form>

              <div className="flex items-center justify-between text-xs">
                <button
                  type="button"
                  disabled={cooldown > 0 || loading}
                  onClick={handleResend}
                  className="inline-flex items-center gap-1 font-semibold text-blue-600 disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  {cooldown > 0 ? `Resend OTP in ${cooldown}s` : 'Resend OTP'}
                </button>
                <button type="button" onClick={() => setStep('channel')} className="cc-text-muted hover:text-blue-600">
                  Change delivery method
                </button>
              </div>
            </div>
          )}

          <div className="cc-text-muted mt-6 text-center text-sm">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-blue-600 hover:underline">
              Log in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
