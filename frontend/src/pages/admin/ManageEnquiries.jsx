import { useState, useMemo } from 'react';
import {
  Mail, X, Eye, CheckCheck, Pencil, Trash2, Send, RefreshCw,
  Search, Plus, Phone, UserCheck, AlertCircle
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import SearchableDropdown from '../../components/common/SearchableDropdown';
import ValidationHint from '../../components/common/ValidationHint';
import {
  isAlphabeticalName,
  isGmailAddress,
  isValidIndianPhone,
  ALPHA_NAME_ERROR,
  GMAIL_ONLY_ERROR,
  PHONE_FORMAT_ERROR,
  GMAIL_PATTERN,
  INDIAN_PHONE_PATTERN,
  getAlphaNameHint,
  getGmailHint,
  getIndianPhoneHint,
  normalizeIndianPhoneInput,
} from '../../utils/sanitize';

const ENQUIRY_STATUSES = ['New', 'Seen', 'Contacted', 'Resent', 'Closed'];

const STATUS_BADGE_CLASSES = {
  New: 'badge-blue',
  Seen: 'badge-yellow',
  Contacted: 'badge-green',
  Resent: 'badge-brick',
  Closed: 'badge-grey',
};

function formatDateTimeLabel(iso) {
  if (!iso) return '';
  try {
    const dt = new Date(iso);
    if (Number.isNaN(dt.getTime())) return String(iso);
    return dt.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return String(iso);
  }
}

export default function ManageEnquiries() {
  const {
    enquiries,
    projectTypes,
    projects,
    registeredClients = [],
    addEnquiry,
    updateEnquiry,
    deleteEnquiry,
    resendEnquiry,
  } = useApp();
  const { showToast } = useAuth();

  // Dynamically sync strictly with active project categories in the system
  const activeProjectTypes = useMemo(
    () => (projectTypes || []).filter(t => t.isActive !== false).map(t => t.name).filter(Boolean),
    [projectTypes]
  );

  const [selectedId, setSelectedId] = useState(null);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Create / Edit modal state
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingEnquiry, setEditingEnquiry] = useState(null);
  const [selectedClientKey, setSelectedClientKey] = useState('');
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    type: '',
    project: '-',
    budget: '',
    status: 'New',
    msg: '',
  });

  // Resend & Delete modals
  const [resendTarget, setResendTarget] = useState(null);
  const [resendNote, setResendNote] = useState('');
  const [resending, setResending] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const registeredEmailMap = useMemo(() => {
    const map = new Map();
    registeredClients.forEach(c => {
      const emailKey = String(c.email || '').trim().toLowerCase();
      if (emailKey) map.set(emailKey, c);
    });
    return map;
  }, [registeredClients]);

  const clientDropdownOptions = useMemo(
    () => registeredClients.map(c => ({
      value: c.name,
      label: c.name,
      meta: [c.email, c.phone].filter(Boolean).join(' • ') || 'Registered Client',
      clientRecord: c,
    })),
    [registeredClients]
  );

  const selected = useMemo(
    () => enquiries.find(e => e.id === selectedId) || null,
    [enquiries, selectedId]
  );

  const filteredEnquiries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enquiries.filter(e => {
      if (statusFilter !== 'all' && e.status !== statusFilter) return false;
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (q) {
        const hay = `${e.name || ''} ${e.email || ''} ${e.phone || ''} ${e.type || ''} ${e.project || ''} ${e.msg || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, statusFilter, typeFilter, searchQuery]);

  const statusCounts = useMemo(() => {
    const counts = { all: enquiries.length, New: 0, Seen: 0, Contacted: 0, Resent: 0, Closed: 0, unseen: 0 };
    enquiries.forEach(e => {
      if (Object.prototype.hasOwnProperty.call(counts, e.status)) counts[e.status] += 1;
      if (!e.seen && e.status === 'New') counts.unseen += 1;
    });
    return counts;
  }, [enquiries]);

  function applyRegisteredClient(client) {
    if (!client) return;
    const rawPhone = String(client.phone || '').trim();
    const cleanedPhone = normalizeIndianPhoneInput(rawPhone);
    setSelectedClientKey(client.email || String(client.id || client.name));
    setForm(f => ({
      ...f,
      name: client.name || f.name,
      email: client.email || '',
      phone: cleanedPhone || rawPhone,
    }));
  }

  function handleQuickSelectClient(clientKey) {
    setSelectedClientKey(clientKey);
    if (!clientKey) {
      setForm(f => ({ ...f, name: '', email: '', phone: '' }));
      return;
    }
    const found = registeredClients.find(
      c => (c.email || String(c.id || c.name)) === clientKey
    );
    if (found) applyRegisteredClient(found);
  }

  function openCreateModal() {
    setEditingEnquiry(null);
    setSelectedClientKey('');
    setForm({
      name: '',
      email: '',
      phone: '',
      type: activeProjectTypes[0] || '',
      project: '-',
      budget: '',
      status: 'New',
      msg: '',
    });
    setShowFormModal(true);
  }

  function openEditModal(enq) {
    setEditingEnquiry(enq);
    const matched = enq.email ? registeredEmailMap.get(String(enq.email).trim().toLowerCase()) : null;
    setSelectedClientKey(matched ? (matched.email || String(matched.id || matched.name)) : '');
    const validType = activeProjectTypes.includes(enq.type) ? enq.type : (activeProjectTypes[0] || '');
    setForm({
      name: enq.name || '',
      email: enq.email || '',
      phone: enq.phone || '',
      type: validType,
      project: enq.project || '-',
      budget: enq.budget && enq.budget !== '-' ? enq.budget : '',
      status: ENQUIRY_STATUSES.includes(enq.status) ? enq.status : 'New',
      msg: enq.msg || '',
    });
    setShowFormModal(true);
  }

  async function handleStatusChange(enq, nextStatus) {
    const isSeenStatus = ['Seen', 'Contacted', 'Resent', 'Closed'].includes(nextStatus);
    await updateEnquiry(enq.id, {
      status: nextStatus,
      seen: isSeenStatus ? true : false,
      seenAt: nextStatus === 'Seen' ? new Date().toISOString() : (isSeenStatus ? (enq.seenAt || new Date().toISOString()) : null),
    });
    showToast(
      nextStatus === 'Seen'
        ? `Enquiry from ${enq.name} marked as Seen`
        : `Enquiry status updated to ${nextStatus}`,
      'success'
    );
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (activeProjectTypes.length === 0) {
      showToast('No active project categories available. Enable a category in Project Management first.', 'error');
      return;
    }
    if (!form.name.trim() || !form.msg.trim()) {
      showToast('Client name and requirement message are required', 'error');
      return;
    }
    if (!isAlphabeticalName(form.name)) {
      showToast(ALPHA_NAME_ERROR, 'error');
      return;
    }
    if (!form.email.trim() || !isGmailAddress(form.email)) {
      showToast(GMAIL_ONLY_ERROR, 'error');
      return;
    }
    if (!form.phone.trim() || !isValidIndianPhone(form.phone)) {
      showToast(PHONE_FORMAT_ERROR, 'error');
      return;
    }
    if (!form.type || !activeProjectTypes.includes(form.type)) {
      showToast('Please select a valid active project category', 'error');
      return;
    }

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
      type: form.type,
      project: form.project || '-',
      budget: form.budget.trim() || '-',
      msg: form.msg.trim(),
      ...(editingEnquiry ? { status: form.status } : {}),
    };

    if (editingEnquiry) {
      await updateEnquiry(editingEnquiry.id, payload);
      showToast(`Enquiry for ${payload.name} updated successfully`, 'success');
    } else {
      const res = await addEnquiry(payload);
      if (res?.data?.id) setSelectedId(res.data.id);
      showToast(`Enquiry added for ${payload.name}`, 'success');
    }

    setShowFormModal(false);
    setEditingEnquiry(null);
  }

  async function handleConfirmResend(e) {
    e.preventDefault();
    if (!resendTarget) return;
    setResending(true);
    try {
      const res = await resendEnquiry(resendTarget.id, { note: resendNote });
      if (res?.ok) {
        showToast(`Enquiry resent to ${resendTarget.email || resendTarget.name} & logged`, 'success');
      }
      setResendTarget(null);
      setResendNote('');
    } finally {
      setResending(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    const targetId = deleteTarget.id;
    const targetName = deleteTarget.name;
    await deleteEnquiry(targetId);
    if (selectedId === targetId) setSelectedId(null);
    setDeleteTarget(null);
    showToast(`Enquiry from ${targetName} deleted`, 'success');
  }

  const effectiveTypeFilter = typeFilter !== 'all' && !activeProjectTypes.includes(typeFilter) ? 'all' : typeFilter;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Manage Enquiries" icon={Mail} variant="blue" size={32} />
            <span>Manage Enquiries</span>
          </div>
          <div className="page-subtitle">
            {enquiries.length} total enquiries &middot; {statusCounts.New} new &middot; {statusCounts.Seen} seen &middot; {activeProjectTypes.length} active project categories
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={openCreateModal} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Plus size={15} /> Add Enquiry
        </button>
      </div>

      {/* KPI Strip */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 16 }}>
        <button type="button" className="stat-card" onClick={() => setStatusFilter('all')} style={{ textAlign: 'left', cursor: 'pointer', border: statusFilter === 'all' ? '1px solid rgba(93,173,226,0.55)' : undefined }}>
          <div className="stat-label">All Enquiries</div>
          <div className="stat-value">{statusCounts.all}</div>
          <div className="stat-meta">{registeredClients.length} registered clients</div>
        </button>
        <button type="button" className="stat-card blue" onClick={() => setStatusFilter('New')} style={{ textAlign: 'left', cursor: 'pointer', border: statusFilter === 'New' ? '1px solid rgba(93,173,226,0.65)' : undefined }}>
          <div className="stat-label">New / Unseen</div>
          <div className="stat-value">{statusCounts.New}</div>
          <div className="stat-meta">Awaiting review</div>
        </button>
        <button type="button" className="stat-card yellow" onClick={() => setStatusFilter('Seen')} style={{ textAlign: 'left', cursor: 'pointer', border: statusFilter === 'Seen' ? '1px solid rgba(251,191,36,0.65)' : undefined }}>
          <div className="stat-label">Marked Seen</div>
          <div className="stat-value">{statusCounts.Seen}</div>
          <div className="stat-meta">Reviewed by staff</div>
        </button>
        <button type="button" className="stat-card green" onClick={() => setStatusFilter('Contacted')} style={{ textAlign: 'left', cursor: 'pointer', border: statusFilter === 'Contacted' ? '1px solid rgba(52,211,153,0.65)' : undefined }}>
          <div className="stat-label">Contacted / Resent</div>
          <div className="stat-value">{statusCounts.Contacted + statusCounts.Resent}</div>
          <div className="stat-meta">{statusCounts.Resent} resent &middot; {statusCounts.Closed} closed</div>
        </button>
      </div>

      {/* Filters & Search */}
      <div className="card" style={{ padding: '12px 14px', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['all', ...ENQUIRY_STATUSES].map(s => (
              <button
                key={s}
                type="button"
                className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setStatusFilter(s)}
              >
                {s === 'all' ? `All (${statusCounts.all})` : `${s} (${statusCounts[s] ?? 0})`}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <select
              className="form-control"
              aria-label="Filter by active project type"
              value={effectiveTypeFilter}
              onChange={e => setTypeFilter(e.target.value)}
              style={{ width: 190, paddingTop: 6, paddingBottom: 6, fontSize: '0.82rem' }}
            >
              <option value="all">All Active Categories ({activeProjectTypes.length})</option>
              {activeProjectTypes.map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>

            <div style={{ position: 'relative', minWidth: 220 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-on-dark-muted)' }} />
              <input
                className="form-control"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search client, email, phone..."
                style={{ paddingLeft: 32, paddingTop: 6, paddingBottom: 6, fontSize: '0.82rem' }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Master-Detail Split Layout */}
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <div style={{ flex: 2, minWidth: 320 }}>
          {filteredEnquiries.length === 0 ? (
            <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
              No enquiries match your active filters.
            </div>
          ) : (
            filteredEnquiries.map(e => {
              const isSelected = selected?.id === e.id;
              const isRegistered = Boolean(e.email && registeredEmailMap.has(String(e.email).trim().toLowerCase()));
              return (
                <div
                  key={e.id}
                  onClick={() => setSelectedId(e.id)}
                  style={{
                    padding: '14px 16px',
                    background: isSelected ? 'rgba(37,116,169,0.18)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${isSelected ? 'rgba(93,173,226,0.5)' : 'rgba(255,255,255,0.08)'}`,
                    borderRadius: 10,
                    marginBottom: 10,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, flexWrap: 'wrap', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.94rem', color: 'var(--text-on-dark)' }}>{e.name}</span>
                      {isRegistered && (
                        <span className="badge badge-green" style={{ fontSize: '0.66rem', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <UserCheck size={10} /> Registered
                        </span>
                      )}
                      {e.seen && e.status !== 'Seen' && (
                        <span className="badge badge-grey" style={{ fontSize: '0.65rem' }}>Seen</span>
                      )}
                      {Number(e.resentCount) > 0 && (
                        <span className="badge badge-brick" style={{ fontSize: '0.65rem' }}>
                          Resent &times;{e.resentCount}
                        </span>
                      )}
                    </div>
                    <span className={`badge ${STATUS_BADGE_CLASSES[e.status] || 'badge-grey'}`}>{e.status}</span>
                  </div>

                  <div style={{ fontSize: '0.79rem', color: 'var(--text-on-dark-muted)', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <span><strong>{e.type}</strong></span>
                    {e.project && e.project !== '-' && <span>&middot; {e.project}</span>}
                    <span>&middot; {e.email || 'No email'}</span>
                    <span>&middot; {e.phone || 'No phone'}</span>
                    <span>&middot; {e.date}</span>
                  </div>

                  <div style={{ fontSize: '0.82rem', color: 'var(--col-mortar)', marginTop: 6, lineHeight: 1.45 }}>
                    {(e.msg || '').length > 120 ? `${e.msg.slice(0, 120)}...` : e.msg}
                  </div>

                  {/* Quick Row Controls */}
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={(ev) => { ev.stopPropagation(); setSelectedId(e.id); }}
                      style={{ fontSize: '0.72rem', padding: '4px 9px' }}
                    >
                      <Eye size={12} /> View
                    </button>
                    {(!e.seen || e.status === 'New') && (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={(ev) => { ev.stopPropagation(); handleStatusChange(e, 'Seen'); }}
                        style={{ fontSize: '0.72rem', padding: '4px 9px', borderColor: 'rgba(251,191,36,0.45)', color: '#fbbf24' }}
                      >
                        <CheckCheck size={12} /> Mark as Seen
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={(ev) => { ev.stopPropagation(); openEditModal(e); }}
                      style={{ fontSize: '0.72rem', padding: '4px 9px' }}
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={(ev) => { ev.stopPropagation(); setResendTarget(e); setResendNote(''); }}
                      style={{ fontSize: '0.72rem', padding: '4px 9px' }}
                    >
                      <RefreshCw size={12} /> Resend
                    </button>
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={(ev) => { ev.stopPropagation(); setDeleteTarget(e); }}
                      style={{ fontSize: '0.72rem', padding: '4px 9px', marginLeft: 'auto' }}
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Detail View & Admin Controls */}
        {selected ? (
          <div style={{ flex: 1, minWidth: 300 }}>
            <div className="card" style={{ position: 'sticky', top: 18 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8, marginBottom: 14 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '1.02rem' }}>Enquiry Details</div>
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>ID #{selected.id}</div>
                </div>
                <span className={`badge ${STATUS_BADGE_CLASSES[selected.status] || 'badge-grey'}`}>{selected.status}</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Client Name</span>
                  <span style={{ fontWeight: 700 }}>{selected.name}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Email</span>
                  <span style={{ fontWeight: 600 }}>{selected.email || '-'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Phone</span>
                  <span style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}>{selected.phone || '-'}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Project Type</span>
                  <span className="badge badge-blue" style={{ fontSize: '0.72rem' }}>{selected.type}</span>
                </div>
                {selected.project && selected.project !== '-' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <span style={{ color: 'var(--text-on-dark-muted)' }}>Project Site</span>
                    <span style={{ fontWeight: 600 }}>{selected.project}</span>
                  </div>
                )}
                {selected.budget && selected.budget !== '-' && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <span style={{ color: 'var(--text-on-dark-muted)' }}>Est. Budget</span>
                    <span style={{ fontWeight: 600 }}>&#8377;{selected.budget}</span>
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Submitted Date</span>
                  <span style={{ fontWeight: 600 }}>{selected.date}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Seen State</span>
                  <span style={{ fontWeight: 600, color: selected.seen ? '#34d399' : '#fbbf24' }}>
                    {selected.seen ? `Seen${selected.seenAt ? ` (${formatDateTimeLabel(selected.seenAt)})` : ''}` : 'Unseen'}
                  </span>
                </div>
                {Number(selected.resentCount) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                    <span style={{ color: 'var(--text-on-dark-muted)' }}>Resend History</span>
                    <span style={{ fontWeight: 600 }}>
                      {selected.resentCount}&times;{selected.lastResentAt ? ` (${formatDateTimeLabel(selected.lastResentAt)})` : ''}
                    </span>
                  </div>
                )}
              </div>

              <div style={{ marginTop: 12, padding: 12, background: 'rgba(255,255,255,0.04)', borderRadius: 8, fontSize: '0.84rem', lineHeight: 1.6, color: 'var(--text-on-dark)', whiteSpace: 'pre-wrap' }}>
                {selected.msg}
              </div>

              {/* Status Dropdown Control */}
              <div className="form-group" style={{ marginTop: 14, marginBottom: 10 }}>
                <label className="form-label" style={{ fontSize: '0.76rem' }}>Update Status</label>
                <select
                  className="form-control"
                  value={ENQUIRY_STATUSES.includes(selected.status) ? selected.status : 'New'}
                  onChange={e => handleStatusChange(selected, e.target.value)}
                >
                  {ENQUIRY_STATUSES.map(st => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              {/* Quick Admin Buttons */}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  onClick={() => handleStatusChange(selected, 'Seen')}
                  disabled={selected.status === 'Seen'}
                >
                  <CheckCheck size={13} /> {selected.status === 'Seen' ? 'Marked Seen' : 'Mark as Seen'}
                </button>
                <button type="button" className="btn btn-sm btn-primary" onClick={() => handleStatusChange(selected, 'Contacted')}>
                  <Phone size={13} /> Contacted
                </button>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleStatusChange(selected, 'Closed')}>
                  Close
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditModal(selected)} style={{ flex: 1 }}>
                  <Pencil size={13} /> Edit
                </button>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => { setResendTarget(selected); setResendNote(''); }} style={{ flex: 1 }}>
                  <RefreshCw size={13} /> Resend
                </button>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => setDeleteTarget(selected)} style={{ flex: 1 }}>
                  <Trash2 size={13} /> Delete
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, minWidth: 280 }}>
            <div className="card" style={{ padding: 28, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
              <Eye size={28} style={{ opacity: 0.65, marginBottom: 8 }} />
              <div style={{ fontWeight: 700, color: 'var(--text-on-dark)', marginBottom: 4 }}>Select an enquiry to view</div>
              <div style={{ fontSize: '0.8rem' }}>
                Click any enquiry card on the left to inspect client details, mark as seen, edit, resend, update status, or delete.
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Enquiry Modal */}
      {showFormModal && (
        <div className="modal-overlay" onClick={() => setShowFormModal(false)}>
          <div className="modal-box" style={{ maxWidth: 620 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                {editingEnquiry ? 'Edit Client Enquiry' : 'Add Client Enquiry'}
              </div>
              <button type="button" className="btn-icon" onClick={() => setShowFormModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleFormSubmit}>
              <div className="modal-body">
                {/* Registered Client Selector Dropdown */}
                <div
                  style={{
                    padding: '12px 14px',
                    borderRadius: 10,
                    background: 'rgba(37,116,169,0.12)',
                    border: '1px solid rgba(93,173,226,0.28)',
                    marginBottom: 14,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8, flexWrap: 'wrap' }}>
                    <label className="form-label" style={{ marginBottom: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <UserCheck size={14} style={{ color: '#5dade2' }} /> Registered Client Auto-Fill Dropdown
                    </label>
                    <span className="badge badge-blue" style={{ fontSize: '0.68rem' }}>
                      {registeredClients.length} Registered Client{registeredClients.length !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <select
                    className="form-control"
                    aria-label="Select Registered Client"
                    value={selectedClientKey}
                    onChange={e => handleQuickSelectClient(e.target.value)}
                  >
                    <option value="">
                      {registeredClients.length > 0
                        ? '-- Choose a Registered Client to Auto-Fill Email & Phone --'
                        : '-- No registered clients found (enter client details below) --'}
                    </option>
                    {registeredClients.map(client => {
                      const key = client.email || String(client.id || client.name);
                      return (
                        <option key={key} value={key}>
                          {client.name} — {client.email}{client.phone ? ` (${client.phone})` : ''}
                        </option>
                      );
                    })}
                  </select>
                  {selectedClientKey && (
                    <div style={{ fontSize: '0.73rem', color: '#34d399', marginTop: 6, fontWeight: 600 }}>
                      Auto-populated Name, Email, and Phone from registered client account.
                    </div>
                  )}
                </div>

                {activeProjectTypes.length === 0 && (
                  <div style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    marginBottom: 12,
                    background: 'rgba(239,68,68,0.14)',
                    border: '1px solid rgba(239,68,68,0.4)',
                    color: '#fca5a5',
                    fontSize: '0.78rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}>
                    <AlertCircle size={15} />
                    No active project categories found. Activate at least one category in Project Management to create or update enquiries.
                  </div>
                )}

                {editingEnquiry && editingEnquiry.type && !activeProjectTypes.includes(editingEnquiry.type) && (
                  <div style={{
                    padding: '8px 12px',
                    borderRadius: 8,
                    marginBottom: 12,
                    background: 'rgba(245,158,11,0.14)',
                    border: '1px solid rgba(245,158,11,0.4)',
                    color: '#fde68a',
                    fontSize: '0.76rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}>
                    <AlertCircle size={14} />
                    Previous category &ldquo;{editingEnquiry.type}&rdquo; is inactive. Only active project categories are selectable below.
                  </div>
                )}

                <div className="form-row form-row-2">
                  <div>
                    <SearchableDropdown
                      label="Client Name"
                      required
                      value={form.name}
                      options={clientDropdownOptions}
                      placeholder="Type to search registered clients or enter name..."
                      onChange={val => {
                        setSelectedClientKey('');
                        setForm(f => ({ ...f, name: val }));
                      }}
                      onSelectOption={opt => {
                        if (opt.clientRecord) {
                          applyRegisteredClient(opt.clientRecord);
                        }
                      }}
                    />
                    <ValidationHint message={getAlphaNameHint(form.name)} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Project Type *</label>
                    <select
                      className="form-control"
                      value={form.type}
                      onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                      required
                      disabled={activeProjectTypes.length === 0}
                    >
                      {activeProjectTypes.length === 0 ? (
                        <option value="">No active project categories</option>
                      ) : (
                        <>
                          {!activeProjectTypes.includes(form.type) && (
                            <option value="">Select active project type...</option>
                          )}
                          {activeProjectTypes.map(t => (
                            <option key={t} value={t}>{t}</option>
                          ))}
                        </>
                      )}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Email * (@gmail.com)</label>
                    <input
                      className="form-control"
                      type="email"
                      value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      pattern={GMAIL_PATTERN}
                      title={GMAIL_ONLY_ERROR}
                      placeholder="client@gmail.com"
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
                      value={form.phone}
                      onChange={e => setForm(f => ({ ...f, phone: normalizeIndianPhoneInput(e.target.value) }))}
                      pattern={INDIAN_PHONE_PATTERN}
                      title={PHONE_FORMAT_ERROR}
                      placeholder="9876543210"
                      required
                    />
                    <ValidationHint message={getIndianPhoneHint(form.phone)} />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Target Project Site</label>
                    <select
                      className="form-control"
                      value={form.project}
                      onChange={e => setForm(f => ({ ...f, project: e.target.value }))}
                    >
                      <option value="-">General / Custom Requirement</option>
                      {(projects || []).map(p => (
                        <option key={p.id || p.name} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">Estimated Budget (&#8377;)</label>
                    <input
                      className="form-control"
                      value={form.budget}
                      onChange={e => setForm(f => ({ ...f, budget: e.target.value }))}
                      placeholder="e.g. 50,00,000"
                    />
                  </div>
                </div>

                {editingEnquiry && (
                  <div className="form-group">
                    <label className="form-label">Enquiry Status</label>
                    <select
                      className="form-control"
                      value={form.status}
                      onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    >
                      {ENQUIRY_STATUSES.map(st => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Requirement / Message *</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={form.msg}
                    onChange={e => setForm(f => ({ ...f, msg: e.target.value }))}
                    placeholder="Describe project requirements, timeline, or client preferences..."
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowFormModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={activeProjectTypes.length === 0}>
                  {editingEnquiry ? 'Save Changes' : 'Add Enquiry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resend Enquiry Modal */}
      {resendTarget && (
        <div className="modal-overlay" onClick={() => setResendTarget(null)}>
          <div className="modal-box" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Send size={16} /> Resend Enquiry Notification
              </div>
              <button type="button" className="btn-icon" onClick={() => setResendTarget(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleConfirmResend}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ padding: 12, borderRadius: 8, background: 'rgba(255,255,255,0.04)', fontSize: '0.82rem', lineHeight: 1.55 }}>
                  <div><strong>Client:</strong> {resendTarget.name} ({resendTarget.email || 'No email'})</div>
                  <div><strong>Category:</strong> {resendTarget.type} &middot; <strong>Current Status:</strong> {resendTarget.status}</div>
                  {Number(resendTarget.resentCount) > 0 && (
                    <div style={{ color: '#fbbf24', marginTop: 4 }}>
                      Previously resent {resendTarget.resentCount} time{resendTarget.resentCount > 1 ? 's' : ''}.
                    </div>
                  )}
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Follow-up Remark (Optional)</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={resendNote}
                    onChange={e => setResendNote(e.target.value)}
                    placeholder="Add an optional follow-up note or escalation message before resending..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setResendTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={resending}>
                  <RefreshCw size={14} /> {resending ? 'Resending...' : 'Confirm & Resend'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal-box" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ color: '#fca5a5' }}>Delete Enquiry</div>
              <button type="button" className="btn-icon" onClick={() => setDeleteTarget(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body" style={{ fontSize: '0.86rem', lineHeight: 1.55 }}>
              Are you sure you want to permanently delete the enquiry from <strong>{deleteTarget.name}</strong> ({deleteTarget.email || deleteTarget.type})?
              <div style={{ marginTop: 10, padding: 10, borderRadius: 8, background: 'rgba(255,255,255,0.04)', fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>
                {(deleteTarget.msg || '').slice(0, 140)}
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleConfirmDelete}>
                <Trash2 size={14} /> Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
