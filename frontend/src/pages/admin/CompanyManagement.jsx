import { useState } from 'react';
import {
  Building2, GitBranch, Truck, Bell, Plus, Pencil, Trash2, X, Search, MapPin, Phone, Mail
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  isAlphabeticalName,
  isGmailAddress,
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
import BrandMark from '../../components/common/BrandMark';
import ValidationHint from '../../components/common/ValidationHint';
import { getActiveBranchNames } from '../../utils/locations';

const DEFAULT_BRANCH_TYPES = ['Headquarters', 'Branch Office', 'Site Office'];
const CUSTOM_BRANCH_TYPES_KEY = 'infratrack_custom_branch_types_v1';
const DEFAULT_VENDOR_CATEGORIES = [
  'Material Suppliers',
  'Equipment Rental',
  'Subcontractors',
  'Engineering Consultants',
  'Cement & Binding',
  'Metal & Rebar',
  'Aggregate & Sand',
];
const CUSTOM_VENDOR_CATEGORIES_KEY = 'infratrack_custom_vendor_categories_v1';
const DEFAULT_ALERT_CATEGORIES = ['General', 'Inventory', 'Safety', 'Finance', 'Attendance', 'Equipment'];
const CUSTOM_ALERT_CATEGORIES_KEY = 'infratrack_custom_alert_categories_v1';
const DEFAULT_ALERT_SERVICES = ['Email Notification', 'Push Alert', 'SMS Dispatch', 'Audit Trigger', 'Webhook Sync'];
const CUSTOM_ALERT_SERVICES_KEY = 'infratrack_custom_alert_services_v1';
const DEFAULT_ALERT_ROLES = ['All', 'Admin', 'Project Manager', 'Civil Engineer', 'Material Manager', 'Safety Manager'];
const CUSTOM_ALERT_ROLES_KEY = 'infratrack_custom_alert_roles_v1';

function loadStoredStringList(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(raw) ? raw.filter(t => typeof t === 'string' && t.trim()) : [];
  } catch {
    return [];
  }
}

const EMPTY_COMPANY = { name: '', tagline: '', email: '', phone: '', website: '', address: '', gst: '', pan: '', founded: '2026' };
const EMPTY_BRANCH = { companyId: 1, name: '', type: 'Branch Office', address: '', head: '', phone: '', email: '' };
const EMPTY_VENDOR = { name: '', category: 'Material Suppliers', contactPerson: '', phone: '', email: '', gst: '', site: '', status: 'Active' };
const EMPTY_ALERT = { title: '', description: '', category: '', serviceType: '', severity: 'Medium', targetRole: '', enabled: true };

export default function CompanyManagement() {
  const {
    users, customRoles,
    companies, addCompany, updateCompany, deleteCompany,
    branches, addBranch, updateBranch, deleteBranch,
    vendors, addVendor, updateVendor, deleteVendor,
    systemAlerts, addSystemAlert, updateSystemAlert, deleteSystemAlert,
  } = useApp();
  const { showToast } = useAuth();

  const [tab, setTab] = useState('companies'); // 'companies' | 'branches' | 'vendors' | 'alerts'
  const [search, setSearch] = useState('');
  const [customBranchTypes, setCustomBranchTypes] = useState(() => loadStoredStringList(CUSTOM_BRANCH_TYPES_KEY));
  const [addingBranchType, setAddingBranchType] = useState(false);
  const [newBranchType, setNewBranchType] = useState('');
  const [customVendorCategories, setCustomVendorCategories] = useState(() => loadStoredStringList(CUSTOM_VENDOR_CATEGORIES_KEY));
  const [addingVendorCategory, setAddingVendorCategory] = useState(false);
  const [newVendorCategory, setNewVendorCategory] = useState('');
  const [customAlertCategories, setCustomAlertCategories] = useState(() => loadStoredStringList(CUSTOM_ALERT_CATEGORIES_KEY));
  const [customAlertServices, setCustomAlertServices] = useState(() => loadStoredStringList(CUSTOM_ALERT_SERVICES_KEY));
  const [customAlertRoles, setCustomAlertRoles] = useState(() => loadStoredStringList(CUSTOM_ALERT_ROLES_KEY));
  const [alertCustomToggle, setAlertCustomToggle] = useState({ category: false, serviceType: false, targetRole: false });
  const [alertCustomInput, setAlertCustomInput] = useState({ category: '', serviceType: '', targetRole: '' });

  // Modal state: { entity: 'company' | 'branch' | 'vendor' | 'alert', mode: 'add' | 'edit', item: object | null }
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});

  const pmUsers = users.filter(u => u.role === 'pm');
  const activeBranchLocations = getActiveBranchNames(branches);

  const branchTypeOptions = [...new Set([
    ...DEFAULT_BRANCH_TYPES,
    ...customBranchTypes,
    ...branches.map(b => b.type).filter(Boolean),
    ...(form.type ? [form.type] : []),
  ])];
  const vendorCategoryOptions = [...new Set([
    ...DEFAULT_VENDOR_CATEGORIES,
    ...customVendorCategories,
    ...vendors.map(v => v.category).filter(Boolean),
    ...(form.category ? [form.category] : []),
  ])];
  const alertCategoryOptions = [...new Set([
    ...DEFAULT_ALERT_CATEGORIES,
    ...customAlertCategories,
    ...systemAlerts.map(a => a.category).filter(Boolean),
    ...(form.category ? [form.category] : []),
  ])];
  const alertServiceOptions = [...new Set([
    ...DEFAULT_ALERT_SERVICES,
    ...customAlertServices,
    ...systemAlerts.map(a => a.serviceType).filter(Boolean),
    ...(form.serviceType ? [form.serviceType] : []),
  ])];
  const alertRoleOptions = [...new Set([
    ...DEFAULT_ALERT_ROLES,
    ...(customRoles || []).map(r => r.label).filter(r => isAlphabeticalName(r || '')),
    ...customAlertRoles,
    ...systemAlerts.map(a => a.targetRole).filter(r => isAlphabeticalName(r || '')),
    ...(form.targetRole && isAlphabeticalName(form.targetRole) ? [form.targetRole] : []),
  ])];

  function handleAddCustomAlertOption(field) {
    const clean = (alertCustomInput[field] || '').trim();
    if (!clean) {
      showToast('Please enter a custom option name.', 'error');
      return;
    }
    if (field === 'targetRole' && !isAlphabeticalName(clean)) {
      showToast('Target Role must contain alphabetical characters only (no numbers or special characters).', 'error');
      return;
    }
    const configMap = {
      category: {
        existing: alertCategoryOptions,
        list: customAlertCategories,
        setter: setCustomAlertCategories,
        key: CUSTOM_ALERT_CATEGORIES_KEY,
        label: 'category',
      },
      serviceType: {
        existing: alertServiceOptions,
        list: customAlertServices,
        setter: setCustomAlertServices,
        key: CUSTOM_ALERT_SERVICES_KEY,
        label: 'service type',
      },
      targetRole: {
        existing: alertRoleOptions,
        list: customAlertRoles,
        setter: setCustomAlertRoles,
        key: CUSTOM_ALERT_ROLES_KEY,
        label: 'target role',
      },
    };
    const cfg = configMap[field];
    if (!cfg) return;
    if (!cfg.existing.some(item => item.toLowerCase() === clean.toLowerCase())) {
      const next = [...cfg.list, clean];
      cfg.setter(next);
      try {
        localStorage.setItem(cfg.key, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    }
    setForm(f => ({ ...f, [field]: clean }));
    setAlertCustomInput(prev => ({ ...prev, [field]: '' }));
    setAlertCustomToggle(prev => ({ ...prev, [field]: false }));
    showToast(`Added custom alert ${cfg.label} "${clean}"!`, 'success');
  }

  function handleRemoveCustomAlertOption(field, value) {
    const configMap = {
      category: { list: customAlertCategories, setter: setCustomAlertCategories, key: CUSTOM_ALERT_CATEGORIES_KEY },
      serviceType: { list: customAlertServices, setter: setCustomAlertServices, key: CUSTOM_ALERT_SERVICES_KEY },
      targetRole: { list: customAlertRoles, setter: setCustomAlertRoles, key: CUSTOM_ALERT_ROLES_KEY },
    };
    const cfg = configMap[field];
    if (!cfg) return;
    const next = cfg.list.filter(item => item !== value);
    cfg.setter(next);
    try {
      localStorage.setItem(cfg.key, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    if (form[field] === value) {
      setForm(f => ({ ...f, [field]: '' }));
    }
    showToast(`Removed custom option "${value}"`, 'info');
  }

  function handleAddCustomVendorCategory() {
    const clean = newVendorCategory.trim();
    if (!clean) {
      showToast('Enter a vendor category name.', 'error');
      return;
    }
    if (!vendorCategoryOptions.some(c => c.toLowerCase() === clean.toLowerCase())) {
      const next = [...customVendorCategories, clean];
      setCustomVendorCategories(next);
      try {
        localStorage.setItem(CUSTOM_VENDOR_CATEGORIES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    }
    setForm(f => ({ ...f, category: clean }));
    setNewVendorCategory('');
    setAddingVendorCategory(false);
    showToast(`Vendor category "${clean}" added!`, 'success');
  }

  function handleRemoveCustomVendorCategory(catName) {
    const next = customVendorCategories.filter(c => c !== catName);
    setCustomVendorCategories(next);
    try {
      localStorage.setItem(CUSTOM_VENDOR_CATEGORIES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    if (form.category === catName) {
      setForm(f => ({ ...f, category: DEFAULT_VENDOR_CATEGORIES[0] }));
    }
    showToast(`Removed custom category "${catName}"`, 'info');
  }

  function handleAddCustomBranchType() {
    const clean = newBranchType.trim();
    if (!clean) {
      showToast('Enter a branch type name.', 'error');
      return;
    }
    if (!branchTypeOptions.some(t => t.toLowerCase() === clean.toLowerCase())) {
      const next = [...customBranchTypes, clean];
      setCustomBranchTypes(next);
      try {
        localStorage.setItem(CUSTOM_BRANCH_TYPES_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    }
    setForm(f => ({ ...f, type: clean }));
    setNewBranchType('');
    setAddingBranchType(false);
    showToast(`Branch type "${clean}" added!`, 'success');
  }

  function handleRemoveCustomBranchType(typeName) {
    const next = customBranchTypes.filter(t => t !== typeName);
    setCustomBranchTypes(next);
    try {
      localStorage.setItem(CUSTOM_BRANCH_TYPES_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
    if (form.type === typeName) {
      setForm(f => ({ ...f, type: DEFAULT_BRANCH_TYPES[0] }));
    }
    showToast(`Removed custom branch type "${typeName}"`, 'info');
  }

  function openAddModal(entity) {
    setAddingBranchType(false);
    setNewBranchType('');
    setAddingVendorCategory(false);
    setNewVendorCategory('');
    setAlertCustomToggle({ category: false, serviceType: false, targetRole: false });
    setAlertCustomInput({ category: '', serviceType: '', targetRole: '' });
    if (entity === 'company') setForm(EMPTY_COMPANY);
    else if (entity === 'branch') setForm({
      ...EMPTY_BRANCH,
      companyId: companies[0]?.id || 1,
      head: pmUsers[0]?.name || '',
    });
    else if (entity === 'vendor') setForm({
      ...EMPTY_VENDOR,
      site: activeBranchLocations[0] || '',
    });
    else if (entity === 'alert') setForm(EMPTY_ALERT);
    setModal({ entity, mode: 'add', item: null });
  }

  function openEditModal(entity, item) {
    setAddingBranchType(false);
    setNewBranchType('');
    setAddingVendorCategory(false);
    setNewVendorCategory('');
    setAlertCustomToggle({ category: false, serviceType: false, targetRole: false });
    setAlertCustomInput({ category: '', serviceType: '', targetRole: '' });
    setForm({ ...item });
    setModal({ entity, mode: 'edit', item });
  }

  async function handleModalSubmit(e) {
    e.preventDefault();
    if (!modal) return;
    const { entity, mode, item } = modal;

    if (entity === 'company') {
      if (!isAlphabeticalName(form.name || '')) {
        showToast('Company Name must contain alphabets only.', 'error');
        return;
      }
      if (!isGmailAddress(form.email || '')) {
        showToast(GMAIL_ONLY_ERROR, 'error');
        return;
      }
      if (!isValidIndianPhone(form.phone || '')) {
        showToast('Phone number must be exactly 10 digits starting with 6, 7, 8, or 9.', 'error');
        return;
      }
      if (!form.website?.trim()) {
        showToast('Website is required.', 'error');
        return;
      }
      if (!form.gst?.trim()) {
        showToast('GST number is required.', 'error');
        return;
      }
      if (!form.pan?.trim()) {
        showToast('PAN number is required.', 'error');
        return;
      }
      if (!form.address?.trim()) {
        showToast('Registered Address is required.', 'error');
        return;
      }
      const res = mode === 'edit'
        ? await updateCompany(item.id || item.company_id, form)
        : await addCompany(form);
      if (res?.ok === false) return;
      showToast(`Company ${mode === 'edit' ? 'updated' : 'added'}!`, 'success');
    } else if (entity === 'branch') {
      if (!form.name?.trim()) { showToast('Branch Name is required', 'error'); return; }
      if (!form.type?.trim()) { showToast('Branch Type is required', 'error'); return; }
      if (!form.address?.trim()) { showToast('Branch Address is required', 'error'); return; }
      if (!isValidIndianPhone(form.phone || '')) {
        showToast('Branch phone number must be exactly 10 digits starting with 6, 7, 8, or 9.', 'error');
        return;
      }
      if (!form.head?.trim()) {
        showToast('Please select a Project Manager as Branch Head.', 'error');
        return;
      }
      const res = mode === 'edit' ? await updateBranch(item.id, form) : await addBranch(form);
      if (res?.ok === false) return;
      showToast(`Sub-branch ${mode === 'edit' ? 'updated' : 'added'}!`, 'success');
    } else if (entity === 'vendor') {
      if (!form.name?.trim()) { showToast('Vendor Name is required.', 'error'); return; }
      if (!form.category?.trim()) { showToast('Vendor Category is required.', 'error'); return; }
      if (!form.contactPerson?.trim()) { showToast('Contact Person Name is required.', 'error'); return; }
      if (!isValidIndianPhone(form.phone || '')) {
        showToast('Vendor phone number must be exactly 10 digits starting with 6, 7, 8, or 9.', 'error');
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(form.email || '').trim())) {
        showToast('Valid Vendor Email is required.', 'error');
        return;
      }
      if (!form.gst?.trim()) { showToast('GST Number is required.', 'error'); return; }
      if (!form.status?.trim()) { showToast('Vendor status is required.', 'error'); return; }
      const res = mode === 'edit' ? await updateVendor(item.id, form) : await addVendor(form);
      if (res?.ok === false) return;
      showToast(`Vendor ${mode === 'edit' ? 'updated' : 'added'}!`, 'success');
    } else if (entity === 'alert') {
      if (!isAlphabeticalName(form.title || '')) {
        showToast('Alert Title is required and must contain alphabetical characters only (no numbers or special characters).', 'error');
        return;
      }
      if (!form.category?.trim()) {
        showToast('Alert Category is required.', 'error');
        return;
      }
      if (!form.serviceType?.trim()) {
        showToast('Service Type is required.', 'error');
        return;
      }
      if (!form.severity?.trim()) {
        showToast('Severity is required.', 'error');
        return;
      }
      if (!isAlphabeticalName(form.targetRole || '')) {
        showToast('Target Role is required and must contain alphabetical characters only (no numbers or special characters).', 'error');
        return;
      }
      if (!isAlphabeticalName(form.description || '')) {
        showToast('Rule Description is required and must contain alphabetical characters only (no numbers or special characters).', 'error');
        return;
      }
      const res = mode === 'edit' ? await updateSystemAlert(item.id, form) : await addSystemAlert(form);
      if (res?.ok === false) return;
      showToast(`System alert ${mode === 'edit' ? 'updated' : 'created'}!`, 'success');
    }

    setModal(null);
  }

  const q = search.trim().toLowerCase();
  const filteredCompanies = companies.filter(c => !q || c.name?.toLowerCase().includes(q) || c.address?.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q));
  const filteredBranches = branches.filter(b => !q || b.name?.toLowerCase().includes(q) || b.address?.toLowerCase().includes(q) || b.head?.toLowerCase().includes(q));
  const filteredVendors = vendors.filter(v => !q || v.name?.toLowerCase().includes(q) || v.category?.toLowerCase().includes(q) || v.site?.toLowerCase().includes(q));
  const filteredAlerts = systemAlerts.filter(a => !q || a.title?.toLowerCase().includes(q) || a.category?.toLowerCase().includes(q));

  const addButtonConfig = {
    companies: { label: 'Add Company', entity: 'company' },
    branches: { label: 'Add Sub-Branch', entity: 'branch' },
    vendors: { label: 'Add Vendor', entity: 'vendor' },
    alerts: { label: 'Create System Alert', entity: 'alert' },
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Company Management" icon={Building2} variant="blue" size={32} />
            <span>Company Management</span>
          </div>
          <div className="page-subtitle">
            Manage parent &amp; subsidiary companies, sub-branches, approved vendors, and custom system alerts
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => openAddModal(addButtonConfig[tab].entity)}
        >
          <Plus size={15} /> {addButtonConfig[tab].label}
        </button>
      </div>

      {/* Overview KPI Strip */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 18 }}>
        <div className="stat-card blue" onClick={() => setTab('companies')} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
          <div className="stat-label">Registered Companies</div>
          <div className="stat-value">{companies.length}</div>
          <div className="stat-meta">Primary &amp; Group Entities</div>
        </div>
        <div className="stat-card green" onClick={() => setTab('branches')} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
          <div className="stat-label">Sub-Branches</div>
          <div className="stat-value">{branches.length}</div>
          <div className="stat-meta">HQ &amp; Regional Offices</div>
        </div>
        <div className="stat-card yellow" onClick={() => setTab('vendors')} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
          <div className="stat-label">Approved Vendors</div>
          <div className="stat-value">{vendors.length}</div>
          <div className="stat-meta">{vendors.filter(v => v.status === 'Preferred').length} preferred suppliers</div>
        </div>
        <div className="stat-card red" onClick={() => setTab('alerts')} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>
          <div className="stat-label">System Alerts</div>
          <div className="stat-value">{systemAlerts.filter(a => a.enabled).length}/{systemAlerts.length}</div>
          <div className="stat-meta">Active alert rules</div>
        </div>
      </div>

      {/* Tabs + Search */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
        <div className="tabs" style={{ marginBottom: 0 }}>
          {[
            { key: 'companies', label: `Companies (${companies.length})`, Icon: Building2 },
            { key: 'branches', label: `Sub-Branches (${branches.length})`, Icon: GitBranch },
            { key: 'vendors', label: `Vendors (${vendors.length})`, Icon: Truck },
            { key: 'alerts', label: `System Alerts (${systemAlerts.length})`, Icon: Bell },
          ].map(({ key, label, Icon }) => (
            <button
              key={key}
              type="button"
              className={`tab ${tab === key ? 'active' : ''}`}
              onClick={() => setTab(key)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>

        <div className="search-bar" style={{ minWidth: 230 }}>
          <Search size={14} color="var(--text-on-dark-muted)" />
          <input placeholder={`Search ${tab}...`} value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {/* TAB 1: COMPANIES */}
      {tab === 'companies' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filteredCompanies.map((c, idx) => (
            <div key={c.id || c.company_id || idx} className="card">
              <div style={{ display: 'flex', gap: 22, flexWrap: 'wrap', alignItems: 'flex-start' }}>
                <div style={{
                  width: 78, height: 78, background: 'var(--col-brick)', borderRadius: 14,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '1.6rem', fontWeight: 800, flexShrink: 0, color: '#fff',
                }}>
                  {(c.name || 'IT').slice(0, 2).toUpperCase()}
                </div>
                <div style={{ flex: 1, minWidth: 240 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '1.25rem', fontWeight: 800 }}>{c.name}</span>
                        {idx === 0 && <span className="badge badge-blue">Primary Entity</span>}
                      </div>
                      <div style={{ color: 'var(--col-mortar)', marginTop: 2, fontSize: '0.84rem' }}>{c.tagline || 'Construction & Infrastructure Partner'}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditModal('company', c)}>
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          if (companies.length <= 1) {
                            showToast('At least one primary company entity must remain registered.', 'error');
                            return;
                          }
                          deleteCompany(c.id || c.company_id);
                          showToast(`Removed company "${c.name}"`, 'warning');
                        }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 8, marginTop: 14, fontSize: '0.83rem' }}>
                    <div><span style={{ color: 'var(--text-on-dark-muted)' }}>Email:</span> <strong>{c.email}</strong></div>
                    <div><span style={{ color: 'var(--text-on-dark-muted)' }}>Phone:</span> <strong className="text-mono">{c.phone}</strong></div>
                    <div><span style={{ color: 'var(--text-on-dark-muted)' }}>Website:</span> <strong>{c.website || '-'}</strong></div>
                    <div><span style={{ color: 'var(--text-on-dark-muted)' }}>GST No:</span> <strong className="text-mono">{c.gst || '-'}</strong></div>
                    <div><span style={{ color: 'var(--text-on-dark-muted)' }}>PAN No:</span> <strong className="text-mono">{c.pan || '-'}</strong></div>
                    <div><span style={{ color: 'var(--text-on-dark-muted)' }}>Founded:</span> <strong className="text-mono">{c.founded || '-'}</strong></div>
                  </div>
                  <div style={{ marginTop: 8, fontSize: '0.82rem', color: 'var(--text-on-dark-muted)' }}>
                    <MapPin size={13} style={{ verticalAlign: 'middle', marginRight: 4 }} /> {c.address}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 2: SUB-BRANCHES */}
      {tab === 'branches' && (
        <div className="card-grid card-grid-auto">
          {filteredBranches.map(b => (
            <div key={b.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <BrandMark name={b.name} icon={GitBranch} variant="blue" size={38} />
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.96rem' }}>{b.name}</div>
                    <span className={`badge ${b.type === 'Headquarters' ? 'badge-green' : 'badge-blue'}`} style={{ marginTop: 3 }}>
                      {b.type}
                    </span>
                  </div>
                </div>
              </div>
              <div style={{ fontSize: '0.82rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.65 }}>
                <div><MapPin size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> {b.address}</div>
                <div>Branch Head: <strong style={{ color: 'var(--text-on-dark)' }}>{b.head}</strong></div>
                <div><Phone size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> <span className="text-mono">{b.phone}</span></div>
                {b.email && <div><Mail size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} /> {b.email}</div>}
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 'auto', paddingTop: 8, borderTop: '1px solid rgba(148,163,184,0.14)' }}>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditModal('branch', b)}>
                  <Pencil size={13} /> Edit
                </button>
                <button
                  type="button"
                  className="btn btn-sm btn-danger"
                  onClick={() => { deleteBranch(b.id); showToast(`Removed branch "${b.name}"`, 'warning'); }}
                >
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 3: VENDORS */}
      {tab === 'vendors' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Vendor Name</th>
                <th>Category</th>
                <th>Contact Person</th>
                <th>Phone</th>
                <th>Email</th>
                <th>Site / Location</th>
                <th>GST No.</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredVendors.map(v => (
                <tr key={v.id}>
                  <td style={{ fontWeight: 700 }}>{v.name}</td>
                  <td>{v.category}</td>
                  <td>{v.contactPerson}</td>
                  <td className="text-mono">{v.phone}</td>
                  <td className="text-xs">{v.email}</td>
                  <td>{v.site}</td>
                  <td className="text-mono text-xs">{v.gst || '-'}</td>
                  <td>
                    <span className={`badge ${v.status === 'Preferred' ? 'badge-green' : v.status === 'Active' ? 'badge-blue' : v.status === 'Inactive' ? 'badge-red' : 'badge-yellow'}`}>
                      {v.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditModal('vendor', v)}>
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => { deleteVendor(v.id); showToast(`Removed vendor "${v.name}"`, 'warning'); }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: CUSTOM SYSTEM ALERTS */}
      {tab === 'alerts' && (
        <div className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filteredAlerts.map(a => (
              <div
                key={a.id}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  gap: 14, padding: '12px 14px', borderRadius: 10,
                  background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(148,163,184,0.14)',
                  flexWrap: 'wrap',
                }}
              >
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.92rem' }}>{a.title}</span>
                    <span className="badge badge-blue">{a.category}</span>
                    {a.serviceType && <span className="badge badge-green">{a.serviceType}</span>}
                    <span className={`badge ${a.severity === 'Critical' || a.severity === 'High' ? 'badge-red' : 'badge-yellow'}`}>
                      {a.severity}
                    </span>
                    <span className="badge badge-grey">Target: {a.targetRole?.toUpperCase()}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginTop: 4 }}>{a.description}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <button
                    type="button"
                    aria-label={`Toggle ${a.title}`}
                    onClick={() => {
                      updateSystemAlert(a.id, { enabled: !a.enabled });
                      showToast(`${a.title} ${!a.enabled ? 'enabled' : 'paused'}`, 'success');
                    }}
                    style={{
                      width: 44, height: 24, borderRadius: 12,
                      background: a.enabled ? 'var(--col-green)' : 'rgba(148,163,184,0.28)',
                      position: 'relative', cursor: 'pointer', flexShrink: 0,
                    }}
                  >
                    <div style={{
                      position: 'absolute', top: 2, left: a.enabled ? 22 : 2,
                      width: 20, height: 20, borderRadius: 10, background: '#fff', transition: 'left 0.2s',
                    }} />
                  </button>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditModal('alert', a)}>
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => { deleteSystemAlert(a.id); showToast(`Deleted alert "${a.title}"`, 'warning'); }}
                  >
                    <Trash2 size={13} /> Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* UNIFIED ACCESSIBLE ADD / EDIT MODAL */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 580 }}>
            <div className="modal-header">
              <div className="modal-title">
                {modal.mode === 'edit' ? 'Edit' : 'Add'}{' '}
                {modal.entity === 'company' ? 'Company' : modal.entity === 'branch' ? 'Sub-Branch' : modal.entity === 'vendor' ? 'Vendor' : 'System Alert'}
              </div>
              <button type="button" className="btn-icon" onClick={() => setModal(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleModalSubmit}>
              <div className="modal-body">
                {modal.entity === 'company' && (
                  <>
                    <div className="form-row form-row-2">
                      <div className="form-group">
                        <label className="form-label">Company Name * (Alphabets only)</label>
                        <input
                          className="form-control"
                          value={form.name || ''}
                          onChange={e => setForm(f => ({ ...f, name: normalizeAlphaInput(e.target.value) }))}
                          pattern={ALPHA_NAME_PATTERN}
                          title={ALPHA_NAME_ERROR}
                          placeholder="e.g. InfraTrack Construction"
                          required
                        />
                        <ValidationHint message={getAlphaNameHint(form.name)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Tagline</label>
                        <input className="form-control" value={form.tagline || ''} onChange={e => setForm(f => ({ ...f, tagline: e.target.value }))} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Email * (@gmail.com)</label>
                        <input
                          className="form-control"
                          type="email"
                          value={form.email || ''}
                          onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                          pattern={GMAIL_PATTERN}
                          title={GMAIL_ONLY_ERROR}
                          placeholder="company@gmail.com"
                          required
                        />
                        <ValidationHint message={getGmailHint(form.email)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Phone * (10 digits, 6–9)</label>
                        <input
                          className="form-control"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={form.phone || ''}
                          onChange={e => setForm(f => ({ ...f, phone: normalizeIndianPhoneInput(e.target.value) }))}
                          pattern={INDIAN_PHONE_PATTERN}
                          title={PHONE_FORMAT_ERROR}
                          placeholder="9876543210"
                          required
                        />
                        <ValidationHint message={getIndianPhoneHint(form.phone)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Website *</label>
                        <input
                          className="form-control"
                          value={form.website || ''}
                          onChange={e => setForm(f => ({ ...f, website: e.target.value }))}
                          placeholder="www.company.com"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Founded Year</label>
                        <input className="form-control" value={form.founded || ''} onChange={e => setForm(f => ({ ...f, founded: e.target.value }))} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">GST No. *</label>
                        <input
                          className="form-control"
                          value={form.gst || ''}
                          onChange={e => setForm(f => ({ ...f, gst: e.target.value.toUpperCase() }))}
                          placeholder="24AAACU1234A1Z5"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">PAN No. *</label>
                        <input
                          className="form-control"
                          value={form.pan || ''}
                          onChange={e => setForm(f => ({ ...f, pan: e.target.value.toUpperCase() }))}
                          placeholder="ABCDE1234F"
                          required
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Registered Address *</label>
                      <textarea
                        className="form-control"
                        value={form.address || ''}
                        onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                        placeholder="Full registered company address"
                        required
                      />
                    </div>
                  </>
                )}

                {modal.entity === 'branch' && (
                  <>
                    <div className="form-row form-row-2">
                      <div className="form-group">
                        <label className="form-label">Branch Name *</label>
                        <input
                          className="form-control"
                          value={form.name || ''}
                          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                          placeholder="e.g. Surat Regional Office"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                          <label className="form-label" style={{ marginBottom: 0 }}>Branch Type *</label>
                          <button
                            type="button"
                            onClick={() => setAddingBranchType(v => !v)}
                            style={{ background: 'none', border: 'none', color: 'var(--col-mortar)', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            {addingBranchType ? 'Cancel' : '+ Custom Type'}
                          </button>
                        </div>
                        <select
                          className="form-control"
                          value={form.type || 'Branch Office'}
                          onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                          required
                        >
                          {branchTypeOptions.map(t => <option key={t} value={t}>{t}</option>)}
                        </select>
                        {addingBranchType && (
                          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                            <input
                              className="form-control"
                              value={newBranchType}
                              onChange={e => setNewBranchType(e.target.value)}
                              placeholder="Enter custom branch type..."
                              maxLength={60}
                              style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                            />
                            <button type="button" className="btn btn-sm btn-primary" onClick={handleAddCustomBranchType}>
                              Add
                            </button>
                          </div>
                        )}
                        {customBranchTypes.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                            {customBranchTypes.map(ct => (
                              <span
                                key={ct}
                                className="badge badge-blue"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}
                              >
                                <span>{ct}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomBranchType(ct)}
                                  aria-label={`Remove ${ct}`}
                                  style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                                >
                                  <X size={11} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="form-group">
                        <label className="form-label">Branch Head (Project Manager) *</label>
                        <select
                          className="form-control"
                          value={form.head || ''}
                          onChange={e => setForm(f => ({ ...f, head: e.target.value }))}
                          required
                        >
                          <option value="">
                            {pmUsers.length === 0 ? 'No Project Managers available' : 'Select Project Manager'}
                          </option>
                          {pmUsers.map(pm => (
                            <option key={pm.id || pm.email} value={pm.name}>
                              {pm.name}{pm.roleLabel && pm.roleLabel !== 'Project Manager' ? ` (${pm.roleLabel})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Phone * (10 digits, 6–9)</label>
                        <input
                          className="form-control"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={form.phone || ''}
                          onChange={e => setForm(f => ({ ...f, phone: normalizeIndianPhoneInput(e.target.value) }))}
                          pattern={INDIAN_PHONE_PATTERN}
                          title={PHONE_FORMAT_ERROR}
                          placeholder="9876543210"
                          required
                        />
                        <ValidationHint message={getIndianPhoneHint(form.phone)} />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Branch Email (Optional)</label>
                      <input
                        className="form-control"
                        type="text"
                        value={form.email || ''}
                        onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                        placeholder="Optional contact email"
                      />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Address *</label>
                      <textarea
                        className="form-control"
                        value={form.address || ''}
                        onChange={e => setForm(f => ({ ...f, address: e.target.value }))}
                        placeholder="Full sub-branch street address"
                        required
                      />
                    </div>
                  </>
                )}

                {modal.entity === 'vendor' && (
                  <>
                    <div className="form-row form-row-2">
                      <div className="form-group">
                        <label className="form-label">Vendor Name *</label>
                        <input
                          className="form-control"
                          value={form.name || ''}
                          onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                          placeholder="e.g. Ultratech Cement Distributors"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                          <label className="form-label" style={{ marginBottom: 0 }}>Category *</label>
                          <button
                            type="button"
                            onClick={() => setAddingVendorCategory(v => !v)}
                            style={{ background: 'none', border: 'none', color: 'var(--col-mortar)', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            {addingVendorCategory ? 'Cancel' : '+ Custom Category'}
                          </button>
                        </div>
                        <select
                          className="form-control"
                          value={form.category || DEFAULT_VENDOR_CATEGORIES[0]}
                          onChange={e => {
                            if (e.target.value === '__custom__') {
                              setAddingVendorCategory(true);
                            } else {
                              setForm(f => ({ ...f, category: e.target.value }));
                            }
                          }}
                          required
                        >
                          {vendorCategoryOptions.map(c => (
                            <option key={c} value={c}>{c}</option>
                          ))}
                          <option value="__custom__">+ Add Custom Category...</option>
                        </select>
                        {addingVendorCategory && (
                          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                            <input
                              className="form-control"
                              value={newVendorCategory}
                              onChange={e => setNewVendorCategory(e.target.value)}
                              placeholder="e.g. HVAC Contractors"
                              maxLength={60}
                              style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                            />
                            <button type="button" className="btn btn-sm btn-primary" onClick={handleAddCustomVendorCategory}>
                              Add
                            </button>
                          </div>
                        )}
                        {customVendorCategories.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                            {customVendorCategories.map(cc => (
                              <span
                                key={cc}
                                className="badge badge-blue"
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}
                              >
                                <span>{cc}</span>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveCustomVendorCategory(cc)}
                                  aria-label={`Remove ${cc}`}
                                  style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                                >
                                  <X size={11} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="form-group">
                        <label className="form-label">Contact Person Name *</label>
                        <input
                          className="form-control"
                          value={form.contactPerson || ''}
                          onChange={e => setForm(f => ({ ...f, contactPerson: e.target.value }))}
                          placeholder="Full name"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Phone * (10 digits, 6–9)</label>
                        <input
                          className="form-control"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          value={form.phone || ''}
                          onChange={e => setForm(f => ({ ...f, phone: normalizeIndianPhoneInput(e.target.value) }))}
                          pattern={INDIAN_PHONE_PATTERN}
                          title={PHONE_FORMAT_ERROR}
                          placeholder="9876543210"
                          required
                        />
                        <ValidationHint message={getIndianPhoneHint(form.phone)} />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Email *</label>
                        <input
                          className="form-control"
                          type="email"
                          value={form.email || ''}
                          onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                          pattern="[^\s@]+@[^\s@]+\.[^\s@]+"
                          title="Enter a valid vendor email address"
                          placeholder="vendor@company.com"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">GST Number *</label>
                        <input
                          className="form-control"
                          value={form.gst || ''}
                          onChange={e => setForm(f => ({ ...f, gst: e.target.value.toUpperCase() }))}
                          placeholder="24AAACU1234A1Z5"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Site Location *</label>
                        <select
                          className="form-control"
                          value={form.site || ''}
                          onChange={e => setForm(f => ({ ...f, site: e.target.value }))}
                          required
                        >
                          {activeBranchLocations.length === 0 ? (
                            <option value="">No active sub-branches configured</option>
                          ) : (
                            <>
                              {!activeBranchLocations.includes(form.site) && (
                                <option value="">Select active sub-branch...</option>
                              )}
                              {activeBranchLocations.map(loc => (
                                <option key={loc} value={loc}>{loc}</option>
                              ))}
                            </>
                          )}
                        </select>
                      </div>
                      <div className="form-group">
                        <label className="form-label">Active Status *</label>
                        <div style={{
                          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                          gap: 10, padding: '8px 12px', borderRadius: 8,
                          background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(148,163,184,0.2)',
                        }}>
                          <span style={{ fontSize: '0.84rem', fontWeight: 700, color: form.status === 'Inactive' || form.status === 'On Hold' ? 'var(--text-on-dark-muted)' : 'var(--col-mortar)' }}>
                            {form.status === 'Inactive' || form.status === 'On Hold' ? 'Inactive' : (form.status || 'Active')}
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={form.status !== 'Inactive' && form.status !== 'On Hold'}
                            aria-label="Vendor Active Status"
                            onClick={() => setForm(f => ({
                              ...f,
                              status: (f.status === 'Inactive' || f.status === 'On Hold') ? 'Active' : 'Inactive',
                            }))}
                            style={{
                              width: 44, height: 24, borderRadius: 12,
                              background: (form.status !== 'Inactive' && form.status !== 'On Hold') ? 'var(--col-green)' : 'rgba(148,163,184,0.32)',
                              position: 'relative', cursor: 'pointer', flexShrink: 0, transition: 'background 0.2s',
                            }}
                          >
                            <div style={{
                              position: 'absolute', top: 2,
                              left: (form.status !== 'Inactive' && form.status !== 'On Hold') ? 22 : 2,
                              width: 20, height: 20, borderRadius: 10, background: '#fff', transition: 'left 0.2s',
                            }} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {modal.entity === 'alert' && (
                  <>
                    <div className="form-group">
                      <label className="form-label">Alert Title * (Alphabetical characters only)</label>
                      <input
                        className="form-control"
                        value={form.title || ''}
                        onChange={e => {
                          const val = e.target.value;
                          if (/[^a-zA-Z\s]/.test(val)) {
                            showToast('Alert Title allows alphabetical characters only (numbers and special characters are rejected).', 'error');
                          }
                          setForm(f => ({ ...f, title: normalizeAlphaInput(val) }));
                        }}
                        pattern={ALPHA_NAME_PATTERN}
                        title={ALPHA_NAME_ERROR}
                        placeholder="e.g. Low Stock Alert"
                        required
                      />
                      <ValidationHint message={getAlphaNameHint(form.title)} />
                    </div>
                    <div className="form-row form-row-2">
                      <div className="form-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                          <label className="form-label" style={{ marginBottom: 0 }}>Category *</label>
                          <button
                            type="button"
                            onClick={() => setAlertCustomToggle(t => ({ ...t, category: !t.category }))}
                            style={{ background: 'none', border: 'none', color: 'var(--col-mortar)', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            {alertCustomToggle.category ? 'Cancel' : '+ Custom Category'}
                          </button>
                        </div>
                        <select
                          className="form-control"
                          value={form.category || ''}
                          onChange={e => {
                            if (e.target.value === '__custom__') {
                              setAlertCustomToggle(t => ({ ...t, category: true }));
                            } else {
                              setForm(f => ({ ...f, category: e.target.value }));
                            }
                          }}
                          required
                        >
                          <option value="">Select Category</option>
                          {alertCategoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                          <option value="__custom__">+ Add Custom Category...</option>
                        </select>
                        {alertCustomToggle.category && (
                          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                            <input
                              className="form-control"
                              value={alertCustomInput.category}
                              onChange={e => setAlertCustomInput(i => ({ ...i, category: e.target.value }))}
                              placeholder="Enter custom category"
                              maxLength={60}
                              style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                            />
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAddCustomAlertOption('category')}>
                              Add
                            </button>
                          </div>
                        )}
                        {customAlertCategories.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                            {customAlertCategories.map(item => (
                              <span key={item} className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}>
                                <span>{item}</span>
                                <button type="button" onClick={() => handleRemoveCustomAlertOption('category', item)} aria-label={`Remove ${item}`} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}>
                                  <X size={11} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="form-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                          <label className="form-label" style={{ marginBottom: 0 }}>Service Type *</label>
                          <button
                            type="button"
                            onClick={() => setAlertCustomToggle(t => ({ ...t, serviceType: !t.serviceType }))}
                            style={{ background: 'none', border: 'none', color: 'var(--col-mortar)', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            {alertCustomToggle.serviceType ? 'Cancel' : '+ Custom Service'}
                          </button>
                        </div>
                        <select
                          className="form-control"
                          value={form.serviceType || ''}
                          onChange={e => {
                            if (e.target.value === '__custom__') {
                              setAlertCustomToggle(t => ({ ...t, serviceType: true }));
                            } else {
                              setForm(f => ({ ...f, serviceType: e.target.value }));
                            }
                          }}
                          required
                        >
                          <option value="">Select Service Type</option>
                          {alertServiceOptions.map(s => <option key={s} value={s}>{s}</option>)}
                          <option value="__custom__">+ Add Custom Service...</option>
                        </select>
                        {alertCustomToggle.serviceType && (
                          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                            <input
                              className="form-control"
                              value={alertCustomInput.serviceType}
                              onChange={e => setAlertCustomInput(i => ({ ...i, serviceType: e.target.value }))}
                              placeholder="Enter custom service type"
                              maxLength={60}
                              style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                            />
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAddCustomAlertOption('serviceType')}>
                              Add
                            </button>
                          </div>
                        )}
                        {customAlertServices.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                            {customAlertServices.map(item => (
                              <span key={item} className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}>
                                <span>{item}</span>
                                <button type="button" onClick={() => handleRemoveCustomAlertOption('serviceType', item)} aria-label={`Remove ${item}`} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}>
                                  <X size={11} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="form-group">
                        <label className="form-label">Severity *</label>
                        <select
                          className="form-control"
                          value={form.severity || ''}
                          onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}
                          required
                        >
                          <option value="">Select Severity</option>
                          {['Low', 'Medium', 'High', 'Critical'].map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>

                      <div className="form-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                          <label className="form-label" style={{ marginBottom: 0 }}>Target Role * (Letters only)</label>
                          <button
                            type="button"
                            onClick={() => setAlertCustomToggle(t => ({ ...t, targetRole: !t.targetRole }))}
                            style={{ background: 'none', border: 'none', color: 'var(--col-mortar)', fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            {alertCustomToggle.targetRole ? 'Cancel' : '+ Custom Role'}
                          </button>
                        </div>
                        <select
                          className="form-control"
                          value={form.targetRole || ''}
                          onChange={e => {
                            if (e.target.value === '__custom__') {
                              setAlertCustomToggle(t => ({ ...t, targetRole: true }));
                            } else {
                              setForm(f => ({ ...f, targetRole: e.target.value }));
                            }
                          }}
                          required
                        >
                          <option value="">Select Target Role</option>
                          {alertRoleOptions.map(r => <option key={r} value={r}>{r}</option>)}
                          <option value="__custom__">+ Add Custom Role...</option>
                        </select>
                        {alertCustomToggle.targetRole && (
                          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                            <input
                              className="form-control"
                              value={alertCustomInput.targetRole}
                              onChange={e => {
                                const val = e.target.value;
                                if (/[^a-zA-Z\s]/.test(val)) {
                                  showToast('Target Role accepts alphabetical characters only.', 'error');
                                }
                                setAlertCustomInput(i => ({ ...i, targetRole: val.replace(/[^a-zA-Z\s]/g, '') }));
                              }}
                              placeholder="Enter alphabetical role"
                              maxLength={60}
                              style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                            />
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAddCustomAlertOption('targetRole')}>
                              Add
                            </button>
                          </div>
                        )}
                        {customAlertRoles.length > 0 && (
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                            {customAlertRoles.map(item => (
                              <span key={item} className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}>
                                <span>{item}</span>
                                <button type="button" onClick={() => handleRemoveCustomAlertOption('targetRole', item)} aria-label={`Remove ${item}`} style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}>
                                  <X size={11} />
                                </button>
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Rule Description * (Alphabetical characters only)</label>
                      <textarea
                        className="form-control"
                        value={form.description || ''}
                        onChange={e => {
                          const val = e.target.value;
                          if (/[^a-zA-Z\s]/.test(val)) {
                            showToast('Rule Description allows alphabetical characters only (numbers and special characters are rejected).', 'error');
                          }
                          setForm(f => ({ ...f, description: normalizeAlphaInput(val) }));
                        }}
                        placeholder="Describe the alert trigger rule using alphabetical characters only"
                        required
                      />
                      <ValidationHint message={getAlphaNameHint(form.description)} />
                    </div>
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{modal.mode === 'edit' ? 'Save Changes' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
