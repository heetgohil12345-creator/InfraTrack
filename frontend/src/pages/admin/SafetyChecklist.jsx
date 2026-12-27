import { useState, useMemo } from 'react';
import {
  ShieldCheck, Check, X, Plus, Pencil, Trash2, Calendar,
  ChevronDown, ChevronRight, Sparkles, UserCheck, Archive, Filter
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ROLES, normalizeRole, isPrimaryAdminEmail } from '../../utils/rbac';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';
import SearchableDropdown from '../../components/common/SearchableDropdown';
import ValidationHint from '../../components/common/ValidationHint';
import {
  ALPHA_NAME_PATTERN,
  ALPHA_NAME_ERROR,
  isAlphabeticalName,
  normalizeAlphaInput,
  getAlphaNameHint,
  sanitizeText,
} from '../../utils/sanitize';

const CUSTOM_SAFETY_CATEGORIES_KEY = 'infratrack_custom_safety_categories_v1';
const BASELINE_SAFETY_CATEGORIES = [
  'PPE', 'Fire', 'Scaffolding', 'Electrical', 'Housekeeping',
  'Equipment', 'Working at Height', 'Excavation', 'Lifting & Rigging',
];

const STANDARD_SAFETY_RULES = [
  {
    item: 'Full body harness worn above elevation work platforms',
    category: 'Working at Height',
    critical: true,
    description: 'Inspect harness anchor hooks and lifelines before elevated site tasks',
  },
  {
    item: 'Daily pre lift crane wire rope and hook inspection',
    category: 'Lifting & Rigging',
    critical: true,
    description: 'Verify crane hoist cables latches and swing clearances before lifting',
  },
  {
    item: 'Excavation trenches shored and barricaded with warning tape',
    category: 'Excavation',
    critical: true,
    description: 'Ensure protective trench shoring and edge barriers around deep pits',
  },
  {
    item: 'Hot work permit and spark shield in welding zones',
    category: 'Fire',
    critical: true,
    description: 'Keep dry chemical fire extinguisher beside all active welding stations',
  },
  {
    item: 'Hard hats and reflective vests worn at active zones',
    category: 'PPE',
    critical: true,
    description: 'Enforce certified safety helmets and high visibility vests for everyone',
  },
  {
    item: 'Temporary electrical panels locked with earth leakage protection',
    category: 'Electrical',
    critical: true,
    description: 'Verify weatherproof covers and earth leakage breakers on power boards',
  },
  {
    item: 'Scaffolding toe boards and double guardrails installed securely',
    category: 'Scaffolding',
    critical: true,
    description: 'Inspect scaffold base plates locking pins and full perimeter guardrails',
  },
  {
    item: 'Walkways clear of loose timber and protruding nails',
    category: 'Housekeeping',
    critical: false,
    description: 'Keep site passageways clean unobstructed and well lit during shifts',
  },
];

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function loadCustomCategories() {
  try {
    const raw = localStorage.getItem(CUSTOM_SAFETY_CATEGORIES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(c => typeof c === 'string' && c.trim()) : [];
  } catch {
    return [];
  }
}

function saveCustomCategories(list) {
  try {
    localStorage.setItem(CUSTOM_SAFETY_CATEGORIES_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function parseTemporalMeta(dateStr) {
  const clean = String(dateStr || '').slice(0, 10);
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(clean);
  const now = new Date();
  const year = match ? match[1] : String(now.getFullYear());
  const monthIdx = match ? Math.max(0, Math.min(11, Number(match[2]) - 1)) : now.getMonth();
  const day = match ? Math.max(1, Math.min(31, Number(match[3]))) : now.getDate();

  const weekNum = Math.ceil(day / 7);
  const monthName = MONTH_NAMES[monthIdx];
  const monthKey = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
  const weekKey = `${monthKey}-W${weekNum}`;
  const startDay = (weekNum - 1) * 7 + 1;
  const daysInMonth = new Date(Number(year), monthIdx + 1, 0).getDate();
  const endDay = Math.min(weekNum * 7, daysInMonth);
  const shortMonth = monthName.slice(0, 3);

  return {
    date: `${monthKey}-${String(day).padStart(2, '0')}`,
    year,
    monthIdx,
    monthKey,
    monthLabel: `${monthName} ${year}`,
    weekNum,
    weekKey,
    weekLabel: `Week ${weekNum} (${shortMonth} ${startDay}–${endDay})`,
  };
}

function formatCreatorBadge(roleKey) {
  const r = normalizeRole(roleKey);
  if (r === ROLES.ADMIN) return { label: 'Admin', cls: 'badge-blue' };
  if (r === ROLES.SAFETY) return { label: 'Safety Manager', cls: 'badge-green' };
  if (r === ROLES.PM) return { label: 'Project Manager', cls: 'badge-yellow' };
  return { label: roleKey || 'Staff', cls: 'badge-grey' };
}

export default function AdminSafetyChecklist() {
  const {
    checklist, toggleCheck, addChecklistItem, updateChecklistItem, deleteChecklistItem,
    safetyAuditLogs, submitSafetyAudit, deleteSafetyAudit,
  } = useApp();
  const { user, showToast } = useAuth();

  const userRole = normalizeRole(user?.role);
  const isAdmin = userRole === ROLES.ADMIN || isPrimaryAdminEmail(user?.email);
  const isSafetyManager = userRole === ROLES.SAFETY;
  const canCreateOrEdit = isAdmin || isSafetyManager || userRole === ROLES.PM;

  const todayIso = new Date().toISOString().split('T')[0];

  const [activeTab, setActiveTab] = useState('rules'); // 'rules' | 'archive'
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [creatorFilter, setCreatorFilter] = useState('all'); // 'all' | 'safety' | 'admin'
  const [yearFilter, setYearFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [weekFilter, setWeekFilter] = useState('all');

  const [collapsedGroups, setCollapsedGroups] = useState({});
  const [customCategories, setCustomCategories] = useState(loadCustomCategories);

  // Add / Edit Rule modal state
  const [showModal, setShowModal] = useState(false);
  const [editingRule, setEditingRule] = useState(null);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [form, setForm] = useState({
    item: '',
    category: 'PPE',
    description: '',
    critical: true,
    auditDate: todayIso,
  });

  // Submit Audit Modal state
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [auditNotes, setAuditNotes] = useState('');
  const [auditDateInput, setAuditDateInput] = useState(todayIso);

  const categoryOptions = useMemo(() => [...new Set([
    ...BASELINE_SAFETY_CATEGORIES,
    ...customCategories,
    ...checklist.map(c => c.category).filter(Boolean),
  ])], [customCategories, checklist]);

  const filterCategories = ['all', ...categoryOptions];

  // Enrich checklist & audit logs with temporal Year -> Month -> Week metadata
  const enrichedChecklist = useMemo(() => checklist.map(item => ({
    ...item,
    temporal: parseTemporalMeta(item.auditDate || todayIso),
  })), [checklist, todayIso]);

  const enrichedAudits = useMemo(() => safetyAuditLogs.map(log => ({
    ...log,
    temporal: parseTemporalMeta(log.auditDate || todayIso),
  })), [safetyAuditLogs, todayIso]);

  const availableYears = useMemo(() => {
    const set = new Set([String(new Date().getFullYear())]);
    enrichedChecklist.forEach(r => set.add(r.temporal.year));
    enrichedAudits.forEach(a => set.add(a.temporal.year));
    return [...set].sort((a, b) => Number(b) - Number(a));
  }, [enrichedChecklist, enrichedAudits]);

  const availableMonths = useMemo(() => {
    const map = new Map();
    [...enrichedChecklist, ...enrichedAudits].forEach(entry => {
      if (yearFilter !== 'all' && entry.temporal.year !== yearFilter) return;
      map.set(entry.temporal.monthKey, entry.temporal.monthLabel);
    });
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [enrichedChecklist, enrichedAudits, yearFilter]);

  const availableWeeks = useMemo(() => {
    const map = new Map();
    [...enrichedChecklist, ...enrichedAudits].forEach(entry => {
      if (yearFilter !== 'all' && entry.temporal.year !== yearFilter) return;
      if (monthFilter !== 'all' && entry.temporal.monthKey !== monthFilter) return;
      map.set(entry.temporal.weekKey, entry.temporal.weekLabel);
    });
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]));
  }, [enrichedChecklist, enrichedAudits, yearFilter, monthFilter]);

  const filteredRules = useMemo(() => enrichedChecklist.filter(item => {
    if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
    if (creatorFilter !== 'all' && normalizeRole(item.createdByRole) !== creatorFilter) return false;
    if (yearFilter !== 'all' && item.temporal.year !== yearFilter) return false;
    if (monthFilter !== 'all' && item.temporal.monthKey !== monthFilter) return false;
    if (weekFilter !== 'all' && item.temporal.weekKey !== weekFilter) return false;
    return true;
  }), [enrichedChecklist, categoryFilter, creatorFilter, yearFilter, monthFilter, weekFilter]);

  const filteredAudits = useMemo(() => enrichedAudits.filter(log => {
    if (creatorFilter !== 'all' && normalizeRole(log.submittedRole) !== creatorFilter) return false;
    if (yearFilter !== 'all' && log.temporal.year !== yearFilter) return false;
    if (monthFilter !== 'all' && log.temporal.monthKey !== monthFilter) return false;
    if (weekFilter !== 'all' && log.temporal.weekKey !== weekFilter) return false;
    return true;
  }), [enrichedAudits, creatorFilter, yearFilter, monthFilter, weekFilter]);

  // Build Year -> Month -> Week hierarchy tree
  const buildHierarchy = (records) => {
    const yearsMap = new Map();
    records.forEach(rec => {
      const { year, monthKey, monthLabel, weekKey, weekLabel } = rec.temporal;
      if (!yearsMap.has(year)) yearsMap.set(year, { year, months: new Map(), items: [] });
      const yNode = yearsMap.get(year);
      yNode.items.push(rec);

      if (!yNode.months.has(monthKey)) yNode.months.set(monthKey, { monthKey, monthLabel, weeks: new Map(), items: [] });
      const mNode = yNode.months.get(monthKey);
      mNode.items.push(rec);

      if (!mNode.weeks.has(weekKey)) mNode.weeks.set(weekKey, { weekKey, weekLabel, items: [] });
      mNode.weeks.get(weekKey).items.push(rec);
    });

    return [...yearsMap.values()]
      .sort((a, b) => Number(b.year) - Number(a.year))
      .map(y => ({
        ...y,
        months: [...y.months.values()]
          .sort((a, b) => b.monthKey.localeCompare(a.monthKey))
          .map(m => ({
            ...m,
            weeks: [...m.weeks.values()].sort((a, b) => b.weekKey.localeCompare(a.weekKey)),
          })),
      }));
  };

  const rulesTree = useMemo(() => buildHierarchy(filteredRules), [filteredRules]);
  const auditsTree = useMemo(() => buildHierarchy(filteredAudits), [filteredAudits]);

  const doneCount = filteredRules.filter(c => c.checked).length;
  const pct = filteredRules.length > 0 ? Math.round((doneCount / filteredRules.length) * 100) : 0;
  const safetyManagerRuleCount = enrichedChecklist.filter(c => normalizeRole(c.createdByRole) === ROLES.SAFETY).length;

  const ruleAutocompleteOptions = useMemo(() => {
    const existingSet = new Set(checklist.map(c => String(c.item || '').trim().toLowerCase()));
    const combined = [...STANDARD_SAFETY_RULES];
    checklist.forEach(c => {
      if (c.item && !STANDARD_SAFETY_RULES.some(s => s.item.toLowerCase() === c.item.toLowerCase())) {
        combined.push({
          item: c.item,
          category: c.category || 'PPE',
          critical: Boolean(c.critical),
          description: c.description || '',
        });
      }
    });
    return combined.map(r => ({
      value: r.item,
      label: r.item,
      meta: `${r.category}${existingSet.has(r.item.toLowerCase()) ? ' • Active' : ' • Suggested'}`,
      record: r,
    }));
  }, [checklist]);

  const suggestedRulePrompts = useMemo(() => {
    const existingNames = new Set(checklist.map(c => String(c.item || '').trim().toLowerCase()));
    const unadded = STANDARD_SAFETY_RULES.filter(r => !existingNames.has(r.item.toLowerCase()));
    return (unadded.length > 0 ? unadded : STANDARD_SAFETY_RULES).slice(0, 4);
  }, [checklist]);

  function toggleCollapse(key) {
    setCollapsedGroups(prev => ({ ...prev, [key]: !prev[key] }));
  }

  function handleToggle(id) {
    toggleCheck(id);
    showToast('Checklist status synced!', 'success');
  }

  function openAddRuleModal() {
    setEditingRule(null);
    setAddingCategory(false);
    setNewCategoryName('');
    setForm({
      item: '',
      category: categoryOptions[0] || 'PPE',
      description: '',
      critical: true,
      auditDate: todayIso,
    });
    setShowModal(true);
  }

  function openEditRuleModal(rule) {
    setEditingRule(rule);
    setAddingCategory(false);
    setNewCategoryName('');
    setForm({
      item: rule.item || '',
      category: rule.category || categoryOptions[0] || 'PPE',
      description: normalizeAlphaInput(rule.description || ''),
      critical: Boolean(rule.critical),
      auditDate: rule.auditDate || todayIso,
    });
    setShowModal(true);
  }

  function handleAddCategory() {
    if (!canCreateOrEdit) return;
    const clean = sanitizeText(newCategoryName || '', 60);
    if (!clean) {
      showToast('Please enter a safety category name.', 'error');
      return;
    }
    const existing = categoryOptions.find(c => c.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setForm(f => ({ ...f, category: existing }));
      setAddingCategory(false);
      setNewCategoryName('');
      showToast(`Selected existing category "${existing}".`, 'info');
      return;
    }
    const next = [...customCategories, clean];
    setCustomCategories(next);
    saveCustomCategories(next);
    setForm(f => ({ ...f, category: clean }));
    setAddingCategory(false);
    setNewCategoryName('');
    showToast(`Added safety category "${clean}"!`, 'success');
  }

  function handleRemoveCustomCategory(catName) {
    if (!isAdmin) return;
    const next = customCategories.filter(c => c !== catName);
    setCustomCategories(next);
    saveCustomCategories(next);
    if (form.category === catName) {
      setForm(f => ({ ...f, category: BASELINE_SAFETY_CATEGORIES[0] }));
    }
    showToast(`Removed category "${catName}".`, 'info');
  }

  async function handleSaveRule(e) {
    e.preventDefault();
    const cleanItem = sanitizeText(form.item || '', 150);
    const cleanCategory = sanitizeText(form.category || '', 60);
    const cleanDesc = String(form.description || '').trim();

    if (!cleanItem) {
      showToast('Safety Rule / Item is required.', 'error');
      return;
    }
    if (!cleanCategory) {
      showToast('Please select a Safety Category.', 'error');
      return;
    }
    if (!isAlphabeticalName(cleanDesc)) {
      showToast(`Guideline Description: ${ALPHA_NAME_ERROR}`, 'error');
      return;
    }

    const payload = {
      item: cleanItem,
      category: cleanCategory,
      description: cleanDesc,
      critical: Boolean(form.critical),
      auditDate: form.auditDate || todayIso,
    };

    if (editingRule) {
      const res = await updateChecklistItem(editingRule.id, payload);
      if (res?.ok !== false) {
        showToast(`Updated rule "${cleanItem}"!`, 'success');
        setShowModal(false);
        setEditingRule(null);
      }
    } else {
      const res = await addChecklistItem({
        ...payload,
        createdByName: user?.name || 'System',
        createdByRole: userRole || (isSafetyManager ? 'safety' : 'admin'),
        createdByEmail: user?.email || '',
      });
      if (res?.ok !== false) {
        showToast('Safety rule added and synced with Admin & Safety portals!', 'success');
        setShowModal(false);
      }
    }
  }

  function handleOpenSubmitAudit() {
    setAuditDateInput(todayIso);
    setAuditNotes('');
    setShowAuditModal(true);
  }

  function handleConfirmAuditSubmit(e) {
    e.preventDefault();
    const cleanNotes = sanitizeText(auditNotes || '', 255);
    submitSafetyAudit({
      auditDate: auditDateInput || todayIso,
      totalRules: checklist.length,
      checkedCount: checklist.filter(c => c.checked).length,
      notes: cleanNotes || 'Weekly compliance audit completed and archived',
    });
    showToast('Safety audit archived into Year / Month / Week log!', 'success');
    setShowAuditModal(false);
    setActiveTab('archive');
  }

  function resetTemporalFilters() {
    setCategoryFilter('all');
    setCreatorFilter('all');
    setYearFilter('all');
    setMonthFilter('all');
    setWeekFilter('all');
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Safety Checklist" icon={ShieldCheck} variant="green" size={32} />
            <span>Safety Checklist &amp; Audit Archive</span>
          </div>
          <div className="page-subtitle">
            Temporal Year / Month / Week compliance tracking • {doneCount}/{filteredRules.length} rules complied • {safetyManagerRuleCount} Safety Manager entries visible to Admin
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {canCreateOrEdit && (
            <button type="button" className="btn btn-secondary" onClick={openAddRuleModal}>
              <Plus size={15} /> Add Rule
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={handleOpenSubmitAudit}>
            <Archive size={15} /> Submit &amp; Archive Audit
          </button>
        </div>
      </div>

      {/* Audit Compliance Progress Card */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 12, flexWrap: 'wrap' }}>
          <div>
            <span style={{ fontWeight: 700, fontSize: '0.95rem' }}>Active Compliance Score</span>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginLeft: 10 }}>
              {isAdmin ? 'Admin Full Governance Mode (View, Edit & Delete All Entries)' : 'Safety Manager Synced Mode'}
            </span>
          </div>
          <span className="text-mono" style={{ fontWeight: 800, fontSize: '1.05rem', color: pct === 100 ? 'var(--col-green-light)' : pct > 60 ? 'var(--col-blue-light)' : '#e88' }}>
            {pct}%
          </span>
        </div>
        <div className="progress-bar" style={{ height: 12 }}>
          <div className={`progress-fill ${pct === 100 ? 'green' : 'yellow'}`} style={{ width: `${pct}%` }} />
        </div>
      </div>

      {/* Tabs: Checklist Rules (Hierarchical) vs Submitted Audit Archive */}
      <div className="tabs">
        <button
          type="button"
          className={`tab ${activeTab === 'rules' ? 'active' : ''}`}
          onClick={() => setActiveTab('rules')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <ShieldCheck size={15} /> Checklist Rules ({filteredRules.length})
        </button>
        <button
          type="button"
          className={`tab ${activeTab === 'archive' ? 'active' : ''}`}
          onClick={() => setActiveTab('archive')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Archive size={15} /> Temporal Audit Archive ({filteredAudits.length})
        </button>
      </div>

      {/* Hierarchical Year / Month / Week + Governance Filter Toolbar */}
      <section className="card" style={{ padding: '16px 20px', marginBottom: 18 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 12 }}>
          <div className="form-group" style={{ marginBottom: 0, minWidth: 130 }}>
            <label className="form-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Calendar size={11} /> Year
            </label>
            <select
              className="form-control"
              aria-label="Filter by Year"
              value={yearFilter}
              onChange={e => {
                setYearFilter(e.target.value);
                setMonthFilter('all');
                setWeekFilter('all');
              }}
            >
              <option value="all">All Years</option>
              {availableYears.map(yr => <option key={yr} value={yr}>{yr}</option>)}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: 165 }}>
            <label className="form-label">Month</label>
            <select
              className="form-control"
              aria-label="Filter by Month"
              value={monthFilter}
              onChange={e => {
                setMonthFilter(e.target.value);
                setWeekFilter('all');
              }}
            >
              <option value="all">All Months</option>
              {availableMonths.map(([mKey, mLabel]) => (
                <option key={mKey} value={mKey}>{mLabel}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: 195 }}>
            <label className="form-label">Week</label>
            <select
              className="form-control"
              aria-label="Filter by Week"
              value={weekFilter}
              onChange={e => setWeekFilter(e.target.value)}
            >
              <option value="all">All Weeks</option>
              {availableWeeks.map(([wKey, wLabel]) => (
                <option key={wKey} value={wKey}>{wLabel}</option>
              ))}
            </select>
          </div>

          <div className="form-group" style={{ marginBottom: 0, minWidth: 185 }}>
            <label className="form-label" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <UserCheck size={11} /> Created By Role
            </label>
            <select
              className="form-control"
              aria-label="Filter by creator role"
              value={creatorFilter}
              onChange={e => setCreatorFilter(e.target.value)}
            >
              <option value="all">All Roles (Admin &amp; Safety)</option>
              <option value="safety">Safety Manager Entries</option>
              <option value="admin">Admin Entries</option>
            </select>
          </div>

          {(categoryFilter !== 'all' || creatorFilter !== 'all' || yearFilter !== 'all' || monthFilter !== 'all' || weekFilter !== 'all') && (
            <button type="button" className="btn btn-sm btn-secondary" onClick={resetTemporalFilters} style={{ height: 38 }}>
              <Filter size={13} /> Clear Filters
            </button>
          )}
        </div>

        {activeTab === 'rules' && (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {filterCategories.map(c => (
              <button
                key={c}
                type="button"
                className={`btn btn-sm ${categoryFilter === c ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setCategoryFilter(c)}
              >
                {c === 'all' ? 'All Categories' : c}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* TAB 1: Hierarchical Checklist Rules (Year -> Month -> Week) */}
      {activeTab === 'rules' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {rulesTree.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-text">No safety rules recorded for this Year / Month / Week filter</div>
              </div>
            </div>
          ) : (
            rulesTree.map(yNode => {
              const yCollapsed = Boolean(collapsedGroups[`y-${yNode.year}`]);
              const yChecked = yNode.items.filter(i => i.checked).length;
              return (
                <div key={yNode.year} className="card" style={{ padding: '16px 20px' }}>
                  <button
                    type="button"
                    onClick={() => toggleCollapse(`y-${yNode.year}`)}
                    style={{
                      width: '100%', background: 'none', border: 'none', padding: 0,
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                      cursor: 'pointer', color: 'inherit',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      {yCollapsed ? <ChevronRight size={17} /> : <ChevronDown size={17} />}
                      <span style={{ fontSize: '1.08rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                        Year {yNode.year}
                      </span>
                      <span className="badge badge-blue">{yNode.items.length} rules</span>
                    </div>
                    <span className="badge badge-green text-mono">
                      {yChecked}/{yNode.items.length} Complied
                    </span>
                  </button>

                  {!yCollapsed && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, marginTop: 14, paddingLeft: 12, borderLeft: '2px solid rgba(253,164,129,0.22)' }}>
                      {yNode.months.map(mNode => {
                        const mCollapsed = Boolean(collapsedGroups[`m-${mNode.monthKey}`]);
                        const mChecked = mNode.items.filter(i => i.checked).length;
                        return (
                          <div key={mNode.monthKey}>
                            <button
                              type="button"
                              onClick={() => toggleCollapse(`m-${mNode.monthKey}`)}
                              style={{
                                width: '100%', background: 'rgba(255,255,255,0.03)',
                                border: '1px solid rgba(148,163,184,0.16)', borderRadius: 10,
                                padding: '9px 14px', display: 'flex', justifyContent: 'space-between',
                                alignItems: 'center', cursor: 'pointer', color: 'inherit',
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                {mCollapsed ? <ChevronRight size={15} /> : <ChevronDown size={15} />}
                                <strong style={{ fontSize: '0.92rem' }}>{mNode.monthLabel}</strong>
                                <span className="badge badge-grey" style={{ fontSize: '0.7rem' }}>
                                  {mNode.weeks.length} week{mNode.weeks.length === 1 ? '' : 's'}
                                </span>
                              </div>
                              <span className="text-mono" style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--col-mortar)' }}>
                                {mChecked}/{mNode.items.length} Complied
                              </span>
                            </button>

                            {!mCollapsed && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 10, paddingLeft: 12 }}>
                                {mNode.weeks.map(wNode => {
                                  const wCollapsed = Boolean(collapsedGroups[`w-${wNode.weekKey}`]);
                                  const wChecked = wNode.items.filter(i => i.checked).length;
                                  return (
                                    <div key={wNode.weekKey} style={{ border: '1px solid rgba(148,163,184,0.14)', borderRadius: 10, padding: '10px 12px', background: 'rgba(0,0,0,0.08)' }}>
                                      <button
                                        type="button"
                                        onClick={() => toggleCollapse(`w-${wNode.weekKey}`)}
                                        style={{
                                          width: '100%', background: 'none', border: 'none', padding: 0,
                                          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                          cursor: 'pointer', color: 'inherit', marginBottom: wCollapsed ? 0 : 10,
                                        }}
                                      >
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                          {wCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                                          <span style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--col-mortar)' }}>
                                            {wNode.weekLabel}
                                          </span>
                                        </div>
                                        <span className="badge badge-blue text-mono" style={{ fontSize: '0.7rem' }}>
                                          {wChecked}/{wNode.items.length} checked
                                        </span>
                                      </button>

                                      {!wCollapsed && (
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                          {wNode.items.map(item => {
                                            const creator = formatCreatorBadge(item.createdByRole);
                                            const canModifyItem = isAdmin || (isSafetyManager && normalizeRole(item.createdByRole) === ROLES.SAFETY);
                                            return (
                                              <div
                                                key={item.id}
                                                className={`checklist-item ${item.checked ? 'checked' : ''}`}
                                                onClick={(e) => {
                                                  if (e.target.closest('button')) return;
                                                  handleToggle(item.id);
                                                }}
                                              >
                                                <div className="checklist-check">
                                                  {item.checked && <Check size={13} color="#fff" strokeWidth={3} />}
                                                </div>
                                                <div style={{ flex: 1, minWidth: 0 }}>
                                                  <div style={{
                                                    fontSize: '0.88rem',
                                                    fontWeight: 600,
                                                    color: item.checked ? 'var(--text-on-dark-muted)' : 'var(--text-on-dark)',
                                                    textDecoration: item.checked ? 'line-through' : 'none',
                                                  }}>
                                                    {item.item}
                                                  </div>
                                                  {item.description && (
                                                    <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', marginTop: 3 }}>
                                                      {item.description}
                                                    </div>
                                                  )}
                                                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6, alignItems: 'center' }}>
                                                    <span className="badge badge-grey" style={{ fontSize: '0.68rem' }}>{item.category}</span>
                                                    {item.critical && <span className="badge badge-red" style={{ fontSize: '0.68rem' }}>Critical</span>}
                                                    <span className={`badge ${creator.cls}`} style={{ fontSize: '0.68rem' }}>
                                                      {creator.label}: {item.createdByName || 'Team'}
                                                    </span>
                                                    <span className="text-mono" style={{ fontSize: '0.68rem', color: 'var(--text-on-dark-muted)' }}>
                                                      {item.temporal.date}
                                                    </span>
                                                  </div>
                                                </div>

                                                {canModifyItem && (
                                                  <div style={{ display: 'flex', gap: 6, flexShrink: 0, alignItems: 'center' }}>
                                                    <button
                                                      type="button"
                                                      className="btn btn-sm btn-secondary"
                                                      aria-label={`Edit rule ${item.item}`}
                                                      onClick={(e) => {
                                                        e.stopPropagation();
                                                        openEditRuleModal(item);
                                                      }}
                                                    >
                                                      <Pencil size={13} />
                                                    </button>
                                                    {isAdmin && (
                                                      <button
                                                        type="button"
                                                        className="btn btn-sm btn-danger"
                                                        aria-label={`Delete rule ${item.item}`}
                                                        onClick={(e) => {
                                                          e.stopPropagation();
                                                          deleteChecklistItem(item.id);
                                                          showToast(`Removed rule "${item.item}"`, 'warning');
                                                        }}
                                                      >
                                                        <Trash2 size={13} />
                                                      </button>
                                                    )}
                                                  </div>
                                                )}
                                              </div>
                                            );
                                          })}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* TAB 2: Temporal Audit Archive (Submitted Weekly Audits organized by Year -> Month -> Week) */}
      {activeTab === 'archive' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {auditsTree.length === 0 ? (
            <div className="card">
              <div className="empty-state">
                <div className="empty-state-text">No archived safety audits for the selected period</div>
              </div>
            </div>
          ) : (
            auditsTree.map(yNode => (
              <div key={`audit-y-${yNode.year}`} className="card" style={{ padding: '16px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <span style={{ fontSize: '1.05rem', fontWeight: 800, fontFamily: 'var(--font-mono)' }}>
                    Audit Year {yNode.year}
                  </span>
                  <span className="badge badge-blue">{yNode.items.length} archived audits</span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  {yNode.months.map(mNode => (
                    <div key={`audit-m-${mNode.monthKey}`} style={{ paddingLeft: 12, borderLeft: '2px solid rgba(253,164,129,0.28)' }}>
                      <div style={{ fontWeight: 700, fontSize: '0.92rem', marginBottom: 8 }}>{mNode.monthLabel}</div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {mNode.weeks.map(wNode => (
                          <div key={`audit-w-${wNode.weekKey}`} style={{ borderRadius: 10, padding: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(148,163,184,0.16)' }}>
                            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--col-mortar)', marginBottom: 8 }}>
                              {wNode.weekLabel}
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                              {wNode.items.map(log => {
                                const badge = formatCreatorBadge(log.submittedRole);
                                return (
                                  <div key={log.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', padding: '10px 12px', borderRadius: 8, background: 'rgba(0,0,0,0.14)' }}>
                                    <div>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                        <span className="text-mono" style={{ fontWeight: 700, fontSize: '0.82rem' }}>{log.auditDate}</span>
                                        <span className={`badge ${log.scorePct >= 90 ? 'badge-green' : log.scorePct >= 70 ? 'badge-yellow' : 'badge-red'} text-mono`}>
                                          {log.scorePct}% ({log.checkedCount}/{log.totalRules})
                                        </span>
                                        <span className={`badge ${badge.cls}`}>{badge.label}: {log.submittedBy}</span>
                                      </div>
                                      {log.notes && (
                                        <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginTop: 4 }}>
                                          {log.notes}
                                        </div>
                                      )}
                                    </div>
                                    {isAdmin && (
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-danger"
                                        aria-label={`Delete audit ${log.auditDate}`}
                                        onClick={() => {
                                          deleteSafetyAudit(log.id);
                                          showToast('Archived audit entry removed by Admin.', 'warning');
                                        }}
                                      >
                                        <Trash2 size={13} /> Delete
                                      </button>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Redesigned Add / Edit Safety Rule Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" style={{ maxWidth: 660 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <ShieldCheck size={18} color="var(--col-mortar)" />
                <span>{editingRule ? 'Edit Safety Rule' : 'Add Safety Rule'}</span>
              </div>
              <button className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveRule}>
              <div className="modal-body">
                {/* Intelligent Rule Suggestion Prompts */}
                {!editingRule && (
                  <div
                    style={{
                      marginBottom: 14, padding: '10px 12px', borderRadius: 10,
                      background: 'rgba(253, 164, 129, 0.08)', border: '1px solid rgba(253, 164, 129, 0.25)',
                    }}
                  >
                    <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--col-mortar)', display: 'flex', alignItems: 'center', gap: 5, marginBottom: 8 }}>
                      <Sparkles size={12} /> Standard Safety Rule Suggestions (Click to Autofill)
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {suggestedRulePrompts.map((prompt) => (
                        <button
                          key={prompt.item}
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => {
                            setForm(f => ({
                              ...f,
                              item: prompt.item,
                              category: prompt.category,
                              critical: prompt.critical,
                              description: normalizeAlphaInput(prompt.description),
                            }));
                          }}
                          style={{ fontSize: '0.71rem', padding: '4px 9px' }}
                        >
                          + {prompt.item}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Safety Rule Searchable Input */}
                <SearchableDropdown
                  label="Safety Rule / Item"
                  value={form.item}
                  required
                  placeholder="Type safety rule or choose from suggestions..."
                  options={ruleAutocompleteOptions}
                  onChange={(val) => setForm(f => ({ ...f, item: val }))}
                  onSelectOption={(opt) => {
                    const rec = opt.record || {};
                    setForm(f => ({
                      ...f,
                      item: opt.value,
                      ...(rec.category ? { category: rec.category } : {}),
                      ...(rec.critical !== undefined ? { critical: Boolean(rec.critical) } : {}),
                      ...(rec.description ? { description: normalizeAlphaInput(rec.description) } : {}),
                    }));
                  }}
                />

                {/* Dynamic Category & Audit Date */}
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Category *</label>
                      {canCreateOrEdit && (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingCategory(v => !v);
                            setNewCategoryName('');
                          }}
                          style={{
                            background: 'none', border: 'none', color: 'var(--col-mortar)',
                            fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0,
                          }}
                        >
                          {addingCategory ? 'Cancel' : <><Plus size={12} /> Add New Category</>}
                        </button>
                      )}
                    </div>
                    <select
                      className="form-control"
                      value={form.category}
                      onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                      required
                    >
                      {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>

                    {canCreateOrEdit && addingCategory && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <input
                          className="form-control"
                          value={newCategoryName}
                          onChange={e => setNewCategoryName(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              handleAddCategory();
                            }
                          }}
                          placeholder="Enter new category..."
                          maxLength={60}
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                          autoFocus
                        />
                        <button type="button" className="btn btn-sm btn-primary" onClick={handleAddCategory}>
                          Add
                        </button>
                      </div>
                    )}

                    {isAdmin && customCategories.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                        {customCategories.map(cc => (
                          <span key={cc} className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}>
                            <span>{cc}</span>
                            <button
                              type="button"
                              aria-label={`Remove category ${cc}`}
                              onClick={() => handleRemoveCustomCategory(cc)}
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
                    <label className="form-label">Audit Date (Year / Month / Week) *</label>
                    <InfraDatePicker
                      value={form.auditDate}
                      onChange={(iso) => setForm(f => ({ ...f, auditDate: iso }))}
                      ariaLabel="Safety Audit Date"
                      required
                    />
                  </div>
                </div>

                {/* Strict Alphabetical Guideline Description */}
                <div className="form-group">
                  <label className="form-label">Guideline Description * (Alphabetical characters only)</label>
                  <input
                    className="form-control"
                    value={form.description}
                    pattern={ALPHA_NAME_PATTERN}
                    title={ALPHA_NAME_ERROR}
                    onChange={e => setForm(f => ({ ...f, description: normalizeAlphaInput(e.target.value) }))}
                    placeholder="Alphabets and spaces only (no numbers or symbols)"
                    required
                  />
                  <ValidationHint message={getAlphaNameHint(form.description)} />
                </div>

                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.critical}
                    onChange={e => setForm(f => ({ ...f, critical: e.target.checked }))}
                  />
                  <span>Mark as Critical Safety Requirement</span>
                </label>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingRule ? 'Save Changes' : 'Add Rule'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submit Weekly Audit Modal */}
      {showAuditModal && (
        <div className="modal-overlay" onClick={() => setShowAuditModal(false)}>
          <div className="modal-box" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Archive Safety Audit</div>
              <button type="button" className="btn-icon" onClick={() => setShowAuditModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleConfirmAuditSubmit}>
              <div className="modal-body">
                <div style={{ marginBottom: 12, padding: '10px 12px', borderRadius: 8, background: 'rgba(255,255,255,0.04)', fontSize: '0.82rem' }}>
                  Recording <strong>{checklist.filter(c => c.checked).length}/{checklist.length}</strong> complied rules (
                  <strong className="text-mono">{checklist.length > 0 ? Math.round((checklist.filter(c => c.checked).length / checklist.length) * 100) : 0}%</strong>)
                  as <strong>{user?.name || 'Safety Team'}</strong>.
                </div>
                <div className="form-group">
                  <label className="form-label">Audit Date *</label>
                  <InfraDatePicker
                    value={auditDateInput}
                    onChange={(iso) => setAuditDateInput(iso)}
                    ariaLabel="Archive Audit Date"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Summary Notes</label>
                  <textarea
                    className="form-control"
                    value={auditNotes}
                    onChange={e => setAuditNotes(e.target.value)}
                    placeholder="Site observations, corrective actions, or inspector remarks..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAuditModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Archive Audit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
