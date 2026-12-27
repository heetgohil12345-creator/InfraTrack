import { useState } from 'react';
import { HardHat, Building2, X, ArrowLeft, Pencil, Check, Trash2, Plus, Truck, Package, Tags } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';

const DEFAULT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'];
const DEFAULT_SITE_LOCATIONS = ['Ahmedabad', 'Gandhinagar', 'Surat', 'Vadodara', 'Rajkot'];

const CUSTOM_SITES_KEY = 'infratrack_custom_project_sites_v1';
const CUSTOM_PMS_KEY = 'infratrack_custom_project_pms_v1';
const CUSTOM_STATUSES_KEY = 'infratrack_custom_project_statuses_v1';

function loadStoredOptions(key) {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    return Array.isArray(raw) ? raw.filter(v => typeof v === 'string' && v.trim()) : [];
  } catch {
    return [];
  }
}

const STATUS_BADGE = {
  Active: 'badge-green',
  Completed: 'badge-blue',
  Planning: 'badge-yellow',
  'On Hold': 'badge-red',
  Cancelled: 'badge-grey',
};

export default function AdminProjects() {
  const {
    projects, inventory, equipment, users, branches,
    projectTypes, addProjectType, updateProjectType, deleteProjectType,
    addProject, updateProject, deleteProject,
  } = useApp();
  const { showToast } = useAuth();
  const [tab, setTab] = useState('projects');
  const [showModal, setShowModal] = useState(false);
  const [showTypesModal, setShowTypesModal] = useState(false);
  const [manageOptionsTab, setManageOptionsTab] = useState('types'); // 'types' | 'sites' | 'pms' | 'statuses'
  const [selected, setSelected] = useState(null);
  const [drilldown, setDrilldown] = useState(null); // { kind: 'type' | 'status', value: string } | null
  const [inlineEditId, setInlineEditId] = useState(null);
  const [inlineDraft, setInlineDraft] = useState({});
  const [editingTypeId, setEditingTypeId] = useState(null);
  const [typeForm, setTypeForm] = useState({ name: '', description: '', isActive: true });

  const [customSites, setCustomSites] = useState(() => loadStoredOptions(CUSTOM_SITES_KEY));
  const [customPms, setCustomPms] = useState(() => loadStoredOptions(CUSTOM_PMS_KEY));
  const [customStatuses, setCustomStatuses] = useState(() => loadStoredOptions(CUSTOM_STATUSES_KEY));
  const [inlineCustomToggle, setInlineCustomToggle] = useState({ site: false, pm: false, status: false });
  const [inlineCustomInput, setInlineCustomInput] = useState({ site: '', pm: '', status: '' });
  const [managerOptionInput, setManagerOptionInput] = useState('');

  const activeTypeOptions = projectTypes.filter(t => t.isActive !== false).map(t => t.name);
  const allTypeNames = [...new Set([
    ...projectTypes.map(t => t.name),
    ...projects.map(p => p.type).filter(Boolean),
  ])];
  const siteOptions = [...new Set([
    ...DEFAULT_SITE_LOCATIONS,
    ...customSites,
    ...(branches || []).map(b => b.name).filter(Boolean),
    ...projects.map(p => p.site).filter(Boolean),
  ])];
  const pmOptions = [...new Set([
    ...(users || []).filter(u => u.role === 'pm').map(u => u.name).filter(Boolean),
    ...customPms,
    ...projects.map(p => p.pm).filter(Boolean),
  ])];
  const statusOptions = [...new Set([
    ...DEFAULT_STATUSES,
    ...customStatuses,
    ...projects.map(p => p.status).filter(Boolean),
  ])];

  const defaultType = activeTypeOptions[0] || allTypeNames[0] || '';

  const [form, setForm] = useState({
    name: '', type: defaultType, site: '', pm: '', client: '',
    budget: '', spent: '', progress: '', startDate: '', endDate: '', status: '',
  });

  function saveCustomList(key, setter, list) {
    setter(list);
    try {
      localStorage.setItem(key, JSON.stringify(list));
    } catch {
      // Ignore storage errors
    }
  }

  function handleAddCustomOption(kind, rawValue, applyToForm = false) {
    const clean = (rawValue || '').trim();
    if (!clean) {
      showToast('Please enter a label first.', 'error');
      return;
    }
    const meta = {
      site: { list: customSites, existing: siteOptions, setter: setCustomSites, key: CUSTOM_SITES_KEY, formKey: 'site', label: 'Site Location' },
      pm: { list: customPms, existing: pmOptions, setter: setCustomPms, key: CUSTOM_PMS_KEY, formKey: 'pm', label: 'Project Manager' },
      status: { list: customStatuses, existing: statusOptions, setter: setCustomStatuses, key: CUSTOM_STATUSES_KEY, formKey: 'status', label: 'Status Label' },
    }[kind];
    if (!meta) return;

    if (!meta.existing.some(x => x.toLowerCase() === clean.toLowerCase())) {
      saveCustomList(meta.key, meta.setter, [...meta.list, clean]);
    }
    if (applyToForm) {
      setForm(f => ({ ...f, [meta.formKey]: clean }));
      setInlineCustomInput(prev => ({ ...prev, [kind]: '' }));
      setInlineCustomToggle(prev => ({ ...prev, [kind]: false }));
    } else {
      setManagerOptionInput('');
    }
    showToast(`Added custom ${meta.label}: "${clean}"`, 'success');
  }

  function handleRemoveCustomOption(kind, value) {
    const meta = {
      site: { list: customSites, setter: setCustomSites, key: CUSTOM_SITES_KEY, formKey: 'site' },
      pm: { list: customPms, setter: setCustomPms, key: CUSTOM_PMS_KEY, formKey: 'pm' },
      status: { list: customStatuses, setter: setCustomStatuses, key: CUSTOM_STATUSES_KEY, formKey: 'status' },
    }[kind];
    if (!meta) return;
    saveCustomList(meta.key, meta.setter, meta.list.filter(x => x !== value));
    if (form[meta.formKey] === value) {
      setForm(f => ({ ...f, [meta.formKey]: '' }));
    }
    showToast(`Removed "${value}"`, 'info');
  }

  function openAdd(preset = {}) {
    setSelected(null);
    setInlineCustomToggle({ site: false, pm: false, status: false });
    setInlineCustomInput({ site: '', pm: '', status: '' });
    const today = new Date().toISOString().split('T')[0];
    setForm({
      name: '',
      type: preset.type || '',
      site: preset.site || '',
      pm: preset.pm || '',
      client: '',
      budget: '',
      spent: '',
      progress: '',
      startDate: today,
      endDate: today,
      status: preset.status || '',
    });
    setShowModal(true);
  }

  function openManageTypes(initialOptionTab = 'types') {
    setEditingTypeId(null);
    setTypeForm({ name: '', description: '', isActive: true });
    setManagerOptionInput('');
    setManageOptionsTab(initialOptionTab);
    setShowTypesModal(true);
  }

  async function handleSaveProjectType(e) {
    e.preventDefault();
    const trimmed = typeForm.name.trim();
    if (!trimmed) {
      showToast('Please enter a project type category name.', 'error');
      return;
    }
    if (editingTypeId) {
      const res = await updateProjectType(editingTypeId, typeForm);
      if (res?.ok) {
        showToast(`Updated category "${trimmed}" in database.`, 'success');
        setEditingTypeId(null);
        setTypeForm({ name: '', description: '', isActive: true });
      }
    } else {
      const res = await addProjectType(typeForm);
      if (res?.ok) {
        showToast(`Saved new category "${trimmed}" to database!`, 'success');
        setTypeForm({ name: '', description: '', isActive: true });
      }
    }
  }

  function openEdit(p) {
    setSelected(p);
    setInlineCustomToggle({ site: false, pm: false, status: false });
    setInlineCustomInput({ site: '', pm: '', status: '' });
    setForm({
      name: p.name || '',
      type: p.type || '',
      site: p.site || '',
      pm: p.pm || '',
      client: p.client || '',
      budget: p.budget ?? '',
      spent: p.spent ?? '',
      progress: p.progress ?? '',
      startDate: p.startDate || '',
      endDate: p.endDate || '',
      status: p.status || '',
    });
    setShowModal(true);
  }

  function openDrilldown(kind, value) {
    setInlineEditId(null);
    setDrilldown({ kind, value });
  }

  function startInlineEdit(p) {
    setInlineEditId(p.id);
    setInlineDraft({
      name: p.name || '',
      type: p.type || '',
      site: p.site || '',
      pm: p.pm || '',
      progress: p.progress ?? '',
      budget: p.budget ?? '',
      status: p.status || '',
    });
  }

  async function saveInlineEdit(id) {
    if (!inlineDraft.name?.trim()) { showToast('Project Name is required.', 'error'); return; }
    if (!inlineDraft.type?.trim()) { showToast('Project Type is required.', 'error'); return; }
    if (!inlineDraft.site?.trim()) { showToast('Site Location is required.', 'error'); return; }
    if (!inlineDraft.pm?.trim()) { showToast('Project Manager is required.', 'error'); return; }
    const progVal = Number(inlineDraft.progress);
    if (inlineDraft.progress === '' || inlineDraft.progress === null || Number.isNaN(progVal) || progVal < 0 || progVal > 100) {
      showToast('Progress percentage (0–100) is required.', 'error');
      return;
    }
    const budVal = Number(inlineDraft.budget);
    if (inlineDraft.budget === '' || inlineDraft.budget === null || Number.isNaN(budVal) || budVal < 0) {
      showToast('Budget value (0 or greater) is required.', 'error');
      return;
    }
    if (!inlineDraft.status?.trim()) { showToast('Status label is required.', 'error'); return; }

    const res = await updateProject(id, {
      ...inlineDraft,
      name: inlineDraft.name.trim(),
      budget: budVal,
      progress: progVal,
    });
    if (res?.ok === false) return;
    showToast('Project record updated!', 'success');
    setInlineEditId(null);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name?.trim()) { showToast('Project Name is required.', 'error'); return; }
    if (!form.type?.trim()) { showToast('Please select a Project Type.', 'error'); return; }
    if (!form.status?.trim()) { showToast('Please select a Status label.', 'error'); return; }
    if (!form.site?.trim()) { showToast('Please select a Site Location.', 'error'); return; }
    if (!form.pm?.trim()) { showToast('Please select a Project Manager.', 'error'); return; }
    if (!form.client?.trim()) { showToast('Client Name is required.', 'error'); return; }

    const progressVal = Number(form.progress);
    if (form.progress === '' || form.progress === null || Number.isNaN(progressVal) || progressVal < 0 || progressVal > 100) {
      showToast('Mandatory Progress percentage (0–100) is required.', 'error');
      return;
    }
    const budgetVal = Number(form.budget);
    if (form.budget === '' || form.budget === null || Number.isNaN(budgetVal) || budgetVal < 0) {
      showToast('Mandatory Budget value (0 or greater) is required.', 'error');
      return;
    }
    const spentVal = Number(form.spent);
    if (form.spent === '' || form.spent === null || Number.isNaN(spentVal) || spentVal < 0) {
      showToast('Spent amount (0 or greater) is required.', 'error');
      return;
    }
    if (!form.startDate || !form.endDate) {
      showToast('Start Date and End Date are required.', 'error');
      return;
    }
    if (form.endDate < form.startDate) {
      showToast('End Date cannot be earlier than Start Date.', 'error');
      return;
    }

    const payload = {
      ...form,
      name: form.name.trim(),
      client: form.client.trim(),
      budget: budgetVal,
      spent: spentVal,
      progress: progressVal,
    };
    const res = selected
      ? await updateProject(selected.id, payload, { full: true })
      : await addProject(payload);
    if (res?.ok === false) return;
    showToast(selected ? 'Project updated across database!' : 'Project created in database!', 'success');
    setShowModal(false);
  }

  const TABS = [
    { key: 'projects', label: 'Projects' },
    { key: 'types', label: 'Project Types' },
    { key: 'status', label: 'Status Tracking' },
    { key: 'sites', label: 'Manage Sites' },
  ];

  const sites = [...new Set(projects.map(p => p.site).filter(Boolean))];

  const drilldownRecords = drilldown
    ? projects.filter(p => (drilldown.kind === 'type' ? p.type === drilldown.value : p.status === drilldown.value))
    : [];
  const drilldownSites = new Set(drilldownRecords.map(p => (p.site || '').toLowerCase()).filter(Boolean));
  const drilldownNames = new Set(drilldownRecords.map(p => (p.name || '').toLowerCase()).filter(Boolean));
  const relatedInventory = inventory.filter(i => drilldownSites.has((i.location || '').toLowerCase()));
  const relatedEquipment = equipment.filter(e =>
    drilldownNames.has((e.project || '').toLowerCase()) ||
    [...drilldownSites].some(s => (e.physicalLocation || '').toLowerCase().includes(s))
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Project Management" icon={HardHat} variant="blue" size={32} />
            <span>Project Management</span>
          </div>
          <div className="page-subtitle">
            Click any Project Type or Status label to open its detailed, editable records sub-view
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => openManageTypes('types')}
          >
            <Tags size={15} /> Manage Categories &amp; Statuses
          </button>
          <button
            className="btn btn-primary"
            onClick={() => openAdd(drilldown?.kind === 'type' ? { type: drilldown.value } : drilldown?.kind === 'status' ? { status: drilldown.value } : {})}
          >
            <Plus size={15} /> New Project
          </button>
        </div>
      </div>

      {/* Interactive Status Quick-Access Bar */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
        {statusOptions.map(st => {
          const count = projects.filter(p => p.status === st).length;
          const active = drilldown?.kind === 'status' && drilldown.value === st;
          return (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${active ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => openDrilldown('status', st)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
            >
              <span>{st}</span>
              <span className={`badge ${STATUS_BADGE[st] || 'badge-grey'}`} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* DETAILED EDITABLE SUB-VIEW WHEN A TYPE OR STATUS IS CLICKED */}
      {drilldown ? (
        <div className="card" style={{ marginBottom: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setDrilldown(null)}>
                <ArrowLeft size={14} /> Back to All Projects
              </button>
              <div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span>{drilldown.kind === 'type' ? 'Project Type' : 'Status'} Sub-View:</span>
                  <span className={`badge ${drilldown.kind === 'status' ? (STATUS_BADGE[drilldown.value] || 'badge-blue') : 'badge-blue'}`}>
                    {drilldown.value}
                  </span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>
                  {drilldownRecords.length} project(s) • Total Budget: ₹{(drilldownRecords.reduce((s, p) => s + (Number(p.budget) || 0), 0) / 100000).toFixed(1)}L
                </div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => openAdd(drilldown.kind === 'type' ? { type: drilldown.value } : { status: drilldown.value })}
            >
              <Plus size={14} /> Add {drilldown.value} Project
            </button>
          </div>

          <div className="table-wrap" style={{ marginBottom: 18 }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Project Name</th>
                  <th>Type</th>
                  <th>Site Location</th>
                  <th>PM</th>
                  <th>Progress (%)</th>
                  <th>Budget (₹)</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {drilldownRecords.map(p => {
                  const isEditing = inlineEditId === p.id;
                  return (
                    <tr key={p.id}>
                      <td>
                        {isEditing ? (
                          <input
                            className="form-control"
                            value={inlineDraft.name}
                            onChange={e => setInlineDraft(d => ({ ...d, name: e.target.value }))}
                            style={{ padding: '4px 8px', fontSize: '0.8rem', minWidth: 145 }}
                          />
                        ) : (
                          <strong>{p.name}</strong>
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <select
                            className="form-control"
                            value={inlineDraft.type}
                            onChange={e => setInlineDraft(d => ({ ...d, type: e.target.value }))}
                            style={{ padding: '4px 6px', fontSize: '0.78rem' }}
                          >
                            {[...new Set([inlineDraft.type, ...activeTypeOptions, ...allTypeNames].filter(Boolean))].map(t => (
                              <option key={t} value={t}>{t}</option>
                            ))}
                          </select>
                        ) : (
                          <button type="button" className="badge badge-blue" style={{ cursor: 'pointer' }} onClick={() => openDrilldown('type', p.type)}>
                            {p.type}
                          </button>
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <select
                            className="form-control"
                            value={inlineDraft.site}
                            onChange={e => setInlineDraft(d => ({ ...d, site: e.target.value }))}
                            style={{ padding: '4px 6px', fontSize: '0.78rem', minWidth: 115 }}
                          >
                            {[...new Set([inlineDraft.site, ...siteOptions].filter(Boolean))].map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>
                        ) : (
                          p.site
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <select
                            className="form-control"
                            value={inlineDraft.pm}
                            onChange={e => setInlineDraft(d => ({ ...d, pm: e.target.value }))}
                            style={{ padding: '4px 6px', fontSize: '0.78rem', minWidth: 115 }}
                          >
                            {[...new Set([inlineDraft.pm, ...pmOptions].filter(Boolean))].map(pmName => (
                              <option key={pmName} value={pmName}>{pmName}</option>
                            ))}
                          </select>
                        ) : (
                          p.pm
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            max={100}
                            className="form-control"
                            value={inlineDraft.progress}
                            onChange={e => setInlineDraft(d => ({ ...d, progress: e.target.value }))}
                            style={{ padding: '4px 8px', fontSize: '0.8rem', width: 74, fontFamily: 'var(--font-mono)' }}
                          />
                        ) : (
                          <span className="text-mono">{p.progress}%</span>
                        )}
                      </td>
                      <td>
                        {isEditing ? (
                          <input
                            type="number"
                            min={0}
                            className="form-control"
                            value={inlineDraft.budget}
                            onChange={e => setInlineDraft(d => ({ ...d, budget: e.target.value }))}
                            style={{ padding: '4px 8px', fontSize: '0.8rem', width: 105, fontFamily: 'var(--font-mono)' }}
                          />
                        ) : (
                          <span className="text-mono">₹{(p.budget / 100000).toFixed(1)}L</span>
                        )}
                      </td>
                      <td>
                        <select
                          className="form-control"
                          aria-label={`Status for ${p.name}`}
                          value={isEditing ? inlineDraft.status : p.status}
                          onChange={e => {
                            if (isEditing) {
                              setInlineDraft(d => ({ ...d, status: e.target.value }));
                            } else {
                              updateProject(p.id, { status: e.target.value });
                              showToast(`Updated ${p.name} to ${e.target.value}`, 'success');
                            }
                          }}
                          style={{ padding: '4px 6px', fontSize: '0.78rem', width: 122 }}
                        >
                          {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
                          {isEditing ? (
                            <>
                              <button type="button" className="btn btn-sm btn-success" onClick={() => saveInlineEdit(p.id)}>
                                <Check size={13} /> Save
                              </button>
                              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setInlineEditId(null)}>
                                <X size={13} /> Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button type="button" className="btn btn-sm btn-secondary" onClick={() => startInlineEdit(p)}>
                                <Pencil size={13} /> Edit
                              </button>
                              <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(p)}>
                                Full Edit
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => { deleteProject(p.id); showToast('Project deleted', 'warning'); }}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {drilldownRecords.length === 0 && (
                  <tr>
                    <td colSpan={8}>
                      <div className="empty-state">
                        <div className="empty-state-text">No projects currently classified under &quot;{drilldown.value}&quot;.</div>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Associated Operational Records at Matching Sites */}
          <div className="card-grid card-grid-2">
            <div style={{ padding: 14, borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(148,163,184,0.14)' }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Package size={14} color="var(--col-mortar)" /> Associated Site Inventory ({relatedInventory.length})
              </div>
              {relatedInventory.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>No inventory rows tied to these sites.</div>
              ) : (
                relatedInventory.map(item => (
                  <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', padding: '4px 0', borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
                    <span>{item.name} ({item.location})</span>
                    <strong className="text-mono">{item.qty} {item.unit}</strong>
                  </div>
                ))
              )}
            </div>
            <div style={{ padding: 14, borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(148,163,184,0.14)' }}>
              <div style={{ fontWeight: 700, fontSize: '0.86rem', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                <Truck size={14} color="var(--col-mortar)" /> Associated Fleet Equipment ({relatedEquipment.length})
              </div>
              {relatedEquipment.length === 0 ? (
                <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>No equipment assigned to these projects/sites.</div>
              ) : (
                relatedEquipment.map(eq => (
                  <div key={eq.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', padding: '4px 0', borderBottom: '1px solid rgba(148,163,184,0.08)' }}>
                    <span>{eq.name} ({eq.physicalLocation})</span>
                    <span className="badge badge-blue" style={{ fontSize: '0.68rem' }}>{eq.status}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        <>
          <div className="tabs">
            {TABS.map(t => (
              <button key={t.key} className={`tab ${tab === t.key ? 'active' : ''}`} onClick={() => setTab(t.key)}>
                {t.label}
              </button>
            ))}
          </div>

          {tab === 'projects' && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Type (Click for Sub-View)</th>
                    <th>Site</th>
                    <th>PM</th>
                    <th>Progress</th>
                    <th>Budget</th>
                    <th>Status (Click for Sub-View)</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map(p => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.name}</strong>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-on-dark-muted)' }}>{p.client}</div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="badge badge-blue"
                          style={{ cursor: 'pointer' }}
                          title={`Open ${p.type} projects sub-view`}
                          onClick={() => openDrilldown('type', p.type)}
                        >
                          {p.type}
                        </button>
                      </td>
                      <td>{p.site}</td>
                      <td>{p.pm}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="progress-bar" style={{ width: 70 }}>
                            <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                          </div>
                          <span style={{ fontSize: '0.78rem', fontFamily: 'var(--font-mono)' }}>{p.progress}%</span>
                        </div>
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>₹{(p.budget / 100000).toFixed(1)}L</td>
                      <td>
                        <button
                          type="button"
                          className={`badge ${STATUS_BADGE[p.status] || 'badge-grey'}`}
                          style={{ cursor: 'pointer' }}
                          title={`Open ${p.status} status sub-view`}
                          onClick={() => openDrilldown('status', p.status)}
                        >
                          {p.status}
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(p)}>Edit</button>
                          <button
                            type="button"
                            className="btn btn-sm btn-success"
                            onClick={() => {
                              updateProject(p.id, { status: 'Completed', progress: 100 });
                              showToast('Marked complete', 'success');
                            }}
                          >
                            Done
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            onClick={() => {
                              deleteProject(p.id);
                              showToast('Project deleted', 'warning');
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'types' && (
            <div>
              <div className="card" style={{ marginBottom: 18 }}>
                <div style={{ fontWeight: 700, marginBottom: 10 }}>
                  {editingTypeId ? 'Edit Project Type Category' : 'Add New Project Type Category'}
                </div>
                <form onSubmit={handleSaveProjectType} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div className="form-group" style={{ flex: 1, minWidth: 180, marginBottom: 0 }}>
                    <label className="form-label">Category Name *</label>
                    <input
                      className="form-control"
                      placeholder="e.g. Hospitality, Mixed-Use"
                      value={typeForm.name}
                      onChange={e => setTypeForm(f => ({ ...f, name: e.target.value }))}
                      maxLength={60}
                      required
                    />
                  </div>
                  <div className="form-group" style={{ flex: 1.5, minWidth: 200, marginBottom: 0 }}>
                    <label className="form-label">Description</label>
                    <input
                      className="form-control"
                      placeholder="Optional description"
                      value={typeForm.description}
                      onChange={e => setTypeForm(f => ({ ...f, description: e.target.value }))}
                      maxLength={255}
                    />
                  </div>
                  <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', paddingBottom: 8, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={typeForm.isActive}
                      onChange={e => setTypeForm(f => ({ ...f, isActive: e.target.checked }))}
                    />
                    Active
                  </label>
                  <button type="submit" className="btn btn-primary">
                    <Plus size={14} /> {editingTypeId ? 'Update Type' : 'Save Type'}
                  </button>
                  {editingTypeId && (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => {
                        setEditingTypeId(null);
                        setTypeForm({ name: '', description: '', isActive: true });
                      }}
                    >
                      Cancel
                    </button>
                  )}
                </form>
              </div>

              <div className="card-grid card-grid-auto">
                {projectTypes.map((pt, idx) => {
                  const matching = projects.filter(p => p.type === pt.name);
                  return (
                    <div
                      key={pt.id || pt.name}
                      className="card"
                      style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}
                    >
                      <BrandMark name={pt.name} icon={Building2} variant={idx % 2 === 0 ? 'blue' : 'green'} size={42} />
                      <div style={{ fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
                        <span>{pt.name}</span>
                        {!pt.isActive && <span className="badge badge-grey" style={{ fontSize: '0.65rem' }}>Inactive</span>}
                      </div>
                      {pt.description && (
                        <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.4 }}>
                          {pt.description}
                        </div>
                      )}
                      <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.82rem', fontFamily: 'var(--font-mono)' }}>
                        {matching.length} Project{matching.length === 1 ? '' : 's'}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center', marginTop: 4 }}>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => openDrilldown('type', pt.name)}
                        >
                          Open View
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          aria-label={`Edit ${pt.name}`}
                          onClick={() => {
                            setEditingTypeId(pt.id);
                            setTypeForm({ name: pt.name, description: pt.description || '', isActive: pt.isActive !== false });
                          }}
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-danger"
                          aria-label={`Delete ${pt.name}`}
                          onClick={() => {
                            deleteProjectType(pt.id);
                            showToast(`Deleted "${pt.name}" category`, 'warning');
                          }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {tab === 'status' && (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Project</th><th>Status (Click for Sub-View)</th><th>Progress</th><th>Start</th><th>End</th><th>Update</th></tr>
                </thead>
                <tbody>
                  {projects.map(p => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td>
                        <button
                          type="button"
                          className={`badge ${STATUS_BADGE[p.status] || 'badge-grey'}`}
                          style={{ cursor: 'pointer' }}
                          onClick={() => openDrilldown('status', p.status)}
                        >
                          {p.status}
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div className="progress-bar" style={{ width: 80 }}>
                            <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                          </div>
                          {p.progress}%
                        </div>
                      </td>
                      <td>{p.startDate}</td>
                      <td>{p.endDate}</td>
                      <td>
                        <select
                          className="form-control"
                          style={{ padding: '4px 8px', fontSize: '0.8rem', width: 130 }}
                          value={p.status}
                          onChange={e => {
                            updateProject(p.id, { status: e.target.value });
                            showToast('Status updated', 'success');
                          }}
                        >
                          {statusOptions.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === 'sites' && (
            <div className="card-grid card-grid-auto">
              {sites.map(site => (
                <div key={site} className="stat-card blue">
                  <div className="stat-label">{site}</div>
                  <div className="stat-value">{projects.filter(p => p.site === site).length}</div>
                  <div className="stat-meta">Projects at this site</div>
                  <div style={{ marginTop: 10 }}>
                    {projects.filter(p => p.site === site).map(p => (
                      <div key={p.id} style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginBottom: 3 }}>• {p.name}</div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{selected ? 'Edit Project' : 'New Project'}</div>
              <button className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Project Name *</label>
                  <input className="form-control" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Project Type *</label>
                      <button
                        type="button"
                        onClick={() => openManageTypes('types')}
                        style={{ background: 'none', border: 'none', color: '#f5c451', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        + Manage Types
                      </button>
                    </div>
                    <select className="form-control" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} required>
                      <option value="">Select Project Type</option>
                      {[...new Set([form.type, ...activeTypeOptions].filter(Boolean))].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Status Label *</label>
                      <button
                        type="button"
                        onClick={() => setInlineCustomToggle(t => ({ ...t, status: !t.status }))}
                        style={{ background: 'none', border: 'none', color: '#f5c451', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {inlineCustomToggle.status ? 'Cancel' : '+ Custom Status'}
                      </button>
                    </div>
                    <select
                      className="form-control"
                      value={form.status}
                      onChange={e => {
                        if (e.target.value === '__custom__') {
                          setInlineCustomToggle(t => ({ ...t, status: true }));
                        } else {
                          setForm(f => ({ ...f, status: e.target.value }));
                        }
                      }}
                      required
                    >
                      <option value="">Select Status Label</option>
                      {[...new Set([form.status, ...statusOptions].filter(Boolean))].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                      <option value="__custom__">+ Add Custom Status...</option>
                    </select>
                    {inlineCustomToggle.status && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <input
                          className="form-control"
                          value={inlineCustomInput.status}
                          onChange={e => setInlineCustomInput(i => ({ ...i, status: e.target.value }))}
                          placeholder="e.g. Under Inspection"
                          maxLength={60}
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                        />
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAddCustomOption('status', inlineCustomInput.status, true)}>
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Site Location *</label>
                      <button
                        type="button"
                        onClick={() => setInlineCustomToggle(t => ({ ...t, site: !t.site }))}
                        style={{ background: 'none', border: 'none', color: '#f5c451', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {inlineCustomToggle.site ? 'Cancel' : '+ Custom Site'}
                      </button>
                    </div>
                    <select
                      className="form-control"
                      value={form.site}
                      onChange={e => {
                        if (e.target.value === '__custom__') {
                          setInlineCustomToggle(t => ({ ...t, site: true }));
                        } else {
                          setForm(f => ({ ...f, site: e.target.value }));
                        }
                      }}
                      required
                    >
                      <option value="">Select Site Location</option>
                      {[...new Set([form.site, ...siteOptions].filter(Boolean))].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                      <option value="__custom__">+ Add Custom Site...</option>
                    </select>
                    {inlineCustomToggle.site && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <input
                          className="form-control"
                          value={inlineCustomInput.site}
                          onChange={e => setInlineCustomInput(i => ({ ...i, site: e.target.value }))}
                          placeholder="e.g. Bhavnagar Zone"
                          maxLength={120}
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                        />
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAddCustomOption('site', inlineCustomInput.site, true)}>
                          Add
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Progress (%) *</label>
                    <input
                      className="form-control"
                      type="number"
                      min="0"
                      max="100"
                      step="1"
                      placeholder="0–100"
                      value={form.progress}
                      onChange={e => setForm(f => ({ ...f, progress: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Budget (₹) *</label>
                    <input
                      className="form-control"
                      type="number"
                      min="0"
                      placeholder="e.g. 4500000"
                      value={form.budget}
                      onChange={e => setForm(f => ({ ...f, budget: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Spent (₹) *</label>
                    <input
                      className="form-control"
                      type="number"
                      min="0"
                      placeholder="e.g. 0"
                      value={form.spent}
                      onChange={e => setForm(f => ({ ...f, spent: e.target.value }))}
                      required
                    />
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Project Manager *</label>
                      <button
                        type="button"
                        onClick={() => setInlineCustomToggle(t => ({ ...t, pm: !t.pm }))}
                        style={{ background: 'none', border: 'none', color: '#f5c451', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}
                      >
                        {inlineCustomToggle.pm ? 'Cancel' : '+ Custom PM'}
                      </button>
                    </div>
                    <select
                      className="form-control"
                      value={form.pm}
                      onChange={e => {
                        if (e.target.value === '__custom__') {
                          setInlineCustomToggle(t => ({ ...t, pm: true }));
                        } else {
                          setForm(f => ({ ...f, pm: e.target.value }));
                        }
                      }}
                      required
                    >
                      <option value="">Select Project Manager</option>
                      {[...new Set([form.pm, ...pmOptions].filter(Boolean))].map(pmName => (
                        <option key={pmName} value={pmName}>{pmName}</option>
                      ))}
                      <option value="__custom__">+ Add Custom Project Manager...</option>
                    </select>
                    {inlineCustomToggle.pm && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <input
                          className="form-control"
                          value={inlineCustomInput.pm}
                          onChange={e => setInlineCustomInput(i => ({ ...i, pm: e.target.value }))}
                          placeholder="Enter PM full name"
                          maxLength={100}
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                        />
                        <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAddCustomOption('pm', inlineCustomInput.pm, true)}>
                          Add
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="form-group">
                    <label className="form-label">Client Name *</label>
                    <input
                      className="form-control"
                      placeholder="Client or organization name"
                      value={form.client}
                      onChange={e => setForm(f => ({ ...f, client: e.target.value }))}
                      required
                    />
                  </div>
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <InfraDatePicker
                      value={form.startDate}
                      onChange={(iso) => setForm(f => ({
                        ...f,
                        startDate: iso,
                        endDate: f.endDate && iso && f.endDate < iso ? iso : f.endDate,
                      }))}
                      ariaLabel="Project Start Date"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date</label>
                    <InfraDatePicker
                      value={form.endDate}
                      minDate={form.startDate}
                      onChange={(iso) => setForm(f => ({ ...f, endDate: iso }))}
                      ariaLabel="Project End Date"
                      required
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{selected ? 'Save' : 'Create'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showTypesModal && (
        <div className="modal-overlay" onClick={() => setShowTypesModal(false)}>
          <div className="modal-box" style={{ maxWidth: 720 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Tags size={18} color="#f5c451" />
                <span>Manage Project Categories &amp; Statuses</span>
              </div>
              <button className="btn-icon" onClick={() => setShowTypesModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              <div className="tabs" style={{ marginBottom: 16 }}>
                {[
                  { key: 'types', label: `Project Types (${projectTypes.length})` },
                  { key: 'sites', label: `Site Locations (${siteOptions.length})` },
                  { key: 'pms', label: `Project Managers (${pmOptions.length})` },
                  { key: 'statuses', label: `Status Labels (${statusOptions.length})` },
                ].map(t => (
                  <button
                    key={t.key}
                    type="button"
                    className={`tab ${manageOptionsTab === t.key ? 'active' : ''}`}
                    onClick={() => {
                      setManageOptionsTab(t.key);
                      setManagerOptionInput('');
                    }}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {manageOptionsTab === 'types' ? (
                <>
                  <form onSubmit={handleSaveProjectType} style={{ marginBottom: 18 }}>
                    <div className="form-row form-row-2">
                      <div className="form-group">
                        <label className="form-label">Category Name *</label>
                        <input
                          className="form-control"
                          placeholder="e.g. Hospitality, Township, Mixed-Use"
                          value={typeForm.name}
                          onChange={e => setTypeForm(f => ({ ...f, name: e.target.value }))}
                          maxLength={60}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Description</label>
                        <input
                          className="form-control"
                          placeholder="Optional description"
                          value={typeForm.description}
                          onChange={e => setTypeForm(f => ({ ...f, description: e.target.value }))}
                          maxLength={255}
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                      <label style={{ display: 'inline-flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', cursor: 'pointer' }}>
                        <input
                          type="checkbox"
                          checked={typeForm.isActive}
                          onChange={e => setTypeForm(f => ({ ...f, isActive: e.target.checked }))}
                        />
                        <span>Available in New Project form</span>
                      </label>
                      <div style={{ display: 'flex', gap: 8 }}>
                        {editingTypeId && (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => {
                              setEditingTypeId(null);
                              setTypeForm({ name: '', description: '', isActive: true });
                            }}
                          >
                            Cancel Edit
                          </button>
                        )}
                        <button type="submit" className="btn btn-sm btn-primary">
                          <Plus size={14} /> {editingTypeId ? 'Update Category' : 'Add Category'}
                        </button>
                      </div>
                    </div>
                  </form>

                  <div className="table-wrap">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Category Name</th>
                          <th>Description</th>
                          <th>Projects</th>
                          <th>Status</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {projectTypes.map(pt => {
                          const count = projects.filter(p => p.type === pt.name).length;
                          return (
                            <tr key={pt.id || pt.name}>
                              <td><strong>{pt.name}</strong></td>
                              <td style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.78rem' }}>{pt.description || '—'}</td>
                              <td className="text-mono">{count}</td>
                              <td>
                                <button
                                  type="button"
                                  className={`badge ${pt.isActive !== false ? 'badge-green' : 'badge-grey'}`}
                                  style={{ cursor: 'pointer' }}
                                  onClick={() => {
                                    updateProjectType(pt.id, { isActive: pt.isActive === false });
                                    showToast(`${pt.name} marked ${pt.isActive === false ? 'Active' : 'Inactive'}`, 'info');
                                  }}
                                >
                                  {pt.isActive !== false ? 'Active' : 'Inactive'}
                                </button>
                              </td>
                              <td>
                                <div style={{ display: 'flex', gap: 6 }}>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-secondary"
                                    aria-label={`Edit category ${pt.name}`}
                                    onClick={() => {
                                      setEditingTypeId(pt.id);
                                      setTypeForm({
                                        name: pt.name,
                                        description: pt.description || '',
                                        isActive: pt.isActive !== false,
                                      });
                                    }}
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="btn btn-sm btn-danger"
                                    aria-label={`Delete category ${pt.name}`}
                                    onClick={() => {
                                      deleteProjectType(pt.id);
                                      showToast(`Removed category "${pt.name}"`, 'warning');
                                    }}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                        {projectTypes.length === 0 && (
                          <tr>
                            <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
                              No project categories yet. Add one above.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <div>
                  {(() => {
                    const kind = manageOptionsTab === 'sites' ? 'site' : manageOptionsTab === 'pms' ? 'pm' : 'status';
                    const activeList = kind === 'site' ? siteOptions : kind === 'pm' ? pmOptions : statusOptions;
                    const customList = kind === 'site' ? customSites : kind === 'pm' ? customPms : customStatuses;
                    const titleLabel = kind === 'site' ? 'Site Location' : kind === 'pm' ? 'Project Manager' : 'Status Label';
                    return (
                      <>
                        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
                          <input
                            className="form-control"
                            value={managerOptionInput}
                            onChange={e => setManagerOptionInput(e.target.value)}
                            placeholder={`Add new ${titleLabel}...`}
                            maxLength={80}
                          />
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={() => handleAddCustomOption(kind, managerOptionInput, false)}
                          >
                            <Plus size={14} /> Add
                          </button>
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {activeList.map(val => {
                            const isCustom = customList.includes(val);
                            return (
                              <span
                                key={val}
                                className={`badge ${isCustom ? 'badge-blue' : 'badge-grey'}`}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', fontSize: '0.8rem' }}
                              >
                                <span>{val}</span>
                                {isCustom && (
                                  <button
                                    type="button"
                                    aria-label={`Remove ${val}`}
                                    onClick={() => handleRemoveCustomOption(kind, val)}
                                    style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                                  >
                                    <X size={12} />
                                  </button>
                                )}
                              </span>
                            );
                          })}
                        </div>
                      </>
                    );
                  })()}
                </div>
              )}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowTypesModal(false)}>Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
