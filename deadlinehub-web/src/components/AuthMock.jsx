import { useState } from 'react';
import {
  Mail,
  LockKeyhole,
  User,
  Eye,
  EyeOff,
  ArrowRight,
} from 'lucide-react';
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  sendPasswordResetEmail,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence,
  signInWithPopup,
  GoogleAuthProvider,
} from 'firebase/auth';
import Logo from './Logo';
import ThemeSelector from './ThemeSelector';
import LegalModal from './LegalModal';
import './AuthMock.css';

const AUTH_ERRORS = {
  'auth/invalid-credential': 'Incorrect email or password.',
  'auth/invalid-login-credentials': 'Incorrect email or password.',
  'auth/wrong-password': 'Incorrect email or password.',
  'auth/user-not-found': 'Incorrect email or password.',
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/weak-password': 'Password is too weak. Use at least 8 characters.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/too-many-requests': 'Too many attempts. Please try again later.',
  'auth/network-request-failed': 'Network error. Check your connection.',
  'auth/unauthorized-domain': 'This domain is not authorized in Firebase.',
};

function GoogleMark() {
  return (
    <svg
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      viewBox="0 0 24 24"
    >
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export default function AuthMock() {
  const [isSignup, setIsSignup] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [legalModal, setLegalModal] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  const showAuthError = (err) => {
    // Closing the Google popup is not an error worth showing.
    if (
      err.code === 'auth/popup-closed-by-user' ||
      err.code === 'auth/cancelled-popup-request'
    ) {
      return;
    }
    setError(AUTH_ERRORS[err.code] || 'Something went wrong. Please try again.');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setInfo('');

    if (!email.trim() || !password.trim()) {
      setError('Please fill in all required fields.');
      return;
    }

    if (isSignup && !name.trim()) {
      setError('Please enter your username.');
      return;
    }

    if (isSignup && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (isSignup && password.length < 8) {
      setError('Password must contain at least 8 characters.');
      return;
    }

    setLoading(true);
    try {
      const auth = getAuth();
      await setPersistence(
        auth,
        rememberMe ? browserLocalPersistence : browserSessionPersistence
      );

      if (isSignup) {
        const cred = await createUserWithEmailAndPassword(
          auth,
          email.trim(),
          password
        );
        await updateProfile(cred.user, { displayName: name.trim() });
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
      // Nothing else to do: App.jsx will notice the login and swap screens.
    } catch (err) {
      showAuthError(err);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    setError('');
    setInfo('');

    if (!email.trim()) {
      setError('Enter your email above first, then click "Forgot password?".');
      return;
    }

    try {
      await sendPasswordResetEmail(getAuth(), email.trim());
      setInfo('If an account exists for that email, a reset link is on its way.');
    } catch (err) {
      showAuthError(err);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    try {
      const auth = getAuth();
      await setPersistence(auth, browserLocalPersistence);
      await signInWithPopup(auth, new GoogleAuthProvider());
    } catch (err) {
      showAuthError(err);
    } finally {
      setLoading(false);
    }
  };

  const switchMode = () => {
    setIsSignup(!isSignup);
    setError('');
    setInfo('');
    setPassword('');
    setConfirmPassword('');
  };

  const selectMode = (signupTarget) => {
    if (signupTarget !== isSignup) {
      switchMode();
    }
  };

  return (
    <div className="auth-screen dh-page-gradient flex min-h-[100svh] flex-col bg-canvas text-ink-primary">
      <header className="auth-screen__header flex items-center justify-between border-b border-line-strong px-5 py-3 sm:px-8">
        <Logo size="md" />
        <ThemeSelector compact />
      </header>

      <main className="auth-screen__main mx-auto grid w-full max-w-[1440px] flex-1 grid-cols-1 md:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:grid-cols-2">
        <section className="auth-screen__hero flex flex-col justify-center border-b border-line-subtle bg-rail px-6 py-6 sm:px-10 md:border-b-0 md:px-6 lg:px-10 xl:px-16">
          <h1 className="auth-screen__hero-title dh-display max-w-[12ch] text-[2.25rem] sm:text-[2.75rem] md:text-[2.5rem] lg:text-[3.5rem] xl:text-[4.25rem]">
            Keep the semester <span className="text-accent-text">in view.</span>
          </h1>
          <p className="mt-3 max-w-[44ch] text-base leading-relaxed text-ink-secondary">
            {isSignup
              ? 'Organize coursework, clubs, and study sessions in one calm workspace.'
              : 'Sign in to stay ahead of your deadlines and study sessions.'}
          </p>
        </section>

        <section
          aria-labelledby="auth-heading"
          className="auth-screen__form-panel flex items-center px-5 py-6 sm:px-8 md:px-5 lg:border-l lg:border-line-strong lg:px-8 xl:px-12"
        >
          <div className="auth-screen__form-shell mx-auto w-full max-w-[440px]">
            <div
              role="group"
              aria-label="Authentication mode"
              className="auth-screen__mode mb-3 flex border-b border-line-strong"
            >
              <button
                type="button"
                onClick={() => selectMode(false)}
                aria-pressed={!isSignup}
                className={`min-h-11 flex-1 border-b-2 px-3 text-left text-sm font-semibold transition-colors ${
                  !isSignup
                    ? 'border-accent text-ink-primary'
                    : 'border-transparent text-ink-secondary hover:text-ink-primary'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => selectMode(true)}
                aria-pressed={isSignup}
                className={`min-h-11 flex-1 border-b-2 px-3 text-left text-sm font-semibold transition-colors ${
                  isSignup
                    ? 'border-accent text-ink-primary'
                    : 'border-transparent text-ink-secondary hover:text-ink-primary'
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="auth-screen__heading mb-3">
              <h2 id="auth-heading" className="dh-display text-[2rem] leading-tight sm:text-[2.25rem]">
                {isSignup ? 'Create your account' : 'Welcome back'}
              </h2>
            </div>

            <form onSubmit={handleSubmit} className="auth-screen__fields">
              {isSignup && (
                <div>
                  <label
                    htmlFor="auth-username"
                    className="dh-field-label mb-1 text-xs uppercase tracking-[0.08em]"
                  >
                    Username
                  </label>
                  <div className="flex min-h-11 items-center gap-3 border-b border-line-strong px-1 transition-colors focus-within:border-accent-text">
                    <User
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-ink-muted"
                    />
                    <input
                      id="auth-username"
                      type="text"
                      autoComplete="username"
                      placeholder="cosmic_otter67"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full bg-transparent py-2 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none"
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="dh-field-label mb-1 text-xs uppercase tracking-[0.08em]"
                >
                  Email address
                </label>
                <div className="flex min-h-11 items-center gap-3 border-b border-line-strong px-1 transition-colors focus-within:border-accent-text">
                  <Mail
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-ink-muted"
                  />
                  <input
                    id="auth-email"
                    type="email"
                    autoComplete="email"
                    placeholder="cosmicotter@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full bg-transparent py-2 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="dh-field-label mb-1 text-xs uppercase tracking-[0.08em]"
                >
                  Password
                </label>
                <div className="flex min-h-11 items-center gap-2 border-b border-line-strong pl-1 pr-0.5 transition-colors focus-within:border-accent-text">
                  <LockKeyhole
                    aria-hidden="true"
                    className="h-4 w-4 shrink-0 text-ink-muted"
                  />
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={isSignup ? 'new-password' : 'current-password'}
                    placeholder={isSignup ? 'Create a password' : 'Enter your password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full bg-transparent py-2 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label="Toggle password visibility"
                    aria-pressed={showPassword}
                    className="dh-icon-button h-11 min-w-11 w-11"
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {isSignup && (
                  <p className="mt-1 text-xs text-ink-secondary">
                    Use at least 8 characters.
                  </p>
                )}
              </div>

              {isSignup && (
                <div>
                  <label
                    htmlFor="auth-confirm-password"
                    className="dh-field-label mb-1 text-xs uppercase tracking-[0.08em]"
                  >
                    Confirm password
                  </label>
                  <div className="flex min-h-11 items-center gap-2 border-b border-line-strong pl-1 pr-0.5 transition-colors focus-within:border-accent-text">
                    <LockKeyhole
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-ink-muted"
                    />
                    <input
                      id="auth-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full bg-transparent py-2 text-base text-ink-primary placeholder:text-ink-muted focus:outline-none"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      aria-label="Toggle confirm password visibility"
                      aria-pressed={showConfirmPassword}
                      className="dh-icon-button h-11 min-w-11 w-11"
                    >
                      {showConfirmPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                </div>
              )}

              {!isSignup && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-secondary">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Remember me
                  </label>
                  <button
                    type="button"
                    onClick={handleForgotPassword}
                    className="min-h-11 px-1 text-sm font-semibold text-accent-text underline-offset-4 transition-colors hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {isSignup && (
                <div className="flex items-start gap-2.5 pt-1 text-xs leading-relaxed text-ink-secondary">
                  <input
                    id="auth-terms"
                    type="checkbox"
                    required
                    className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[var(--accent)]"
                  />
                  <label htmlFor="auth-terms" className="cursor-pointer">
                    I agree to the{' '}
                    <a
                      href="#terms"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setLegalModal('terms');
                      }}
                      className="font-medium text-blue-500 underline underline-offset-2 hover:text-blue-400"
                    >
                      Terms of Service
                    </a>{' '}
                    and{' '}
                    <a
                      href="#privacy"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setLegalModal('privacy');
                      }}
                      className="font-medium text-blue-500 underline underline-offset-2 hover:text-blue-400"
                    >
                      Privacy Policy
                    </a>
                    .
                  </label>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="border border-status-danger px-3.5 py-2.5 text-sm text-status-danger"
                >
                  {error}
                </p>
              )}

              {info && (
                <p
                  role="status"
                  className="border border-status-success px-3.5 py-2.5 text-sm text-status-success"
                >
                  {info}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="dh-button dh-button--primary w-full"
              >
                {loading
                  ? 'Please wait...'
                  : isSignup
                    ? 'Create Account'
                    : 'Log In'}
                {!loading && <ArrowRight aria-hidden="true" size={16} />}
              </button>
            </form>

            <div className="my-3 flex items-center gap-3">
              <div className="h-px flex-1 bg-line-subtle" />
              <span className="text-xs font-medium text-ink-muted">or</span>
              <div className="h-px flex-1 bg-line-subtle" />
            </div>

            <button
              type="button"
              onClick={handleGoogle}
              disabled={loading}
              className="dh-button dh-button--secondary w-full"
            >
              <GoogleMark />
              Continue with Google
            </button>

            <p className="mt-3 text-sm text-ink-secondary">
              {isSignup ? 'Already have an account?' : 'New to DeadlineHub?'}
              <button
                type="button"
                onClick={switchMode}
                className="ml-1.5 inline-flex min-h-11 items-center px-1 font-semibold text-accent-text underline-offset-4 hover:underline"
              >
                {isSignup ? 'Log in' : 'Sign up'}
              </button>
            </p>
          </div>
        </section>
      </main>

      <footer className="auth-screen__footer border-t border-line-subtle px-5 py-2 text-center text-xs text-ink-muted sm:px-8">
        <span>© 2026 DeadlineHub. Built for focused student semesters.</span>
      </footer>

      <LegalModal type={legalModal} onClose={() => setLegalModal(null)} />
    </div>
  );
}