import { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import {
  Building2, Mail, Lock, Eye, EyeOff, AlertTriangle,
  User, Phone, MapPin, CheckCircle2, KeyRound
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import {
  isGmailAddress,
  isValidIndianPhone,
  GMAIL_ONLY_ERROR,
  PHONE_FORMAT_ERROR,
  GMAIL_PATTERN,
  INDIAN_PHONE_PATTERN,
  getGmailHint,
  getIndianPhoneHint,
  normalizeIndianPhoneInput,
} from '../utils/sanitize';
import ValidationHint from '../components/common/ValidationHint';
import { AboutModal, ContactModal, LegalModal } from '../components/layout/LegalModals';

const EMPTY_RESET_FORM = {
  email: '',
  otp: '',
  newPassword: '',
  confirmPassword: '',
};

const EMPTY_SIGNUP_FORM = {
  name: '',
  email: '',
  phone: '',
  address: '',
  password: '',
  confirmPassword: '',
};

const NO_AUTOFILL_META = {
  'data-lpignore': 'true',
  'data-1p-ignore': 'true',
  'data-bwignore': 'true',
  'data-form-type': 'other',
};

export default function LoginPage({ initialMode = 'signin' }) {
  const { settings } = useSettings();
  const {
    login,
    loginWithGoogleIdToken,
    registerClient,
    requestPasswordReset,
    verifyRecoveryOtpAndResetPassword,
    updatePasswordAfterRecovery,
    showToast,
  } = useAuth();
  const googleClientId = import.meta.env.VITE_GOOGLE_CLIENT_ID?.trim() || '';
  const [mode, setMode] = useState(initialMode); // 'signin' | 'signup' | 'forgot' | 'recovery'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [modal, setModal] = useState(null);
  const [detectedRole, setDetectedRole] = useState('');
  const [resetSent, setResetSent] = useState(false);
  const [resetCooldown, setResetCooldown] = useState(0);
  const [fieldsUnlocked, setFieldsUnlocked] = useState(false);
  const [resetForm, setResetForm] = useState(EMPTY_RESET_FORM);
  const [signupForm, setSignupForm] = useState(EMPTY_SIGNUP_FORM);

  useEffect(() => {
    if (resetCooldown <= 0) return undefined;
    const id = setInterval(() => {
      setResetCooldown(prev => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [resetCooldown]);

  const signinFormRef = useRef(null);
  const forgotFormRef = useRef(null);
  const recoveryFormRef = useRef(null);
  const signupFormRef = useRef(null);

  const unlockField = useCallback((e) => {
    if (e?.currentTarget?.hasAttribute('readonly')) {
      e.currentTarget.removeAttribute('readonly');
    }
    setFieldsUnlocked(true);
  }, []);

  const resetDomForms = useCallback(() => {
    signinFormRef.current?.reset();
    forgotFormRef.current?.reset();
    recoveryFormRef.current?.reset();
    signupFormRef.current?.reset();
    try {
      localStorage.removeItem('infratrack_recent_accounts');
    } catch {
      // Ignore storage errors
    }
  }, []);

  // Purge cached account artifacts on mount and clear fields if restored from browser bfcache
  useEffect(() => {
    resetDomForms();

    const handlePageShow = (event) => {
      resetDomForms();
      if (event.persisted) {
        setEmail('');
        setPassword('');
        setRememberMe(false);
        setShowPass(false);
        setDetectedRole('');
        setFieldsUnlocked(false);
        setResetSent(false);
        setResetForm(EMPTY_RESET_FORM);
        setSignupForm(EMPTY_SIGNUP_FORM);
      }
    };

    window.addEventListener('pageshow', handlePageShow);
    window.addEventListener('beforeunload', resetDomForms);
    return () => {
      window.removeEventListener('pageshow', handlePageShow);
      window.removeEventListener('beforeunload', resetDomForms);
    };
  }, [resetDomForms]);

  const ROLE_LABEL_MAP = {
    admin: 'Administrator',
    pm: 'Project Manager',
    civil: 'Civil Engineer',
    material: 'Material & Equipment Manager',
    safety: 'Safety Manager',
    client: 'Client',
  };

  function detectRole(val) {
    const lower = val.trim().toLowerCase();
    if (lower === 'heetgohil12345@gmail.com') {
      setDetectedRole('admin');
      return;
    }
    setDetectedRole('');
  }

  function handleEmailChange(e) {
    setEmail(e.target.value);
    detectRole(e.target.value);
    setError('');
  }

  function redirectToAssignedPortal(redirectTo) {
    if (!redirectTo || typeof window === 'undefined') return;
    if (window.location.pathname !== redirectTo) {
      window.history.replaceState({}, '', redirectTo);
      window.dispatchEvent(new PopStateEvent('popstate'));
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!email || !password) { setError('Please enter your @gmail.com email and password.'); return; }
    if (!isGmailAddress(email)) { setError(GMAIL_ONLY_ERROR); return; }
    setLoading(true);
    setError('');
    setSuccessMsg('');
    const result = await login(email, password, rememberMe);
    setLoading(false);
    if (!result.ok) {
      setError(result.error);
    } else {
      setEmail('');
      setPassword('');
      setDetectedRole('');
      setFieldsUnlocked(false);
      resetDomForms();
      redirectToAssignedPortal(result.redirectTo);
    }
  }

  async function handleGoogleSuccess(credentialResponse) {
    const idToken = credentialResponse?.credential;
    if (!idToken) {
      setError('Google sign-in did not return a credential JWT.');
      return;
    }
    setGoogleLoading(true);
    setError('');
    setSuccessMsg('');
    const result = await loginWithGoogleIdToken(idToken, rememberMe);
    setGoogleLoading(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setEmail('');
    setPassword('');
    setDetectedRole('');
    setFieldsUnlocked(false);
    resetDomForms();
    redirectToAssignedPortal(result.redirectTo);
  }

  function handleGoogleError() {
    setGoogleLoading(false);
    setError('Google sign-in was cancelled or failed. Please try again.');
  }

  async function handleRequestReset(e) {
    e?.preventDefault?.();
    if (resetCooldown > 0) return;
    setError('');
    setSuccessMsg('');
    const targetEmail = resetForm.email.trim();
    if (!targetEmail) {
      setError('Please enter your registered @gmail.com address.');
      return;
    }
    if (!isGmailAddress(targetEmail)) {
      setError(GMAIL_ONLY_ERROR);
      return;
    }
    setLoading(true);
    const res = await requestPasswordReset(targetEmail);
    setLoading(false);
    if (!res.ok) {
      if (res.rateLimited) {
        setResetCooldown(res.retryAfterSec || 60);
      }
      setError(res.error);
      showToast?.(res.error, 'error');
      return;
    }
    setResetSent(true);
    setResetCooldown(60);
    setSuccessMsg(res.message);
    showToast?.('Password reset email sent!', 'success');
  }

  async function handleVerifyRecoveryReset(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (!/^\d{6}$/.test(resetForm.otp.trim())) {
      setError('Please enter the 6-digit recovery OTP from your email.');
      return;
    }
    if (resetForm.newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setError('New Password and Confirm Password must match.');
      return;
    }
    setLoading(true);
    const res = await verifyRecoveryOtpAndResetPassword(resetForm);
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setEmail('');
    setPassword('');
    setDetectedRole('');
    setResetSent(false);
    setFieldsUnlocked(false);
    setResetForm(EMPTY_RESET_FORM);
    resetDomForms();
    redirectToAssignedPortal(res.redirectTo);
  }

  async function handleSetRecoveredPassword(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    if (resetForm.newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (resetForm.newPassword !== resetForm.confirmPassword) {
      setError('New Password and Confirm Password must match.');
      return;
    }
    setLoading(true);
    const res = await updatePasswordAfterRecovery(resetForm.newPassword);
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setSuccessMsg('Password updated successfully!');
  }

  async function handleClientSignup(e) {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    const trimmedName = signupForm.name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setError('Full name must be between 2 and 100 characters.');
      return;
    }
    if (!signupForm.email.trim()) {
      setError('Gmail address is required.');
      return;
    }
    if (!isGmailAddress(signupForm.email)) {
      setError(GMAIL_ONLY_ERROR);
      return;
    }
    if (!isValidIndianPhone(signupForm.phone)) {
      setError(PHONE_FORMAT_ERROR);
      return;
    }
    if (signupForm.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (signupForm.password !== signupForm.confirmPassword) {
      setError('Password and Confirm Password must match.');
      return;
    }

    setLoading(true);
    const result = await registerClient(signupForm);
    setLoading(false);

    if (!result.ok) {
      setError(result.error);
      return;
    }

    if (result.signedIn) {
      setEmail('');
      setPassword('');
      setDetectedRole('');
      setFieldsUnlocked(false);
      setSignupForm(EMPTY_SIGNUP_FORM);
      resetDomForms();
      redirectToAssignedPortal(result.redirectTo);
    } else {
      setSuccessMsg(result.message || 'Client account created! You can now sign in.');
      setEmail('');
      setPassword('');
      setDetectedRole('');
      setFieldsUnlocked(false);
      setSignupForm(EMPTY_SIGNUP_FORM);
      resetDomForms();
      setMode('signin');
    }
  }

  return (
    <div className="login-page">
      {/* ===== NAVBAR ===== */}
      <nav className="login-navbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="navbar-logo" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
            {settings?.logoUrl ? (
              <img src={settings.logoUrl} alt={settings.brandName || 'INFRATRACK'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <Building2 size={18} color="#fff" />
            )}
          </div>
          <div>
            <div className="navbar-title">
              {(settings?.brandName || 'INFRATRACK') === 'INFRATRACK' ? (
                <>INFRA<span>TRACK</span></>
              ) : (
                settings.brandName
              )}
            </div>
            <div className="navbar-subtitle">{settings?.brandSubtitle || 'Construction Site Management'}</div>
          </div>
        </div>
        <div className="login-nav-links" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <button className="navbar-link login-nav-about" onClick={() => setModal('about')}>About</button>
          <button className="navbar-link login-nav-extra" onClick={() => setModal('contact')}>Contact</button>
          <button className="navbar-link login-nav-extra" onClick={() => setModal('privacy')}>Privacy Policy</button>
          <button className="navbar-link login-nav-extra" onClick={() => setModal('terms')}>Terms</button>
        </div>
      </nav>

      {/* ===== CENTERED MINIMAL LOGIN / CLIENT SIGN UP ===== */}
      <div className="login-body">
        <div className="login-minimal-wrap">
          <div className="login-minimal-avatar">
            <User size={32} strokeWidth={1.6} color="#FDA481" />
          </div>

          <h1 className="login-minimal-heading">
            {mode === 'signin'
              ? 'User Login'
              : mode === 'forgot'
              ? 'Reset Password'
              : mode === 'recovery'
              ? 'Set New Password'
              : 'Client Sign Up'}
          </h1>

          {/* Mode Notice: Admin-Only Account Provisioning */}
          {(mode === 'signin' || mode === 'signup') && (
            <div
              style={{
                padding: '9px 12px',
                borderRadius: 10,
                marginBottom: 14,
                fontSize: '0.76rem',
                textAlign: 'center',
                background: 'rgba(59,130,246,0.12)',
                border: '1px solid rgba(96,165,250,0.32)',
                color: '#cbd5e1',
              }}
            >
              Strict RBAC Active · Accounts are provisioned by Administration only.
            </div>
          )}

          {successMsg && (
            <div className="login-alert-success" role="status">
              <CheckCircle2 size={15} />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === 'signin' ? (
            <>
              <form ref={signinFormRef} onSubmit={handleSubmit} className="login-minimal-form" autoComplete="off">
                <div className="login-underline-group">
                  <Mail size={16} className="login-underline-icon" />
                  <input
                    type="email"
                    name="it-signin-identifier"
                    className="login-underline-input"
                    placeholder="Gmail Address (@gmail.com)"
                    pattern={GMAIL_PATTERN}
                    title={GMAIL_ONLY_ERROR}
                    value={email}
                    onChange={handleEmailChange}
                    onFocus={unlockField}
                    onPointerDown={unlockField}
                    readOnly={!fieldsUnlocked}
                    autoComplete="off"
                    required
                    {...NO_AUTOFILL_META}
                  />
                </div>
                <ValidationHint message={getGmailHint(email)} />

                {detectedRole && (
                  <div className="login-role-pill">
                    Role: <strong>{ROLE_LABEL_MAP[detectedRole]}</strong>
                  </div>
                )}

                <div className="login-underline-group">
                  <Lock size={16} className="login-underline-icon" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    name="it-signin-secret"
                    className="login-underline-input"
                    placeholder="Password"
                    value={password}
                    onChange={e => { setPassword(e.target.value); setError(''); }}
                    onFocus={unlockField}
                    onPointerDown={unlockField}
                    readOnly={!fieldsUnlocked}
                    autoComplete="new-password"
                    style={{ paddingRight: 32 }}
                    required
                    {...NO_AUTOFILL_META}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    className="login-eye-btn"
                  >
                    {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>

                <div className="login-meta-row">
                  <label className="login-remember">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={e => setRememberMe(e.target.checked)}
                    />
                    <span>Remember me</span>
                  </label>
                  <button
                    type="button"
                    className="login-forgot-btn"
                    onClick={() => {
                      setMode('forgot');
                      setPassword('');
                      setResetSent(false);
                      setResetForm({ email: '', otp: '', newPassword: '', confirmPassword: '' });
                      setError('');
                      setSuccessMsg('');
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>

                {error && (
                  <div className="login-alert-error">
                    <AlertTriangle size={15} />
                    <span>{error}</span>
                  </div>
                )}

                <button type="submit" className="login-minimal-submit" disabled={loading || googleLoading}>
                  {loading ? 'SIGNING IN...' : 'LOGIN'}
                </button>
              </form>

              <div className="login-divider">
                <span>or</span>
              </div>

              <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                {googleClientId ? (
                  googleLoading ? (
                    <div style={{ fontSize: '0.84rem', color: 'var(--text-on-dark-muted)', padding: '10px 0' }}>
                      Verifying Google sign-in...
                    </div>
                  ) : (
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={handleGoogleError}
                      auto_select={false}
                      text="signin_with"
                      shape="rectangular"
                      theme="outline"
                      size="large"
                    />
                  )
                ) : (
                  <div className="login-alert-error" role="status" style={{ width: '100%' }}>
                    <AlertTriangle size={15} />
                    <span>Add <code>VITE_GOOGLE_CLIENT_ID</code> to <code>.env</code> to enable Sign in with Google.</span>
                  </div>
                )}
                <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', textAlign: 'center', lineHeight: 1.4 }}>
                  Only verified @gmail.com accounts are allowed. Users are routed straight to their assigned portal on login.
                </div>
              </div>

            </>
          ) : mode === 'forgot' ? (
            <form ref={forgotFormRef} onSubmit={resetSent ? handleVerifyRecoveryReset : handleRequestReset} className="login-minimal-form" autoComplete="off">
              <div className="login-underline-group">
                <Mail size={16} className="login-underline-icon" />
                <input
                  type="email"
                  name="it-reset-identifier"
                  className="login-underline-input"
                  placeholder="Registered Gmail (@gmail.com) *"
                  pattern={GMAIL_PATTERN}
                  title={GMAIL_ONLY_ERROR}
                  value={resetForm.email}
                  onChange={e => { setResetForm(f => ({ ...f, email: e.target.value })); setError(''); }}
                  onFocus={unlockField}
                  onPointerDown={unlockField}
                  readOnly={!fieldsUnlocked}
                  autoComplete="off"
                  disabled={resetSent}
                  required
                  {...NO_AUTOFILL_META}
                />
              </div>
              <ValidationHint message={getGmailHint(resetForm.email)} />

              {resetSent && (
                <>
                  <div className="login-underline-group">
                    <KeyRound size={16} className="login-underline-icon" />
                    <input
                      type="text"
                      name="it-reset-otp"
                      inputMode="numeric"
                      maxLength={6}
                      className="login-underline-input"
                      placeholder="6-digit Recovery OTP (if sent) *"
                      value={resetForm.otp}
                      onChange={e => { setResetForm(f => ({ ...f, otp: e.target.value.replace(/\D/g, '').slice(0, 6) })); setError(''); }}
                      onFocus={unlockField}
                      onPointerDown={unlockField}
                      readOnly={!fieldsUnlocked}
                      autoComplete="one-time-code"
                      required
                      {...NO_AUTOFILL_META}
                    />
                  </div>
                  <div className="login-underline-group">
                    <Lock size={16} className="login-underline-icon" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      name="it-reset-secret"
                      className="login-underline-input"
                      placeholder="New Password * (min 6 chars)"
                      minLength={6}
                      value={resetForm.newPassword}
                      onChange={e => { setResetForm(f => ({ ...f, newPassword: e.target.value })); setError(''); }}
                      onFocus={unlockField}
                      onPointerDown={unlockField}
                      readOnly={!fieldsUnlocked}
                      autoComplete="new-password"
                      style={{ paddingRight: 32 }}
                      required
                      {...NO_AUTOFILL_META}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass(p => !p)}
                      aria-label={showPass ? 'Hide password' : 'Show password'}
                      className="login-eye-btn"
                    >
                      {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  <div className="login-underline-group">
                    <Lock size={16} className="login-underline-icon" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      name="it-reset-secret-confirm"
                      className="login-underline-input"
                      placeholder="Confirm New Password *"
                      minLength={6}
                      value={resetForm.confirmPassword}
                      onChange={e => { setResetForm(f => ({ ...f, confirmPassword: e.target.value })); setError(''); }}
                      onFocus={unlockField}
                      onPointerDown={unlockField}
                      readOnly={!fieldsUnlocked}
                      autoComplete="new-password"
                      required
                      {...NO_AUTOFILL_META}
                    />
                  </div>
                </>
              )}

              {error && (
                <div className="login-alert-error" role="alert">
                  <AlertTriangle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                className="login-minimal-submit"
                disabled={loading || (!resetSent && resetCooldown > 0)}
              >
                {loading
                  ? (resetSent ? 'RESETTING PASSWORD...' : 'SENDING RESET EMAIL...')
                  : resetSent
                    ? 'VERIFY OTP & RESET PASSWORD'
                    : resetCooldown > 0
                      ? `WAIT ${resetCooldown}S BEFORE RETRYING`
                      : 'SEND RESET LINK / OTP'}
              </button>

              {!resetSent && (
                <div style={{ textAlign: 'center', marginTop: 6 }}>
                  <button
                    type="button"
                    className="login-forgot-btn"
                    onClick={() => { setResetSent(true); setError(''); }}
                  >
                    Already received an OTP code? Enter it here
                  </button>
                </div>
              )}

              {resetSent && (
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 4 }}>
                  <button
                    type="button"
                    className="login-forgot-btn"
                    disabled={loading || resetCooldown > 0}
                    onClick={handleRequestReset}
                  >
                    {resetCooldown > 0 ? `Resend in ${resetCooldown}s` : 'Resend Reset Email'}
                  </button>
                  <button
                    type="button"
                    className="login-forgot-btn"
                    onClick={() => { setResetSent(false); setResetForm(f => ({ ...f, otp: '' })); setError(''); setSuccessMsg(''); }}
                  >
                    Change Email
                  </button>
                </div>
              )}

              <button
                type="button"
                className="login-forgot-btn"
                style={{ alignSelf: 'center', marginTop: 4 }}
                onClick={() => {
                  setMode('signin');
                  setResetSent(false);
                  setResetForm({ email: '', otp: '', newPassword: '', confirmPassword: '' });
                  setError('');
                  setSuccessMsg('');
                }}
              >
                Back to Sign In
              </button>
            </form>
          ) : mode === 'recovery' ? (
            <form ref={recoveryFormRef} onSubmit={handleSetRecoveredPassword} className="login-minimal-form" autoComplete="off">
              <div className="login-underline-group">
                <Lock size={16} className="login-underline-icon" />
                <input
                  type={showPass ? 'text' : 'password'}
                  name="it-recovery-secret"
                  className="login-underline-input"
                  placeholder="New Password * (min 6 chars)"
                  minLength={6}
                  value={resetForm.newPassword}
                  onChange={e => { setResetForm(f => ({ ...f, newPassword: e.target.value })); setError(''); }}
                  onFocus={unlockField}
                  onPointerDown={unlockField}
                  readOnly={!fieldsUnlocked}
                  autoComplete="new-password"
                  style={{ paddingRight: 32 }}
                  required
                  {...NO_AUTOFILL_META}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="login-eye-btn"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              <div className="login-underline-group">
                <Lock size={16} className="login-underline-icon" />
                <input
                  type={showPass ? 'text' : 'password'}
                  name="it-recovery-secret-confirm"
                  className="login-underline-input"
                  placeholder="Confirm New Password *"
                  minLength={6}
                  value={resetForm.confirmPassword}
                  onChange={e => { setResetForm(f => ({ ...f, confirmPassword: e.target.value })); setError(''); }}
                  onFocus={unlockField}
                  onPointerDown={unlockField}
                  readOnly={!fieldsUnlocked}
                  autoComplete="new-password"
                  required
                  {...NO_AUTOFILL_META}
                />
              </div>

              {error && (
                <div className="login-alert-error" role="alert">
                  <AlertTriangle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="login-minimal-submit" disabled={loading}>
                {loading ? 'UPDATING PASSWORD...' : 'SET NEW PASSWORD'}
              </button>
            </form>
          ) : (
            <form ref={signupFormRef} onSubmit={handleClientSignup} className="login-minimal-form" autoComplete="off">
              <div className="login-underline-group">
                <User size={16} className="login-underline-icon" />
                <input
                  type="text"
                  name="it-signup-name"
                  className="login-underline-input"
                  placeholder="Full Name * (2–100 chars)"
                  minLength={2}
                  maxLength={100}
                  value={signupForm.name}
                  onChange={e => {
                    const nameVal = e.target.value;
                    const slug = nameVal.trim().toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, '.');
                    setSignupForm(f => ({
                      ...f,
                      name: nameVal,
                      email: slug ? `${slug}@gmail.com` : f.email,
                    }));
                    setError('');
                  }}
                  onFocus={unlockField}
                  onPointerDown={unlockField}
                  readOnly={!fieldsUnlocked}
                  autoComplete="off"
                  required
                  {...NO_AUTOFILL_META}
                />
              </div>

              <div className="login-underline-group">
                <Mail size={16} className="login-underline-icon" />
                <input
                  type="email"
                  name="it-signup-identifier"
                  className="login-underline-input"
                  placeholder="Client Gmail (@gmail.com) *"
                  pattern={GMAIL_PATTERN}
                  title={GMAIL_ONLY_ERROR}
                  value={signupForm.email}
                  onChange={e => { setSignupForm(f => ({ ...f, email: e.target.value })); setError(''); }}
                  onFocus={unlockField}
                  onPointerDown={unlockField}
                  readOnly={!fieldsUnlocked}
                  autoComplete="off"
                  required
                  {...NO_AUTOFILL_META}
                />
              </div>
              <ValidationHint message={getGmailHint(signupForm.email)} />

              <div className="login-underline-group">
                <Phone size={16} className="login-underline-icon" />
                <input
                  type="tel"
                  name="it-signup-phone"
                  inputMode="numeric"
                  className="login-underline-input"
                  placeholder="Phone * (10 digits, starts 6–9)"
                  pattern={INDIAN_PHONE_PATTERN}
                  title={PHONE_FORMAT_ERROR}
                  maxLength={10}
                  value={signupForm.phone}
                  onChange={e => { setSignupForm(f => ({ ...f, phone: normalizeIndianPhoneInput(e.target.value) })); setError(''); }}
                  onFocus={unlockField}
                  onPointerDown={unlockField}
                  readOnly={!fieldsUnlocked}
                  autoComplete="off"
                  required
                  {...NO_AUTOFILL_META}
                />
              </div>
              <ValidationHint message={getIndianPhoneHint(signupForm.phone)} />

              <div className="login-underline-group">
                <MapPin size={16} className="login-underline-icon" />
                <input
                  type="text"
                  name="it-signup-address"
                  className="login-underline-input"
                  placeholder="Address (optional)"
                  value={signupForm.address}
                  onChange={e => setSignupForm(f => ({ ...f, address: e.target.value }))}
                  onFocus={unlockField}
                  onPointerDown={unlockField}
                  readOnly={!fieldsUnlocked}
                  autoComplete="off"
                  {...NO_AUTOFILL_META}
                />
              </div>

              <div className="login-underline-group">
                <Lock size={16} className="login-underline-icon" />
                <input
                  type={showPass ? 'text' : 'password'}
                  name="it-signup-secret"
                  className="login-underline-input"
                  placeholder="Password * (min 6 chars)"
                  minLength={6}
                  value={signupForm.password}
                  onChange={e => { setSignupForm(f => ({ ...f, password: e.target.value })); setError(''); }}
                  onFocus={unlockField}
                  onPointerDown={unlockField}
                  readOnly={!fieldsUnlocked}
                  autoComplete="new-password"
                  style={{ paddingRight: 32 }}
                  required
                  {...NO_AUTOFILL_META}
                />
                <button
                  type="button"
                  onClick={() => setShowPass(p => !p)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="login-eye-btn"
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>

              <div className="login-underline-group">
                <Lock size={16} className="login-underline-icon" />
                <input
                  type={showPass ? 'text' : 'password'}
                  name="it-signup-secret-confirm"
                  className="login-underline-input"
                  placeholder="Confirm Password *"
                  minLength={6}
                  value={signupForm.confirmPassword}
                  onChange={e => { setSignupForm(f => ({ ...f, confirmPassword: e.target.value })); setError(''); }}
                  onFocus={unlockField}
                  onPointerDown={unlockField}
                  readOnly={!fieldsUnlocked}
                  autoComplete="new-password"
                  required
                  {...NO_AUTOFILL_META}
                />
              </div>
              <ValidationHint
                message={
                  signupForm.confirmPassword && signupForm.password !== signupForm.confirmPassword
                    ? 'Password and Confirm Password do not match.'
                    : ''
                }
              />

              {error && (
                <div className="login-alert-error">
                  <AlertTriangle size={15} />
                  <span>{error}</span>
                </div>
              )}

              <button type="submit" className="login-minimal-submit" disabled={loading}>
                {loading ? 'CREATING ACCOUNT...' : 'SIGN UP'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Footer with Privacy Policy & Terms */}
      <footer className="login-footer">
        <span>INFRATRACK CSMS</span>
        <div style={{ display: 'flex', gap: 14 }}>
          <button onClick={() => setModal('privacy')}>Privacy Policy</button>
          <button onClick={() => setModal('terms')}>Terms</button>
          <button onClick={() => setModal('contact')}>Contact</button>
        </div>
      </footer>

      {modal === 'about' && <AboutModal onClose={() => setModal(null)} />}
      {modal === 'contact' && <ContactModal onClose={() => setModal(null)} />}
      {(modal === 'privacy' || modal === 'terms') && (
        <LegalModal initialTab={modal} onClose={() => setModal(null)} />
      )}
    </div>
  );
}
