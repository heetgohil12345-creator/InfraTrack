import { useState, useMemo } from 'react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ClipboardCheck, Plus, FileDown, CheckCircle2, XCircle, Clock,
  Search, Trash2, X, Activity, AlertTriangle, RefreshCw, Building2,
  Pencil, Check, Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Pass', 'Fail', 'Pending'];

const SEVERITY_BADGE = {
  Critical: 'badge-red',
  High: 'badge-amber',
  Medium: 'badge-blue',
  Low: 'badge-slate',
};

const STATUS_BADGE = {
  Pass: 'badge-green',
  Fail: 'badge-red',
  Pending: 'badge-amber',
};

const SEVERITY_PILL_STYLES = {
  Critical: { bg: 'rgba(239,68,68,0.22)', border: 'rgba(239,68,68,0.65)', text: '#fca5a5' },
  High: { bg: 'rgba(245,158,11,0.2)', border: 'rgba(245,158,11,0.6)', text: '#fcd34d' },
  Medium: { bg: 'rgba(59,130,246,0.2)', border: 'rgba(59,130,246,0.6)', text: '#93c5fd' },
  Low: { bg: 'rgba(148,163,184,0.18)', border: 'rgba(148,163,184,0.45)', text: '#cbd5e1' },
};

const STATUS_PILL_STYLES = {
  Pass: { bg: 'rgba(16,185,129,0.22)', border: 'rgba(16,185,129,0.65)', text: '#6ee7b7' },
  Fail: { bg: 'rgba(239,68,68,0.22)', border: 'rgba(239,68,68,0.65)', text: '#fca5a5' },
  Pending: { bg: 'rgba(245,158,11,0.2)', border: 'rgba(245,158,11,0.6)', text: '#fcd34d' },
};

export default function SiteInspection() {
  const { user, showToast } = useAuth();
  const {
    inspections = [],
    inspectionZones = [],
    addInspectionZone,
    updateInspectionZone,
    deleteInspectionZone,
    projectUpdates = [],
    projects = [],
    addInspection,
    updateInspection,
    deleteInspection,
  } = useApp();

  const isAdmin = user?.role === 'admin' || user?.role === 'pm';
  const activeProjects = useMemo(
    () => projects.filter(p => String(p.status || 'Active').toLowerCase() !== 'cancelled'),
    [projects]
  );

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [projectFilter, setProjectFilter] = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [syncState, setSyncState] = useState('Synced');
  const [editingNoteId, setEditingNoteId] = useState(null);
  const [draftNote, setDraftNote] = useState('');
  const [formErrors, setFormErrors] = useState({});
  const [showZoneManager, setShowZoneManager] = useState(false);
  const [newZoneInput, setNewZoneInput] = useState('');
  const [editingZone, setEditingZone] = useState(null);
  const [editZoneText, setEditZoneText] = useState('');

  const [form, setForm] = useState({
    project_id: activeProjects[0]?.id ? String(activeProjects[0].id) : '',
    section_name: inspectionZones[0] || 'Block A - Foundation',
    item_name: '',
    severity: 'High',
    status: 'Pending',
    inspector_notes: '',
  });

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inspections.filter(item => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (severityFilter !== 'All' && item.severity !== severityFilter) return false;
      if (projectFilter !== 'All' && String(item.project_id) !== String(projectFilter)) return false;
      if (!q) return true;
      return (
        String(item.item_name || '').toLowerCase().includes(q) ||
        String(item.section_name || '').toLowerCase().includes(q) ||
        String(item.inspector_notes || '').toLowerCase().includes(q) ||
        String(item.projectName || '').toLowerCase().includes(q)
      );
    });
  }, [inspections, search, statusFilter, severityFilter, projectFilter]);

  const sections = useMemo(() => {
    return [...new Set(filtered.map(i => i.section_name || 'Site General'))];
  }, [filtered]);

  const stats = useMemo(() => {
    const total = inspections.length;
    const pass = inspections.filter(i => i.status === 'Pass').length;
    const fail = inspections.filter(i => i.status === 'Fail').length;
    const pending = inspections.filter(i => i.status === 'Pending').length;
    const passRate = total > 0 ? Math.round((pass / total) * 100) : 0;
    return { total, pass, fail, pending, passRate };
  }, [inspections]);

  async function handleStatusChange(item, nextStatus) {
    if (item.status === nextStatus) return;
    setSyncState('Saving...');
    const res = await updateInspection(item.id, { status: nextStatus });
    if (res?.ok) {
      setSyncState('Synced');
      if (nextStatus === 'Fail') {
        showToast(`"${item.item_name}" marked Fail — synced to PM & Admin`, 'warning');
      } else {
        showToast(`Updated to ${nextStatus} & synced live`, 'success');
      }
    }
  }

  async function handleSaveNote(item) {
    setSyncState('Saving...');
    await updateInspection(item.id, { inspector_notes: draftNote });
    setEditingNoteId(null);
    setDraftNote('');
    setSyncState('Synced');
    showToast('Inspector note saved & synced', 'success');
  }

  async function handleAddSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.project_id) errs.project_id = 'Select an active project.';
    if (!form.section_name) errs.section_name = 'Select a section / zone.';
    if (!form.item_name.trim()) errs.item_name = 'Inspection item name is required.';
    if (Object.keys(errs).length > 0) {
      setFormErrors(errs);
      showToast('Please fix the highlighted fields.', 'error');
      return;
    }
    setFormErrors({});
    setSyncState('Saving...');
    const matchedProj = activeProjects.find(p => String(p.id) === String(form.project_id)) || projects.find(p => String(p.id) === String(form.project_id));
    const res = await addInspection({
      ...form,
      projectName: matchedProj?.name || 'General Site',
    });
    setSyncState('Synced');
    if (res?.ok) {
      showToast('New inspection item added & synced across portals!', 'success');
      setShowAdd(false);
      setForm(f => ({ ...f, item_name: '', inspector_notes: '' }));
    }
  }

  function handleAddZone() {
    const res = addInspectionZone(newZoneInput);
    if (!res?.ok) {
      showToast(res?.error || 'Could not add zone.', 'error');
      return;
    }
    setForm(f => ({ ...f, section_name: res.zone }));
    setNewZoneInput('');
    showToast(`Zone "${res.zone}" added globally`, 'success');
  }

  function handleSaveZoneEdit(oldName) {
    const res = updateInspectionZone(oldName, editZoneText);
    if (!res?.ok) {
      showToast(res?.error || 'Could not rename zone.', 'error');
      return;
    }
    if (form.section_name === oldName) setForm(f => ({ ...f, section_name: res.zone }));
    setEditingZone(null);
    setEditZoneText('');
    showToast(`Zone renamed to "${res.zone}"`, 'success');
  }

  async function handleDelete(item) {
    setSyncState('Saving...');
    await deleteInspection(item.id);
    setSyncState('Synced');
    showToast('Inspection item removed', 'info');
  }

  function handleGeneratePDF() {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const nowLabel = new Date().toLocaleString('en-IN');

    // Header band
    doc.setFillColor(15, 23, 42);
    doc.rect(0, 0, doc.internal.pageSize.getWidth(), 74, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('INFRATRACK — Site Inspection Report', 36, 36);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(203, 213, 225);
    doc.text(`Generated: ${nowLabel}  |  Prepared by: ${user?.name || 'Site Engineer'} (${String(user?.role || 'civil').toUpperCase()})`, 36, 56);

    // Summary line
    doc.setTextColor(15, 23, 42);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text(
      `Summary:  Total Items: ${stats.total}   |   Pass: ${stats.pass}   |   Fail: ${stats.fail}   |   Pending: ${stats.pending}   |   Pass Rate: ${stats.passRate}%`,
      36,
      98
    );

    const rows = filtered.map((item, idx) => [
      String(idx + 1),
      item.projectName || `Project #${item.project_id}`,
      item.section_name || 'Site General',
      item.item_name || '',
      item.severity || 'Medium',
      item.status || 'Pending',
      item.inspector_notes || '—',
      item.timestamp ? new Date(item.timestamp).toLocaleDateString('en-IN') : '—',
    ]);

    autoTable(doc, {
      startY: 114,
      head: [['#', 'Project', 'Section', 'Inspection Item', 'Severity', 'Status', 'Inspector Notes', 'Date']],
      body: rows,
      styles: { fontSize: 9, cellPadding: 6, overflow: 'linebreak' },
      headStyles: { fillColor: [30, 41, 59], textColor: [255, 255, 255], fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [241, 245, 249] },
      didParseCell(data) {
        if (data.section === 'body' && data.column.index === 5) {
          const val = data.cell.raw;
          if (val === 'Pass') data.cell.styles.textColor = [22, 163, 74];
          else if (val === 'Fail') data.cell.styles.textColor = [220, 38, 38];
          else data.cell.styles.textColor = [217, 119, 6];
          data.cell.styles.fontStyle = 'bold';
        }
      },
      margin: { left: 36, right: 36 },
    });

    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text('INFRATRACK Construction Site Management System · Live Database Sync Report', 36, pageHeight - 20);

    doc.save(`infratrack-site-inspection-${new Date().toISOString().slice(0, 10)}.pdf`);
    showToast('Inspection PDF Report downloaded!', 'success');
  }

  const inspectionUpdates = useMemo(
    () => projectUpdates.filter(u => u.source_module === 'inspection').slice(0, 8),
    [projectUpdates]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ClipboardCheck size={22} />
            Site Inspection
          </div>
          <div className="page-subtitle">
            Real-time database-driven inspections · Synced instantly across Civil, PM &amp; Admin portals
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className={`badge ${syncState === 'Synced' ? 'badge-green' : 'badge-amber'}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 10px' }}>
            <RefreshCw size={12} /> {syncState}
          </span>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleGeneratePDF}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <FileDown size={15} /> Generate Report
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => setShowAdd(true)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={15} /> Add New Inspection
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 14 }}>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Total Inspections</div>
          <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{stats.total}</div>
          <div className="stat-sub">Pass rate: {stats.passRate}%</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Passed</div>
          <div className="stat-value" style={{ color: 'var(--col-green)', fontFamily: 'var(--font-mono)' }}>{stats.pass}</div>
          <div className="stat-sub"><CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> Compliant checks</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Failed</div>
          <div className="stat-value" style={{ color: 'var(--col-red)', fontFamily: 'var(--font-mono)' }}>{stats.fail}</div>
          <div className="stat-sub"><XCircle size={12} style={{ verticalAlign: 'middle' }} /> Needs rework</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Pending</div>
          <div className="stat-value" style={{ color: 'var(--col-amber)', fontFamily: 'var(--font-mono)' }}>{stats.pending}</div>
          <div className="stat-sub"><Clock size={12} style={{ verticalAlign: 'middle' }} /> Awaiting review</div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="card" style={{ padding: 14, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 210 }}>
          <Search size={15} color="var(--text-on-dark-muted)" />
          <input
            placeholder="Search inspection item, section, project, or notes..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="form-control" style={{ width: 190 }} value={projectFilter} onChange={e => setProjectFilter(e.target.value)}>
          <option value="All">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="form-control" style={{ width: 140 }} value={severityFilter} onChange={e => setSeverityFilter(e.target.value)}>
          <option value="All">All Severities</option>
          {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select className="form-control" style={{ width: 130 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {/* Split Layout: Section Checklists + Live Sync Feed */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) 310px', gap: 18, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {sections.length === 0 ? (
            <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
              No inspection items match these filters. Click <strong>Add New Inspection</strong> to create one.
            </div>
          ) : (
            sections.map(section => (
              <div key={section} className="card" style={{ padding: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                  <div className="card-title" style={{ margin: 0 }}>{section}</div>
                  <span className="badge badge-slate">
                    {filtered.filter(i => i.section_name === section).length} items
                  </span>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {filtered.filter(i => i.section_name === section).map(item => (
                    <div
                      key={item.id}
                      style={{
                        padding: '12px 14px',
                        borderRadius: 12,
                        background: 'rgba(255,255,255,0.03)',
                        border: item.status === 'Fail'
                          ? '1px solid rgba(239,68,68,0.42)'
                          : item.status === 'Pass'
                            ? '1px solid rgba(16,185,129,0.28)'
                            : '1px solid rgba(148,163,184,0.16)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
                        <div style={{ flex: 1, minWidth: 200 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{item.item_name}</div>
                          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginTop: 6 }}>
                            <span className={`badge ${SEVERITY_BADGE[item.severity] || 'badge-slate'}`}>{item.severity}</span>
                            <span className="badge badge-slate" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}>
                              <Building2 size={11} /> {item.projectName || `Project #${item.project_id}`}
                            </span>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>
                              {item.inspector_name} · {item.timestamp ? new Date(item.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                          </div>
                        </div>

                        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                          <select
                            className="form-control"
                            style={{ width: 112, padding: '5px 8px', fontSize: '0.78rem', fontWeight: 700 }}
                            value={item.status}
                            onChange={e => handleStatusChange(item, e.target.value)}
                          >
                            {STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                          </select>
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            title="Delete Item"
                            onClick={() => handleDelete(item)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {/* Inline Editable Inspector Notes */}
                      <div style={{ marginTop: 10 }}>
                        {editingNoteId === item.id ? (
                          <div style={{ display: 'flex', gap: 8 }}>
                            <input
                              className="form-control"
                              style={{ fontSize: '0.8rem', padding: '6px 10px' }}
                              value={draftNote}
                              onChange={e => setDraftNote(e.target.value)}
                              placeholder="Enter inspector observations..."
                            />
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => handleSaveNote(item)}>Save</button>
                            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEditingNoteId(null)}>Cancel</button>
                          </div>
                        ) : (
                          <div
                            onClick={() => { setEditingNoteId(item.id); setDraftNote(item.inspector_notes || ''); }}
                            style={{
                              fontSize: '0.78rem',
                              color: item.inspector_notes ? 'var(--text-on-dark-muted)' : 'rgba(148,163,184,0.55)',
                              cursor: 'pointer',
                              fontStyle: item.inspector_notes ? 'normal' : 'italic',
                            }}
                          >
                            Note: {item.inspector_notes || 'Click to add inspector note...'}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Live Project Updates Sync Feed */}
        <div className="card" style={{ padding: 16 }}>
          <div style={{ fontWeight: 800, fontSize: '0.92rem', display: 'flex', alignItems: 'center', gap: 7, marginBottom: 10 }}>
            <Activity size={16} color="#34d399" /> Live Sync Feed
          </div>
          <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)', marginBottom: 12 }}>
            Instant updates synced to <code>project_updates</code> for PM &amp; Admin portals.
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 9, maxHeight: 480, overflowY: 'auto' }}>
            {inspectionUpdates.length === 0 ? (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>No inspection activity logged yet.</div>
            ) : (
              inspectionUpdates.map(upd => (
                <div
                  key={upd.id}
                  style={{
                    padding: '9px 11px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.035)',
                    border: '1px solid rgba(148,163,184,0.14)',
                    fontSize: '0.77rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, gap: 6 }}>
                    <span className={`badge ${STATUS_BADGE[upd.status] || 'badge-slate'}`} style={{ fontSize: '0.62rem' }}>
                      {upd.status || 'Update'}
                    </span>
                    <span style={{ fontSize: '0.67rem', color: 'var(--text-on-dark-muted)', fontFamily: 'var(--font-mono)' }}>
                      {upd.created_at ? new Date(upd.created_at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : ''}
                    </span>
                  </div>
                  <div style={{ lineHeight: 1.4 }}>{upd.summary}</div>
                  <div style={{ fontSize: '0.68rem', color: 'var(--text-on-dark-muted)', marginTop: 4 }}>
                    {upd.actor_name} ({upd.actor_role})
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Anti-Gravity Floating Card Modal: Add New Inspection */}
      {showAdd && (
        <div
          className="modal-overlay"
          onClick={() => setShowAdd(false)}
          style={{ backdropFilter: 'blur(14px)', WebkitBackdropFilter: 'blur(14px)', background: 'rgba(2,6,23,0.68)' }}
        >
          <div
            className="modal"
            onClick={e => e.stopPropagation()}
            style={{
              maxWidth: 600,
              borderRadius: 20,
              background: 'linear-gradient(155deg, rgba(15,23,42,0.96), rgba(30,41,59,0.9))',
              border: '1px solid rgba(96,165,250,0.38)',
              boxShadow: '0 28px 70px rgba(2,6,23,0.75), 0 0 0 1px rgba(59,130,246,0.18), 0 0 42px rgba(59,130,246,0.15)',
              backdropFilter: 'blur(20px)',
              overflow: 'hidden',
            }}
          >
            <div className="modal-header" style={{ padding: '18px 22px', borderBottom: '1px solid rgba(148,163,184,0.16)' }}>
              <div>
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#60a5fa', marginBottom: 4 }}>
                  <Sparkles size={12} /> Real-Time Cross-Portal Sync
                </div>
                <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '1.15rem', color: '#f8fafc' }}>
                  <AlertTriangle size={18} color="#fbbf24" /> Add New Inspection Item
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowAdd(false)}>
                <X size={15} />
              </button>
            </div>

            <form onSubmit={handleAddSubmit}>
              <div className="modal-body" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 15 }}>
                {/* Live Selection Preview Strip */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 10,
                    padding: '9px 12px',
                    borderRadius: 11,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(148,163,184,0.14)',
                    flexWrap: 'wrap',
                    fontSize: '0.76rem',
                  }}
                >
                  <span style={{ color: '#cbd5e1', fontWeight: 600 }}>
                    {form.item_name.trim() || 'Live Preview Badge'}
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        fontWeight: 700,
                        background: SEVERITY_PILL_STYLES[form.severity]?.bg,
                        border: `1px solid ${SEVERITY_PILL_STYLES[form.severity]?.border}`,
                        color: SEVERITY_PILL_STYLES[form.severity]?.text,
                      }}
                    >
                      {form.severity}
                    </span>
                    <span
                      style={{
                        padding: '3px 9px',
                        borderRadius: 999,
                        fontWeight: 700,
                        background: STATUS_PILL_STYLES[form.status]?.bg,
                        border: `1px solid ${STATUS_PILL_STYLES[form.status]?.border}`,
                        color: STATUS_PILL_STYLES[form.status]?.text,
                      }}
                    >
                      {form.status}
                    </span>
                  </div>
                </div>

                {/* Live Projects & Admin-Managed Zones */}
                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ color: '#e2e8f0' }}>Project (Live Sync) *</label>
                    <select
                      className="form-control"
                      value={form.project_id}
                      onChange={e => { setForm(f => ({ ...f, project_id: e.target.value })); setFormErrors(er => ({ ...er, project_id: '' })); }}
                      style={formErrors.project_id ? { borderColor: '#ef4444' } : undefined}
                    >
                      <option value="">Select active project...</option>
                      {activeProjects.map(p => (
                        <option key={p.id} value={p.id}>{p.name} ({p.status || 'Active'})</option>
                      ))}
                    </select>
                    {formErrors.project_id && <div style={{ fontSize: '0.71rem', color: '#fca5a5', marginTop: 4 }}>{formErrors.project_id}</div>}
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ margin: 0, color: '#e2e8f0' }}>Section / Zone *</label>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => setShowZoneManager(v => !v)}
                          style={{ background: 'none', border: 'none', color: '#60a5fa', fontSize: '0.71rem', fontWeight: 700, cursor: 'pointer', padding: 0 }}
                        >
                          {showZoneManager ? 'Hide Zones' : '+ Manage Zones'}
                        </button>
                      )}
                    </div>
                    <select
                      className="form-control"
                      value={form.section_name}
                      onChange={e => { setForm(f => ({ ...f, section_name: e.target.value })); setFormErrors(er => ({ ...er, section_name: '' })); }}
                      style={formErrors.section_name ? { borderColor: '#ef4444' } : undefined}
                    >
                      {inspectionZones.map(z => <option key={z} value={z}>{z}</option>)}
                    </select>
                    {formErrors.section_name && <div style={{ fontSize: '0.71rem', color: '#fca5a5', marginTop: 4 }}>{formErrors.section_name}</div>}
                  </div>
                </div>

                {/* Inline Admin Zone Manager */}
                {isAdmin && showZoneManager && (
                  <div
                    style={{
                      padding: 12,
                      borderRadius: 12,
                      background: 'rgba(15,23,42,0.8)',
                      border: '1px solid rgba(96,165,250,0.28)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', gap: 8 }}>
                      <input
                        className="form-control"
                        placeholder="Add new site zone..."
                        value={newZoneInput}
                        onChange={e => setNewZoneInput(e.target.value)}
                      />
                      <button type="button" className="btn btn-sm btn-primary" onClick={handleAddZone}>Add</button>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxHeight: 120, overflowY: 'auto' }}>
                      {inspectionZones.map(z => (
                        <div key={z} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, fontSize: '0.78rem', padding: '4px 6px', borderRadius: 6, background: 'rgba(255,255,255,0.04)' }}>
                          {editingZone === z ? (
                            <>
                              <input className="form-control" style={{ padding: '3px 7px', fontSize: '0.76rem' }} value={editZoneText} onChange={e => setEditZoneText(e.target.value)} />
                              <button type="button" className="btn btn-sm btn-primary" onClick={() => handleSaveZoneEdit(z)}><Check size={12} /></button>
                            </>
                          ) : (
                            <>
                              <span>{z}</span>
                              <div style={{ display: 'flex', gap: 4 }}>
                                <button type="button" className="btn btn-sm btn-secondary" style={{ padding: '3px 6px' }} onClick={() => { setEditingZone(z); setEditZoneText(z); }}><Pencil size={11} /></button>
                                <button type="button" className="btn btn-sm btn-secondary" style={{ padding: '3px 6px' }} onClick={() => deleteInspectionZone(z)}><Trash2 size={11} /></button>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ color: '#e2e8f0' }}>Inspection Item Name *</label>
                  <input
                    className="form-control"
                    value={form.item_name}
                    onChange={e => { setForm(f => ({ ...f, item_name: e.target.value })); setFormErrors(er => ({ ...er, item_name: '' })); }}
                    placeholder="e.g. Beam rebar spacing verified"
                    style={formErrors.item_name ? { borderColor: '#ef4444' } : undefined}
                  />
                  {formErrors.item_name && <div style={{ fontSize: '0.71rem', color: '#fca5a5', marginTop: 4 }}>{formErrors.item_name}</div>}
                </div>

                {/* Distinct Severity Badge Picker */}
                <div>
                  <label className="form-label" style={{ color: '#e2e8f0', marginBottom: 6, display: 'block' }}>Severity Level</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                    {SEVERITIES.map(s => {
                      const active = form.severity === s;
                      const st = SEVERITY_PILL_STYLES[s];
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setForm(f => ({ ...f, severity: s }))}
                          style={{
                            padding: '8px 6px',
                            borderRadius: 10,
                            fontWeight: 700,
                            fontSize: '0.78rem',
                            cursor: 'pointer',
                            background: active ? st.bg : 'rgba(255,255,255,0.03)',
                            border: `1px solid ${active ? st.border : 'rgba(148,163,184,0.18)'}`,
                            color: active ? st.text : '#94a3b8',
                            boxShadow: active ? `0 0 14px ${st.bg}` : 'none',
                            transition: 'all 0.16s ease',
                          }}
                        >
                          {s}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Distinct Status Badge Picker */}
                <div>
                  <label className="form-label" style={{ color: '#e2e8f0', marginBottom: 6, display: 'block' }}>Initial Status</label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                    {STATUSES.map(statusVal => {
                      const active = form.status === statusVal;
                      const st = STATUS_PILL_STYLES[statusVal];
                      return (
                        <button
                          key={statusVal}
                          type="button"
                          onClick={() => setForm(f => ({ ...f, status: statusVal }))}
                          style={{
                            padding: '8px 8px',
                            borderRadius: 10,
                            fontWeight: 700,
                            fontSize: '0.8rem',
                            cursor: 'pointer',
                            background: active ? st.bg : 'rgba(255,255,255,0.03)',
                            border: `1px solid ${active ? st.border : 'rgba(148,163,184,0.18)'}`,
                            color: active ? st.text : '#94a3b8',
                            boxShadow: active ? `0 0 14px ${st.bg}` : 'none',
                            transition: 'all 0.16s ease',
                          }}
                        >
                          {statusVal}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ color: '#e2e8f0' }}>Inspector Notes</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={form.inspector_notes}
                    onChange={e => setForm(f => ({ ...f, inspector_notes: e.target.value }))}
                    placeholder="Measurements, defects found, or follow-up actions..."
                  />
                </div>
              </div>

              <div className="modal-footer" style={{ padding: '14px 22px', borderTop: '1px solid rgba(148,163,184,0.16)', display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <CheckCircle2 size={15} /> Save &amp; Sync
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
