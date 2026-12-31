import { useState, useRef } from 'react';
import {
  Settings, Palette, Type, Building2, RotateCcw, Save,
  Upload, Check, Sparkles, Monitor, Shield, Sliders, Layers, Lock, Users
} from 'lucide-react';
import {
  useSettings,
  THEME_PRESETS,
  FONT_OPTIONS,
  DEFAULT_FEATURES,
  DEFAULT_WORKFLOWS,
} from '../../context/SettingsContext';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  ROLE_CONFIG,
  ROLE_PRIORITY,
  PROTECTED_PAGES_BY_ROLE,
  getEffectiveAllowedPages,
} from '../../utils/rbac';
import BrandMark from '../../components/common/BrandMark';

const FEATURE_CONTROLS = [
  {
    key: 'multiImageGalleries',
    label: 'Multi-Image Project Galleries',
    desc: 'Project-categorized view subcategories (Floor Plans, Interior, Infrastructure, Rooftop, Road Views) with multi-photo carousels',
  },
  {
    key: 'unifiedAmenities',
    label: 'Unified Site Amenities Module',
    desc: 'Consolidates Site Amenities management alongside Project Media Galleries under Site & Safety',
  },
  {
    key: 'unifiedAppointmentsSlots',
    label: 'Unified Appointments & Slots System',
    desc: 'Merged booking queue, client pending requests, Admin accept/reject approval workflow, and slot capacity tracking',
  },
  {
    key: 'enquiryClientAutofill',
    label: 'Registered Client Auto-Fill on Enquiries',
    desc: 'Auto-populates registered client email and phone numbers dynamically when selecting a client in Manage Enquiries',
  },
  {
    key: 'enquiryResendDispatch',
    label: 'Enquiry Resend & Follow-Up Dispatch',
    desc: 'Enables explicit Seen tracking and Resend notification dispatches across Admin & Project Manager portals',
  },
  {
    key: 'equipmentLiveCamera',
    label: 'Equipment Live Camera & Multi-Photo Capture',
    desc: 'Allows site staff to capture live camera images and attach multiple high-res equipment views',
  },
  {
    key: 'safetyTemporalArchive',
    label: 'Safety Temporal Audit Archive (Year / Month / Week)',
    desc: 'Organizes safety checklist items and Safety Manager audits hierarchically by timeline',
  },
  {
    key: 'clientSupportChatbot',
    label: 'Client Portal AI Knowledge Assistant',
    desc: 'Provides automated 500+ construction & project FAQ responses inside the Client Portal',
  },
];

const PAGE_LABELS = {
  dashboard: 'Home / Dashboard',
  staff: 'Staff Management',
  company: 'Company Management',
  projects: 'Project Management',
  salaries: 'Manage Salary',
  payments: 'Payment Details',
  reports: 'Generate Reports',
  inventory: 'Manage Inventory',
  equipment: 'Equipment Status',
  approvals: 'Approvals',
  amenities: 'Site Amenities',
  infrastructure: 'Manage Infrastructure',
  safety: 'Safety Checklist',
  gallery: 'Galleries / Drawings',
  drawings: 'CAD Drawings',
  enquiries: 'Manage Enquiries',
  appointments: 'Appointments & Slots',
  slots: 'Slot Management Route',
  settings: 'System Settings',
  planning: 'Project Planning (Gantt)',
  monitoring: 'Project Monitoring',
  issues: 'Manage Issues',
  attendance: 'Attendance',
  communication: 'Communication',
  aicost: 'Cost Prediction',
  aimaterial: 'Material Prediction',
  inspection: 'Site Inspection',
  work: 'Work Completion',
  material: 'Material Consumption',
  workers: 'Manage Workers',
  purchase: 'Purchase Material',
  status: 'Equipment Status View',
  feedback: 'Vendor Feedback',
  checklist: 'Safety Checklist',
  fire: 'Fire Safety',
  accident: 'Accident & Compliance',
  details: 'Project Details',
  ai: 'Project Insights',
  chatbot: 'Support Chat',
  enquiry: 'Enquire for Project',
  appointment: 'Appointments & Slots',
  profile: 'Manage Profile',
};

export default function SystemSettings() {
  const {
    settings,
    savingSettings,
    updateSettings,
    setThemeMode,
    setFeatureFlag,
    updateWorkflowConfig,
    toggleRolePageAccess,
    resetRbacOverrides,
    saveSettingsToCloud,
    resetSettings,
  } = useSettings();
  const {
    customRoles = [],
    projectTypes = [],
    branches = [],
    approvalRequests = [],
    chatMessages = [],
    projects = [],
    teamAttendance = {},
  } = useApp();
  const { showToast } = useAuth();
  const logoInputRef = useRef(null);

  const [activeTab, setActiveTab] = useState('appearance'); // 'appearance' | 'features' | 'rbac' | 'workflows'
  const [selectedRbacRole, setSelectedRbacRole] = useState('pm');

  const features = { ...DEFAULT_FEATURES, ...(settings.features || {}) };
  const workflows = { ...DEFAULT_WORKFLOWS, ...(settings.workflows || {}) };

  function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a PNG, JPG, SVG, or WEBP logo image.', 'error');
      return;
    }
    if (file.size > 1024 * 1024) {
      showToast('Logo image must be under 1 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateSettings({ logoUrl: reader.result });
      showToast('Brand logo updated in live preview.', 'success');
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveCloud() {
    const res = await saveSettingsToCloud();
    if (!res.ok) {
      showToast(res.error || 'Saved locally (run latest schema.sql to sync all cloud settings columns).', 'warning');
    } else if (res.localOnly) {
      showToast('Settings applied and saved locally.', 'success');
    } else {
      showToast('Global System Settings, RBAC & Workflows saved to cloud database!', 'success');
    }
  }

  async function handleReset() {
    await resetSettings();
    showToast('Restored default theme, features, RBAC matrix, and workflows.', 'success');
  }

  const activeRoleCfg = ROLE_CONFIG[selectedRbacRole];
  const effectiveAllowed = getEffectiveAllowedPages(selectedRbacRole, settings.rbacOverrides);
  const protectedPages = new Set(PROTECTED_PAGES_BY_ROLE[selectedRbacRole] || ['dashboard']);
  const customRolesForBase = customRoles.filter(cr => cr.portalRole === selectedRbacRole);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="System Settings" icon={Settings} variant="blue" size={32} />
            <span>System Settings &amp; Customization</span>
          </div>
          <div className="page-subtitle">
            Real-time control of UI themes, feature modules, Role-Based Access Control (RBAC), and dynamic operational workflows
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            <RotateCcw size={15} /> Reset Defaults
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSaveCloud} disabled={savingSettings}>
            <Save size={15} /> {savingSettings ? 'Saving...' : 'Save Global Settings'}
          </button>
        </div>
      </div>

      {/* Live Preview & Synchronization Strip */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'var(--col-brick)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.1rem',
                color: settings.themeMode === 'white-yellow' ? '#000' : '#fff',
                overflow: 'hidden',
                flexShrink: 0,
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt="Brand logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span>{settings.logoText || 'IT'}</span>
              )}
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.02em' }}>
                {settings.brandName || 'INFRATRACK'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>
                {settings.brandSubtitle || 'Construction Site Management'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge badge-blue">
              Theme: {THEME_PRESETS[settings.themeMode]?.label || settings.themeMode}
            </span>
            <span className="badge badge-green">
              {projectTypes.filter(t => t.isActive !== false).length} Active Categories &middot; {branches.length} Branches
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 99,
                fontSize: '0.76rem',
                fontWeight: 700,
                background: 'var(--col-brick)',
                color: settings.themeMode === 'white-yellow' ? '#000' : '#fff',
              }}
            >
              <Sparkles size={13} /> Live Preview Active
            </span>
          </div>
        </div>
      </div>

      {/* Unified Settings Section Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {[
          { key: 'appearance', label: 'Appearance & Branding', icon: Palette },
          { key: 'features', label: 'Modules & Features', icon: Layers },
          { key: 'rbac', label: 'Role-Based Access Control', icon: Shield },
          { key: 'workflows', label: 'Dynamic Workflows', icon: Sliders },
          { key: 'integrations', label: 'Integration Hub', icon: Monitor },
        ].map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              className={`btn btn-sm ${activeTab === t.key ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab(t.key)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: APPEARANCE & BRANDING */}
      {activeTab === 'appearance' && (
        <div className="card-grid card-grid-2">
          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}>
              <BrandMark name="UI Themes" icon={Monitor} variant="blue" size={26} />
              <span>UI Theme Mode</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {Object.entries(THEME_PRESETS).map(([key, preset]) => {
                const active = settings.themeMode === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      setThemeMode(key);
                      showToast(`Switched theme to ${preset.label}`, 'success');
                    }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 12,
                      padding: '12px 14px',
                      borderRadius: 10,
                      textAlign: 'left',
                      background: active ? 'rgba(180, 24, 45, 0.14)' : 'rgba(255,255,255,0.03)',
                      border: active ? '1.5px solid var(--col-brick)' : '1px solid rgba(255,255,255,0.09)',
                      color: 'inherit',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{preset.label}</div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                        {preset.description}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                      <span style={{ width: 16, height: 16, borderRadius: '50%', background: preset.canvasColor, border: '1px solid rgba(255,255,255,0.3)' }} />
                      <span style={{ width: 16, height: 16, borderRadius: '50%', background: preset.primaryColor, border: '1px solid rgba(255,255,255,0.3)' }} />
                      <span style={{ width: 16, height: 16, borderRadius: '50%', background: preset.accentColor, border: '1px solid rgba(255,255,255,0.3)' }} />
                      {active && <Check size={16} color="var(--col-mortar)" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}>
              <BrandMark name="Brand Colors" icon={Palette} variant="green" size={26} />
              <span>Custom Brand Color Palette</span>
            </div>
            <div className="page-subtitle" style={{ marginBottom: 14 }}>
              Customize primary, accent, and canvas shades live across buttons, charts, and highlights
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { key: 'primaryColor', label: 'Primary Action Color', desc: 'Buttons, active nav highlights, KPI borders' },
                { key: 'accentColor', label: 'Secondary Accent Color', desc: 'Chart bars, brand spans, highlights' },
                { key: 'canvasColor', label: 'Canvas Base Tint', desc: 'Primary workspace surface base color' },
              ].map(item => (
                <div
                  key={item.key}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.08)',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.label}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>{item.desc}</div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                      {settings[item.key]}
                    </span>
                    <input
                      type="color"
                      aria-label={item.label}
                      value={settings[item.key] || '#B4182D'}
                      onChange={e => updateSettings({ [item.key]: e.target.value, customColorsActive: true })}
                      style={{ width: 38, height: 30, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                    />
                  </div>
                </div>
              ))}
              {settings.customColorsActive && (
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => setThemeMode(settings.themeMode)}
                >
                  Revert to Preset Theme Colors
                </button>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}>
              <BrandMark name="Typography" icon={Type} variant="blue" size={26} />
              <span>Typography &amp; Font Families</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Heading &amp; Brand Logo Font</label>
                <select
                  className="form-control"
                  value={settings.headingFont}
                  onChange={e => updateSettings({ headingFont: e.target.value })}
                >
                  {FONT_OPTIONS.heading.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Body, Sidebar &amp; Table Font</label>
                <select
                  className="form-control"
                  value={settings.bodyFont}
                  onChange={e => updateSettings({ bodyFont: e.target.value })}
                >
                  {FONT_OPTIONS.body.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Numeric &amp; Budget Monospace Font</label>
                <select
                  className="form-control"
                  value={settings.monoFont}
                  onChange={e => updateSettings({ monoFont: e.target.value })}
                >
                  {FONT_OPTIONS.mono.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}>
              <BrandMark name="Global Branding" icon={Building2} variant="green" size={26} />
              <span>Global Portal Branding</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="form-row form-row-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Brand / System Title</label>
                  <input
                    className="form-control"
                    maxLength={60}
                    value={settings.brandName}
                    onChange={e => updateSettings({ brandName: e.target.value })}
                    placeholder="INFRATRACK"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Short Logo Monogram (2-4 chars)</label>
                  <input
                    className="form-control"
                    maxLength={6}
                    value={settings.logoText}
                    onChange={e => updateSettings({ logoText: e.target.value.toUpperCase() })}
                    placeholder="IT"
                  />
                </div>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Portal Subtitle</label>
                <input
                  className="form-control"
                  maxLength={100}
                  value={settings.brandSubtitle}
                  onChange={e => updateSettings({ brandSubtitle: e.target.value })}
                  placeholder="Construction Site Management"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Custom Brand Logo (Upload or URL)</label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <input
                    className="form-control"
                    value={settings.logoUrl}
                    onChange={e => updateSettings({ logoUrl: e.target.value })}
                    placeholder="Paste image URL or upload"
                  />
                  <input
                    ref={logoInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={handleLogoUpload}
                  />
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => logoInputRef.current?.click()}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    <Upload size={14} /> Upload
                  </button>
                  {settings.logoUrl && (
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => updateSettings({ logoUrl: '' })}
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: MODULES & NEW FEATURES */}
      {activeTab === 'features' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
              <BrandMark name="Module Capabilities" icon={Layers} variant="blue" size={26} />
              <span>Platform Capabilities &amp; Feature Flags</span>
            </div>
            <span className="badge badge-green">
              {Object.values(features).filter(Boolean).length} / {FEATURE_CONTROLS.length} Features Enabled
            </span>
          </div>

          <div className="card-grid card-grid-2">
            {FEATURE_CONTROLS.map(fc => {
              const enabled = features[fc.key] !== false;
              return (
                <div
                  key={fc.key}
                  style={{
                    padding: '14px 16px',
                    borderRadius: 10,
                    background: enabled ? 'rgba(52,211,153,0.06)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${enabled ? 'rgba(52,211,153,0.32)' : 'rgba(255,255,255,0.08)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 14,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{fc.label}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', marginTop: 3, lineHeight: 1.45 }}>
                      {fc.desc}
                    </div>
                  </div>
                  <button
                    type="button"
                    className={`btn btn-sm ${enabled ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ minWidth: 84, flexShrink: 0 }}
                    onClick={() => {
                      setFeatureFlag(fc.key, !enabled);
                      showToast(`${fc.label} ${!enabled ? 'enabled' : 'disabled'}`, 'info');
                    }}
                  >
                    {enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: ROLE-BASED ACCESS CONTROL (RBAC) */}
      {activeTab === 'rbac' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
            <div>
              <div className="card-title" style={{ marginBottom: 2 }}>
                <BrandMark name="RBAC Matrix" icon={Shield} variant="green" size={26} />
                <span>Role-Based Access Control (RBAC) &amp; Portal Permissions</span>
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>
                Configure allowed routes and sidebar access live for every role. Core dashboards and Admin Settings stay protected from lockout.
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => {
                resetRbacOverrides();
                showToast('Restored default RBAC permissions across all roles', 'success');
              }}
            >
              <RotateCcw size={13} /> Reset Role Matrix
            </button>
          </div>

          {/* Role Selector Pills */}
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
            {ROLE_PRIORITY.map(rKey => {
              const cfg = ROLE_CONFIG[rKey];
              const allowedCount = getEffectiveAllowedPages(rKey, settings.rbacOverrides).length;
              return (
                <button
                  key={rKey}
                  type="button"
                  className={`btn btn-sm ${selectedRbacRole === rKey ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setSelectedRbacRole(rKey)}
                >
                  {cfg.label} ({allowedCount}/{cfg.allowedPages.length})
                </button>
              );
            })}
          </div>

          {activeRoleCfg && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{
                padding: '12px 14px',
                borderRadius: 10,
                background: 'rgba(255,255,255,0.03)',
                border: '1px solid rgba(255,255,255,0.08)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: 10,
              }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>
                    {activeRoleCfg.label} Portal ({activeRoleCfg.basePath})
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                    Department: {activeRoleCfg.department} &middot; Privilege Level: {activeRoleCfg.level} &middot; Permissions: {activeRoleCfg.permissions.join(', ')}
                  </div>
                </div>
                {customRolesForBase.length > 0 && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
                      <Users size={12} style={{ verticalAlign: 'middle' }} /> Custom Sub-Roles:
                    </span>
                    {customRolesForBase.map(cr => (
                      <span key={cr.key} className="badge badge-blue" style={{ fontSize: '0.7rem' }}>{cr.label}</span>
                    ))}
                  </div>
                )}
              </div>

              <div className="card-grid card-grid-3">
                {activeRoleCfg.allowedPages.map(pageKey => {
                  const isAllowed = effectiveAllowed.includes(pageKey);
                  const isLocked = protectedPages.has(pageKey);
                  return (
                    <div
                      key={pageKey}
                      style={{
                        padding: '10px 12px',
                        borderRadius: 8,
                        background: isAllowed ? 'rgba(37,116,169,0.12)' : 'rgba(239,68,68,0.08)',
                        border: `1px solid ${isAllowed ? 'rgba(93,173,226,0.35)' : 'rgba(239,68,68,0.32)'}`,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                          {PAGE_LABELS[pageKey] || pageKey}
                        </div>
                        <div style={{ fontSize: '0.7rem', color: 'var(--text-on-dark-muted)', fontFamily: 'var(--font-mono)' }}>
                          {activeRoleCfg.basePath}/{pageKey === 'dashboard' ? '' : pageKey}
                        </div>
                      </div>
                      {isLocked ? (
                        <span className="badge badge-grey" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}>
                          <Lock size={10} /> Core
                        </span>
                      ) : (
                        <button
                          type="button"
                          className={`btn btn-sm ${isAllowed ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ fontSize: '0.72rem', padding: '4px 10px' }}
                          onClick={() => {
                            toggleRolePageAccess(selectedRbacRole, pageKey, !isAllowed);
                            showToast(
                              `${activeRoleCfg.label}: ${PAGE_LABELS[pageKey] || pageKey} ${!isAllowed ? 'granted' : 'revoked'}`,
                              'info'
                            );
                          }}
                        >
                          {isAllowed ? 'Allowed' : 'Blocked'}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 4: DYNAMIC WORKFLOWS & GOVERNANCE */}
      {activeTab === 'workflows' && (
        <div className="card-grid card-grid-2">
          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}>
              <BrandMark name="Client Booking & Enquiries" icon={Sliders} variant="blue" size={26} />
              <span>Bookings, Slots &amp; Enquiry Workflows</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                {
                  key: 'requireAppointmentApproval',
                  label: 'Require Admin Approval for Client Bookings',
                  desc: 'Client bookings enter Pending state until accepted or rejected in Appointments & Slots',
                },
                {
                  key: 'allowClientCustomSlotRequests',
                  label: 'Allow Custom Slot Requests on Client Portal',
                  desc: 'Mirrors Add Slot request workflow on the Client Portal',
                },
                {
                  key: 'syncActiveProjectTypesOnly',
                  label: 'Enforce Active Project Category Sync',
                  desc: 'Restrict enquiry forms & filters strictly to active Project Management categories',
                },
                {
                  key: 'enforceGmailAuth',
                  label: 'Verified @gmail.com Auth Policy',
                  desc: 'Enforces @gmail.com domain validation across logins, client signups, and enquiries',
                },
              ].map(w => {
                const enabled = workflows[w.key] !== false;
                return (
                  <div
                    key={w.key}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      padding: '10px 12px',
                      borderRadius: 10,
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.08)',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{w.label}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>{w.desc}</div>
                    </div>
                    <button
                      type="button"
                      className={`btn btn-sm ${enabled ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => updateWorkflowConfig({ [w.key]: !enabled })}
                    >
                      {enabled ? 'Active' : 'Off'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 14 }}>
              <BrandMark name="Payroll & Operations" icon={Settings} variant="green" size={26} />
              <span>Payroll, Safety &amp; Reporting Workflows</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>Automatic Monthly Payroll Dispatch</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>
                    Auto-credits staff salary records once the scheduled monthly day is reached
                  </div>
                </div>
                <button
                  type="button"
                  className={`btn btn-sm ${workflows.autoPayrollEnabled !== false ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => updateWorkflowConfig({ autoPayrollEnabled: workflows.autoPayrollEnabled === false })}
                >
                  {workflows.autoPayrollEnabled !== false ? 'Enabled' : 'Paused'}
                </button>
              </div>

              <div className="form-row form-row-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Auto-Payroll Day (1–28)</label>
                  <input
                    className="form-control"
                    type="number"
                    min={1}
                    max={28}
                    value={workflows.autoPayrollDay ?? 7}
                    onChange={e => updateWorkflowConfig({ autoPayrollDay: Math.min(28, Math.max(1, Number(e.target.value) || 7)) })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Default Report Date Scope</label>
                  <select
                    className="form-control"
                    value={workflows.defaultReportDateMode || 'single'}
                    onChange={e => updateWorkflowConfig({ defaultReportDateMode: e.target.value })}
                  >
                    <option value="single">Specific Date</option>
                    <option value="range">Date Range</option>
                    <option value="all">All Dates</option>
                  </select>
                </div>
              </div>

              <div className="form-row form-row-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Strict Attendance Time Window</label>
                  <button
                    type="button"
                    className={`btn btn-sm ${workflows.enforceAttendanceTimeWindow !== false ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ width: '100%', padding: '9px 12px' }}
                    onClick={() => updateWorkflowConfig({ enforceAttendanceTimeWindow: workflows.enforceAttendanceTimeWindow === false })}
                  >
                    {workflows.enforceAttendanceTimeWindow !== false ? 'Enforced' : 'Unrestricted'}
                  </button>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Late Arrival Cutoff (24h)</label>
                  <input
                    className="form-control"
                    type="time"
                    value={workflows.attendanceLateAfter || '09:30'}
                    onChange={e => updateWorkflowConfig({ attendanceLateAfter: e.target.value || '09:30' })}
                  />
                </div>
              </div>

              <div className="form-row form-row-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Check-In Start (24h)</label>
                  <input
                    className="form-control"
                    type="time"
                    value={workflows.attendanceCheckInStart || '07:00'}
                    onChange={e => updateWorkflowConfig({ attendanceCheckInStart: e.target.value || '07:00' })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Check-In End (24h)</label>
                  <input
                    className="form-control"
                    type="time"
                    value={workflows.attendanceCheckInEnd || '11:00'}
                    onChange={e => updateWorkflowConfig({ attendanceCheckInEnd: e.target.value || '11:00' })}
                  />
                </div>
              </div>

              <div className="form-row form-row-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Check-Out Start (24h)</label>
                  <input
                    className="form-control"
                    type="time"
                    value={workflows.attendanceCheckOutStart || '16:00'}
                    onChange={e => updateWorkflowConfig({ attendanceCheckOutStart: e.target.value || '16:00' })}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Check-Out End (24h)</label>
                  <input
                    className="form-control"
                    type="time"
                    value={workflows.attendanceCheckOutEnd || '21:00'}
                    onChange={e => updateWorkflowConfig({ attendanceCheckOutEnd: e.target.value || '21:00' })}
                  />
                </div>
              </div>

              <div className="form-row form-row-2">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Default Staff Check-In Time</label>
                  <input
                    className="form-control"
                    value={workflows.attendanceDefaultCheckIn || '09:00 AM'}
                    onChange={e => updateWorkflowConfig({ attendanceDefaultCheckIn: e.target.value })}
                    placeholder="09:00 AM"
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Strict Alpha Safety Guidelines</label>
                  <button
                    type="button"
                    className={`btn btn-sm ${workflows.strictAlphaSafetyGuidelines !== false ? 'btn-primary' : 'btn-secondary'}`}
                    style={{ width: '100%', padding: '9px 12px' }}
                    onClick={() => updateWorkflowConfig({ strictAlphaSafetyGuidelines: workflows.strictAlphaSafetyGuidelines === false })}
                  >
                    {workflows.strictAlphaSafetyGuidelines !== false ? 'Strict A-Z Enforced' : 'Standard Text'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: INTEGRATION HUB */}
      {activeTab === 'integrations' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 14 }}>
            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong>Team Attendance</strong>
                <span className="badge badge-green">Synced</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.5 }}>
                Check-In: <strong>{workflows.attendanceCheckInStart || '07:00'}–{workflows.attendanceCheckInEnd || '11:00'}</strong> (Late after {workflows.attendanceLateAfter || '09:30'})
                <br />
                Active records: <strong>{Object.keys(teamAttendance).length}</strong> role-table members · Self check-in restricted to Profile views.
              </div>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong>Approvals Hub</strong>
                <span className="badge badge-green">Connected</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.5 }}>
                Total requests: <strong>{approvalRequests.length}</strong>
                <br />
                Escalated / Admin queue: <strong>{approvalRequests.filter(r => r.status === 'Escalated to Admin' || r.status === 'Pending Admin Review').length}</strong>
                <br />
                Mirrors live updates to <code>#approvals-desk</code>.
              </div>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong>Team Communication</strong>
                <span className="badge badge-green">Live</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.5 }}>
                Total messages: <strong>{chatMessages.length}</strong> across 5 channels + Direct Messages.
                <br />
                Shared across Admin, PM, Civil, Safety &amp; Material portals.
              </div>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong>AI Cost Prediction</strong>
                <span className="badge badge-blue">Ready</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.5 }}>
                Synced projects: <strong>{projects.length}</strong> · Project types: <strong>{projectTypes.length}</strong> · Active branches: <strong>{branches.length}</strong>.
                <br />
                One-click export to Approvals Hub &amp; <code>#engineering</code> chat.
              </div>
            </div>
          </div>

          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontWeight: 800, fontSize: '0.94rem', marginBottom: 8 }}>Platform Governance Summary</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.6 }}>
              All core modules share real-time state inside <code>AppContext</code> with automatic persistence and Supabase synchronization. Use the{' '}
              <strong>Role-Based Access Control</strong> tab to toggle module permissions per role, and <strong>Dynamic Workflows</strong> to adjust mandatory attendance check-in/check-out windows.
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
