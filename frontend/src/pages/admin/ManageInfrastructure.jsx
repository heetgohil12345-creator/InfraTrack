import { useState, useMemo } from 'react';
import {
  Landmark, Plus, Pencil, Trash2, X, Search, MapPin, Building,
  Sparkles, Wand2, Layers, CheckCircle2, LayoutGrid, Table as TableIcon, RotateCcw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ROLES, normalizeRole, isPrimaryAdminEmail } from '../../utils/rbac';
import BrandMark from '../../components/common/BrandMark';
import UnifiedLocationFilter from '../../components/common/UnifiedLocationFilter';
import SearchableDropdown from '../../components/common/SearchableDropdown';
import { getUnifiedLocationHierarchy, matchesUnifiedLocation } from '../../utils/locations';
import { sanitizeText } from '../../utils/sanitize';

const CUSTOM_INFRA_TYPES_KEY = 'infratrack_custom_infra_types_v1';
const CUSTOM_INFRA_STATUSES_KEY = 'infratrack_custom_infra_statuses_v1';

const BASELINE_TYPES = ['Road', 'Water Supply', 'Electrical', 'Drainage', 'Telecom', 'Stormwater', 'Other'];
const BASELINE_STATUSES = ['Active', 'Under Construction', 'Planned', 'Maintenance', 'Decommissioned'];

const CANONICAL_INFRASTRUCTURE_CATALOG = [
  { name: 'Approach Road', type: 'Road' },
  { name: 'Internal Haul Road', type: 'Road' },
  { name: 'Water Supply Line', type: 'Water Supply' },
  { name: 'Overhead Water Tank', type: 'Water Supply' },
  { name: 'HT Power Line', type: 'Electrical' },
  { name: 'LT Power Distribution', type: 'Electrical' },
  { name: 'Electrical Substation', type: 'Electrical' },
  { name: 'Site Street Lighting', type: 'Electrical' },
  { name: 'Backup DG Yard', type: 'Electrical' },
  { name: 'Drainage Network', type: 'Drainage' },
  { name: 'Stormwater Drain', type: 'Stormwater' },
  { name: 'Sewage Treatment Plant (STP)', type: 'Drainage' },
  { name: 'Water Treatment Plant (WTP)', type: 'Water Supply' },
  { name: 'Telecom & Fiber Duct', type: 'Telecom' },
  { name: 'Perimeter Boundary Wall', type: 'Other' },
  { name: 'Fire Hydrant Line', type: 'Water Supply' },
];

const INFRA_TOKEN_TYPOS = {
  apprch: 'Approach',
  approch: 'Approach',
  aproach: 'Approach',
  roadd: 'Road',
  rod: 'Road',
  rd: 'Road',
  watar: 'Water',
  watr: 'Water',
  suply: 'Supply',
  suplly: 'Supply',
  lin: 'Line',
  lne: 'Line',
  electical: 'Electrical',
  eletrical: 'Electrical',
  elec: 'Electrical',
  powr: 'Power',
  pwr: 'Power',
  drainige: 'Drainage',
  drinage: 'Drainage',
  sewr: 'Sewer',
  telecon: 'Telecom',
  telecomm: 'Telecom',
  fibr: 'Fiber',
  substaton: 'Substation',
  substn: 'Substation',
  perimetr: 'Perimeter',
  boundry: 'Boundary',
  liteing: 'Lighting',
  lightng: 'Lighting',
  stormwatr: 'Stormwater',
};

const UPPER_ACRONYMS = new Set(['HT', 'LT', 'STP', 'WTP', 'DG', 'CCTV', 'HVAC', 'RCC', 'UPS', 'EV']);
const LOWER_CONJUNCTIONS = new Set(['and', 'of', 'the', 'to', 'in', 'for']);

function loadStoredList(key) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(v => typeof v === 'string' && v.trim()) : [];
  } catch {
    return [];
  }
}

function saveStoredList(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function levenshtein(a, b) {
  const s = String(a || '');
  const t = String(b || '');
  if (!s.length) return t.length;
  if (!t.length) return s.length;
  const dp = Array.from({ length: s.length + 1 }, () => Array(t.length + 1).fill(0));
  for (let i = 0; i <= s.length; i++) dp[i][0] = i;
  for (let j = 0; j <= t.length; j++) dp[0][j] = j;
  for (let i = 1; i <= s.length; i++) {
    for (let j = 1; j <= t.length; j++) {
      const cost = s[i - 1] === t[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[s.length][t.length];
}

function standardizeInfraName(raw) {
  const trimmed = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!trimmed) return '';
  return trimmed
    .split(' ')
    .map((word, idx) => {
      const lower = word.toLowerCase();
      if (INFRA_TOKEN_TYPOS[lower]) return INFRA_TOKEN_TYPOS[lower];
      const upper = word.toUpperCase();
      if (UPPER_ACRONYMS.has(upper) || /\([A-Z]+\)/.test(upper)) return upper;
      if (idx > 0 && LOWER_CONJUNCTIONS.has(lower)) return lower;
      if (word === '&') return '&';
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function getInfraSuggestion(rawInput, knownCatalog) {
  const clean = String(rawInput || '').trim().replace(/\s+/g, ' ');
  if (clean.length < 3) return null;

  const standardized = standardizeInfraName(clean);
  const lower = clean.toLowerCase();
  const stdLower = standardized.toLowerCase();

  // Exact match (only suggest if formatting/casing needs cleanup)
  const exactKnown = knownCatalog.find(item => item.name.toLowerCase() === stdLower);
  if (exactKnown) {
    if (exactKnown.name !== clean) {
      return { name: exactKnown.name, type: exactKnown.type, reason: 'Standardized naming' };
    }
    return null;
  }

  // Fuzzy Levenshtein match against known database & canonical utility names
  let best = null;
  let bestScore = Infinity;
  for (const item of knownCatalog) {
    const candidateLower = item.name.toLowerCase();
    const dist = levenshtein(stdLower, candidateLower);
    const maxAllowed = Math.max(2, Math.floor(candidateLower.length * 0.34));
    if (dist <= maxAllowed && dist < bestScore) {
      bestScore = dist;
      best = item;
    }
  }
  if (best && best.name.toLowerCase() !== lower) {
    return { name: best.name, type: best.type, reason: 'Auto-correct match' };
  }

  // Prefix/typo word fix standardization
  if (standardized !== clean) {
    return { name: standardized, type: '', reason: 'Format standardization' };
  }
  return null;
}

function getStatusBadgeClass(status) {
  const s = String(status || '').toLowerCase();
  if (s === 'active' || s === 'operational' || s === 'completed') return 'badge-green';
  if (s.includes('construction') || s.includes('progress')) return 'badge-yellow';
  if (s.includes('maintenance') || s.includes('decommission') || s.includes('inactive')) return 'badge-red';
  if (s === 'planned') return 'badge-blue';
  return 'badge-grey';
}

export default function ManageInfrastructure() {
  const {
    infrastructure, branches, projects, vendors,
    addInfrastructure, updateInfrastructure, deleteInfrastructure,
  } = useApp();
  const { user, showToast } = useAuth();
  const isAdmin = normalizeRole(user?.role) === ROLES.ADMIN || isPrimaryAdminEmail(user?.email);

  const [customTypes, setCustomTypes] = useState(() => loadStoredList(CUSTOM_INFRA_TYPES_KEY));
  const [customStatuses, setCustomStatuses] = useState(() => loadStoredList(CUSTOM_INFRA_STATUSES_KEY));

  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'table'

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState({ name: '', site: '', type: 'Road', status: 'Active', contractor: '' });

  // Inline creation state for dynamic Type & Status
  const [addingType, setAddingType] = useState(false);
  const [newTypeName, setNewTypeName] = useState('');
  const [addingStatus, setAddingStatus] = useState(false);
  const [newStatusName, setNewStatusName] = useState('');

  const { allOptions: unifiedLocations } = getUnifiedLocationHierarchy(branches, projects);
  const safeLocationFilter = locationFilter === 'all' || unifiedLocations.includes(locationFilter)
    ? locationFilter
    : 'all';

  const typeOptions = useMemo(() => [...new Set([
    ...BASELINE_TYPES,
    ...customTypes,
    ...infrastructure.map(i => i.type).filter(Boolean),
  ])], [customTypes, infrastructure]);

  const statusOptions = useMemo(() => [...new Set([
    ...BASELINE_STATUSES,
    ...customStatuses,
    ...infrastructure.map(i => i.status).filter(Boolean),
  ])], [customStatuses, infrastructure]);

  // Combined infrastructure name glossary (DB records + canonical standard utility names)
  const infraNameCatalog = useMemo(() => {
    const map = new Map();
    CANONICAL_INFRASTRUCTURE_CATALOG.forEach(item => {
      map.set(item.name.toLowerCase(), { name: item.name, type: item.type, source: 'Standard' });
    });
    infrastructure.forEach(rec => {
      const cleanName = String(rec.name || '').trim();
      if (!cleanName) return;
      map.set(cleanName.toLowerCase(), { name: cleanName, type: rec.type || '', source: 'Existing Record' });
    });
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [infrastructure]);

  const infraAutocompleteOptions = useMemo(() => (
    infraNameCatalog.map(item => ({
      value: item.name,
      label: item.name,
      meta: [item.type, item.source].filter(Boolean).join(' • '),
      type: item.type,
    }))
  ), [infraNameCatalog]);

  // Smart Contractor Suggestions from database vendors & existing infrastructure records
  const contractorOptions = useMemo(() => {
    const map = new Map();
    const recordCounts = new Map();
    infrastructure.forEach(rec => {
      const c = String(rec.contractor || '').trim();
      if (!c || c === '-') return;
      recordCounts.set(c.toLowerCase(), (recordCounts.get(c.toLowerCase()) || 0) + 1);
    });

    vendors.forEach(v => {
      const name = String(v.name || '').trim();
      if (!name) return;
      map.set(name.toLowerCase(), {
        value: name,
        label: name,
        meta: ['Vendor', v.category, v.site].filter(Boolean).join(' • '),
      });
    });

    infrastructure.forEach(rec => {
      const c = String(rec.contractor || '').trim();
      if (!c || c === '-') return;
      const key = c.toLowerCase();
      const count = recordCounts.get(key) || 1;
      if (!map.has(key)) {
        map.set(key, {
          value: c,
          label: c,
          meta: `Contractor • ${count} utilit${count === 1 ? 'y' : 'ies'}`,
        });
      }
    });

    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [vendors, infrastructure]);

  const autoCorrectSuggestion = useMemo(
    () => getInfraSuggestion(form.name, infraNameCatalog),
    [form.name, infraNameCatalog]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return infrastructure.filter(item => {
      const matchLoc = matchesUnifiedLocation(item.site, safeLocationFilter, branches, projects);
      const matchType = typeFilter === 'all' || item.type === typeFilter;
      const matchStatus = statusFilter === 'all' || item.status === statusFilter;
      const matchQuery = !q ||
        (item.name || '').toLowerCase().includes(q) ||
        (item.contractor || '').toLowerCase().includes(q) ||
        (item.type || '').toLowerCase().includes(q) ||
        (item.site || '').toLowerCase().includes(q) ||
        (item.status || '').toLowerCase().includes(q);
      return matchLoc && matchType && matchStatus && matchQuery;
    });
  }, [infrastructure, safeLocationFilter, branches, projects, typeFilter, statusFilter, search]);

  const activeCount = filtered.filter(i => String(i.status || '').toLowerCase() === 'active').length;
  const constructionOrPlannedCount = filtered.filter(i => {
    const s = String(i.status || '').toLowerCase();
    return s.includes('construction') || s === 'planned';
  }).length;
  const uniqueContractorCount = new Set(filtered.map(i => (i.contractor || '').trim().toLowerCase()).filter(Boolean)).size;

  function resetInlineSubPanels() {
    setAddingType(false);
    setNewTypeName('');
    setAddingStatus(false);
    setNewStatusName('');
  }

  function openAdd() {
    setEditingItem(null);
    resetInlineSubPanels();
    setForm({
      name: '',
      site: unifiedLocations[0] || '',
      type: typeOptions[0] || 'Road',
      status: statusOptions[0] || 'Active',
      contractor: '',
    });
    setShowModal(true);
  }

  function openEdit(item) {
    setEditingItem(item);
    resetInlineSubPanels();
    setForm({
      name: item.name || '',
      site: item.site || unifiedLocations[0] || '',
      type: item.type || typeOptions[0] || 'Road',
      status: item.status || statusOptions[0] || 'Active',
      contractor: item.contractor || '',
    });
    setShowModal(true);
  }

  function handleAddCustomType() {
    if (!isAdmin) return;
    const clean = sanitizeText(newTypeName || '', 60);
    if (!clean) {
      showToast('Enter an infrastructure type name.', 'error');
      return;
    }
    const existing = typeOptions.find(t => t.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setForm(f => ({ ...f, type: existing }));
      setAddingType(false);
      setNewTypeName('');
      showToast(`Selected existing type "${existing}".`, 'info');
      return;
    }
    const next = [...customTypes, clean];
    setCustomTypes(next);
    saveStoredList(CUSTOM_INFRA_TYPES_KEY, next);
    setForm(f => ({ ...f, type: clean }));
    setAddingType(false);
    setNewTypeName('');
    showToast(`Added infrastructure type "${clean}"!`, 'success');
  }

  function handleRemoveCustomType(val) {
    if (!isAdmin) return;
    const next = customTypes.filter(t => t !== val);
    setCustomTypes(next);
    saveStoredList(CUSTOM_INFRA_TYPES_KEY, next);
    if (form.type === val) setForm(f => ({ ...f, type: BASELINE_TYPES[0] }));
    showToast(`Removed custom type "${val}".`, 'info');
  }

  function handleAddCustomStatus() {
    if (!isAdmin) return;
    const clean = sanitizeText(newStatusName || '', 60);
    if (!clean) {
      showToast('Enter a status label.', 'error');
      return;
    }
    const existing = statusOptions.find(s => s.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setForm(f => ({ ...f, status: existing }));
      setAddingStatus(false);
      setNewStatusName('');
      showToast(`Selected existing status "${existing}".`, 'info');
      return;
    }
    const next = [...customStatuses, clean];
    setCustomStatuses(next);
    saveStoredList(CUSTOM_INFRA_STATUSES_KEY, next);
    setForm(f => ({ ...f, status: clean }));
    setAddingStatus(false);
    setNewStatusName('');
    showToast(`Added infrastructure status "${clean}"!`, 'success');
  }

  function handleRemoveCustomStatus(val) {
    if (!isAdmin) return;
    const next = customStatuses.filter(s => s !== val);
    setCustomStatuses(next);
    saveStoredList(CUSTOM_INFRA_STATUSES_KEY, next);
    if (form.status === val) setForm(f => ({ ...f, status: BASELINE_STATUSES[0] }));
    showToast(`Removed custom status "${val}".`, 'info');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const rawName = sanitizeText(form.name || '', 120);
    const cleanName = standardizeInfraName(rawName);
    const cleanSite = String(form.site || '').trim();
    const cleanType = sanitizeText(form.type || '', 60);
    const cleanStatus = sanitizeText(form.status || '', 60);
    const cleanContractor = sanitizeText(form.contractor || '', 120);

    if (!cleanName) {
      showToast('Infrastructure name is required.', 'error');
      return;
    }
    if (!cleanSite) {
      showToast('Please select a Site Location.', 'error');
      return;
    }
    if (!cleanContractor) {
      showToast('Contractor name is required.', 'error');
      return;
    }

    const payload = {
      name: cleanName,
      site: cleanSite,
      type: cleanType || BASELINE_TYPES[0],
      status: cleanStatus || BASELINE_STATUSES[0],
      contractor: cleanContractor,
    };

    if (editingItem) {
      await updateInfrastructure(editingItem.id, payload);
      showToast(`Updated "${cleanName}" across database!`, 'success');
    } else {
      await addInfrastructure(payload);
      showToast(`Added "${cleanName}" to infrastructure ledger!`, 'success');
    }
    setShowModal(false);
    setEditingItem(null);
  }

  function resetAllFilters() {
    setSearch('');
    setLocationFilter('all');
    setTypeFilter('all');
    setStatusFilter('all');
  }

  return (
    <div>
      {/* Enterprise Header */}
      <div className="page-header" style={{ marginBottom: 20 }}>
        <div>
          <div className="page-title">
            <BrandMark name="Manage Infrastructure" icon={Landmark} variant="blue" size={34} />
            <span>Manage Infrastructure</span>
          </div>
          <div className="page-subtitle">
            Enterprise utilities, civil works, contractor directory &amp; multi-site deployment tracker
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', borderRadius: 10, padding: 3, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(148,163,184,0.2)' }}>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'grid' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              style={{ border: 'none' }}
            >
              <LayoutGrid size={14} /> Cards
            </button>
            <button
              type="button"
              className={`btn btn-sm ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setViewMode('table')}
              aria-label="Table view"
              style={{ border: 'none' }}
            >
              <TableIcon size={14} /> Table
            </button>
          </div>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <Plus size={15} /> Add New
          </button>
        </div>
      </div>

      {/* Executive KPI Metric Row */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 20 }}>
        <div className="stat-card blue">
          <div className="stat-label">Total Infrastructure</div>
          <div className="stat-value text-mono">{filtered.length}</div>
          <div className="stat-meta">{infrastructure.length} total registered assets</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Active &amp; Operational</div>
          <div className="stat-value text-mono">{activeCount}</div>
          <div className="stat-meta">
            {filtered.length > 0 ? `${Math.round((activeCount / filtered.length) * 100)}%` : '0%'} active readiness
          </div>
        </div>
        <div className="stat-card yellow">
          <div className="stat-label">Rollout Pipeline</div>
          <div className="stat-value text-mono">{constructionOrPlannedCount}</div>
          <div className="stat-meta">Under construction or planned</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Contractors &amp; Types</div>
          <div className="stat-value text-mono">{uniqueContractorCount}</div>
          <div className="stat-meta">{typeOptions.length} tracked asset categories</div>
        </div>
      </div>

      {/* Unified Search & Filter Control Panel */}
      <section className="card" style={{ padding: '18px 20px', marginBottom: 20 }}>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
          <div className="search-bar" style={{ flex: '1 1 240px', minWidth: 200, margin: 0 }}>
            <Search size={15} color="var(--text-on-dark-muted)" />
            <input
              placeholder="Search infrastructure, contractor, type, or site..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
            {search && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearch('')}
                style={{ background: 'none', border: 'none', color: 'var(--text-on-dark-muted)', cursor: 'pointer', display: 'inline-flex', padding: 2 }}
              >
                <X size={13} />
              </button>
            )}
          </div>

          <UnifiedLocationFilter
            value={safeLocationFilter}
            onChange={setLocationFilter}
            ariaLabel="Filter infrastructure by branch or active project"
            style={{ width: 225 }}
          />

          <select
            className="form-control"
            aria-label="Filter by infrastructure type"
            value={typeFilter}
            onChange={e => setTypeFilter(e.target.value)}
            style={{ width: 175 }}
          >
            <option value="all">All Types ({typeOptions.length})</option>
            {typeOptions.map(t => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>

          {(search || locationFilter !== 'all' || typeFilter !== 'all' || statusFilter !== 'all') && (
            <button type="button" className="btn btn-sm btn-secondary" onClick={resetAllFilters}>
              <RotateCcw size={13} /> Reset
            </button>
          )}
        </div>

        {/* Status Filter Pills */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className={`btn btn-sm ${statusFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter('all')}
          >
            All Statuses ({infrastructure.length})
          </button>
          {statusOptions.map(st => {
            const count = infrastructure.filter(i => i.status === st).length;
            return (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(st)}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      </section>

      {/* Content View: Enterprise Card Grid or Structured Table */}
      {filtered.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-text">No infrastructure records match your active filters</div>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="card-grid card-grid-auto">
          {filtered.map((item) => (
            <article
              key={item.id}
              className="card"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
                padding: '18px 20px',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12, minWidth: 0 }}>
                  <BrandMark name={item.name} icon={Landmark} variant="blue" size={40} />
                  <div style={{ minWidth: 0 }}>
                    <h3 style={{ margin: 0, fontSize: '1.02rem', fontWeight: 700, letterSpacing: '-0.01em', wordBreak: 'break-word' }}>
                      {item.name}
                    </h3>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
                      <span className="badge badge-blue" style={{ fontSize: '0.68rem' }}>
                        <Layers size={10} style={{ marginRight: 4 }} /> {item.type}
                      </span>
                      <span className={`badge ${getStatusBadgeClass(item.status)}`} style={{ fontSize: '0.68rem' }}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
                  gap: 10,
                  padding: '12px 14px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.035)',
                  border: '1px solid rgba(148,163,184,0.16)',
                  fontSize: '0.8rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-on-dark-muted)', marginBottom: 3 }}>
                    Site Location
                  </div>
                  <div style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <MapPin size={12} color="var(--col-mortar)" />
                    <span>{item.site || '-'}</span>
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.68rem', textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-on-dark-muted)', marginBottom: 3 }}>
                    Contractor
                  </div>
                  <div style={{ fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Building size={12} color="var(--col-mortar)" />
                    <span>{item.contractor || '-'}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 'auto', paddingTop: 4 }}>
                <select
                  className="form-control"
                  aria-label={`Change status for ${item.name}`}
                  value={item.status}
                  onChange={async (e) => {
                    const nextStatus = e.target.value;
                    await updateInfrastructure(item.id, { status: nextStatus });
                    showToast(`${item.name} marked "${nextStatus}"`, 'success');
                  }}
                  style={{ width: 'auto', minWidth: 145, padding: '5px 8px', fontSize: '0.76rem' }}
                >
                  {[...new Set([item.status, ...statusOptions].filter(Boolean))].map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(item)}>
                    <Pencil size={13} /> Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    aria-label={`Delete ${item.name}`}
                    onClick={() => {
                      deleteInfrastructure(item.id);
                      showToast(`Removed "${item.name}"`, 'warning');
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Infrastructure</th>
                <th>Site Location</th>
                <th>Type</th>
                <th>Contractor</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.name}</strong></td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <MapPin size={12} color="var(--col-mortar)" /> {item.site || '-'}
                    </span>
                  </td>
                  <td><span className="badge badge-blue">{item.type}</span></td>
                  <td>{item.contractor || '-'}</td>
                  <td>
                    <select
                      className="form-control"
                      aria-label={`Update status for ${item.name}`}
                      value={item.status}
                      onChange={async (e) => {
                        const nextStatus = e.target.value;
                        await updateInfrastructure(item.id, { status: nextStatus });
                        showToast(`${item.name} updated to "${nextStatus}"`, 'success');
                      }}
                      style={{ width: 'auto', minWidth: 145, padding: '4px 8px', fontSize: '0.78rem' }}
                    >
                      {[...new Set([item.status, ...statusOptions].filter(Boolean))].map(st => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(item)}>
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          deleteInfrastructure(item.id);
                          showToast(`Removed "${item.name}"`, 'warning');
                        }}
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

      {/* Add / Edit Infrastructure Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Landmark size={18} color="var(--col-mortar)" />
                  <span>{editingItem ? 'Edit Infrastructure Record' : 'Add New Infrastructure'}</span>
                </div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                  Standardized asset registration with contractor matching &amp; custom lifecycle types
                </div>
              </div>
              <button type="button" className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close">
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Row 1: Infrastructure (with Auto-Correct) & Site Location */}
                <div className="form-row form-row-2">
                  <div>
                    <SearchableDropdown
                      label="Infrastructure"
                      value={form.name}
                      required
                      placeholder="e.g. Approach Road, HT Power Line..."
                      options={infraAutocompleteOptions}
                      onChange={(val) => setForm(f => ({ ...f, name: val }))}
                      onSelectOption={(opt) => setForm(f => ({
                        ...f,
                        name: opt.value,
                        ...(opt.type && typeOptions.includes(opt.type) ? { type: opt.type } : {}),
                      }))}
                      onBlurInput={() => {
                        setForm(f => {
                          const formatted = standardizeInfraName(f.name);
                          return formatted && formatted !== f.name ? { ...f, name: formatted } : f;
                        });
                      }}
                      headerAction={(
                        <span style={{ fontSize: '0.68rem', color: 'var(--col-mortar)', display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 700 }}>
                          <Wand2 size={11} /> Auto-Suggest
                        </span>
                      )}
                      footerHint={autoCorrectSuggestion && (
                        <div
                          style={{
                            marginTop: 6,
                            padding: '6px 10px',
                            borderRadius: 8,
                            background: 'rgba(253, 164, 129, 0.1)',
                            border: '1px solid rgba(253, 164, 129, 0.3)',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            fontSize: '0.74rem',
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                            <Sparkles size={12} color="var(--col-mortar)" />
                            <span>
                              {autoCorrectSuggestion.reason}: <strong>&ldquo;{autoCorrectSuggestion.name}&rdquo;</strong>
                            </span>
                          </span>
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            style={{ padding: '2px 8px', fontSize: '0.7rem' }}
                            onClick={() => {
                              setForm(f => ({
                                ...f,
                                name: autoCorrectSuggestion.name,
                                ...(autoCorrectSuggestion.type && typeOptions.includes(autoCorrectSuggestion.type)
                                  ? { type: autoCorrectSuggestion.type }
                                  : {}),
                              }));
                            }}
                          >
                            Apply
                          </button>
                        </div>
                      )}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Site Location *</label>
                    <UnifiedLocationFilter
                      includeAllOption={false}
                      required
                      value={form.site}
                      onChange={val => setForm(f => ({ ...f, site: val }))}
                      ariaLabel="Site Location"
                      style={{ width: '100%' }}
                    />
                  </div>
                </div>

                {/* Row 2: Dynamic Type & Status with Inline Add New Type / Add New Status */}
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5, gap: 6 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Type *</label>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingType(v => !v);
                            setNewTypeName('');
                          }}
                          style={{
                            background: 'none', border: 'none', color: 'var(--col-mortar)',
                            fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0,
                          }}
                        >
                          {addingType ? 'Cancel' : <><Plus size={12} /> Add New Type</>}
                        </button>
                      )}
                    </div>
                    <select
                      className="form-control"
                      value={form.type}
                      onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                      required
                    >
                      {[...new Set([form.type, ...typeOptions].filter(Boolean))].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>

                    {isAdmin && addingType && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <input
                          className="form-control"
                          value={newTypeName}
                          onChange={e => setNewTypeName(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              handleAddCustomType();
                            }
                          }}
                          placeholder="Enter new type (e.g. Solar Grid)..."
                          maxLength={60}
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                          autoFocus
                        />
                        <button type="button" className="btn btn-sm btn-primary" onClick={handleAddCustomType}>
                          Add
                        </button>
                      </div>
                    )}

                    {isAdmin && customTypes.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                        {customTypes.map(ct => (
                          <span key={ct} className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}>
                            <span>{ct}</span>
                            <button
                              type="button"
                              aria-label={`Remove type ${ct}`}
                              onClick={() => handleRemoveCustomType(ct)}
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5, gap: 6 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Status *</label>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingStatus(v => !v);
                            setNewStatusName('');
                          }}
                          style={{
                            background: 'none', border: 'none', color: 'var(--col-mortar)',
                            fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0,
                          }}
                        >
                          {addingStatus ? 'Cancel' : <><Plus size={12} /> Add New Status</>}
                        </button>
                      )}
                    </div>
                    <select
                      className="form-control"
                      value={form.status}
                      onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                      required
                    >
                      {[...new Set([form.status, ...statusOptions].filter(Boolean))].map(st => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>

                    {isAdmin && addingStatus && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <input
                          className="form-control"
                          value={newStatusName}
                          onChange={e => setNewStatusName(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              handleAddCustomStatus();
                            }
                          }}
                          placeholder="Enter new status (e.g. Testing)..."
                          maxLength={60}
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                          autoFocus
                        />
                        <button type="button" className="btn btn-sm btn-primary" onClick={handleAddCustomStatus}>
                          Add
                        </button>
                      </div>
                    )}

                    {isAdmin && customStatuses.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                        {customStatuses.map(cs => (
                          <span key={cs} className="badge badge-yellow" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}>
                            <span>{cs}</span>
                            <button
                              type="button"
                              aria-label={`Remove status ${cs}`}
                              onClick={() => handleRemoveCustomStatus(cs)}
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

                {/* Row 3: Smart Contractor Autocomplete */}
                <SearchableDropdown
                  label="Contractor"
                  value={form.contractor}
                  required
                  placeholder="Search registered vendors/contractors or type new..."
                  options={contractorOptions}
                  onChange={(val) => setForm(f => ({ ...f, contractor: val }))}
                  onSelectOption={(opt) => setForm(f => ({ ...f, contractor: opt.value }))}
                  emptyCreateLabel={form.contractor.trim() ? `Use "${form.contractor.trim()}" as Contractor` : null}
                  onEmptyCreate={(typed) => {
                    const clean = sanitizeText(typed, 120);
                    if (clean) setForm(f => ({ ...f, contractor: clean }));
                  }}
                  headerAction={(
                    <span style={{ fontSize: '0.68rem', color: 'var(--text-on-dark-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <CheckCircle2 size={11} color="var(--col-mortar)" /> {contractorOptions.length} DB profiles
                    </span>
                  )}
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">
                  {editingItem ? 'Save Changes' : 'Save Infrastructure'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
