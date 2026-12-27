/**
 * Centralized Role-Based Access Control (RBAC) policy for InfraTrack.
 * Single source of truth for roles, dashboard routes, allowed pages, and permissions.
 */

export const PRIMARY_ADMIN_EMAIL = 'heetgohil12345@gmail.com';
export const CUSTOM_ROLES_STORAGE_KEY = 'infratrack_custom_role_types_v1';
export const USER_CUSTOM_ROLE_MAP_KEY = 'infratrack_user_custom_roles_v1';

export function isPrimaryAdminEmail(email) {
  return String(email || '').trim().toLowerCase() === PRIMARY_ADMIN_EMAIL;
}

export const ROLES = {
  ADMIN: 'admin',
  PM: 'pm',
  CIVIL: 'civil',
  MATERIAL: 'material',
  SAFETY: 'safety',
  CLIENT: 'client',
};

export const ROLE_PRIORITY = [
  ROLES.ADMIN,
  ROLES.PM,
  ROLES.CIVIL,
  ROLES.MATERIAL,
  ROLES.SAFETY,
  ROLES.CLIENT,
];

export const ROLE_CONFIG = {
  [ROLES.ADMIN]: {
    role: ROLES.ADMIN,
    label: 'Administrator',
    basePath: '/admin',
    level: 100,
    department: 'Administration',
    defaultPage: 'dashboard',
    allowedPages: [
      'dashboard', 'company', 'projects', 'staff', 'inventory', 'salaries',
      'payments', 'reports', 'equipment', 'approvals', 'amenities',
      'infrastructure', 'safety', 'gallery', 'enquiries', 'appointments', 'slots', 'settings',
    ],
    permissions: [
      'portal:admin',
      'users:manage',
      'roles:assign',
      'projects:manage',
      'finance:manage',
      'reports:generate',
      'inventory:manage',
      'equipment:manage',
      'safety:manage',
      'galleries:manage',
      'appointments:manage',
      'enquiries:manage',
      'settings:manage',
    ],
  },
  [ROLES.PM]: {
    role: ROLES.PM,
    label: 'Project Manager',
    basePath: '/pm',
    level: 80,
    department: 'Project Management',
    defaultPage: 'dashboard',
    allowedPages: [
      'dashboard', 'planning', 'monitoring', 'issues', 'attendance',
      'approvals', 'appointments', 'enquiries', 'communication',
      'aicost', 'aimaterial', 'equipment', 'profile',
    ],
    permissions: [
      'portal:pm',
      'projects:view',
      'projects:plan',
      'issues:manage',
      'attendance:view',
      'approvals:manage',
      'appointments:manage',
      'enquiries:manage',
      'equipment:view',
    ],
  },
  [ROLES.CIVIL]: {
    role: ROLES.CIVIL,
    label: 'Civil Engineer',
    basePath: '/civil',
    level: 60,
    department: 'Civil Engineering',
    defaultPage: 'dashboard',
    allowedPages: [
      'dashboard', 'inspection', 'work', 'material', 'issues',
      'workers', 'attendance', 'equipment', 'profile',
    ],
    permissions: [
      'portal:civil',
      'site:inspect',
      'work:update',
      'materials:log',
      'issues:report',
      'workers:manage',
      'attendance:mark',
      'equipment:view',
    ],
  },
  [ROLES.MATERIAL]: {
    role: ROLES.MATERIAL,
    label: 'Material & Equipment Manager',
    basePath: '/material',
    level: 60,
    department: 'Material & Equipment',
    defaultPage: 'dashboard',
    allowedPages: [
      'dashboard', 'inventory', 'purchase', 'equipment',
      'status', 'feedback', 'attendance', 'profile',
    ],
    permissions: [
      'portal:material',
      'inventory:manage',
      'materials:purchase',
      'equipment:manage',
      'vendors:review',
      'attendance:mark',
    ],
  },
  [ROLES.SAFETY]: {
    role: ROLES.SAFETY,
    label: 'Safety Manager',
    basePath: '/safety',
    level: 60,
    department: 'Safety Management',
    defaultPage: 'dashboard',
    allowedPages: [
      'dashboard', 'checklist', 'fire', 'accident', 'attendance', 'profile',
    ],
    permissions: [
      'portal:safety',
      'safety:manage',
      'incidents:report',
      'attendance:mark',
    ],
  },
  [ROLES.CLIENT]: {
    role: ROLES.CLIENT,
    label: 'Client',
    basePath: '/client',
    level: 20,
    department: 'Client',
    defaultPage: 'dashboard',
    allowedPages: [
      'dashboard', 'details', 'gallery', 'drawings',
      'ai', 'chatbot', 'enquiry', 'appointment',
    ],
    permissions: [
      'portal:client',
      'projects:client_view',
      'galleries:view',
      'enquiries:create',
      'appointments:create',
    ],
  },
};

export function isValidRole(role) {
  return Boolean(role && Object.prototype.hasOwnProperty.call(ROLE_CONFIG, role));
}

export function normalizeRole(role) {
  const clean = String(role || '').trim().toLowerCase();
  return isValidRole(clean) ? clean : ROLES.CLIENT;
}

export function getRoleConfig(role) {
  return ROLE_CONFIG[normalizeRole(role)] || ROLE_CONFIG[ROLES.CLIENT];
}

export function getDashboardPathForRole(role) {
  return getRoleConfig(role).basePath;
}

export function buildAppPath(role, pageKey = 'dashboard') {
  const cfg = getRoleConfig(role);
  if (!pageKey || pageKey === cfg.defaultPage) {
    return cfg.basePath;
  }
  return `${cfg.basePath}/${encodeURIComponent(pageKey)}`;
}

/**
 * Parses a browser pathname such as "/admin/projects" or "/client" into
 * { portalRole, pageKey, isLogin, isRoot }.
 */
export function parseAppPath(pathname = '/') {
  const clean = String(pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/') {
    return { portalRole: null, pageKey: 'dashboard', isLogin: false, isRoot: true };
  }
  if (clean === '/login' || clean === '/signin' || clean === '/signup') {
    return { portalRole: null, pageKey: 'dashboard', isLogin: true, isRoot: false };
  }

  const segments = clean.split('/').filter(Boolean);
  const first = segments[0]?.toLowerCase();
  const second = segments[1] ? decodeURIComponent(segments[1]) : 'dashboard';

  if (isValidRole(first)) {
    return { portalRole: first, pageKey: second, isLogin: false, isRoot: false };
  }

  return { portalRole: null, pageKey: 'dashboard', isLogin: false, isRoot: false, unknown: true };
}

export function canAccessPortal(userRole, portalRole) {
  if (!isValidRole(userRole) || !isValidRole(portalRole)) return false;
  return userRole === portalRole;
}

export function canAccessPage(userRole, portalRole, pageKey) {
  if (!canAccessPortal(userRole, portalRole)) return false;
  const cfg = ROLE_CONFIG[userRole];
  return cfg.allowedPages.includes(pageKey || cfg.defaultPage);
}

export function hasPermission(userRole, permission) {
  if (!isValidRole(userRole) || !permission) return false;
  return ROLE_CONFIG[userRole].permissions.includes(permission);
}

export function hasMinRoleLevel(userRole, requiredRole) {
  if (!isValidRole(userRole) || !isValidRole(requiredRole)) return false;
  return ROLE_CONFIG[userRole].level >= ROLE_CONFIG[requiredRole].level;
}

export function buildCustomRoleKey(label) {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .replace(/\s+/g, '_');
}

export function buildCustomEmailTag(label) {
  return String(label || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z\s]/g, '')
    .replace(/\s+/g, '.');
}

export function loadCustomRoleTypes() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_ROLES_STORAGE_KEY) || '[]');
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      item =>
        item &&
        typeof item.key === 'string' &&
        typeof item.label === 'string' &&
        item.label.trim().length >= 2 &&
        isValidRole(item.portalRole)
    );
  } catch {
    return [];
  }
}

export function saveCustomRoleTypes(list) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CUSTOM_ROLES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadUserCustomRoleMap() {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = JSON.parse(localStorage.getItem(USER_CUSTOM_ROLE_MAP_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

export function saveUserCustomRoleForEmail(email, roleInfoOrNull) {
  const emailLower = String(email || '').trim().toLowerCase();
  if (!emailLower || typeof localStorage === 'undefined') return;
  try {
    const map = loadUserCustomRoleMap();
    if (roleInfoOrNull && roleInfoOrNull.isCustom) {
      map[emailLower] = {
        key: roleInfoOrNull.key,
        label: roleInfoOrNull.label,
        portalRole: roleInfoOrNull.portalRole,
        department: roleInfoOrNull.department || roleInfoOrNull.label,
      };
    } else {
      delete map[emailLower];
    }
    localStorage.setItem(USER_CUSTOM_ROLE_MAP_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

export function resolveRoleSelection(roleKey, customRoles = loadCustomRoleTypes()) {
  const cleanKey = String(roleKey || '').trim().toLowerCase();
  if (!cleanKey) return null;
  if (isValidRole(cleanKey)) {
    const cfg = ROLE_CONFIG[cleanKey];
    return {
      key: cleanKey,
      label: cfg.label,
      portalRole: cleanKey,
      department: cfg.department,
      emailTag: cleanKey,
      isCustom: false,
    };
  }
  const found = (customRoles || []).find(
    r => r.key?.toLowerCase() === cleanKey || r.label?.trim().toLowerCase() === cleanKey
  );
  if (found && isValidRole(found.portalRole)) {
    return {
      key: found.key,
      label: found.label,
      portalRole: found.portalRole,
      department: found.department || found.label,
      emailTag: found.emailTag || buildCustomEmailTag(found.label) || found.portalRole,
      isCustom: true,
    };
  }
  return null;
}

export function getAllRoleOptions(customRoles = loadCustomRoleTypes()) {
  const builtIn = ROLE_PRIORITY.map(key => ({
    key,
    label: ROLE_CONFIG[key].label,
    portalRole: key,
    department: ROLE_CONFIG[key].department,
    emailTag: key,
    isCustom: false,
  }));
  const seen = new Set(builtIn.map(r => r.key));
  const custom = (customRoles || [])
    .filter(r => r && r.key && !seen.has(r.key) && isValidRole(r.portalRole))
    .map(r => ({
      ...r,
      emailTag: r.emailTag || buildCustomEmailTag(r.label) || r.portalRole,
      isCustom: true,
    }));
  return [...builtIn, ...custom];
}

export function applyCustomRoleMetadata(userObj) {
  if (!userObj || !userObj.email) return userObj;
  const emailLower = String(userObj.email).trim().toLowerCase();
  const map = loadUserCustomRoleMap();
  const meta = map[emailLower];
  const baseCfg = ROLE_CONFIG[userObj.role];
  if (meta && meta.label && (!meta.portalRole || meta.portalRole === userObj.role)) {
    return {
      ...userObj,
      customRole: meta.key || '',
      roleLabel: meta.label,
      department: meta.department || userObj.department || baseCfg?.department || '',
    };
  }
  return {
    ...userObj,
    customRole: userObj.customRole || '',
    roleLabel: userObj.roleLabel || baseCfg?.label || userObj.role,
  };
}
