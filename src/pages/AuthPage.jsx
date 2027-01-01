import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import {
  Mail,
  Lock,
  AtSign,
  ArrowRight,
  Loader2,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  Shield,
  LogIn,
  UserPlus,
  LayoutDashboard,
  RefreshCw,
  LogOut
} from 'lucide-react';
import { m } from 'framer-motion';
import logo from '../assets/logo.png';
import { useAuth } from '../context/AuthContext';
import { formatAuthError } from '../utils/authErrors';

const MotionDiv = m.div;
const MotionMain = m.main;

const AuthPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const {
    user,
    userData,
    emailVerified,
    sessionExpired,
    clearSessionExpired,
    loginWithGoogle,
    loginWithEmail,
    signUpWithEmail,
    resendVerificationEmail,
    checkEmailVerified,
    resetPassword,
    logout
  } = useAuth();

  const searchParams = new URLSearchParams(location.search);
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const rawRedirect = searchParams.get('redirect') || '/ecosystem';
  const redirectTarget = rawRedirect.startsWith('/') ? rawRedirect : '/ecosystem';

  const [mode, setMode] = useState(initialMode);
  const [showSwitchAccount, setShowSwitchAccount] = useState(false);

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [usernameNotice, setUsernameNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Email verification screen state
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [verificationEmailTarget, setVerificationEmailTarget] = useState('');
  const [isCheckingVerification, setIsCheckingVerification] = useState(false);
  const [isResending, setIsResending] = useState(false);

  // Status & feedback
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  // Enforce email verification whenever a signed-in password user is unverified
  useEffect(() => {
    if (user && !emailVerified) {
      setNeedsEmailVerification(true);
      if (user.email) {
        setVerificationEmailTarget(user.email);
      }
    } else if (user && emailVerified) {
      setNeedsEmailVerification(false);
    }
  }, [user, emailVerified]);

  const handleGoogleAuth = async () => {
    setError('');
    setSuccessMessage('');
    clearSessionExpired();
    setIsSubmitting(true);
    try {
      const res = await loginWithGoogle();
      if (res?.profile?.username) {
        navigate(redirectTarget);
      }
    } catch (err) {
      setError(formatAuthError(err, 'Google sign-in failed. Please try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUsernameChange = (e) => {
    const raw = e.target.value;
    const cleaned = raw.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (raw.toLowerCase() !== cleaned) {
      setUsernameNotice('Unsupported characters were removed. Use letters, numbers, and underscores only.');
    } else {
      setUsernameNotice('');
    }
    setUsername(cleaned);
  };

  const handleEmailSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    clearSessionExpired();
    setIsSubmitting(true);

    try {
      if (mode === 'signup') {
        const cleanUsername = username.trim().toLowerCase().replace(/[^a-z0-9_]/g, '');
        if (!cleanUsername || cleanUsername.length < 3) {
          throw new Error('Please choose a valid username with at least 3 characters.');
        }
        if (password.length < 6) {
          throw new Error('Password must be at least 6 characters long.');
        }

        const res = await signUpWithEmail(email.trim(), password, cleanUsername);
        if (res?.needsEmailVerification) {
          setVerificationEmailTarget(email.trim());
          setNeedsEmailVerification(true);
        } else {
          navigate(redirectTarget);
        }
      } else {
        const res = await loginWithEmail(email.trim(), password);
        if (res?.user && !res.user.emailVerified) {
          setVerificationEmailTarget(res.user.email || email.trim());
          setNeedsEmailVerification(true);
        } else {
          navigate(redirectTarget);
        }
      }
    } catch (err) {
      console.error('Auth error:', err);
      setError(formatAuthError(err, 'Authentication failed. Check your details and try again.'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCheckEmailVerified = async () => {
    setError('');
    setSuccessMessage('');
    setIsCheckingVerification(true);
    try {
      const isVerified = await checkEmailVerified();
      if (isVerified) {
        navigate(redirectTarget);
      } else {
        setError('Your email is not verified yet. Open the link in your inbox, then click I’ve Verified My Email again.');
      }
    } catch (err) {
      setError(formatAuthError(err, 'Could not verify email status. Please try again.'));
    } finally {
      setIsCheckingVerification(false);
    }
  };

  const handleResendVerification = async () => {
    setError('');
    setSuccessMessage('');
    setIsResending(true);
    try {
      await resendVerificationEmail();
      setSuccessMessage(`We sent a new verification link to ${verificationEmailTarget}.`);
    } catch (err) {
      setError(formatAuthError(err, 'Failed to resend verification email. Please wait a moment and try again.'));
    } finally {
      setIsResending(false);
    }
  };

  const handleUseDifferentAccount = async () => {
    setError('');
    setSuccessMessage('');
    try {
      await logout();
    } finally {
      setNeedsEmailVerification(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError('Enter your email address in the field below first, then click Forgot password.');
      return;
    }
    setIsResetting(true);
    setError('');
    setSuccessMessage('');
    try {
      await resetPassword(email.trim());
      setSuccessMessage(`Password reset link sent to ${email.trim()}. Check your inbox or spam folder.`);
    } catch (err) {
      setError(formatAuthError(err, 'Could not send the password reset email. Check the address and try again.'));
    } finally {
      setIsResetting(false);
    }
  };

  const activeHandle = userData?.username
    ? `@${userData.username}`
    : user?.displayName
    ? user.displayName
    : user?.email;

  const continueLabel = 'Continue to Dashboard';

  return (
    <div className="min-h-screen bg-navy-950 flex flex-col justify-center items-center px-4 pt-10 pb-28 sm:py-16 relative overflow-x-hidden selection:bg-emerald/30">
      {/* Subtle static ambient radial lighting */}
      <div
        aria-hidden="true"
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[560px] h-[340px] bg-electric-blue/15 rounded-full blur-[120px] pointer-events-none"
      />

      {/* Brand Header */}
      <MotionDiv
        className="text-center mb-8 relative z-10 max-w-md w-full"
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <Link to="/" className="inline-flex items-center justify-center gap-2.5 sm:gap-3 group">
          <img
            src={logo}
            alt="JTG Logo"
            className="h-10 sm:h-11 w-auto shrink-0"
          />
          <span className="text-lg sm:text-2xl font-black tracking-tight text-white uppercase group-hover:text-emerald-bright transition-colors whitespace-nowrap">
            Johnad Traders Group
          </span>
        </Link>
        <p className="text-sm text-slate-300 mt-2.5 font-medium text-pretty">
          Sign in or create an account to access all JTG tools.
        </p>
      </MotionDiv>

      {/* Auth Card */}
      <MotionMain
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md bg-navy-900 border border-white/15 rounded-3xl p-6 sm:p-8 shadow-2xl relative z-10"
      >
        {/* Email Verification Pending Screen */}
        {needsEmailVerification ? (
          <div className="space-y-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald/15 border border-emerald/30 text-emerald flex items-center justify-center mx-auto">
              <Mail size={32} aria-hidden="true" />
            </div>

            <div>
              <h1 className="text-2xl font-black text-white uppercase tracking-tight">
                Verify Your Email
              </h1>
              <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                We sent a verification link to:
              </p>
              <p className="text-sm font-bold text-white font-mono mt-1 break-all">
                {verificationEmailTarget}
              </p>
              <p className="text-xs text-slate-400 mt-3 leading-relaxed">
                Open the link in that email to verify your address, then come back and click below. Check your spam folder if you don&apos;t see it.
              </p>
            </div>

            {error && (
              <div role="alert" className="p-3.5 bg-red-500/15 border border-red-400/30 rounded-xl text-xs text-red-200 flex items-start gap-2.5 text-left">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-300" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div role="status" className="p-3.5 bg-emerald/15 border border-emerald/30 rounded-xl text-xs text-emerald-bright flex items-start gap-2.5 text-left">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>{successMessage}</span>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleCheckEmailVerified}
                disabled={isCheckingVerification}
                className="w-full min-h-[44px] py-3.5 px-4 bg-emerald hover:bg-emerald-bright text-navy-950 font-bold rounded-xl text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                {isCheckingVerification ? (
                  <>
                    <Loader2 size={16} className="animate-spin" aria-hidden="true" />
                    <span>Verifying Status...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>I&apos;ve Verified My Email</span>
                  </>
                )}
              </button>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={isResending}
                  className="min-h-[44px] px-2 text-xs text-slate-300 hover:text-emerald-bright underline cursor-pointer font-medium inline-flex items-center gap-1.5"
                >
                  {isResending ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <RefreshCw size={14} aria-hidden="true" />}
                  <span>Resend Link</span>
                </button>

                <button
                  type="button"
                  onClick={handleUseDifferentAccount}
                  className="min-h-[44px] px-2 text-xs text-slate-300 hover:text-white cursor-pointer font-medium inline-flex items-center gap-1.5"
                >
                  <LogOut size={14} aria-hidden="true" />
                  <span>Use Another Account</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <>
            {/* Session expired notice */}
            {!user && sessionExpired && (
              <div role="status" className="mb-5 p-3.5 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-amber-200 text-xs flex items-start gap-2.5">
                <AlertCircle size={16} className="shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
                <span>Your previous session timed out for your security. Please sign in again.</span>
              </div>
            )}

            {/* Already logged-in and verified card */}
            {user && emailVerified && (
              <div className="p-5 rounded-2xl bg-emerald/10 border border-emerald/30 text-white space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-bold uppercase tracking-wider text-emerald-bright">Signed In</span>
                    <h1 className="text-lg font-bold truncate text-white mt-0.5">{activeHandle}</h1>
                  </div>
                  <button
                    type="button"
                    onClick={() => logout()}
                    className="min-h-[44px] px-2 text-xs text-red-300 hover:text-red-200 underline font-semibold cursor-pointer shrink-0"
                  >
                    Sign Out
                  </button>
                </div>

                <Link
                  to={redirectTarget}
                  className="w-full min-h-[44px] py-3 px-4 bg-emerald hover:bg-emerald-bright text-navy-950 font-bold text-sm rounded-xl flex items-center justify-center gap-2 transition-colors"
                >
                  <LayoutDashboard size={16} aria-hidden="true" />
                  <span>{continueLabel}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>

                <button
                  type="button"
                  onClick={() => setShowSwitchAccount((prev) => !prev)}
                  className="w-full min-h-[44px] text-xs font-semibold text-slate-300 hover:text-white underline cursor-pointer"
                >
                  {showSwitchAccount ? 'Hide Sign-In Form' : 'Switch to a different account'}
                </button>
              </div>
            )}

            {/* Show login/signup form only when logged out OR explicitly switching accounts */}
            {(!user || showSwitchAccount) && (
              <div className={user ? 'mt-6 pt-6 border-t border-white/10' : ''}>
                {!user && <h1 className="sr-only">Sign In or Create Account</h1>}

                {/* Toggle Sign In / Sign Up */}
                <div className="grid grid-cols-2 p-1.5 bg-navy-950 rounded-2xl border border-white/10 mb-6" role="tablist" aria-label="Authentication mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signin'}
                    onClick={() => {
                      setMode('signin');
                      setError('');
                      setSuccessMessage('');
                    }}
                    className={`min-h-[44px] py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      mode === 'signin'
                        ? 'bg-emerald text-navy-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <LogIn size={15} aria-hidden="true" />
                    <span>Sign In</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'signup'}
                    onClick={() => {
                      setMode('signup');
                      setError('');
                      setSuccessMessage('');
                    }}
                    className={`min-h-[44px] py-2.5 text-xs sm:text-sm font-bold rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-1.5 ${
                      mode === 'signup'
                        ? 'bg-emerald text-navy-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <UserPlus size={15} aria-hidden="true" />
                    <span>Create Account</span>
                  </button>
                </div>

                {/* Google Quick Login */}
                <button
                  type="button"
                  onClick={handleGoogleAuth}
                  disabled={isSubmitting}
                  className="w-full min-h-[44px] py-3.5 px-4 bg-white/5 hover:bg-white/10 border border-white/15 hover:border-emerald/50 text-white font-bold rounded-2xl text-sm transition-colors flex items-center justify-center gap-3 cursor-pointer mb-6"
                >
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                    />
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>

                {/* Divider */}
                <div className="relative flex items-center justify-center mb-6">
                  <div className="border-t border-white/15 flex-1" />
                  <span className="px-3 text-xs font-semibold tracking-wider text-slate-400 uppercase whitespace-nowrap">
                    Or with Email
                  </span>
                  <div className="border-t border-white/15 flex-1" />
                </div>

                {/* Feedback Alerts */}
                {error && (
                  <div role="alert" className="mb-4 p-3.5 bg-red-500/15 border border-red-400/30 rounded-xl text-xs text-red-200 flex items-start gap-2.5">
                    <AlertCircle size={16} className="shrink-0 mt-0.5 text-red-300" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                {successMessage && (
                  <div role="status" className="mb-4 p-3.5 bg-emerald/15 border border-emerald/30 rounded-xl text-xs text-emerald-bright flex items-start gap-2.5">
                    <CheckCircle2 size={16} className="shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{successMessage}</span>
                  </div>
                )}

                {/* Auth Form */}
                <form onSubmit={handleEmailSubmit} className="space-y-4">
                  {mode === 'signup' && (
                    <div>
                      <label htmlFor="auth-username" className="block text-xs font-semibold uppercase tracking-wider text-slate-200 mb-1.5">
                        Username
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-emerald">
                          <AtSign size={16} aria-hidden="true" />
                        </div>
                        <input
                          id="auth-username"
                          type="text"
                          required
                          autoComplete="username"
                          value={username}
                          onChange={handleUsernameChange}
                          placeholder="your_username"
                          maxLength={20}
                          aria-describedby="auth-username-hint"
                          className="w-full min-h-[44px] pl-10 pr-4 py-3 bg-navy-950 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-emerald font-mono text-base sm:text-sm"
                        />
                      </div>
                      <p id="auth-username-hint" className="mt-1.5 text-xs text-slate-400">
                        Letters, numbers, and underscores only (3–20 characters).
                      </p>
                      {usernameNotice && (
                        <p className="mt-1 text-xs text-amber-300" role="status">
                          {usernameNotice}
                        </p>
                      )}
                    </div>
                  )}

                  <div>
                    <label htmlFor="auth-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-200 mb-1.5">
                      Email Address
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Mail size={16} aria-hidden="true" />
                      </div>
                      <input
                        id="auth-email"
                        type="email"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="trader@domain.com"
                        className="w-full min-h-[44px] pl-10 pr-4 py-3 bg-navy-950 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-emerald text-base sm:text-sm"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <label htmlFor="auth-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-200">
                        Password
                      </label>
                      {mode === 'signin' && (
                        <button
                          type="button"
                          onClick={handleForgotPassword}
                          disabled={isResetting}
                          className="min-h-[36px] px-1 text-xs text-emerald-bright hover:underline cursor-pointer font-medium"
                        >
                          {isResetting ? 'Sending reset link...' : 'Forgot password?'}
                        </button>
                      )}
                    </div>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                        <Lock size={16} aria-hidden="true" />
                      </div>
                      <input
                        id="auth-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        minLength={6}
                        className="w-full min-h-[44px] pl-10 pr-12 py-3 bg-navy-950 border border-white/15 rounded-xl text-white placeholder-slate-400 focus:outline-none focus:border-emerald text-base sm:text-sm"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        className="absolute inset-y-0 right-0 min-w-[44px] min-h-[44px] flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                      >
                        {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full min-h-[44px] mt-2 py-3.5 px-4 bg-emerald hover:bg-emerald-bright disabled:opacity-50 text-navy-950 font-bold rounded-xl transition-colors flex items-center justify-center gap-2 cursor-pointer text-sm"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                        <span>Verifying...</span>
                      </>
                    ) : (
                      <>
                        <span>{mode === 'signup' ? 'Create Account' : 'Sign In'}</span>
                        <ArrowRight size={16} aria-hidden="true" />
                      </>
                    )}
                  </button>

                  <p className="text-xs text-slate-400 text-center leading-relaxed pt-1">
                    By continuing, you agree to the{' '}
                    <Link to="/terms" className="text-slate-200 hover:text-emerald-bright underline">
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link to="/privacy" className="text-slate-200 hover:text-emerald-bright underline">
                      Privacy Policy
                    </Link>
                    .
                  </p>
                </form>

                <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-center gap-2 text-xs text-slate-300">
                  <Shield size={14} className="text-emerald" aria-hidden="true" />
                  <span>Protected by Firebase Authentication</span>
                </div>
              </div>
            )}
          </>
        )}
      </MotionMain>

      <div className="mt-6 text-center relative z-10">
        <Link to="/" className="min-h-[44px] px-4 inline-flex items-center text-xs font-medium text-slate-300 hover:text-white transition-colors">
          &larr; Back to JTG Home
        </Link>
      </div>
    </div>
  );
};

export default AuthPage;
