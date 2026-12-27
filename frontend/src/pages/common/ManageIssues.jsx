import { useState, useMemo } from 'react';
import {
  AlertTriangle, Plus, Pencil, Trash2, X, Search, Bell,
  CheckCircle2, History, RefreshCw, ShieldAlert, UserCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';

const CATEGORIES = ['Structural', 'Electrical', 'Plumbing', 'Safety', 'Equipment', 'Material', 'Quality', 'Other'];
const SEVERITIES = ['Critical', 'High', 'Medium', 'Low'];
const STATUSES = ['Open', 'In Progress', 'Under Review', 'Resolved', 'Closed'];
const DEPARTMENTS = [
  { key: 'admin', label: 'Administration' },
  { key: 'pm', label: 'Project Management' },
  { key: 'civil', label: 'Civil Engineering' },
  { key: 'safety', label: 'Safety Management' },
  { key: 'material', label: 'Material & Equipment' },
];

function badgeForSeverity(sev) {
  if (sev === 'Critical' || sev === 'High') return 'badge-red';
  if (sev === 'Medium') return 'badge-yellow';
  return 'badge-grey';
}

function badgeForStatus(st) {
  if (st === 'Resolved') return 'badge-green';
  if (st === 'In Progress') return 'badge-blue';
  if (st === 'Under Review') return 'badge-yellow';
  if (st === 'Closed') return 'badge-grey';
  return 'badge-red';
}

function formatTs(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return String(iso);
  }
}

export default function ManageIssues() {
  const {
    issues = [],
    issueNotifications = [],
    clearIssueNotifications,
    projects = [],
    staffList = [],
    addIssue,
    updateIssue,
    resolveIssue,
    deleteIssue,
    refreshAll,
  } = useApp();
  const { user, showToast } = useAuth();

  const canDelete = user?.role === 'admin' || user?.role === 'pm';

  const [activeTab, setActiveTab] = useState('incidents'); // 'incidents' | 'notifications' | 'audit'
  const [selectedId, setSelectedId] = useState(null);
  const [severityFilter, setSeverityFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [projectFilter, setProjectFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Create / Edit Modal
  const [showModal, setShowModal] = useState(false);
  const [editingIssue, setEditingIssue] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Structural',
    severity: 'Medium',
    project: projects[0]?.name || '',
    location: '',
    assignedDept: 'civil',
    assignedTo: 'Unassigned',
    dueDate: '',
    status: 'Open',
    resolutionNote: '',
  });

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [resolveNote, setResolveNote] = useState('');

  const selected = useMemo(
    () => issues.find(i => i.id === selectedId) || null,
    [issues, selectedId]
  );

  const filteredIssues = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return issues.filter(i => {
      if (severityFilter !== 'all' && i.severity !== severityFilter) return false;
      if (statusFilter !== 'all' && i.status !== statusFilter) return false;
      if (deptFilter !== 'all' && i.assignedDept !== deptFilter) return false;
      if (projectFilter !== 'all' && i.project !== projectFilter) return false;
      if (q) {
        const hay = `${i.title} ${i.description} ${i.category} ${i.project} ${i.reporter} ${i.assignedTo} ${i.assignedDept}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [issues, severityFilter, statusFilter, deptFilter, projectFilter, searchQuery]);

  const deptStaffOptions = useMemo(() => {
    const inDept = staffList.filter(u => u.role === form.assignedDept);
    return inDept.length > 0 ? inDept : staffList;
  }, [staffList, form.assignedDept]);

  const combinedAuditTrail = useMemo(() => {
    const flat = [];
    issues.forEach(iss => {
      (iss.auditLogs || []).forEach(log => {
        flat.push({ ...log, issueId: iss.id, issueTitle: iss.title, project: iss.project });
      });
    });
    return flat.sort((a, b) => new Date(b.timestamp || 0) - new Date(a.timestamp || 0));
  }, [issues]);

  const stats = useMemo(() => ({
    total: issues.length,
    open: issues.filter(i => i.status !== 'Resolved' && i.status !== 'Closed').length,
    criticalHigh: issues.filter(i => (i.severity === 'Critical' || i.severity === 'High') && i.status !== 'Resolved' && i.status !== 'Closed').length,
    myDept: issues.filter(i => i.assignedDept === user?.role && i.status !== 'Resolved' && i.status !== 'Closed').length,
    resolved: issues.filter(i => i.status === 'Resolved' || i.status === 'Closed').length,
  }), [issues, user?.role]);

  function openCreateModal() {
    setEditingIssue(null);
    setForm({
      title: '',
      description: '',
      category: user?.role === 'safety' ? 'Safety' : user?.role === 'material' ? 'Equipment' : 'Structural',
      severity: 'Medium',
      project: projects[0]?.name || 'Skyline Tower Phase-1',
      location: projects[0]?.site || '',
      assignedDept: user?.role === 'safety' ? 'safety' : user?.role === 'material' ? 'material' : 'civil',
      assignedTo: staffList[0]?.name || 'Unassigned',
      dueDate: '',
      status: 'Open',
      resolutionNote: '',
    });
    setShowModal(true);
  }

  function openEditModal(issue) {
    setEditingIssue(issue);
    setForm({
      title: issue.title || '',
      description: issue.description || '',
      category: issue.category || 'Structural',
      severity: issue.severity || 'Medium',
      project: issue.project || projects[0]?.name || '',
      location: issue.location || '',
      assignedDept: issue.assignedDept || 'civil',
      assignedTo: issue.assignedTo || 'Unassigned',
      dueDate: issue.dueDate || '',
      status: issue.status || 'Open',
      resolutionNote: issue.resolutionNote || '',
    });
    setShowModal(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Incident title is required', 'error');
      return;
    }
    if (editingIssue) {
      await updateIssue(editingIssue.id, form, 'Edited');
      showToast(`Incident "${form.title}" updated & logged`, 'success');
    } else {
      const res = await addIssue({
        ...form,
        reporter: user?.name || 'Staff',
        reporterRole: user?.role || 'pm',
      });
      if (res?.data?.id) setSelectedId(res.data.id);
      showToast(`Reported & assigned to ${form.assignedDept.toUpperCase()} — notification triggered!`, 'success');
    }
    setShowModal(false);
    setEditingIssue(null);
  }

  async function handleSync() {
    setSyncing(true);
    try {
      await refreshAll?.();
      showToast('Incidents synced across all department portals', 'success');
    } finally {
      setSyncing(false);
    }
  }

  async function handleDeleteConfirm() {
    if (!deleteTarget) return;
    await deleteIssue(deleteTarget.id);
    if (selectedId === deleteTarget.id) setSelectedId(null);
    setDeleteTarget(null);
    showToast('Incident deleted from all portals', 'warning');
  }

  return (
    <div>
      <div className="page-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="page-title">
            <BrandMark name="Manage Issues" icon={AlertTriangle} variant="red" size={32} />
            <span>Incident &amp; Issue Management</span>
          </div>
          <div className="page-subtitle">
            Unified real-time incident tracking across Admin, Project Manager, Civil, Safety &amp; Equipment teams
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginLeft: 'auto' }}>
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleSync} disabled={syncing}>
            <RefreshCw size={14} /> {syncing ? 'Syncing...' : 'Sync DB'}
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={openCreateModal}>
            <Plus size={14} /> Report Incident
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 16 }}>
        <button type="button" className="stat-card" onClick={() => { setActiveTab('incidents'); setStatusFilter('all'); setSeverityFilter('all'); setDeptFilter('all'); }} style={{ textAlign: 'left', cursor: 'pointer' }}>
          <div className="stat-label">Total Incidents</div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-meta">{stats.resolved} resolved / closed</div>
        </button>
        <button type="button" className="stat-card yellow" onClick={() => { setActiveTab('incidents'); setStatusFilter('Open'); setSeverityFilter('all'); }} style={{ textAlign: 'left', cursor: 'pointer' }}>
          <div className="stat-label">Active / Open</div>
          <div className="stat-value">{stats.open}</div>
          <div className="stat-meta">Pending action</div>
        </button>
        <button type="button" className="stat-card red" onClick={() => { setActiveTab('incidents'); setSeverityFilter('High'); setStatusFilter('all'); }} style={{ textAlign: 'left', cursor: 'pointer' }}>
          <div className="stat-label">High &amp; Critical</div>
          <div className="stat-value">{stats.criticalHigh}</div>
          <div className="stat-meta">Escalated priority</div>
        </button>
        <button type="button" className="stat-card blue" onClick={() => { setActiveTab('incidents'); setDeptFilter(user?.role || 'all'); setStatusFilter('all'); }} style={{ textAlign: 'left', cursor: 'pointer' }}>
          <div className="stat-label">My Department Queue</div>
          <div className="stat-value">{stats.myDept}</div>
          <div className="stat-meta">Assigned to {(user?.role || 'staff').toUpperCase()}</div>
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <button type="button" className={`btn btn-sm ${activeTab === 'incidents' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('incidents')}>
          <AlertTriangle size={14} /> Incidents ({issues.length})
        </button>
        <button type="button" className={`btn btn-sm ${activeTab === 'notifications' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('notifications')}>
          <Bell size={14} /> Automated Alerts ({issueNotifications.length})
        </button>
        <button type="button" className={`btn btn-sm ${activeTab === 'audit' ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setActiveTab('audit')}>
          <History size={14} /> Full Audit Log ({combinedAuditTrail.length})
        </button>
      </div>

      {/* TAB 1: INCIDENTS */}
      {activeTab === 'incidents' && (
        <>
          <div className="card" style={{ padding: '12px 14px', marginBottom: 16 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {['all', ...SEVERITIES].map(sev => (
                  <button
                    key={sev}
                    type="button"
                    className={`btn btn-sm ${severityFilter === sev ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setSeverityFilter(sev)}
                  >
                    {sev === 'all' ? 'All Severities' : sev}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <select className="form-control" style={{ width: 140, padding: '6px 8px', fontSize: '0.8rem' }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
                  <option value="all">All Statuses</option>
                  {STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
                <select className="form-control" style={{ width: 160, padding: '6px 8px', fontSize: '0.8rem' }} value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
                  <option value="all">All Departments</option>
                  {DEPARTMENTS.map(d => <option key={d.key} value={d.key}>{d.label}</option>)}
                </select>
                <select className="form-control" style={{ width: 170, padding: '6px 8px', fontSize: '0.8rem' }} value={projectFilter} onChange={e => setProjectFilter(e.target.value)}>
                  <option value="all">All Projects</option>
                  {projects.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                </select>
                <div style={{ position: 'relative', minWidth: 190 }}>
                  <Search size={13} style={{ position: 'absolute', left: 9, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-on-dark-muted)' }} />
                  <input
                    className="form-control"
                    style={{ paddingLeft: 28, paddingTop: 6, paddingBottom: 6, fontSize: '0.8rem' }}
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    placeholder="Search incidents..."
                  />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            <div style={{ flex: 2, minWidth: 320 }}>
              {filteredIssues.length === 0 ? (
                <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
                  No incidents match the active filters.
                </div>
              ) : (
                filteredIssues.map(iss => {
                  const isSelected = selected?.id === iss.id;
                  return (
                    <div
                      key={iss.id}
                      onClick={() => setSelectedId(iss.id)}
                      style={{
                        padding: '14px 16px',
                        borderRadius: 10,
                        marginBottom: 10,
                        cursor: 'pointer',
                        background: isSelected ? 'rgba(59,130,246,0.16)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${isSelected ? 'rgba(96,165,250,0.55)' : 'rgba(255,255,255,0.08)'}`,
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
                        <div style={{ fontWeight: 700, fontSize: '0.94rem' }}>{iss.title}</div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <span className={`badge ${badgeForSeverity(iss.severity)}`}>{iss.severity}</span>
                          <span className={`badge ${badgeForStatus(iss.status)}`}>{iss.status}</span>
                        </div>
                      </div>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                        <span><strong>{iss.category}</strong></span>
                        <span>&middot; {iss.project}</span>
                        <span>&middot; Dept: <strong>{(iss.assignedDept || 'civil').toUpperCase()}</strong></span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <UserCheck size={11} /> {iss.assignedTo || 'Unassigned'}
                        </span>
                        <span>&middot; Reported by {iss.reporter} ({iss.date})</span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {selected ? (
              <div style={{ flex: 1, minWidth: 310 }}>
                <div className="card" style={{ position: 'sticky', top: 18 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 12 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1rem' }}>{selected.title}</div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
                        Incident #{selected.id} &middot; {selected.category}
                      </div>
                    </div>
                    <span className={`badge ${badgeForSeverity(selected.severity)}`}>{selected.severity}</span>
                  </div>

                  {selected.description && (
                    <div style={{ padding: 10, borderRadius: 8, background: 'rgba(255,255,255,0.04)', fontSize: '0.82rem', lineHeight: 1.5, marginBottom: 12 }}>
                      {selected.description}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: '0.82rem', marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-on-dark-muted)' }}>Project</span><strong>{selected.project}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-on-dark-muted)' }}>Reporter</span><strong>{selected.reporter} ({(selected.reporterRole || '').toUpperCase()})</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-on-dark-muted)' }}>Assigned Dept</span><strong>{(selected.assignedDept || '').toUpperCase()}</strong></div>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-on-dark-muted)' }}>Assigned To</span><strong>{selected.assignedTo || 'Unassigned'}</strong></div>
                    {selected.dueDate && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}><span style={{ color: 'var(--text-on-dark-muted)' }}>Target Due</span><strong>{selected.dueDate}</strong></div>
                    )}
                  </div>

                  <div className="form-row form-row-2" style={{ marginBottom: 10 }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.73rem' }}>Update Status</label>
                      <select
                        className="form-control"
                        value={selected.status}
                        onChange={e => {
                          updateIssue(selected.id, { status: e.target.value }, 'Status Changed');
                          showToast(`Status updated to ${e.target.value}`, 'success');
                        }}
                      >
                        {STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                      </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label" style={{ fontSize: '0.73rem' }}>Escalate Severity</label>
                      <select
                        className="form-control"
                        value={selected.severity}
                        onChange={e => {
                          updateIssue(selected.id, { severity: e.target.value }, 'Severity Updated');
                          showToast(`Severity set to ${e.target.value}`, 'info');
                        }}
                      >
                        {SEVERITIES.map(sv => <option key={sv} value={sv}>{sv}</option>)}
                      </select>
                    </div>
                  </div>

                  {selected.status !== 'Resolved' && (
                    <div style={{ marginBottom: 12 }}>
                      <input
                        className="form-control"
                        value={resolveNote}
                        onChange={e => setResolveNote(e.target.value)}
                        placeholder="Optional resolution note..."
                        style={{ marginBottom: 6, fontSize: '0.8rem' }}
                      />
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        style={{ width: '100%' }}
                        onClick={() => {
                          resolveIssue(selected.id, resolveNote);
                          setResolveNote('');
                          showToast('Incident marked as Resolved & logged!', 'success');
                        }}
                      >
                        <CheckCircle2 size={13} /> Mark Resolved
                      </button>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
                    <button type="button" className="btn btn-sm btn-secondary" style={{ flex: 1 }} onClick={() => openEditModal(selected)}>
                      <Pencil size={12} /> Edit / Reassign
                    </button>
                    {canDelete && (
                      <button type="button" className="btn btn-sm btn-danger" onClick={() => setDeleteTarget(selected)}>
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>

                  <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 10 }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, marginBottom: 8, display: 'flex', alignItems: 'center', gap: 5 }}>
                      <History size={13} /> Audit History ({(selected.auditLogs || []).length})
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 190, overflowY: 'auto' }}>
                      {(selected.auditLogs || []).map(log => (
                        <div key={log.id} style={{ padding: '7px 9px', borderRadius: 6, background: 'rgba(255,255,255,0.03)', fontSize: '0.74rem' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}>
                            <span>{log.action}</span>
                            <span style={{ color: 'var(--text-on-dark-muted)', fontWeight: 500 }}>{formatTs(log.timestamp)}</span>
                          </div>
                          <div style={{ color: 'var(--text-on-dark-muted)', marginTop: 2 }}>{log.summary}</div>
                          <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.68rem', marginTop: 1 }}>
                            By {log.performedBy} ({(log.role || '').toUpperCase()})
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div style={{ flex: 1, minWidth: 280 }}>
                <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
                  <ShieldAlert size={28} style={{ opacity: 0.6, marginBottom: 8 }} />
                  <div style={{ fontWeight: 700, color: 'var(--text-on-dark)', marginBottom: 4 }}>Select an incident</div>
                  <div style={{ fontSize: '0.8rem' }}>
                    Inspect full details, reassign departments, escalate severity, resolve with notes, and review the audit trail.
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* TAB 2: AUTOMATED NOTIFICATION TRIGGERS */}
      {activeTab === 'notifications' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
              Automated Cross-Department Alerts ({issueNotifications.length})
            </div>
            {issueNotifications.length > 0 && canDelete && (
              <button type="button" className="btn btn-sm btn-secondary" onClick={clearIssueNotifications}>
                Clear Alert Log
              </button>
            )}
          </div>
          {issueNotifications.length === 0 ? (
            <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>
              No automated triggers recorded yet. Reporting, escalating, reassigning, or resolving an incident automatically dispatches an alert here and into team communication.
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {issueNotifications.map(n => (
                <div key={n.id} style={{ padding: '10px 14px', borderRadius: 8, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{n.message}</div>
                    <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>
                      Target Dept: {(n.targetDept || '').toUpperCase()} &middot; {formatTs(n.timestamp)}
                    </div>
                  </div>
                  <span className={`badge ${badgeForSeverity(n.severity)}`}>{n.severity}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: GLOBAL AUDIT LOG */}
      {activeTab === 'audit' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr><th>Timestamp</th><th>Incident</th><th>Action</th><th>Details</th><th>Performed By</th></tr>
            </thead>
            <tbody>
              {combinedAuditTrail.map(log => (
                <tr key={`${log.issueId}-${log.id}`}>
                  <td style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{formatTs(log.timestamp)}</td>
                  <td>
                    <div style={{ fontWeight: 700 }}>{log.issueTitle}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>{log.project}</div>
                  </td>
                  <td><span className="badge badge-blue">{log.action}</span></td>
                  <td style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>{log.summary}</td>
                  <td style={{ fontSize: '0.8rem' }}>{log.performedBy} ({(log.role || '').toUpperCase()})</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Create / Edit Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editingIssue ? 'Edit & Reassign Incident' : 'Report New Incident'}</div>
              <button type="button" className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Incident Title *</label>
                  <input className="form-control" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g., Crane hydraulic hose leak in Zone A" required />
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-control" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Severity</label>
                    <select className="form-control" value={form.severity} onChange={e => setForm(f => ({ ...f, severity: e.target.value }))}>
                      {SEVERITIES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Project</label>
                    <select className="form-control" value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))}>
                      {projects.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Target Department</label>
                    <select className="form-control" value={form.assignedDept} onChange={e => setForm(f => ({ ...f, assignedDept: e.target.value }))}>
                      {DEPARTMENTS.map(d => <option key={d.key} value={d.key}>{d.label}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assign Staff Member</label>
                    <select className="form-control" value={form.assignedTo} onChange={e => setForm(f => ({ ...f, assignedTo: e.target.value }))}>
                      <option value="Unassigned">Unassigned</option>
                      {deptStaffOptions.map(u => <option key={u.id} value={u.name}>{u.name} ({u.role})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Target Due Date</label>
                    <InfraDatePicker value={form.dueDate} onChange={iso => setForm(f => ({ ...f, dueDate: iso }))} ariaLabel="Incident Due Date" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Detailed Description</label>
                  <textarea className="form-control" rows={3} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Exact zone, hazard impact, and immediate precautions..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingIssue ? 'Save Changes' : 'Report & Notify'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal-box" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ color: '#fca5a5' }}>Delete Incident</div>
              <button type="button" className="btn-icon" onClick={() => setDeleteTarget(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body" style={{ fontSize: '0.86rem' }}>
              Permanently delete <strong>{deleteTarget.title}</strong> across all connected portals?
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleDeleteConfirm}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
