import { ShieldAlert, ArrowRight, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  getDashboardPathForRole,
  getRoleConfig,
  hasPermission,
  isValidRole,
} from '../../utils/rbac';

/**
 * Displays a clear, accessible authorization error with a safe redirect back
 * to the authenticated user's own dashboard.
 */
export function AccessDenied({
  requiredRoles = [],
  attemptedPath = '',
  onGoHome,
  reason = '',
}) {
  const { user, logout } = useAuth();
  const userCfg = user?.role && isValidRole(user.role) ? getRoleConfig(user.role) : null;
  const requiredLabels = requiredRoles
    .filter(isValidRole)
    .map(r => getRoleConfig(r).label)
    .join(', ');

  return (
    <div style={{
      minHeight: '60vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 24,
    }}>
      <div className="card" style={{ maxWidth: 460, width: '100%', textAlign: 'center', padding: '32px 28px' }}>
        <div style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          margin: '0 auto 16px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'rgba(180, 24, 45, 0.16)',
          border: '1px solid rgba(253, 164, 129, 0.3)',
          color: 'var(--col-red-light)',
        }}>
          <ShieldAlert size={28} />
        </div>
        <h2 style={{ marginBottom: 8, fontSize: '1.35rem' }}>Access Restricted</h2>
        <p className="text-sm text-muted" style={{ marginBottom: 18, lineHeight: 1.55 }}>
          {reason || 'Your account does not have permission to view this page.'}
          {attemptedPath && (
            <>
              <br />
              <span className="text-mono" style={{ fontSize: '0.78rem' }}>Path: {attemptedPath}</span>
            </>
          )}
        </p>

        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          textAlign: 'left',
          padding: '10px 14px',
          borderRadius: 10,
          background: 'rgba(255, 255, 255, 0.04)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
          marginBottom: 20,
          fontSize: '0.8rem',
        }}>
          <div>
            <span className="text-muted">Signed in as: </span>
            <strong>{user?.email || 'Unknown'}</strong>
          </div>
          <div>
            <span className="text-muted">Your assigned role: </span>
            <strong className="badge badge-blue" style={{ marginLeft: 4 }}>
              {userCfg ? userCfg.label : 'Unassigned'}
            </strong>
          </div>
          {requiredLabels && (
            <div>
              <span className="text-muted">Required role: </span>
              <strong>{requiredLabels}</strong>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
          {userCfg && onGoHome && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => onGoHome(getDashboardPathForRole(user.role))}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <span>Go to {userCfg.label} Dashboard</span>
              <ArrowRight size={15} />
            </button>
          )}
          <button
            type="button"
            className="btn btn-secondary"
            onClick={logout}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <LogOut size={15} />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Verifies authentication, allowed roles, and optional fine-grained permission
 * before rendering protected portal/page content.
 */
export default function ProtectedRoute({
  allowedRoles = [],
  requiredPermission = null,
  attemptedPath = '',
  onGoHome,
  fallback = null,
  children,
}) {
  const { user, authReady } = useAuth();

  if (!authReady) {
    return (
      <div style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'var(--text-on-dark-muted)',
      }}>
        Verifying session and permissions...
      </div>
    );
  }

  if (!user) {
    return fallback;
  }

  if (!isValidRole(user.role)) {
    return (
      <AccessDenied
        requiredRoles={allowedRoles}
        attemptedPath={attemptedPath}
        onGoHome={onGoHome}
        reason="Your account does not have a valid role assigned yet. Contact an administrator."
      />
    );
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <AccessDenied
        requiredRoles={allowedRoles}
        attemptedPath={attemptedPath}
        onGoHome={onGoHome}
        reason="You are trying to access a portal restricted to another role."
      />
    );
  }

  if (requiredPermission && !hasPermission(user.role, requiredPermission)) {
    return (
      <AccessDenied
        requiredRoles={allowedRoles}
        attemptedPath={attemptedPath}
        onGoHome={onGoHome}
        reason={`Missing required permission: ${requiredPermission}`}
      />
    );
  }

  return children;
}
