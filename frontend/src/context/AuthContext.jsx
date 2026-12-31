import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import {
  supabase,
  isSupabaseConfigured,
  setAuthPersistence,
  clearAuthStorage,
} from '@backend/supabaseClient';
import { sanitizeEmail, isGmailAddress, GMAIL_ONLY_ERROR } from '../utils/sanitize';
import {
  applyCustomRoleMetadata,
  getRoleConfig,
  getDashboardPathForRole,
  hasPermission,
  isPrimaryAdminEmail,
  isValidRole,
  normalizeRole,
} from '../utils/rbac';

const AuthContext = createContext(null);
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 30_000;

function purgeCachedCredentials() {
  try {
    localStorage.removeItem('infratrack_recent_accounts');
  } catch {
    // Ignore storage errors
  }
}

const ROLE_TABLES = [
  { table: 'admin',            role: 'admin',    idCol: 'admin_id',  dept: 'Administration' },
  { table: 'project_manager',  role: 'pm',       idCol: 'pm_id',     dept: 'Project Management' },
  { table: 'civil_engineer',   role: 'civil',    idCol: 'ce_id',     dept: 'Civil Engineering' },
  { table: 'material_manager', role: 'material', idCol: 'mm_id',     dept: 'Material & Equipment' },
  { table: 'safety_manager',   role: 'safety',   idCol: 'sm_id',     dept: 'Safety Management' },
  { table: 'client',           role: 'client',   idCol: 'client_id', dept: 'Client' },
];

async function fetchProfileForAuthUser(authUser) {
  if (!supabase || !authUser) return null;
  const emailLower = sanitizeEmail(authUser.email || '');
  if (!isGmailAddress(emailLower)) {
    return { nonGmail: true, email: emailLower };
  }
  const fallbackName = authUser.user_metadata?.name || authUser.user_metadata?.full_name || emailLower.split('@')[0] || 'User';

  // Primary Admin bootstrap: verified auth email heetgohil12345@gmail.com always gets Admin Dashboard
  if (isPrimaryAdminEmail(emailLower)) {
    const adminCfg = getRoleConfig('admin');
    return {
      id: authUser.id,
      auth_uid: authUser.id,
      name: fallbackName,
      email: emailLower,
      role: 'admin',
      roleSource: 'primary_admin',
      isActive: true,
      avatar: (fallbackName[0] || 'H').toUpperCase(),
      phone: '',
      department: adminCfg.department,
      permissions: adminCfg.permissions,
    };
  }

  try {
    // 1. Primary source of truth: canonical public.profiles table linked to auth.users(id)
    let { data: profileRow, error: profileErr } = await supabase
      .from('profiles')
      .select('id, email, name, role, contact_no, department, avatar, is_active, status')
      .eq('id', authUser.id)
      .maybeSingle();

    if (!profileErr && !profileRow && emailLower) {
      const byEmail = await supabase
        .from('profiles')
        .select('id, email, name, role, contact_no, department, avatar, is_active')
        .eq('email', emailLower)
        .maybeSingle();
      profileRow = byEmail.data;
      profileErr = byEmail.error;
    }

    let resolvedProfile = null;
    if (!profileErr && profileRow) {
      const normalizedStatus = String(profileRow.status || 'active').toLowerCase();
      if (profileRow.is_active === false || normalizedStatus === 'inactive' || normalizedStatus === 'suspended') {
        return { deactivated: true, email: emailLower };
      }
      const role = normalizeRole(profileRow.role);
      const cfg = getRoleConfig(role);
      const displayName = profileRow.name || authUser.user_metadata?.name || authUser.user_metadata?.full_name || emailLower.split('@')[0] || 'User';
      resolvedProfile = {
        id: profileRow.id,
        auth_uid: authUser.id,
        name: displayName,
        email: profileRow.email || emailLower,
        role,
        roleSource: 'profiles',
        isActive: true,
        avatar: (profileRow.avatar || displayName[0] || 'U').toUpperCase(),
        phone: profileRow.contact_no || '',
        department: profileRow.department || cfg.department,
        permissions: cfg.permissions,
      };
      // If profile has a non-client staff role, return immediately
      if (role !== 'client') {
        return applyCustomRoleMetadata(resolvedProfile);
      }
    }

    // 2. Authoritative staff override: admin-managed staff_role_allowlist
    const { data: allowRow } = await supabase
      .from('staff_role_allowlist')
      .select('role')
      .eq('email', emailLower)
      .maybeSingle();

    if (allowRow?.role && isValidRole(allowRow.role)) {
      const cfg = getRoleConfig(allowRow.role);
      const displayName = resolvedProfile?.name || authUser.user_metadata?.name || authUser.user_metadata?.full_name || emailLower.split('@')[0] || 'User';
      return applyCustomRoleMetadata({
        id: resolvedProfile?.id || authUser.id,
        auth_uid: authUser.id,
        name: displayName,
        email: emailLower,
        role: allowRow.role,
        roleSource: 'allowlist',
        isActive: true,
        avatar: (displayName[0] || 'U').toUpperCase(),
        phone: resolvedProfile?.phone || '',
        department: cfg.department,
        permissions: cfg.permissions,
      });
    }

    // 3. Role-specific directory tables in strict priority order (admin first, client last)
    const results = await Promise.allSettled(
      ROLE_TABLES.map(async (cfg) => {
        const { data } = await supabase
          .from(cfg.table)
          .select('*')
          .eq('email', emailLower)
          .maybeSingle();
        return data ? { cfg, data } : null;
      })
    );

    for (const res of results) {
      if (res.status === 'fulfilled' && res.value) {
        const { cfg, data } = res.value;
        const roleCfg = getRoleConfig(cfg.role);
        return applyCustomRoleMetadata({
          id: data[cfg.idCol],
          auth_uid: authUser.id,
          name: data.name || resolvedProfile?.name,
          email: data.email,
          role: cfg.role,
          roleSource: 'role_table',
          isActive: true,
          avatar: ((data.name || resolvedProfile?.name || 'U')[0]).toUpperCase(),
          phone: data.contact_no || resolvedProfile?.phone || '',
          department: cfg.dept || roleCfg.department,
          qualification: data.qualification || '',
          address: data.address || '',
          permissions: roleCfg.permissions,
        });
      }
    }

    if (resolvedProfile) {
      return applyCustomRoleMetadata(resolvedProfile);
    }
  } catch {
    // Fall back safely to domain hint or least-privilege client
  }

  // Only Admin can grant elevated staff access. Unassigned users (including Google Sign-In)
  // always land directly on the Client Portal (/client).
  const roleCfg = getRoleConfig('client');
  return {
    id: authUser.id,
    auth_uid: authUser.id,
    name: fallbackName,
    email: emailLower,
    role: 'client',
    roleSource: 'default_client',
    isActive: true,
    avatar: (fallbackName[0] || 'U').toUpperCase(),
    phone: '',
    department: roleCfg.department,
    permissions: roleCfg.permissions,
  };
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured());
  const [passwordRecoveryMode, setPasswordRecoveryMode] = useState(false);
  const [toast, setToast] = useState(null);
  const attemptsRef = useRef({ count: 0, lockedUntil: 0 });

  const showToast = useCallback((msg, type = 'info') => {
    setToast({ msg, type, id: Date.now() });
    setTimeout(() => setToast(null), 3500);
  }, []);

  useEffect(() => {
    if (!supabase) return;

    let mounted = true;
    const safetyTimer = setTimeout(() => {
      if (mounted) setAuthReady(true);
    }, 3500);

    (async () => {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        if (!mounted) return;
        purgeCachedCredentials();
        if (session?.user) {
          const profile = await fetchProfileForAuthUser(session.user);
          if (profile?.nonGmail) {
            await supabase.auth.signOut();
            clearAuthStorage();
            if (mounted) {
              setUser(null);
              showToast(GMAIL_ONLY_ERROR, 'error');
            }
          } else if (profile?.deactivated) {
            await supabase.auth.signOut();
            clearAuthStorage();
            if (mounted) {
              setUser(null);
              showToast('Your account has been deactivated. Contact an administrator.', 'error');
            }
          } else if (mounted) {
            setUser(profile);
          }
        }
      } catch {
        if (mounted) setUser(null);
      } finally {
        clearTimeout(safetyTimer);
        if (mounted) setAuthReady(true);
      }
    })();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!mounted) return;
      if (event === 'PASSWORD_RECOVERY') {
        setPasswordRecoveryMode(true);
      }
      if (session?.user) {
        const profile = await fetchProfileForAuthUser(session.user);
        if (profile?.nonGmail) {
          await supabase.auth.signOut();
          clearAuthStorage();
          if (mounted) {
            setUser(null);
            showToast(GMAIL_ONLY_ERROR, 'error');
          }
        } else if (profile?.deactivated) {
          await supabase.auth.signOut();
          clearAuthStorage();
          if (mounted) {
            setUser(null);
            showToast('Your account has been deactivated. Contact an administrator.', 'error');
          }
        } else if (mounted) {
          setUser(profile);
        }
      } else {
        setUser(null);
        if (event === 'SIGNED_OUT') {
          setPasswordRecoveryMode(false);
          clearAuthStorage();
        }
      }
      if (mounted) setAuthReady(true);
    });

    return () => {
      mounted = false;
      clearTimeout(safetyTimer);
      subscription.unsubscribe();
    };
  }, [showToast]);

  const login = useCallback(async (email, password, remember = false) => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Cloud database not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
      };
    }

    const now = Date.now();
    if (attemptsRef.current.lockedUntil > now) {
      const waitSec = Math.ceil((attemptsRef.current.lockedUntil - now) / 1000);
      return { ok: false, error: `Too many failed attempts. Try again in ${waitSec}s.` };
    }

    const emailLower = sanitizeEmail(email);
    if (!emailLower || typeof password !== 'string' || !password) {
      return { ok: false, error: 'Please enter a valid @gmail.com email and password.' };
    }
    if (!isGmailAddress(emailLower)) {
      return { ok: false, error: GMAIL_ONLY_ERROR };
    }

    setAuthPersistence(Boolean(remember));

    const { data, error } = await supabase.auth.signInWithPassword({
      email: emailLower,
      password,
    });

    if (error || !data?.user) {
      attemptsRef.current.count += 1;
      if (attemptsRef.current.count >= MAX_ATTEMPTS) {
        attemptsRef.current.lockedUntil = now + LOCKOUT_MS;
        attemptsRef.current.count = 0;
        return { ok: false, error: 'Too many failed attempts. Login locked for 30s.' };
      }

      const rawMsg = error?.message || '';
      if (/email not confirmed/i.test(rawMsg)) {
        return {
          ok: false,
          error: 'Your Gmail account exists, but email confirmation is still pending. Check your Gmail inbox or ask Admin to confirm your login in Staff Management.',
        };
      }

      if (/invalid login credentials/i.test(rawMsg)) {
        try {
          const { data: hint, error: hintErr } = await supabase.rpc('get_auth_account_hint', { target_email: emailLower });
          if (!hintErr && hint) {
            if (hint === 'missing_auth_for_staff') {
              return {
                ok: false,
                error: 'This Gmail is in Staff Management, but its login credentials are not synced in Supabase Auth yet. Ask Admin to click "Activate Login" (Key icon) in Staff Management, or click "Sign in with Google".',
              };
            }
            if (hint === 'unconfirmed') {
              return {
                ok: false,
                error: 'Your Gmail account is registered, but email confirmation is pending. Check your Gmail inbox or ask Admin to confirm it in Staff Management.',
              };
            }
            if (hint === 'oauth_only') {
              return {
                ok: false,
                error: 'This Gmail account uses Google Sign-In and has no password yet. Click "Sign in with Google" below or "Forgot Password?" to set a password.',
              };
            }
            if (hint === 'not_registered') {
              return {
                ok: false,
                error: 'No account found for this Gmail in Supabase Auth. Use "Client Sign Up" or "Sign in with Google", or ask Admin to create your staff login.',
              };
            }
            if (hint === 'wrong_password') {
              return {
                ok: false,
                error: 'Incorrect password for this Gmail account. Double-check your password or click "Forgot Password?".',
              };
            }
          }
        } catch {
          // Fall through cleanly if get_auth_account_hint RPC is not installed yet
        }
        return {
          ok: false,
          error: 'Invalid login credentials. Check your password, use "Sign in with Google" / "Forgot Password?", or ask Admin to click "Activate Login" in Staff Management.',
        };
      }

      return { ok: false, error: rawMsg || 'Invalid email or password.' };
    }

    attemptsRef.current = { count: 0, lockedUntil: 0 };
    const profile = await fetchProfileForAuthUser(data.user);
    if (profile?.nonGmail) {
      await supabase.auth.signOut();
      clearAuthStorage();
      setUser(null);
      return { ok: false, error: GMAIL_ONLY_ERROR };
    }
    if (profile?.deactivated) {
      await supabase.auth.signOut();
      clearAuthStorage();
      setUser(null);
      return { ok: false, error: 'This account has been deactivated. Please contact an administrator.' };
    }
    purgeCachedCredentials();
    setUser(profile);
    return { ok: true, role: profile?.role, redirectTo: getDashboardPathForRole(profile?.role) };
  }, []);

  const registerClient = useCallback(async () => {
    return {
      ok: false,
      error: 'Public client sign-up is disabled. Please contact your Administrator to provision an account.',
    };
  }, []);

  // eslint-disable-next-line no-unused-vars
  const _disabledLegacyRegister = useCallback(async ({ name, email, password, phone, address }) => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Cloud database not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
      };
    }

    const cleanName = (name || '').trim();
    const emailLower = sanitizeEmail(email);
    const cleanPhone = (phone || '').replace(/\D/g, '').slice(0, 10);

    if (cleanName.length < 2 || cleanName.length > 100) {
      return { ok: false, error: 'Name must be between 2 and 100 characters.' };
    }
    if (!isGmailAddress(emailLower)) {
      return { ok: false, error: GMAIL_ONLY_ERROR };
    }
    if (typeof password !== 'string' || password.length < 6) {
      return { ok: false, error: 'Password must be at least 6 characters.' };
    }
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      return { ok: false, error: 'Phone number must be 10 digits and start with 6, 7, 8, or 9.' };
    }

    const { data, error } = await supabase.auth.signUp({
      email: emailLower,
      password,
      options: {
        data: { name: cleanName, role: 'client', phone: cleanPhone },
      },
    });

    if (error) {
      return { ok: false, error: error.message };
    }

    if (data?.session && data?.user) {
      if (address) {
        await supabase.from('client').update({ address: address.trim() }).eq('email', emailLower);
      }
      const profile = await fetchProfileForAuthUser(data.user);
      if (profile?.nonGmail) {
        await supabase.auth.signOut();
        clearAuthStorage();
        setUser(null);
        return { ok: false, error: GMAIL_ONLY_ERROR };
      }
      purgeCachedCredentials();
      setUser(profile);
      return { ok: true, signedIn: true, role: profile?.role, redirectTo: getDashboardPathForRole(profile?.role) };
    }

    return {
      ok: true,
      signedIn: false,
      message: 'Client account created! Please check your email to confirm, then sign in.',
    };
  }, []);

  const loginWithGoogleIdToken = useCallback(async (idToken, remember = false) => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Cloud database not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
      };
    }
    if (!idToken || typeof idToken !== 'string') {
      return { ok: false, error: 'Google did not return a valid credential token.' };
    }

    setAuthPersistence(Boolean(remember));

    const { data, error } = await supabase.auth.signInWithIdToken({
      provider: 'google',
      token: idToken,
    });

    if (error || !data?.user) {
      const msg = error?.message || 'Google token verification failed.';
      if (/unsupported provider|not enabled/i.test(msg)) {
        return {
          ok: false,
          error: 'Google provider is not enabled in Supabase. Enable it in Supabase Dashboard → Authentication → Providers → Google and add your Google Client ID.',
        };
      }
      return { ok: false, error: msg };
    }

    const profile = await fetchProfileForAuthUser(data.user);
    if (profile?.nonGmail) {
      await supabase.auth.signOut();
      clearAuthStorage();
      setUser(null);
      return { ok: false, error: GMAIL_ONLY_ERROR };
    }
    if (profile?.deactivated) {
      await supabase.auth.signOut();
      clearAuthStorage();
      setUser(null);
      return { ok: false, error: 'This account has been deactivated. Please contact an administrator.' };
    }
    purgeCachedCredentials();
    setUser(profile);
    return { ok: true, role: profile?.role, redirectTo: getDashboardPathForRole(profile?.role) };
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!supabase) return null;
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) {
      setUser(null);
      return null;
    }
    const profile = await fetchProfileForAuthUser(session.user);
    if (profile?.nonGmail || profile?.deactivated) {
      await supabase.auth.signOut();
      clearAuthStorage();
      setUser(null);
      return null;
    }
    setUser(profile);
    return profile;
  }, []);

  const requestPasswordReset = useCallback(async (email) => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Cloud database not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
      };
    }
    const emailLower = sanitizeEmail(email);
    if (!isGmailAddress(emailLower)) {
      return { ok: false, error: GMAIL_ONLY_ERROR };
    }
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(emailLower, {
        redirectTo: `${window.location.origin}/login`,
      });
      if (error) {
        const msg = error.message || 'Unable to send password reset email.';
        if (/email rate limit exceeded|over_email_send_rate_limit/i.test(msg)) {
          return {
            ok: false,
            rateLimited: true,
            retryAfterSec: 60,
            error: 'Supabase built-in email limit reached (free tier allows only a few reset emails per hour). Check Inbox/Spam for an earlier email, wait before retrying, or configure custom SMTP in Supabase Auth Settings.',
          };
        }
        if (/rate limit|too many|security purposes/i.test(msg)) {
          const matchSec = msg.match(/(\d+)\s*second/i);
          const waitSec = matchSec ? Number(matchSec[1]) : 60;
          return {
            ok: false,
            rateLimited: true,
            retryAfterSec: waitSec,
            error: `Too many reset requests. Please wait ${waitSec} seconds before trying again (and check your Spam/Junk folder for an email already sent).`,
          };
        }
        return { ok: false, error: msg };
      }
      return {
        ok: true,
        message: `Password reset email sent to ${emailLower}. Check your inbox (and spam folder) to open the secure link or enter the 6-digit recovery OTP below.`,
      };
    } catch {
      return { ok: false, error: 'Network error while sending reset email. Please check your connection and try again.' };
    }
  }, []);

  const verifyRecoveryOtpAndResetPassword = useCallback(async ({ email, otp, newPassword }) => {
    if (!supabase) {
      return {
        ok: false,
        error: 'Cloud database not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.',
      };
    }
    const emailLower = sanitizeEmail(email);
    const cleanOtp = (otp || '').replace(/\s+/g, '');
    if (!isGmailAddress(emailLower)) {
      return { ok: false, error: GMAIL_ONLY_ERROR };
    }
    if (!/^\d{6}$/.test(cleanOtp)) {
      return { ok: false, error: 'Please enter the 6-digit recovery OTP from your email.' };
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters.' };
    }

    const { data, error } = await supabase.auth.verifyOtp({
      email: emailLower,
      token: cleanOtp,
      type: 'recovery',
    });
    if (error || !data?.user) {
      return { ok: false, error: error?.message || 'Invalid or expired recovery OTP code.' };
    }

    const { error: pwError } = await supabase.auth.updateUser({ password: newPassword });
    if (pwError) {
      return { ok: false, error: pwError.message || 'OTP verified, but failed to update password.' };
    }

    const profile = await fetchProfileForAuthUser(data.user);
    if (profile?.nonGmail) {
      await supabase.auth.signOut();
      clearAuthStorage();
      setUser(null);
      return { ok: false, error: GMAIL_ONLY_ERROR };
    }
    if (profile?.deactivated) {
      await supabase.auth.signOut();
      clearAuthStorage();
      setUser(null);
      return { ok: false, error: 'This account has been deactivated. Please contact an administrator.' };
    }
    purgeCachedCredentials();
    setPasswordRecoveryMode(false);
    setUser(profile);
    return { ok: true, role: profile?.role, redirectTo: getDashboardPathForRole(profile?.role) };
  }, []);

  const updatePasswordAfterRecovery = useCallback(async (newPassword) => {
    if (!supabase) {
      return { ok: false, error: 'Cloud database not configured.' };
    }
    if (typeof newPassword !== 'string' || newPassword.length < 6) {
      return { ok: false, error: 'New password must be at least 6 characters.' };
    }
    const { data, error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) {
      return { ok: false, error: error.message || 'Failed to update password.' };
    }
    setPasswordRecoveryMode(false);
    if (data?.user) {
      const profile = await fetchProfileForAuthUser(data.user);
      purgeCachedCredentials();
      setUser(profile);
    }
    return { ok: true };
  }, []);

  const logout = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    clearAuthStorage();
    setPasswordRecoveryMode(false);
    setUser(null);
  }, []);

  const checkPermission = useCallback(
    (permission) => hasPermission(user?.role, permission),
    [user?.role]
  );

  return (
    <AuthContext.Provider value={{
      user,
      authReady,
      passwordRecoveryMode,
      login,
      loginWithGoogleIdToken,
      registerClient,
      requestPasswordReset,
      verifyRecoveryOtpAndResetPassword,
      updatePasswordAfterRecovery,
      refreshProfile,
      hasPermission: checkPermission,
      logout,
      showToast,
      toast,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
