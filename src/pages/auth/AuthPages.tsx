import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ShieldCheck, ArrowRight } from 'lucide-react';
import { api, extractErrorMessage } from '../../services/api';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';

export const LoginPage: React.FC = () => {
  const { setSession } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', { email, password });
      await setSession(data.token, data.user);
      showToast(`Welcome back, ${data.user.full_name.split(' ')[0]}!`);
      navigate(data.user.role === 'admin' ? '/singdue' : '/account');
    } catch (err) {
      setError(extractErrorMessage(err, 'Invalid email or password.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[72vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-7 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold text-[#172B4D]">Sign In</h1>
          <p className="mt-1 text-sm text-[#64748B]">Access your orders, saved addresses, and wishlist.</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/20 text-xs font-medium text-[#DC2626]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Email Address</label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full h-11 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1.5">Password</label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full h-11 pl-3.5 pr-10 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]"
              />
              <button
                type="button"
                onClick={() => setShowPw((s) => !s)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors disabled:opacity-60"
          >
            {loading ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#64748B]">
          New to UrbanMart?{' '}
          <Link to="/register" className="font-semibold text-[#172B4D] hover:text-[#FF6B00]">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
};

export const RegisterPage: React.FC = () => {
  const { setSession } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/auth/register', { full_name: fullName, email, phone, password });
      await setSession(data.token, data.user);
      showToast('Account created! Welcome to UrbanMart.');
      navigate('/account');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md bg-white rounded-2xl border border-[#E2E8F0] p-7 sm:p-8 shadow-sm">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold text-[#172B4D]">Create Account</h1>
          <p className="mt-1 text-sm text-[#64748B]">Join UrbanMart to sync your cart, orders, and wishlist.</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/20 text-xs font-medium text-[#DC2626]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Full Name</label>
            <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Email Address</label>
            <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Phone / WhatsApp</label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0812xxxxxxxx" className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Password (min. 8 characters)</label>
            <div className="relative">
              <input type={showPw ? 'text' : 'password'} required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full h-10 pl-3.5 pr-10 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]" />
              <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]">
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#64748B] mb-1">Confirm Password</label>
            <input type={showPw ? 'text' : 'password'} required value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]" />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 rounded-lg bg-[#172B4D] text-white text-sm font-semibold hover:bg-[#FF6B00] transition-colors disabled:opacity-60"
          >
            {loading ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#64748B]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#172B4D] hover:text-[#FF6B00]">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
};

export const AdminLoginPage: React.FC = () => {
  const { setSession, settings } = useStore();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [setupRequired, setSetupRequired] = useState(false);
  const [fullName, setFullName] = useState('UrbanMart Administrator');
  const [email, setEmail] = useState('admin@urbanmart.store');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/auth/admin-setup-status')
      .then((res) => {
        setSetupRequired(Boolean(res.data.setup_required));
        if (res.data.suggested_email) setEmail(res.data.suggested_email);
      })
      .finally(() => setChecking(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (setupRequired) {
      if (password.length < 8) {
        setError('Admin password must be at least 8 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }
    setLoading(true);
    try {
      const endpoint = setupRequired ? '/auth/admin-setup' : '/auth/login';
      const payload = setupRequired ? { full_name: fullName, email, password } : { email, password };
      const { data } = await api.post(endpoint, payload);
      if (data.user.role !== 'admin') {
        setError('This account does not have administrator privileges.');
        return;
      }
      await setSession(data.token, data.user);
      showToast(setupRequired ? 'Administrator account initialized.' : 'Signed in to Admin Dashboard.');
      navigate('/singdue');
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#172B4D] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-7 sm:p-8">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="font-display text-xl font-extrabold text-[#172B4D]">
            {(settings.store_name || 'UrbanMart').replace(/\s+Store$/i, '')}
            <span className="text-[#FF6B00]">.</span>
          </Link>
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#64748B]">
            <ShieldCheck className="w-4 h-4 text-[#16A34A]" />
            Admin Portal
          </span>
        </div>

        {checking ? (
          <div className="py-10 text-center text-sm text-[#64748B]">Checking admin configuration...</div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-bold text-[#172B4D]">
              {setupRequired ? 'Set Up Admin Access' : 'Administrator Sign In'}
            </h1>
            <p className="mt-1.5 text-sm text-[#64748B] leading-relaxed">
              {setupRequired
                ? 'First-run setup: create your administrator password to lock and access the UrbanMart management dashboard.'
                : 'Sign in with your administrator credentials to manage products, orders, and reports.'}
            </p>

            {error && (
              <div className="mt-4 p-3 rounded-lg bg-[#FEF2F2] border border-[#DC2626]/20 text-xs font-medium text-[#DC2626]">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {setupRequired && (
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">Admin Name</label>
                  <input type="text" required value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]" />
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Admin Email</label>
                <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#64748B] mb-1">Password</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={setupRequired ? 'Minimum 8 characters' : 'Enter password'}
                    className="w-full h-10 pl-3.5 pr-10 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]"
                  />
                  <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B]">
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              {setupRequired && (
                <div>
                  <label className="block text-xs font-semibold text-[#64748B] mb-1">Confirm Password</label>
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full h-10 px-3.5 rounded-lg border border-[#CBD5E1] text-sm focus:outline-none focus:border-[#172B4D]"
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-lg bg-[#FF6B00] text-white text-sm font-semibold hover:bg-[#E55F00] transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
              >
                <span>{loading ? 'Please wait...' : setupRequired ? 'Save Password & Enter Dashboard' : 'Sign In to Dashboard'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-[#E2E8F0] text-center">
              <Link to="/" className="text-xs font-semibold text-[#64748B] hover:text-[#172B4D]">
                ← Return to Storefront
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
