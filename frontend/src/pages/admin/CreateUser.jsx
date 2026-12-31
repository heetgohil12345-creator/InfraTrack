import { useState, Fragment } from 'react';
import { UserPlus, Search, X, Eye, EyeOff, History, Users, Wallet, Calendar, Pencil, Check, Trash2, KeyRound, ChevronRight, ChevronDown, Phone, Clock } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../data/mockData';
import {
  isPrimaryAdminEmail,
  getAllRoleOptions,
  resolveRoleSelection,
  ROLE_PRIORITY,
} from '../../utils/rbac';
import {
  isGmailAddress,
  isAlphabeticalName,
  isValidIndianPhone,
  GMAIL_ONLY_ERROR,
  PHONE_FORMAT_ERROR,
  ALPHA_NAME_ERROR,
  GMAIL_PATTERN,
  INDIAN_PHONE_PATTERN,
  ALPHA_NAME_PATTERN,
  getGmailHint,
  getIndianPhoneHint,
  getAlphaNameHint,
  normalizeIndianPhoneInput,
  normalizeAlphaInput,
} from '../../utils/sanitize';
import ValidationHint from '../../components/common/ValidationHint';
import { useIsMobile } from '../../hooks/useIsMobile';
import BrandMark from '../../components/common/BrandMark';
import ManageSalaries from './ManageSalaries';
import TeamAttendance from '../common/TeamAttendance';

const ROLE_EMAIL_SUFFIX_MAP = {
  admin: 'admin',
  pm: 'pm',
  civil: 'civil',
  material: 'material',
  safety: 'safety',
  client: 'client',
};

const DEPARTMENT_MAP = {
  admin: 'Administration',
  pm: 'Project Management',
  civil: 'Civil Engineering',
  material: 'Material & Equipment',
  safety: 'Safety Management',
  client: 'Client',
};

function buildEmailFromName(name, role, customRoles = []) {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, '.');
  const roleInfo = resolveRoleSelection(role, customRoles);
  const tag = roleInfo?.emailTag || ROLE_EMAIL_SUFFIX_MAP[role] || 'client';
  return slug ? `${slug}.${tag}@gmail.com` : '';
}

const INITIAL_FORM = {
  name: '',
  email: '',
  password: '',
  confirmPassword: '',
  role: 'civil',
  phone: '',
  department: DEPARTMENT_MAP.civil,
  baseSalary: 45000,
  bonus: 5000,
  deduction: 1500,
  autoSalary: true,
};

function renderRoleOptions(roleOptions, includeCustomTrigger = false) {
  const builtIn = roleOptions.filter(r => !r.isCustom);
  const custom = roleOptions.filter(r => r.isCustom);
  return (
    <>
      {builtIn.map(r => (
        <option key={r.key} value={r.key}>{r.label}</option>
      ))}
      {custom.length > 0 && (
        <optgroup label="Custom Roles">
          {custom.map(r => (
            <option key={r.key} value={r.key}>{r.label} ({ROLE_LABELS[r.portalRole] || r.portalRole})</option>
          ))}
        </optgroup>
      )}
      {includeCustomTrigger && (
        <option value="__custom__">+ Define Custom Role...</option>
      )}
    </>
  );
}

export function CreateUserModal({ onClose }) {
  const { addUser, customRoles, addCustomRoleType, deleteCustomRoleType } = useApp();
  const { showToast } = useAuth();
  const [saving, setSaving] = useState(false);
  const [emailEditedManually, setEmailEditedManually] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [addingCustomRole, setAddingCustomRole] = useState(false);
  const [customRoleName, setCustomRoleName] = useState('');
  const [customRolePortal, setCustomRolePortal] = useState('civil');
  const [form, setForm] = useState(INITIAL_FORM);

  const allRoleOptions = getAllRoleOptions(customRoles);
  const selectedRoleInfo = resolveRoleSelection(form.role, customRoles);
  const isClientPortal = selectedRoleInfo?.portalRole === 'client';

  function handleNameChange(rawVal) {
    const alphaOnly = normalizeAlphaInput(rawVal);
    setForm(f => ({
      ...f,
      name: alphaOnly,
      email: emailEditedManually ? f.email : buildEmailFromName(alphaOnly, f.role, customRoles),
    }));
  }

  function applySelectedRole(roleKey, customList = customRoles) {
    if (roleKey === '__custom__') {
      setAddingCustomRole(true);
      return;
    }
    const info = resolveRoleSelection(roleKey, customList);
    if (!info) return;
    setForm(f => {
      const emailLocal = f.email.split('@')[0] || '';
      const currentInfo = resolveRoleSelection(f.role, customList);
      const oldTag = currentInfo?.emailTag ? `.${currentInfo.emailTag}` : '';
      const baseSlug = oldTag && emailLocal.endsWith(oldTag)
        ? emailLocal.slice(0, -oldTag.length)
        : emailLocal.replace(/\.(admin|pm|civil|material|safety|client)$/, '');
      const nextEmail = emailEditedManually
        ? f.email
        : (baseSlug ? `${baseSlug}.${info.emailTag}@gmail.com` : buildEmailFromName(f.name, info.key, customList));
      return {
        ...f,
        role: info.key,
        email: nextEmail,
        department: info.department || DEPARTMENT_MAP[info.portalRole] || '',
      };
    });
  }

  function handleAddCustomRole() {
    const res = addCustomRoleType({
      label: customRoleName,
      portalRole: customRolePortal,
    });
    if (!res?.ok) return;
    const nextList = [...customRoles, res.role];
    applySelectedRole(res.role.key, nextList);
    setCustomRoleName('');
    setCustomRolePortal('civil');
    setAddingCustomRole(false);
    showToast(`Custom role "${res.role.label}" added and selected!`, 'success');
  }

  function handleRemoveCustomRole(roleKey) {
    deleteCustomRoleType(roleKey);
    if (form.role === roleKey) {
      applySelectedRole('civil', customRoles.filter(r => r.key !== roleKey));
    }
    showToast('Custom role removed', 'info');
  }

  function handlePhoneChange(val) {
    setForm(f => ({ ...f, phone: normalizeIndianPhoneInput(val) }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!isAlphabeticalName(trimmedName)) {
      showToast(ALPHA_NAME_ERROR, 'error');
      return;
    }
    const roleInfo = resolveRoleSelection(form.role, customRoles);
    if (!roleInfo) {
      showToast('Please select a valid user role.', 'error');
      return;
    }
    if (!form.email.trim()) {
      showToast('Email is required', 'error');
      return;
    }
    if (!isGmailAddress(form.email)) {
      showToast(GMAIL_ONLY_ERROR, 'error');
      return;
    }
    if (typeof form.password !== 'string' || form.password.length < 6) {
      showToast('Password must be at least 6 characters (any special characters allowed)', 'error');
      return;
    }
    if (form.password !== form.confirmPassword) {
      showToast('Password and Confirm Password must match', 'error');
      return;
    }
    if (!isValidIndianPhone(form.phone)) {
      showToast(PHONE_FORMAT_ERROR, 'error');
      return;
    }
    const cleanDepartment = form.department.trim();
    if (!isAlphabeticalName(cleanDepartment)) {
      showToast(`Department: ${ALPHA_NAME_ERROR}`, 'error');
      return;
    }
    if (roleInfo.portalRole !== 'client') {
      const salaryFields = [
        ['Base Salary', form.baseSalary],
        ['Bonus', form.bonus],
        ['Deduction', form.deduction],
      ];
      for (const [label, rawVal] of salaryFields) {
        const num = Number(rawVal);
        if (rawVal === '' || rawVal === null || !Number.isFinite(num) || num < 0) {
          showToast(`${label} must be a valid non-negative number.`, 'error');
          return;
        }
      }
    }

    setSaving(true);
    const initials = trimmedName.split(/\s+/).filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2);
    const res = await addUser({
      name: trimmedName,
      email: form.email.trim().toLowerCase(),
      password: form.password,
      role: roleInfo.portalRole,
      customRole: roleInfo.isCustom ? roleInfo.key : '',
      phone: form.phone,
      department: cleanDepartment,
      avatar: initials[0] || 'U',
      baseSalary: form.baseSalary,
      bonus: form.bonus,
      deduction: form.deduction,
      autoSalary: form.autoSalary,
    });
    setSaving(false);

    if (res?.ok !== false) {
      if (res?.authNote) {
        showToast(res.authNote, 'info');
      } else {
        showToast(`User "${trimmedName}" created as ${roleInfo.label} with Supabase Auth login!`, 'success');
      }
      setForm(INITIAL_FORM);
      onClose();
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box modal-compact" onClick={e => e.stopPropagation()}>
        <div className="modal-header">
          <div className="modal-title">Create User</div>
          <button className="btn-icon" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <form onSubmit={handleSubmit} autoComplete="off">
          <div className="modal-body">
            <div className="form-row modal-grid-2">
              <div className="form-group">
                <label className="form-label">Full Name * (Letters only)</label>
                <input
                  className="form-control"
                  value={form.name}
                  onChange={e => handleNameChange(e.target.value)}
                  placeholder="Alphabetical characters only"
                  pattern={ALPHA_NAME_PATTERN}
                  title={ALPHA_NAME_ERROR}
                  autoComplete="off"
                  required
                />
                <ValidationHint message={getAlphaNameHint(form.name)} />
              </div>
              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                  <label className="form-label" style={{ marginBottom: 0 }}>Role *</label>
                  <button
                    type="button"
                    onClick={() => setAddingCustomRole(v => !v)}
                    style={{ background: 'none', border: 'none', color: 'var(--col-mortar)', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}
                  >
                    {addingCustomRole ? 'Cancel' : '+ Custom Role'}
                  </button>
                </div>
                <select
                  className="form-control"
                  value={form.role}
                  onChange={e => applySelectedRole(e.target.value)}
                  required
                >
                  {renderRoleOptions(allRoleOptions, true)}
                </select>
                {addingCustomRole && (
                  <div style={{ marginTop: 8, padding: '8px 10px', borderRadius: 8, background: 'rgba(15, 76, 129, 0.16)', border: '1px solid rgba(253, 164, 129, 0.24)' }}>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--col-mortar)', marginBottom: 6 }}>
                      DEFINE CUSTOM ROLE TYPE
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <input
                        className="form-control"
                        value={customRoleName}
                        onChange={e => setCustomRoleName(normalizeAlphaInput(e.target.value))}
                        placeholder="Role Name * (e.g. Quality Inspector)"
                        maxLength={50}
                        style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                      />
                      <ValidationHint message={getAlphaNameHint(customRoleName)} />
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <select
                          className="form-control"
                          aria-label="Portal Access Level"
                          value={customRolePortal}
                          onChange={e => setCustomRolePortal(e.target.value)}
                          style={{ padding: '5px 8px', fontSize: '0.78rem', flex: 1 }}
                        >
                          {ROLE_PRIORITY.map(r => (
                            <option key={r} value={r}>Portal: {ROLE_LABELS[r]}</option>
                          ))}
                        </select>
                        <button type="button" className="btn btn-sm btn-primary" onClick={handleAddCustomRole}>
                          Add Role
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                {customRoles.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                    {customRoles.map(cr => (
                      <span
                        key={cr.key}
                        className="badge badge-blue"
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem', cursor: 'pointer' }}
                        onClick={() => applySelectedRole(cr.key)}
                      >
                        <span>{cr.label}</span>
                        <button
                          type="button"
                          onClick={e => {
                            e.stopPropagation();
                            handleRemoveCustomRole(cr.key);
                          }}
                          aria-label={`Remove ${cr.label}`}
                          style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                        >
                          <X size={11} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Email * (@gmail.com)</label>
              <input
                className="form-control"
                type="email"
                value={form.email}
                onChange={e => {
                  setEmailEditedManually(true);
                  setForm(f => ({ ...f, email: e.target.value }));
                }}
                pattern={GMAIL_PATTERN}
                title={GMAIL_ONLY_ERROR}
                placeholder={`name.${selectedRoleInfo?.emailTag || 'client'}@gmail.com`}
                autoComplete="off"
                required
              />
              <ValidationHint message={getGmailHint(form.email)} />
            </div>

            <div className="form-row modal-grid-2">
              <div className="form-group">
                <label className="form-label">Password * (Min 6 chars, any symbols)</label>
                <div style={{ position: 'relative' }}>
                  <input
                    className="form-control"
                    type={showPass ? 'text' : 'password'}
                    value={form.password}
                    onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                    placeholder="Min 6 chars (any characters)"
                    minLength={6}
                    autoComplete="new-password"
                    style={{ paddingRight: 32 }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass(p => !p)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    style={{ position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#888', display: 'inline-flex', cursor: 'pointer' }}
                  >
                    {showPass ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <ValidationHint message={form.password && form.password.length < 6 ? 'Password must be at least 6 characters.' : ''} />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password *</label>
                <input
                  className="form-control"
                  type={showPass ? 'text' : 'password'}
                  value={form.confirmPassword}
                  onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                  placeholder="Re-enter password"
                  minLength={6}
                  autoComplete="new-password"
                  required
                />
                <ValidationHint
                  message={
                    form.confirmPassword && form.password !== form.confirmPassword
                      ? 'Password and Confirm Password do not match.'
                      : ''
                  }
                />
              </div>
            </div>

            <div className="form-row modal-grid-2">
              <div className="form-group">
                <label className="form-label">Phone * (Starts 6–9, 10 digits)</label>
                <input
                  className="form-control"
                  type="tel"
                  inputMode="numeric"
                  value={form.phone}
                  onChange={e => handlePhoneChange(e.target.value)}
                  placeholder="9876543210"
                  pattern={INDIAN_PHONE_PATTERN}
                  title={PHONE_FORMAT_ERROR}
                  maxLength={10}
                  required
                />
                <ValidationHint message={getIndianPhoneHint(form.phone)} />
              </div>
              <div className="form-group">
                <label className="form-label">Department * (Letters only)</label>
                <input
                  className="form-control"
                  value={form.department}
                  onChange={e => setForm(f => ({ ...f, department: normalizeAlphaInput(e.target.value) }))}
                  placeholder={selectedRoleInfo?.department || DEPARTMENT_MAP[form.role] || 'Department'}
                  pattern={ALPHA_NAME_PATTERN}
                  title={ALPHA_NAME_ERROR}
                  required
                />
                <ValidationHint message={getAlphaNameHint(form.department)} />
              </div>
            </div>

            {!isClientPortal && (
              <div style={{ marginTop: 4, padding: '8px 10px', borderRadius: 8, background: 'rgba(15, 76, 129, 0.14)', border: '1px solid rgba(253, 164, 129, 0.22)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, flexWrap: 'wrap', gap: 6 }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--col-mortar)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                    Payroll Setup
                  </span>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', color: 'var(--text-on-dark)', cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={form.autoSalary}
                      onChange={e => setForm(f => ({ ...f, autoSalary: e.target.checked }))}
                    />
                    Auto-Salary (7th)
                  </label>
                </div>
                <div className="form-row modal-grid-3">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Base (₹)</label>
                    <input
                      className="form-control"
                      type="number"
                      min={0}
                      step="1"
                      value={form.baseSalary}
                      onChange={e => setForm(f => ({ ...f, baseSalary: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Bonus (₹)</label>
                    <input
                      className="form-control"
                      type="number"
                      min={0}
                      step="1"
                      value={form.bonus}
                      onChange={e => setForm(f => ({ ...f, bonus: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Deduct (₹)</label>
                    <input
                      className="form-control"
                      type="number"
                      min={0}
                      step="1"
                      value={form.deduction}
                      onChange={e => setForm(f => ({ ...f, deduction: e.target.value }))}
                      required
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="modal-footer">
            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Creating...' : 'Create User'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function CreateUser({ initialTab = 'staff' }) {
  const isMobile = useIsMobile();
  const { users, customRoles, provisionUserAuth, updateUser, deleteUser, userHistory, clearUserHistory } = useApp();
  const { showToast } = useAuth();
  const allRoleOptions = getAllRoleOptions(customRoles);
  const [activeTab, setActiveTab] = useState(initialTab); // 'staff' | 'attendance' | 'salaries'
  const [showModal, setShowModal] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [expandedIds, setExpandedIds] = useState({});
  const [editDraft, setEditDraft] = useState({ name: '', role: 'civil', phone: '', department: '' });
  const [authModalUser, setAuthModalUser] = useState(null);
  const [authPassword, setAuthPassword] = useState('');
  const [authConfirm, setAuthConfirm] = useState('');
  const [activating, setActivating] = useState(false);

  async function handleActivateAuth(e) {
    e.preventDefault();
    if (!authModalUser) return;
    if (typeof authPassword !== 'string' || authPassword.length < 6) {
      showToast('Password must be at least 6 characters (any special characters allowed).', 'error');
      return;
    }
    if (authPassword !== authConfirm) {
      showToast('Password and Confirm Password must match.', 'error');
      return;
    }
    setActivating(true);
    const res = await provisionUserAuth({
      name: authModalUser.name,
      email: authModalUser.email,
      password: authPassword,
      role: authModalUser.role,
      phone: authModalUser.phone,
    });
    setActivating(false);
    if (res?.ok) {
      showToast(
        res.authNote || `Auth login activated for ${authModalUser.email}! They can now sign in and access the ${ROLE_LABELS[authModalUser.role]} portal.`,
        res.authNote ? 'info' : 'success'
      );
      setAuthModalUser(null);
      setAuthPassword('');
      setAuthConfirm('');
    }
  }

  function toggleRowExpand(id) {
    setExpandedIds(prev => ({ ...prev, [id]: !prev[id] }));
  }

  function formatCreatedTimestamp(createdAt) {
    if (!createdAt) return 'Registered';
    return new Date(createdAt).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  function startInlineEdit(u) {
    setEditingId(u.id);
    setExpandedIds(prev => ({ ...prev, [u.id]: true }));
    setEditDraft({
      name: u.name || '',
      role: u.customRole || u.role || 'civil',
      phone: u.phone || '',
      department: u.department || DEPARTMENT_MAP[u.role] || '',
    });
  }

  async function saveInlineEdit(u) {
    const cleanName = editDraft.name.trim();
    if (!isAlphabeticalName(cleanName)) {
      showToast(ALPHA_NAME_ERROR, 'error');
      return;
    }
    const cleanPhone = editDraft.phone.trim();
    if (cleanPhone && !isValidIndianPhone(cleanPhone)) {
      showToast(PHONE_FORMAT_ERROR, 'error');
      return;
    }
    const roleInfo = resolveRoleSelection(editDraft.role, customRoles);
    const nextRoleKey = isPrimaryAdminEmail(u.email) ? 'admin' : (roleInfo?.key || editDraft.role);
    const nextDept = editDraft.department.trim() || roleInfo?.department || DEPARTMENT_MAP[nextRoleKey] || '';
    if (!isAlphabeticalName(nextDept)) {
      showToast(`Department: ${ALPHA_NAME_ERROR}`, 'error');
      return;
    }
    await updateUser(u.id, {
      name: cleanName,
      role: nextRoleKey,
      phone: cleanPhone || u.phone,
      department: nextDept,
    });
    showToast(`Updated ${cleanName} successfully!`, 'success');
    setEditingId(null);
  }

  const [prevInitialTab, setPrevInitialTab] = useState(initialTab);
  if (initialTab !== prevInitialTab) {
    setPrevInitialTab(initialTab);
    if (initialTab) setActiveTab(initialTab);
  }

  const historyList = userHistory.length > 0
    ? userHistory
    : [...users].map(u => ({
        id: u.id,
        action: 'Created',
        name: u.name,
        email: u.email,
        role: u.role,
        roleLabel: u.roleLabel,
        performedBy: 'System',
        timestamp: u.createdAt || new Date().toISOString(),
      }));

  const filtered = users.filter(u =>
    (filter === 'all' || (u.customRole || u.role) === filter || u.role === filter) &&
    (u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
  );

  const ROLE_BADGE = { admin: 'badge-blue', pm: 'badge-blue', civil: 'badge-green', material: 'badge-green', safety: 'badge-blue', client: 'badge-grey' };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Staff Management" icon={UserPlus} variant="blue" size={32} />
            <span>Staff Management</span>
          </div>
          <div className="page-subtitle">Manage staff accounts, activity history, and monthly payroll</div>
        </div>
        {activeTab === 'staff' && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <button type="button" className="btn btn-secondary" onClick={() => setShowHistory(true)}>
              <History size={15} /> History ({historyList.length})
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
              <UserPlus size={15} /> Create User
            </button>
          </div>
        )}
      </div>

      {/* Tabs: Staff Directory | Employee Attendance | Manage Salaries */}
      <div className="tabs">
        <button
          type="button"
          className={`tab ${activeTab === 'staff' ? 'active' : ''}`}
          onClick={() => setActiveTab('staff')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Users size={15} /> Staff Directory ({users.length})
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'attendance' ? 'active' : ''}`}
          onClick={() => setActiveTab('attendance')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Calendar size={15} /> Team Attendance
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'salaries' ? 'active' : ''}`}
          onClick={() => setActiveTab('salaries')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Wallet size={15} /> Manage Salaries
        </button>
      </div>

      {activeTab === 'salaries' ? (
        <ManageSalaries embedded />
      ) : activeTab === 'attendance' ? (
        <TeamAttendance embedded />
      ) : (
        <>
          <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
              <Search size={15} color="var(--text-on-dark-muted)" />
              <input placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <div className={isMobile ? 'mobile-chip-scroll' : ''} style={!isMobile ? { display: 'flex', gap: 6, flexWrap: 'wrap' } : undefined}>
              <button className={`btn btn-sm ${filter === 'all' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter('all')}>
                All
              </button>
              {allRoleOptions.map(r => (
                <button key={r.key} className={`btn btn-sm ${filter === r.key ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setFilter(r.key)}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>

          {isMobile ? (
            <div className="mobile-card-list">
              {filtered.map((u) => {
                const isEditing = editingId === u.id;
                const isExpanded = Boolean(expandedIds[u.id]);
                const isPrimary = isPrimaryAdminEmail(u.email);
                return (
                  <div
                    key={u.id}
                    className={`mobile-record-card master-mobile-card${isExpanded ? ' is-expanded' : ''}`}
                    onClick={(e) => {
                      if (e.target.closest('button, select, input, a, label')) return;
                      toggleRowExpand(u.id);
                    }}
                  >
                    <div className="mobile-record-head">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                        <button
                          type="button"
                          className={`master-expand-btn${isExpanded ? ' is-expanded' : ''}`}
                          aria-expanded={isExpanded}
                          aria-label={`${isExpanded ? 'Collapse' : 'Expand'} details for ${u.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleRowExpand(u.id);
                          }}
                        >
                          {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                        </button>
                        <div className="navbar-avatar" style={{ width: 38, height: 38, fontSize: '0.85rem', flexShrink: 0 }}>{u.avatar}</div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.95rem', wordBreak: 'break-word' }}>{u.name}</div>
                          <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', color: 'var(--text-on-dark-muted)', wordBreak: 'break-all' }}>{u.email}</div>
                        </div>
                      </div>
                      <span className={`badge ${isPrimary ? 'badge-blue' : ROLE_BADGE[u.role] || 'badge-grey'}`} style={{ flexShrink: 0 }}>
                        {isPrimary ? 'Primary Admin' : (u.roleLabel || ROLE_LABELS[u.role] || u.role)}
                      </span>
                    </div>

                    {isEditing ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Full Name</label>
                          <input
                            className="form-control"
                            value={editDraft.name}
                            onChange={e => setEditDraft(d => ({ ...d, name: normalizeAlphaInput(e.target.value) }))}
                          />
                        </div>
                        {!isPrimary && (
                          <div className="form-group" style={{ marginBottom: 0 }}>
                            <label className="form-label">Assigned Role</label>
                            <select
                              className="form-control"
                              value={editDraft.role}
                              onChange={e => {
                                const nextKey = e.target.value;
                                const nextInfo = resolveRoleSelection(nextKey, customRoles);
                                setEditDraft(d => ({
                                  ...d,
                                  role: nextKey,
                                  department: nextInfo?.department || DEPARTMENT_MAP[nextKey] || d.department,
                                }));
                              }}
                            >
                              {renderRoleOptions(allRoleOptions)}
                            </select>
                          </div>
                        )}
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Phone</label>
                          <input
                            className="form-control"
                            type="tel"
                            inputMode="numeric"
                            pattern={INDIAN_PHONE_PATTERN}
                            title={PHONE_FORMAT_ERROR}
                            value={editDraft.phone}
                            maxLength={10}
                            onChange={e => setEditDraft(d => ({ ...d, phone: normalizeIndianPhoneInput(e.target.value) }))}
                          />
                          <ValidationHint message={getIndianPhoneHint(editDraft.phone)} />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                          <label className="form-label">Department</label>
                          <input
                            className="form-control"
                            value={editDraft.department}
                            onChange={e => setEditDraft(d => ({ ...d, department: e.target.value }))}
                          />
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="mobile-record-meta">
                          <div>
                            <div style={{ fontSize: '0.68rem', color: 'var(--text-on-dark-muted)' }}>Department</div>
                            <div style={{ fontWeight: 600 }}>{u.department || '-'}</div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-end' }}>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>
                              {isExpanded ? 'Tap to hide details' : 'Tap for Phone & Created Date'}
                            </span>
                          </div>
                        </div>

                        {isExpanded && (
                          <div className="master-detail-panel master-detail-panel--mobile">
                            <div className="master-detail-item">
                              <span className="master-detail-label">
                                <Phone size={13} /> Phone
                              </span>
                              <span className="master-detail-value text-mono">{u.phone || 'Not provided'}</span>
                            </div>
                            <div className="master-detail-item">
                              <span className="master-detail-label">
                                <Clock size={13} /> Created Date &amp; Time
                              </span>
                              <span className="master-detail-value text-mono">{formatCreatedTimestamp(u.createdAt)}</span>
                            </div>
                          </div>
                        )}
                      </>
                    )}

                    <div className="mobile-record-actions">
                      {isEditing ? (
                        <>
                          <button type="button" className="btn btn-sm btn-success" onClick={() => saveInlineEdit(u)}>
                            <Check size={14} /> Save
                          </button>
                          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEditingId(null)}>
                            <X size={14} /> Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="btn btn-sm btn-secondary" onClick={() => startInlineEdit(u)}>
                            <Pencil size={14} /> Edit
                          </button>
                          {!isPrimary && (
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              onClick={() => {
                                setAuthModalUser(u);
                                setAuthPassword('');
                                setAuthConfirm('');
                              }}
                            >
                              <KeyRound size={14} /> Activate Login
                            </button>
                          )}
                        </>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          if (isPrimary) {
                            showToast('Primary Admin account is protected and cannot be deleted.', 'error');
                            return;
                          }
                          deleteUser(u.id);
                          showToast('User removed', 'warning');
                        }}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </div>
                );
              })}
              {filtered.length === 0 && (
                <div className="empty-state"><div className="empty-state-text">No users found</div></div>
              )}
            </div>
          ) : (
            <div className="table-wrap">
            <table className="data-table master-detail-table">
              <thead>
                <tr>
                  <th style={{ width: 72 }}>#</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((u, i) => {
                  const isEditing = editingId === u.id;
                  const isExpanded = Boolean(expandedIds[u.id]);
                  const isPrimary = isPrimaryAdminEmail(u.email);
                  return (
                    <Fragment key={u.id}>
                      <tr
                        className={`master-detail-row${isExpanded ? ' is-expanded' : ''}`}
                        onClick={(e) => {
                          if (e.target.closest('button, select, input, a, label')) return;
                          toggleRowExpand(u.id);
                        }}
                      >
                        <td style={{ color: 'var(--text-on-dark-muted)', fontFamily: 'var(--font-mono)', whiteSpace: 'nowrap' }}>
                          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                            <button
                              type="button"
                              className={`master-expand-btn${isExpanded ? ' is-expanded' : ''}`}
                              aria-expanded={isExpanded}
                              aria-label={`${isExpanded ? 'Collapse' : 'Expand'} details for ${u.name}`}
                              onClick={(e) => {
                                e.stopPropagation();
                                toggleRowExpand(u.id);
                              }}
                            >
                              {isExpanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                            </button>
                            <span>{i + 1}</span>
                          </div>
                        </td>
                        <td>
                          {isEditing ? (
                            <input
                              className="form-control"
                              aria-label="Edit user name"
                              value={editDraft.name}
                              onChange={e => setEditDraft(d => ({ ...d, name: normalizeAlphaInput(e.target.value) }))}
                              style={{ padding: '4px 8px', fontSize: '0.82rem', minWidth: 140 }}
                            />
                          ) : (
                            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                              <div className="navbar-avatar" style={{ width: 32, height: 32, fontSize: '0.75rem' }}>{u.avatar}</div>
                              <span style={{ fontWeight: 600 }}>{u.name}</span>
                            </div>
                          )}
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{u.email}</td>
                        <td>
                          {isPrimary ? (
                            <span className="badge badge-blue">Primary Admin</span>
                          ) : isEditing ? (
                            <select
                              className="form-control"
                              aria-label={`Edit role for ${u.name}`}
                              value={editDraft.role}
                              style={{ padding: '4px 8px', fontSize: '0.78rem', minWidth: 145 }}
                              onChange={e => {
                                const nextKey = e.target.value;
                                const nextInfo = resolveRoleSelection(nextKey, customRoles);
                                setEditDraft(d => ({
                                  ...d,
                                  role: nextKey,
                                  department: nextInfo?.department || DEPARTMENT_MAP[nextKey] || d.department,
                                }));
                              }}
                            >
                              {renderRoleOptions(allRoleOptions)}
                            </select>
                          ) : (
                            <select
                              className="form-control"
                              aria-label={`Assign role for ${u.name}`}
                              value={u.customRole || u.role}
                              style={{ padding: '4px 8px', fontSize: '0.78rem', width: 'auto', minWidth: 145 }}
                              onChange={async (e) => {
                                const nextKey = e.target.value;
                                const nextInfo = resolveRoleSelection(nextKey, customRoles);
                                await updateUser(u.id, { role: nextKey });
                                showToast(`${u.name} assigned to ${nextInfo?.label || ROLE_LABELS[nextKey] || nextKey}`, 'success');
                              }}
                            >
                              {renderRoleOptions(allRoleOptions)}
                            </select>
                          )}
                        </td>
                        <td>
                          {isEditing ? (
                            <input
                              className="form-control"
                              aria-label="Edit department"
                              value={editDraft.department}
                              onChange={e => setEditDraft(d => ({ ...d, department: e.target.value }))}
                              style={{ padding: '4px 8px', fontSize: '0.8rem', minWidth: 130 }}
                            />
                          ) : (
                            u.department || '-'
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
                            {isEditing ? (
                              <>
                                <button type="button" className="btn btn-sm btn-success" onClick={() => saveInlineEdit(u)}>
                                  <Check size={13} /> Save
                                </button>
                                <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEditingId(null)}>
                                  <X size={13} /> Cancel
                                </button>
                              </>
                            ) : (
                              <>
                                <button type="button" className="btn btn-sm btn-secondary" onClick={() => startInlineEdit(u)}>
                                  <Pencil size={13} /> Edit
                                </button>
                                {!isPrimary && (
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-secondary"
                                    title="Activate or sync Supabase Auth login password for this user"
                                    onClick={() => {
                                      setAuthModalUser(u);
                                      setAuthPassword('');
                                      setAuthConfirm('');
                                    }}
                                  >
                                    <KeyRound size={13} /> Auth
                                  </button>
                                )}
                              </>
                            )}
                            <button
                              type="button"
                              className="btn btn-sm btn-danger"
                              onClick={() => {
                                if (isPrimary) {
                                  showToast('Primary Admin account is protected and cannot be deleted.', 'error');
                                  return;
                                }
                                deleteUser(u.id);
                                showToast('User removed', 'warning');
                              }}
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                      {isExpanded && (
                        <tr className="master-detail-drawer-row">
                          <td colSpan={6} className="master-detail-drawer-cell">
                            <div className="master-detail-panel">
                              <div className="master-detail-item">
                                <span className="master-detail-label">
                                  <Phone size={13} /> Phone
                                </span>
                                {isEditing ? (
                                  <div>
                                    <input
                                      className="form-control"
                                      type="tel"
                                      inputMode="numeric"
                                      aria-label="Edit phone"
                                      pattern={INDIAN_PHONE_PATTERN}
                                      title={PHONE_FORMAT_ERROR}
                                      value={editDraft.phone}
                                      maxLength={10}
                                      onChange={e => setEditDraft(d => ({ ...d, phone: normalizeIndianPhoneInput(e.target.value) }))}
                                      style={{ padding: '4px 8px', fontSize: '0.8rem', minWidth: 150, fontFamily: 'var(--font-mono)' }}
                                    />
                                    <ValidationHint message={getIndianPhoneHint(editDraft.phone)} />
                                  </div>
                                ) : (
                                  <span className="master-detail-value text-mono">{u.phone || '-'}</span>
                                )}
                              </div>
                              <div className="master-detail-item">
                                <span className="master-detail-label">
                                  <Clock size={13} /> Created Date &amp; Time
                                </span>
                                <span className="master-detail-value text-mono">
                                  {formatCreatedTimestamp(u.createdAt)}
                                </span>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
                {filtered.length === 0 && (
                  <tr><td colSpan={6}><div className="empty-state"><div className="empty-state-text">No users found</div></div></td></tr>
                )}
              </tbody>
            </table>
          </div>
          )}
        </>
      )}

      {showModal && <CreateUserModal onClose={() => setShowModal(false)} />}

      {authModalUser && (
        <div className="modal-overlay" onClick={() => setAuthModalUser(null)}>
          <div className="modal-box modal-compact" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <KeyRound size={16} color="var(--col-mortar)" />
                <span>Activate Supabase Login</span>
              </div>
              <button type="button" className="btn-icon" onClick={() => setAuthModalUser(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleActivateAuth} autoComplete="off">
              <div className="modal-body">
                <div style={{ fontSize: '0.82rem', color: 'var(--text-on-dark-muted)', marginBottom: 12, lineHeight: 1.5 }}>
                  Provision email + password sign-in in Supabase Auth for <strong>{authModalUser.name}</strong> (<code>{authModalUser.email}</code>) as <strong>{ROLE_LABELS[authModalUser.role] || authModalUser.role}</strong>.
                </div>
                <div className="form-group">
                  <label className="form-label">Password * (Min 6 chars, any special characters)</label>
                  <input
                    className="form-control"
                    type="password"
                    minLength={6}
                    autoComplete="new-password"
                    value={authPassword}
                    onChange={e => setAuthPassword(e.target.value)}
                    placeholder="Enter login password"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Confirm Password *</label>
                  <input
                    className="form-control"
                    type="password"
                    minLength={6}
                    autoComplete="new-password"
                    value={authConfirm}
                    onChange={e => setAuthConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setAuthModalUser(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={activating}>
                  {activating ? 'Activating...' : 'Activate Login'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="modal-overlay" onClick={() => setShowHistory(false)} style={{ padding: 16 }}>
          <div
            className="modal-box"
            onClick={e => e.stopPropagation()}
            style={{ width: '96vw', maxWidth: 'none', height: '90vh', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}
          >
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <History size={18} color="var(--col-blue-light)" />
                <span>User Activity History ({historyList.length})</span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {userHistory.length > 0 && (
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => { clearUserHistory(); showToast('History cleared', 'info'); }}>
                    Clear Log
                  </button>
                )}
                <button type="button" className="btn-icon" onClick={() => setShowHistory(false)} aria-label="Close"><X size={16} /></button>
              </div>
            </div>
            <div className="modal-body" style={{ flex: 1, overflowY: 'auto' }}>
              {historyList.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-state-text">No user activity recorded yet.</div>
                </div>
              ) : (
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr><th>Action</th><th>Name</th><th>Email</th><th>Role</th><th>By</th><th>Date &amp; Time</th></tr>
                    </thead>
                    <tbody>
                      {historyList.map(h => (
                        <tr key={h.id}>
                          <td>
                            <span className={`badge ${h.action === 'Deleted' ? 'badge-red' : 'badge-green'}`}>
                              {h.action}
                            </span>
                          </td>
                          <td style={{ fontWeight: 600 }}>{h.name}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{h.email}</td>
                          <td><span className={`badge ${ROLE_BADGE[h.role] || 'badge-grey'}`}>{h.roleLabel || ROLE_LABELS[h.role] || h.role}</span></td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>{h.performedBy || 'Admin'}</td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', whiteSpace: 'nowrap' }}>
                            {new Date(h.timestamp).toLocaleString('en-IN', {
                              day: '2-digit', month: 'short', year: 'numeric',
                              hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
                            })}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
