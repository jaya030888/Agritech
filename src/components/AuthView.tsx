import React, { useState } from 'react';
import { Check, Copy, Eye, EyeOff, Loader2 } from 'lucide-react';
import {
  DEMO_ACCOUNTS,
  authService,
  getPasswordStrength,
  type AuthUser,
  type UserRole,
} from '../services/authService';

interface AuthViewProps {
  initialMode?: 'login' | 'signup';
  onAuthSuccess: (user: AuthUser) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({
  initialMode = 'login',
  onAuthSuccess,
}) => {
  const [mode, setMode] = useState<'login' | 'signup'>(initialMode);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [forgotNotice, setForgotNotice] = useState(false);

  // Signup state
  const [fullName, setFullName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [role, setRole] = useState<UserRole>('farmer');
  const [showSignupPw, setShowSignupPw] = useState(false);

  // Feedback
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const strength = getPasswordStrength(signupPassword);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleFillDemo = (account: 'farmer' | 'buyer') => {
    const creds = DEMO_ACCOUNTS[account];
    setMode('login');
    setLoginEmail(creds.email);
    setLoginPassword(creds.password);
    setError(null);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authService.login({
        email: loginEmail,
        password: loginPassword,
        rememberMe,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthSuccess(res.user);
    } finally {
      setLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await authService.signup({
        fullName,
        email: signupEmail,
        password: signupPassword,
        confirmPassword,
        role,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      onAuthSuccess(res.user);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto py-4 sm:py-8 space-y-8">
      <div className="bg-white border border-[#E2DDD2] rounded-lg p-6 sm:p-8 space-y-6">
        <div className="space-y-1.5">
          <p className="text-xs tracking-[0.1em] uppercase text-[#8C6D46] font-medium">
            {mode === 'login' ? 'Sign In' : 'Create Account'}
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-medium text-[#1A1D1B]">
            {mode === 'login' ? 'Welcome back to MandiFair' : 'Join MandiFair Bihar'}
          </h2>
          <p className="text-xs text-[#5A5E59]">
            {mode === 'login'
              ? 'Access your listings, buyer offers, and grade-locked contracts.'
              : 'Choose your role to post listings or publish buyer grade prices.'}
          </p>
        </div>

        {error && (
          <div className="rounded-md border border-[#C59B95] bg-[#FDF6F5] px-3.5 py-2.5 text-xs text-[#6B2D26]">
            {error}
          </div>
        )}

        {mode === 'login' ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">Email address</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2.5 text-sm focus:border-[#143D2B] focus:outline-none"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs text-[#5A5E59]">Password</label>
                <button
                  type="button"
                  onClick={() => setForgotNotice((prev) => !prev)}
                  className="text-xs text-[#143D2B] hover:underline cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showLoginPw ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2.5 pr-10 text-sm focus:border-[#143D2B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowLoginPw((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-[#5A5E59] hover:text-[#1A1D1B] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {forgotNotice && (
                <p className="text-[11px] text-[#8C6D46] mt-1.5">
                  This offline-first demo stores accounts locally on your device. Use the demo
                  credentials below or create a new account.
                </p>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs text-[#5A5E59] cursor-pointer">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="rounded"
              />
              Remember me on this phone
            </label>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#143D2B] hover:bg-[#0E2C1F] text-white font-medium py-3 text-sm transition cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Signing in...' : 'Sign In'}
            </button>

            <p className="text-center text-xs text-[#5A5E59] pt-1">
              New to MandiFair?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setError(null);
                }}
                className="text-[#143D2B] font-medium underline underline-offset-4 cursor-pointer"
              >
                Create a new account
              </button>
            </p>
          </form>
        ) : (
          <form onSubmit={handleSignupSubmit} className="space-y-4">
            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">Full name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Rameshwar Prasad / Magadh FPO"
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2.5 text-sm focus:border-[#143D2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">Email address</label>
              <input
                type="email"
                required
                value={signupEmail}
                onChange={(e) => setSignupEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2.5 text-sm focus:border-[#143D2B] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-[#5A5E59] mb-1.5">Account role</label>
              <div className="grid grid-cols-2 gap-3">
                {(['farmer', 'buyer'] as const).map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setRole(r)}
                    className={`rounded-md border py-2.5 text-xs font-medium capitalize cursor-pointer ${
                      role === r
                        ? 'border-[#143D2B] bg-[#143D2B] text-white'
                        : 'border-[#E2DDD2] bg-[#FAF8F4] text-[#1A1D1B]'
                    }`}
                  >
                    {r === 'farmer' ? 'Farmer / FPO' : 'Buyer / Mill'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">Password</label>
              <div className="relative">
                <input
                  type={showSignupPw ? 'text' : 'password'}
                  required
                  value={signupPassword}
                  onChange={(e) => setSignupPassword(e.target.value)}
                  className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2.5 pr-10 text-sm focus:border-[#143D2B] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowSignupPw((v) => !v)}
                  className="absolute right-2.5 top-2.5 text-[#5A5E59] hover:text-[#1A1D1B] cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showSignupPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {signupPassword.length > 0 && (
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#5A5E59]">
                  <span>Use 8+ chars, 1 uppercase, 1 number</span>
                  <span
                    className={`font-medium ${
                      strength.label === 'Strong'
                        ? 'text-[#143D2B]'
                        : strength.label === 'Fair'
                          ? 'text-[#8C6D46]'
                          : 'text-[#8C2D19]'
                    }`}
                  >
                    {strength.label}
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs text-[#5A5E59] mb-1">Confirm password</label>
              <input
                type={showSignupPw ? 'text' : 'password'}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full rounded-md border border-[#E2DDD2] bg-[#FAF8F4] px-3 py-2.5 text-sm focus:border-[#143D2B] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 rounded-md bg-[#143D2B] hover:bg-[#0E2C1F] text-white font-medium py-3 text-sm transition cursor-pointer"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Creating account...' : 'Create Account'}
            </button>

            <p className="text-center text-xs text-[#5A5E59] pt-1">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className="text-[#143D2B] font-medium underline underline-offset-4 cursor-pointer"
              >
                Back to Sign In
              </button>
            </p>
          </form>
        )}
      </div>

      {/* Subtle Demo Credentials Box */}
      {mode === 'login' && (
        <div className="border border-[#E2DDD2] bg-[#F2EFE7] rounded-lg p-5 space-y-4">
          <div>
            <h3 className="font-editorial text-lg font-medium text-[#1A1D1B]">
              Want to explore? Try the demo
            </h3>
            <p className="text-xs text-[#5A5E59] mt-0.5">
              Demonstration accounts with sample Bihar data — for demonstration purposes only.
            </p>
          </div>

          <div className="space-y-3 text-xs">
            {(['farmer', 'buyer'] as const).map((key) => {
              const acc = DEMO_ACCOUNTS[key];
              return (
                <div
                  key={key}
                  className="bg-white border border-[#E2DDD2] rounded-md p-3.5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#1A1D1B]">
                      {key === 'farmer' ? 'Farmer Demo' : 'Buyer Demo'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleFillDemo(key)}
                      className="text-[#143D2B] font-medium underline underline-offset-4 cursor-pointer"
                    >
                      Fill demo credentials
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[#5A5E59]">
                    <span className="truncate">
                      Email: <code className="text-[#1A1D1B]">{acc.email}</code>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${key}-email`, acc.email)}
                      className="inline-flex items-center gap-1 text-[#5A5E59] hover:text-[#1A1D1B] cursor-pointer shrink-0"
                    >
                      {copiedKey === `${key}-email` ? (
                        <Check className="w-3.5 h-3.5 text-[#143D2B]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Copy
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[#5A5E59]">
                    <span className="truncate">
                      Password: <code className="text-[#1A1D1B]">{acc.password}</code>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(`${key}-pw`, acc.password)}
                      className="inline-flex items-center gap-1 text-[#5A5E59] hover:text-[#1A1D1B] cursor-pointer shrink-0"
                    >
                      {copiedKey === `${key}-pw` ? (
                        <Check className="w-3.5 h-3.5 text-[#143D2B]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Copy
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
