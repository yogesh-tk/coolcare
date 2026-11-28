import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, LogIn, Snowflake } from 'lucide-react';
import { toast } from 'react-toastify';
import { authService } from '../services/authService';
import { useAuth } from '../context/AuthContext';
import { getRoleHomePath } from '../routes/ProtectedRoute';

const LoginPage = () => {
  const [identifier, setIdentifier] = useState(() => localStorage.getItem('cc_remembered_id') || '');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(() => Boolean(localStorage.getItem('cc_remembered_id')));
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const { loginSuccess } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!identifier.trim() || !password) {
      setErrorMsg('Please enter your email or mobile number and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await authService.login({ identifier: identifier.trim(), password });
      if (rememberMe) {
        localStorage.setItem('cc_remembered_id', identifier.trim());
      } else {
        localStorage.removeItem('cc_remembered_id');
      }
      loginSuccess(res.data);
      toast.success(res.message);
      navigate(getRoleHomePath(res.data.user.role), { replace: true });
    } catch (err) {
      const msg = err.response?.data?.message || 'Login failed. Please try again.';
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="cc-hero-gradient flex min-h-screen">
      {/* Left Hero Panel */}
      <div className="vent-texture hidden flex-1 flex-col justify-between p-14 text-white lg:flex">
        <div>
          <div className="flex items-center gap-3 font-display text-2xl font-extrabold">
            <Snowflake className="h-7 w-7 text-sky-300" />
            <span>CoolCare</span>
          </div>
          <h1 className="font-display mt-10 max-w-md text-4xl font-extrabold leading-tight">
            Your AC's health, one login away.
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/80">
            Track service history, raise complaints, manage technician assignments and download GST invoices — all from a single secure portal.
          </p>
        </div>
        <div className="flex gap-8">
          <div>
            <strong className="font-display block text-2xl font-bold">12,400+</strong>
            <span className="text-xs text-white/75">Services Completed</span>
          </div>
          <div>
            <strong className="font-display block text-2xl font-bold">4.8/5</strong>
            <span className="text-xs text-white/75">Customer Rating</span>
          </div>
          <div>
            <strong className="font-display block text-2xl font-bold">320+</strong>
            <span className="text-xs text-white/75">Verified Technicians</span>
          </div>
        </div>
      </div>

      {/* Right Login Card - NO role tabs/dropdowns */}
      <div className="flex flex-1 items-center justify-center p-6">
        <div className="cc-surface w-full max-w-md rounded-3xl p-8 shadow-2xl sm:p-10">
          <div className="mb-2 flex items-center gap-2 font-display text-xl font-extrabold">
            <Snowflake className="h-6 w-6 text-blue-600" />
            <span>CoolCare</span>
          </div>
          <h2 className="font-display mt-3 text-2xl font-bold">Welcome back</h2>
          <p className="cc-text-muted mt-1 text-sm">Log in with your email or mobile number</p>

          {errorMsg && (
            <div className="mt-4 rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="loginIdentifier" className="mb-1.5 block text-xs font-semibold">
                Email or Mobile Number
              </label>
              <input
                id="loginIdentifier"
                type="text"
                className="cc-input"
                placeholder="you@example.com or 9876543210"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
              />
            </div>

            <div>
              <label htmlFor="loginPassword" className="mb-1.5 block text-xs font-semibold">
                Password
              </label>
              <div className="relative">
                <input
                  id="loginPassword"
                  type={showPwd ? 'text' : 'password'}
                  className="cc-input pr-10"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPwd((p) => !p)}
                  className="cc-text-muted absolute right-3 top-1/2 -translate-y-1/2"
                  aria-label="Toggle password visibility"
                >
                  {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <label className="cc-text-muted flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                />
                Remember me
              </label>
              <Link to="/forgot-password" className="font-semibold text-blue-600 hover:underline">
                Forgot password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="cc-btn-primary flex w-full items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold"
            >
              <LogIn className="h-4 w-4" />
              {submitting ? 'Signing in...' : 'Log In'}
            </button>
          </form>

          <div className="cc-text-muted mt-6 text-center text-sm">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-blue-600 hover:underline">
              Register now
            </Link>
          </div>
          <div className="mt-3 text-center">
            <Link to="/" className="cc-text-muted inline-flex items-center gap-1.5 text-xs font-semibold hover:text-blue-600">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to home
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
