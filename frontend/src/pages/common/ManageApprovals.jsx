import { useState, useMemo } from 'react';
import {
  CheckCircle2, XCircle, Plus, ArrowUpRight, Search, Clock,
  History, Trash2, X, AlertTriangle, ShieldCheck, Building2, User,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

const CATEGORIES = ['Material', 'Equipment', 'Safety', 'Budget', 'Manpower', 'Leave', 'Work Order', 'General'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];

const STATUS_BADGE = {
  Approved: 'badge-green',
  Rejected: 'badge-red',
  'Escalated to Admin': 'badge-purple',
  'Pending Admin Review': 'badge-amber',
  'Pending PM Review': 'badge-blue',
};

const PRIORITY_BADGE = {
  Critical: 'badge-red',
  High: 'badge-amber',
  Medium: 'badge-blue',
  Low: 'badge-slate',
};

const ROLE_LABELS = {
  admin: 'Admin',
  pm: 'Project Manager',
  civil: 'Civil Engineer',
  safety: 'Safety Manager',
  material: 'Material Manager',
};

export default function ManageApprovals() {
  const { user, showToast } = useAuth();
  const {
    approvalRequests,
    addApprovalRequest,
    updateApprovalRequest,
    escalateApprovalToAdmin,
    deleteApprovalRequest,
    projects,
    activeBranchNames,
    vendors,
  } = useApp();

  const role = String(user?.role || 'civil').toLowerCase();
  const isAdmin = role === 'admin';
  const isPM = role === 'pm';
  const isFieldRole = ['civil', 'safety', 'material'].includes(role);

  const [tab, setTab] = useState(isAdmin ? 'escalated' : 'all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [activeDetail, setActiveDetail] = useState(null);
  const [commentText, setCommentText] = useState('');
  const [noteModal, setNoteModal] = useState(null); // { req, action: 'approve'|'reject'|'escalate' }
  const [decisionNote, setDecisionNote] = useState('');

  const [form, setForm] = useState({
    title: '',
    category: role === 'safety' ? 'Safety' : role === 'material' ? 'Material' : 'Work Order',
    project: projects?.[0]?.name || 'Skyline Tower Phase-1',
    location: activeBranchNames?.[0] || 'Ahmedabad',
    vendor: '',
    qty: 1,
    unitPrice: '',
    priority: 'Medium',
    description: '',
  });

  // Visibility scoped cleanly by role
  const scopedList = useMemo(() => {
    const all = approvalRequests || [];
    if (isAdmin || isPM) return all;
    const myEmail = String(user?.email || '').toLowerCase();
    return all.filter(r =>
      String(r.submittedEmail || '').toLowerCase() === myEmail ||
      String(r.submittedRole || '').toLowerCase() === role
    );
  }, [approvalRequests, isAdmin, isPM, role, user?.email]);

  const tabCounts = useMemo(() => {
    const c = { all: scopedList.length, pending: 0, escalated: 0, approved: 0, rejected: 0 };
    scopedList.forEach(r => {
      if (r.status === 'Pending PM Review' || r.status === 'Pending Admin Review') c.pending += 1;
      if (r.status === 'Escalated to Admin' || r.status === 'Pending Admin Review') c.escalated += 1;
      if (r.status === 'Approved') c.approved += 1;
      if (r.status === 'Rejected') c.rejected += 1;
    });
    return c;
  }, [scopedList]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedList.filter(r => {
      if (tab === 'pending' && !(r.status === 'Pending PM Review' || r.status === 'Pending Admin Review')) return false;
      if (tab === 'escalated' && !(r.status === 'Escalated to Admin' || r.status === 'Pending Admin Review')) return false;
      if (tab === 'approved' && r.status !== 'Approved') return false;
      if (tab === 'rejected' && r.status !== 'Rejected') return false;
      if (categoryFilter !== 'All' && r.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        String(r.id || '').toLowerCase().includes(q) ||
        String(r.title || '').toLowerCase().includes(q) ||
        String(r.project || '').toLowerCase().includes(q) ||
        String(r.submittedBy || '').toLowerCase().includes(q) ||
        String(r.vendor || '').toLowerCase().includes(q)
      );
    });
  }, [scopedList, tab, categoryFilter, search]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Please enter a request title.', 'error');
      return;
    }
    const res = await addApprovalRequest({
      ...form,
      qty: Number(form.qty) || 1,
      unitPrice: Number(form.unitPrice) || 0,
      submittedBy: user?.name || ROLE_LABELS[role] || 'Staff',
      submittedRole: role,
      submittedEmail: user?.email || '',
    });
    if (res?.ok) {
      showToast(
        isAdmin
          ? `Approval ${res.request.id} added`
          : isPM
            ? `Submitted ${res.request.id} directly to Admin`
            : `Submitted ${res.request.id} to PM & Admin`,
        'success'
      );
      setShowAdd(false);
      setForm(f => ({ ...f, title: '', vendor: '', qty: 1, unitPrice: '', description: '' }));
    }
  }

  async function confirmDecision() {
    if (!noteModal) return;
    const { req, action } = noteModal;
    if (action === 'escalate') {
      await escalateApprovalToAdmin(req.id, decisionNote.trim());
      showToast(`${req.id} escalated to Administration`, 'success');
    } else if (action === 'approve') {
      await updateApprovalRequest(
        req.id,
        {
          status: 'Approved',
          [isAdmin ? 'adminDecisionBy' : 'pmDecisionBy']: user?.name || ROLE_LABELS[role],
          [isAdmin ? 'adminDecisionNote' : 'pmDecisionNote']: decisionNote.trim(),
          decisionNote: decisionNote.trim(),
        },
        isAdmin ? 'Approved by Admin' : 'Approved by PM'
      );
      showToast(`${req.id} Approved`, 'success');
    } else if (action === 'reject') {
      await updateApprovalRequest(
        req.id,
        {
          status: 'Rejected',
          [isAdmin ? 'adminDecisionBy' : 'pmDecisionBy']: user?.name || ROLE_LABELS[role],
          [isAdmin ? 'adminDecisionNote' : 'pmDecisionNote']: decisionNote.trim(),
          decisionNote: decisionNote.trim(),
        },
        isAdmin ? 'Rejected by Admin' : 'Rejected by PM'
      );
      showToast(`${req.id} Rejected`, 'warning');
    }
    setNoteModal(null);
    setDecisionNote('');
  }

  async function handlePostComment(e) {
    e.preventDefault();
    if (!activeDetail || !commentText.trim()) return;
    const res = await updateApprovalRequest(
      activeDetail.id,
      { decisionNote: commentText.trim() },
      'Comment Added'
    );
    if (res?.request) setActiveDetail(res.request);
    setCommentText('');
    showToast('Comment posted to ticket & synced live', 'success');
  }

  const fmtCurrency = (v) => {
    const n = Number(v) || 0;
    return n > 0 ? `₹${n.toLocaleString('en-IN')}` : '—';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShieldCheck size={22} />
            Approvals Hub
          </div>
          <div className="page-subtitle">
            {isAdmin
              ? 'Unified approval control · Review field submissions & PM escalations'
              : isPM
                ? 'Review Civil, Safety & Material requests · Approve, Reject, or Escalate to Admin'
                : 'Submit approval requests directly to Project Manager & Administration'}
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setShowAdd(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Plus size={16} /> Add Approval
        </button>
      </div>

      {/* Pipeline Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14 }}>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Total Requests</div>
          <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{tabCounts.all}</div>
          <div className="stat-sub">Synced with #approvals chat</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value" style={{ color: 'var(--col-blue)', fontFamily: 'var(--font-mono)' }}>{tabCounts.pending}</div>
          <div className="stat-sub"><Clock size={12} style={{ verticalAlign: 'middle' }} /> Awaiting action</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Admin Queue</div>
          <div className="stat-value" style={{ color: 'var(--col-amber)', fontFamily: 'var(--font-mono)' }}>{tabCounts.escalated}</div>
          <div className="stat-sub"><ArrowUpRight size={12} style={{ verticalAlign: 'middle' }} /> Escalated to Admin</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Approved</div>
          <div className="stat-value" style={{ color: 'var(--col-green)', fontFamily: 'var(--font-mono)' }}>{tabCounts.approved}</div>
          <div className="stat-sub"><CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> Cleared requests</div>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="tabs" style={{ marginBottom: 0, flexWrap: 'wrap', gap: 6 }}>
          {[
            { key: 'all', label: 'All', count: tabCounts.all },
            { key: 'pending', label: 'Pending', count: tabCounts.pending },
            { key: 'escalated', label: 'Escalated / Admin', count: tabCounts.escalated },
            { key: 'approved', label: 'Approved', count: tabCounts.approved },
            { key: 'rejected', label: 'Rejected', count: tabCounts.rejected },
          ].map(t => (
            <button
              key={t.key}
              type="button"
              className={`tab ${tab === t.key ? 'active' : ''}`}
              onClick={() => setTab(t.key)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              {t.label}
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.72rem', opacity: 0.85 }}>{t.count}</span>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="search-bar" style={{ flex: 1, minWidth: 220 }}>
            <Search size={15} color="var(--text-on-dark-muted)" />
            <input
              placeholder="Search ID, title, project, requester, or vendor..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select
            className="form-control"
            style={{ width: 180 }}
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map(cat => (
              <option key={cat} value={cat}>{cat}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Approval Cards List */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {filtered.length === 0 ? (
          <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
            No approval requests found in this view. Click <strong>Add Approval</strong> to submit one.
          </div>
        ) : (
          filtered.map(req => {
            const isClosed = req.status === 'Approved' || req.status === 'Rejected';
            const canDecide = (isAdmin && !isClosed) || (isPM && req.status === 'Pending PM Review');
            const canEscalate = isPM && req.status === 'Pending PM Review';
            return (
              <div
                key={req.id}
                className="card"
                style={{
                  padding: 18,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  flexWrap: 'wrap',
                  gap: 16,
                  borderLeft: `3px solid ${
                    req.status === 'Escalated to Admin'
                      ? '#a855f7'
                      : req.status === 'Approved'
                        ? 'var(--col-green)'
                        : req.status === 'Rejected'
                          ? 'var(--col-red)'
                          : 'var(--col-blue)'
                  }`,
                }}
              >
                <div style={{ flex: 1, minWidth: 260 }}>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', marginBottom: 6 }}>
                    <code style={{ fontSize: '0.72rem', opacity: 0.78 }}>{req.id}</code>
                    <span className={`badge ${STATUS_BADGE[req.status] || 'badge-slate'}`}>{req.status}</span>
                    <span className={`badge ${PRIORITY_BADGE[req.priority] || 'badge-slate'}`}>{req.priority}</span>
                    <span className="badge badge-slate">{req.category}</span>
                  </div>

                  <div style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 4 }}>{req.title}</div>
                  {req.description && (
                    <div style={{ fontSize: '0.82rem', color: 'var(--text-on-dark-muted)', marginBottom: 8, lineHeight: 1.45 }}>
                      {req.description}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: '0.77rem', color: 'var(--text-on-dark-muted)' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <User size={12} /> {req.submittedBy} ({ROLE_LABELS[req.submittedRole] || req.submittedRole})
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                      <Building2 size={12} /> {req.project} · {req.location}
                    </span>
                    {req.estimatedCost > 0 && (
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-on-dark)' }}>
                        Est. {fmtCurrency(req.estimatedCost)}
                      </span>
                    )}
                    {req.vendor && <span>Vendor: {req.vendor}</span>}
                  </div>

                  {/* Live Budget Impact Analysis Bar */}
                  {req.estimatedCost > 0 && (() => {
                    const matchedProj = (projects || []).find(p => p.name === req.project);
                    const totalBud = Number(matchedProj?.budget || 0);
                    const spentBud = Number(matchedProj?.spent || 0);
                    if (totalBud <= 0) return null;
                    const pctImpact = Math.min(100, Math.round((req.estimatedCost / totalBud) * 100));
                    const remaining = totalBud - spentBud - req.estimatedCost;
                    return (
                      <div style={{ marginTop: 10, padding: '8px 10px', borderRadius: 9, background: 'rgba(255,255,255,0.035)', border: '1px solid rgba(148,163,184,0.14)', maxWidth: 420 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', marginBottom: 4, color: 'var(--text-on-dark-muted)' }}>
                          <span>Budget Impact: <strong style={{ color: pctImpact > 15 ? '#fbbf24' : '#60a5fa' }}>{pctImpact}%</strong> of project budget</span>
                          <span style={{ color: remaining >= 0 ? '#34d399' : '#fca5a5', fontFamily: 'var(--font-mono)' }}>
                            {remaining >= 0 ? `Bal: ₹${(remaining / 100000).toFixed(1)}L` : `Over: ₹${(Math.abs(remaining) / 100000).toFixed(1)}L`}
                          </span>
                        </div>
                        <div className="progress-bar" style={{ height: 5, borderRadius: 999 }}>
                          <div className="progress-fill" style={{ width: `${pctImpact}%`, background: remaining < 0 ? '#ef4444' : pctImpact > 15 ? '#f59e0b' : '#3b82f6' }} />
                        </div>
                      </div>
                    );
                  })()}
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                  {canDecide && (
                    <>
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => { setNoteModal({ req, action: 'approve' }); setDecisionNote(''); }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      >
                        <CheckCircle2 size={13} /> Approve
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => { setNoteModal({ req, action: 'reject' }); setDecisionNote(''); }}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      >
                        <XCircle size={13} /> Reject
                      </button>
                    </>
                  )}
                  {canEscalate && (
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => { setNoteModal({ req, action: 'escalate' }); setDecisionNote(''); }}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 5, borderColor: 'rgba(168,85,247,0.45)', color: '#d8b4fe' }}
                    >
                      <ArrowUpRight size={13} /> Escalate to Admin
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    title="View Audit Trail"
                    onClick={() => setActiveDetail(req)}
                  >
                    <History size={13} />
                  </button>
                  {isAdmin && (
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      title="Delete Approval"
                      onClick={() => { deleteApprovalRequest(req.id); showToast('Approval deleted', 'info'); }}
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Approval Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" style={{ maxWidth: 580 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">Add Approval Request</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-on-dark-muted)' }}>
                  {isFieldRole
                    ? 'Routes directly to Project Manager & Admin portals'
                    : isPM
                      ? 'Routes directly to Administration for clearance'
                      : 'Creates an administrative approval record'}
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowAdd(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Request Title *</label>
                  <input
                    className="form-control"
                    required
                    placeholder="e.g., Additional 300 bags OPC 53 cement"
                    value={form.title}
                    onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  />
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Category</label>
                    <select className="form-control" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Priority</label>
                    <select className="form-control" value={form.priority} onChange={e => setForm(f => ({ ...f, priority: e.target.value }))}>
                      {PRIORITIES.map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Project</label>
                    <select className="form-control" value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))}>
                      {(projects || []).map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Location</label>
                    <select className="form-control" value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}>
                      {(activeBranchNames?.length ? activeBranchNames : ['Ahmedabad', 'Gandhinagar', 'Surat', 'Vadodara', 'Rajkot']).map(loc => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-row form-row-3">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Quantity</label>
                    <input type="number" min={1} className="form-control" value={form.qty} onChange={e => setForm(f => ({ ...f, qty: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Unit Price (₹)</label>
                    <input type="number" min={0} className="form-control" placeholder="0" value={form.unitPrice} onChange={e => setForm(f => ({ ...f, unitPrice: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Vendor (Optional)</label>
                    <input
                      list="approval-vendors"
                      className="form-control"
                      placeholder="Select or type"
                      value={form.vendor}
                      onChange={e => setForm(f => ({ ...f, vendor: e.target.value }))}
                    />
                    <datalist id="approval-vendors">
                      {(vendors || []).map(v => <option key={v.id} value={v.name} />)}
                    </datalist>
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Justification / Notes</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Add technical reason, schedule impact, or compliance requirement..."
                    value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                  />
                </div>
              </div>
              <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Submit Approval</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Decision / Escalate Modal */}
      {noteModal && (
        <div className="modal-overlay" onClick={() => setNoteModal(null)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                {noteModal.action === 'escalate' ? <ArrowUpRight size={18} /> : <AlertTriangle size={18} />}
                {noteModal.action === 'escalate' ? 'Escalate to Administration' : noteModal.action === 'approve' ? 'Approve Request' : 'Reject Request'}
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setNoteModal(null)}>
                <X size={15} />
              </button>
            </div>
            <div className="modal-body">
              <div style={{ fontSize: '0.84rem', marginBottom: 10 }}>
                <strong>{noteModal.req.id}</strong> — {noteModal.req.title}
              </div>
              <label className="form-label">Remarks / Note (Optional)</label>
              <textarea
                className="form-control"
                rows={3}
                placeholder="Enter reason or note to log in the audit trail..."
                value={decisionNote}
                onChange={e => setDecisionNote(e.target.value)}
              />
            </div>
            <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setNoteModal(null)}>Cancel</button>
              <button type="button" className="btn btn-primary" onClick={confirmDecision}>
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Audit Trail & Live Comment Thread Modal */}
      {activeDetail && (
        <div className="modal-overlay" onClick={() => setActiveDetail(null)}>
          <div className="modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">{activeDetail.id} — Ticket Timeline &amp; Comments</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)' }}>{activeDetail.title}</div>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setActiveDetail(null)}>
                <X size={15} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 360, overflowY: 'auto' }}>
              {(activeDetail.auditTrail || []).map((t, idx) => (
                <div
                  key={`${t.at}-${idx}`}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.04)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    fontSize: '0.82rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, gap: 8 }}>
                    <strong>{t.action}</strong>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', fontFamily: 'var(--font-mono)' }}>
                      {new Date(t.at).toLocaleString('en-IN')}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)' }}>
                    By {t.by} ({ROLE_LABELS[t.role] || t.role})
                  </div>
                  {t.note && <div style={{ marginTop: 4, fontSize: '0.8rem' }}>{t.note}</div>}
                </div>
              ))}
            </div>
            <form onSubmit={handlePostComment} className="modal-footer" style={{ display: 'flex', gap: 8 }}>
              <input
                className="form-control"
                style={{ flex: 1 }}
                value={commentText}
                onChange={e => setCommentText(e.target.value)}
                placeholder="Add Admin / PM review comment..."
              />
              <button type="submit" className="btn btn-primary btn-sm">Post</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
