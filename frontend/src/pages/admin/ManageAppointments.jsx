import { useState, useMemo } from 'react';
import {
  Calendar, Clock, CheckCircle2, XCircle, X, Plus,
  Pencil, Trash2, Check, Search, Users, UserCheck
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';

const APPOINTMENT_TYPES = ['Site Visit', 'Consultation', 'Project Review', 'Contract Signing', 'Meeting'];
const SLOT_TYPES = ['Site Visit', 'Consultation', 'Meeting', 'Project Review', 'Contract Signing'];
const APPOINTMENT_STATUSES = ['Pending', 'Approved', 'Rejected', 'Completed', 'Cancelled'];
const SLOT_STATUSES = ['Pending', 'Approved', 'Rejected', 'Cancelled'];

function getStatusBadgeClass(status) {
  if (status === 'Approved' || status === 'Confirmed') return 'badge-green';
  if (status === 'Completed') return 'badge-blue';
  if (status === 'Pending') return 'badge-yellow';
  if (status === 'Rejected') return 'badge-brick';
  return 'badge-grey';
}

function isApprovedLike(status) {
  return status === 'Approved' || status === 'Confirmed';
}

function formatSlotWindow(slot) {
  if (!slot) return '';
  return `${slot.timeFrom || ''} - ${slot.timeTo || ''}`.trim();
}

export default function ManageAppointments({ initialTab = 'appointments' }) {
  const {
    appointments,
    slots,
    projects,
    registeredClients = [],
    addAppointment,
    updateAppointment,
    updateAppointmentStatus,
    deleteAppointment,
    addSlot,
    updateSlot,
    deleteSlot,
  } = useApp();
  const { showToast } = useAuth();

  const [activeTab, setActiveTab] = useState(
    initialTab === 'slots' ? 'slots' : initialTab === 'approvals' ? 'approvals' : 'appointments'
  );
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Appointment Add / Edit modal
  const [showAptModal, setShowAptModal] = useState(false);
  const [editingApt, setEditingApt] = useState(null);
  const [selectedClientKey, setSelectedClientKey] = useState('');
  const defaultProject = projects[0]?.name || 'Skyline Tower Phase-1';
  const [aptForm, setAptForm] = useState({
    name: '',
    email: '',
    date: '',
    time: '10:00 AM',
    slotId: '',
    type: 'Site Visit',
    project: defaultProject,
    notes: '',
    decisionNote: '',
    status: 'Approved',
  });

  // Slot Add / Edit modal
  const [showSlotModal, setShowSlotModal] = useState(false);
  const [editingSlot, setEditingSlot] = useState(null);
  const [slotForm, setSlotForm] = useState({
    date: '',
    timeFrom: '09:00',
    timeTo: '10:00',
    capacity: 2,
    type: 'Site Visit',
    project: 'General',
    notes: '',
    status: 'Approved',
  });

  // Reject with optional reason modal (works for both appointments and slots)
  const [rejectModal, setRejectModal] = useState(null); // { kind: 'appointment' | 'slot', item }
  const [rejectReason, setRejectReason] = useState('');

  // Delete confirm modal
  const [deleteConfirm, setDeleteConfirm] = useState(null); // { kind: 'appointment' | 'slot', item }

  // Booking count per slot (non-rejected/cancelled)
  const slotBookingCounts = useMemo(() => {
    const counts = {};
    appointments.forEach(a => {
      if (!a.slotId) return;
      if (a.status === 'Rejected' || a.status === 'Cancelled') return;
      counts[a.slotId] = (counts[a.slotId] || 0) + 1;
    });
    return counts;
  }, [appointments]);

  const approvedSlots = useMemo(
    () => slots.filter(s => isApprovedLike(s.status)),
    [slots]
  );

  const pendingAppointments = useMemo(
    () => appointments.filter(a => a.status === 'Pending'),
    [appointments]
  );
  const pendingSlots = useMemo(
    () => slots.filter(s => s.status === 'Pending'),
    [slots]
  );
  const pendingTotal = pendingAppointments.length + pendingSlots.length;

  const approvedTotal = useMemo(
    () => appointments.filter(a => isApprovedLike(a.status)).length + approvedSlots.length,
    [appointments, approvedSlots]
  );

  const rejectedTotal = useMemo(
    () => appointments.filter(a => a.status === 'Rejected' || a.status === 'Cancelled').length +
      slots.filter(s => s.status === 'Rejected' || s.status === 'Cancelled').length,
    [appointments, slots]
  );

  const filteredAppointments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return appointments.filter(a => {
      if (statusFilter === 'Approved') {
        if (!isApprovedLike(a.status)) return false;
      } else if (statusFilter !== 'all' && a.status !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${a.name || ''} ${a.email || ''} ${a.project || ''} ${a.type || ''} ${a.date || ''} ${a.time || ''} ${a.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [appointments, statusFilter, searchQuery]);

  const filteredSlots = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return slots.filter(s => {
      const slotStatus = s.status || 'Approved';
      if (statusFilter === 'Approved') {
        if (!isApprovedLike(slotStatus)) return false;
      } else if (statusFilter !== 'all' && slotStatus !== statusFilter) {
        return false;
      }
      if (q) {
        const hay = `${s.date || ''} ${s.timeFrom || ''} ${s.timeTo || ''} ${s.type || ''} ${s.project || ''} ${s.requestedBy || ''} ${s.requestedEmail || ''} ${s.notes || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [slots, statusFilter, searchQuery]);

  function openAddAppointment(prefillSlot = null) {
    setEditingApt(null);
    setSelectedClientKey('');
    setAptForm({
      name: '',
      email: '',
      date: prefillSlot?.date || '',
      time: prefillSlot ? formatSlotWindow(prefillSlot) : '10:00 AM',
      slotId: prefillSlot ? String(prefillSlot.id) : '',
      type: prefillSlot?.type || 'Site Visit',
      project: prefillSlot?.project && prefillSlot.project !== 'General' ? prefillSlot.project : defaultProject,
      notes: '',
      decisionNote: '',
      status: 'Approved',
    });
    setShowAptModal(true);
  }

  function openEditAppointment(a) {
    setEditingApt(a);
    const matchedClient = a.email
      ? registeredClients.find(c => String(c.email || '').toLowerCase() === String(a.email).toLowerCase())
      : null;
    setSelectedClientKey(matchedClient ? (matchedClient.email || String(matchedClient.id)) : '');
    setAptForm({
      name: a.name || '',
      email: a.email || '',
      date: a.date || '',
      time: a.time || '10:00 AM',
      slotId: a.slotId ? String(a.slotId) : '',
      type: a.type || 'Site Visit',
      project: a.project || defaultProject,
      notes: a.notes || '',
      decisionNote: a.decisionNote || '',
      status: a.status === 'Confirmed' ? 'Approved' : (a.status || 'Pending'),
    });
    setShowAptModal(true);
  }

  function openAddSlot() {
    setEditingSlot(null);
    setSlotForm({
      date: '',
      timeFrom: '09:00',
      timeTo: '10:00',
      capacity: 2,
      type: 'Site Visit',
      project: 'General',
      notes: '',
      status: 'Approved',
    });
    setShowSlotModal(true);
  }

  function openEditSlot(s) {
    setEditingSlot(s);
    setSlotForm({
      date: s.date || '',
      timeFrom: s.timeFrom || '09:00',
      timeTo: s.timeTo || '10:00',
      capacity: Number(s.capacity) || 1,
      type: s.type || 'Site Visit',
      project: s.project || 'General',
      notes: s.notes || '',
      status: s.status || 'Approved',
    });
    setShowSlotModal(true);
  }

  function handleSelectClientInModal(key) {
    setSelectedClientKey(key);
    if (!key) return;
    const client = registeredClients.find(c => (c.email || String(c.id)) === key);
    if (client) {
      setAptForm(f => ({
        ...f,
        name: client.name || f.name,
        email: client.email || f.email,
      }));
    }
  }

  function handleSelectSlotInAptModal(slotIdValue) {
    if (!slotIdValue) {
      setAptForm(f => ({ ...f, slotId: '' }));
      return;
    }
    const found = slots.find(s => String(s.id) === String(slotIdValue));
    if (found) {
      setAptForm(f => ({
        ...f,
        slotId: String(found.id),
        date: found.date || f.date,
        time: formatSlotWindow(found),
        type: found.type || f.type,
        project: found.project && found.project !== 'General' ? found.project : f.project,
      }));
    }
  }

  async function handleAptSubmit(e) {
    e.preventDefault();
    if (!aptForm.name.trim() || !aptForm.date || !aptForm.time.trim()) {
      showToast('Client name, date, and time are required', 'error');
      return;
    }
    const payload = {
      name: aptForm.name.trim(),
      email: aptForm.email.trim(),
      date: aptForm.date,
      time: aptForm.time.trim(),
      slotId: aptForm.slotId ? Number(aptForm.slotId) : null,
      type: aptForm.type,
      project: aptForm.project || defaultProject,
      notes: aptForm.notes.trim(),
      decisionNote: aptForm.decisionNote.trim(),
      status: aptForm.status || 'Pending',
    };

    if (editingApt) {
      await updateAppointment(editingApt.id, payload);
      showToast(`Appointment for ${payload.name} updated`, 'success');
    } else {
      await addAppointment(payload);
      showToast(`Appointment scheduled for ${payload.name}`, 'success');
    }
    setShowAptModal(false);
    setEditingApt(null);
  }

  async function handleSlotSubmit(e) {
    e.preventDefault();
    if (!slotForm.date || !slotForm.timeFrom || !slotForm.timeTo) {
      showToast('Slot date, start time, and end time are required', 'error');
      return;
    }
    if (slotForm.timeTo <= slotForm.timeFrom) {
      showToast('End time must be after start time', 'error');
      return;
    }
    const payload = {
      date: slotForm.date,
      timeFrom: slotForm.timeFrom,
      timeTo: slotForm.timeTo,
      capacity: Math.max(1, Number(slotForm.capacity) || 1),
      type: slotForm.type,
      project: slotForm.project || 'General',
      notes: slotForm.notes.trim(),
      status: slotForm.status || 'Approved',
    };

    if (editingSlot) {
      await updateSlot(editingSlot.id, payload);
      showToast('Slot updated successfully', 'success');
    } else {
      await addSlot(payload);
      showToast('New slot added cleanly', 'success');
    }
    setShowSlotModal(false);
    setEditingSlot(null);
  }

  async function handleAcceptAppointment(a) {
    await updateAppointmentStatus(a.id, 'Approved', a.decisionNote || 'Approved by Admin');
    showToast(`Approved appointment for ${a.name} (${a.date} • ${a.time})`, 'success');
  }

  async function handleAcceptSlot(s) {
    await updateSlot(s.id, { status: 'Approved' });
    showToast(`Approved slot ${s.date} (${formatSlotWindow(s)})`, 'success');
  }

  async function handleConfirmReject(e) {
    e.preventDefault();
    if (!rejectModal) return;
    const reason = rejectReason.trim();
    if (rejectModal.kind === 'appointment') {
      await updateAppointmentStatus(rejectModal.item.id, 'Rejected', reason || 'Rejected by Admin');
      showToast(`Rejected appointment for ${rejectModal.item.name}`, 'warning');
    } else {
      await updateSlot(rejectModal.item.id, {
        status: 'Rejected',
        ...(reason ? { notes: reason } : {}),
      });
      showToast(`Rejected slot request for ${rejectModal.item.date}`, 'warning');
    }
    setRejectModal(null);
    setRejectReason('');
  }

  async function handleConfirmDelete() {
    if (!deleteConfirm) return;
    if (deleteConfirm.kind === 'appointment') {
      await deleteAppointment(deleteConfirm.item.id);
      showToast(`Deleted appointment for ${deleteConfirm.item.name}`, 'warning');
    } else {
      await deleteSlot(deleteConfirm.item.id);
      showToast(`Deleted slot (${deleteConfirm.item.date} ${formatSlotWindow(deleteConfirm.item)})`, 'warning');
    }
    setDeleteConfirm(null);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMark name="Appointments & Slots" icon={Calendar} variant="peach" size={30} radius={9} />
            <span>Appointments &amp; Slots</span>
          </div>
          <div className="page-subtitle">
            Unified client booking &amp; slot scheduling, approval workflow, and full schedule management
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={openAddSlot}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={15} /> Add Slot
          </button>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openAddAppointment()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Plus size={15} /> Add Appointment
          </button>
        </div>
      </div>

      {/* Unified KPI Cards */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 16 }}>
        <button
          type="button"
          className="stat-card yellow"
          onClick={() => setActiveTab('approvals')}
          style={{ textAlign: 'left', cursor: 'pointer', border: activeTab === 'approvals' ? '1px solid rgba(251,191,36,0.6)' : undefined }}
        >
          <div className="stat-label">Pending Approval</div>
          <div className="stat-value">{pendingTotal}</div>
          <div className="stat-meta">{pendingAppointments.length} apts &middot; {pendingSlots.length} slot requests</div>
        </button>

        <button
          type="button"
          className="stat-card green"
          onClick={() => { setActiveTab('appointments'); setStatusFilter('Approved'); }}
          style={{ textAlign: 'left', cursor: 'pointer' }}
        >
          <div className="stat-label">Approved / Confirmed</div>
          <div className="stat-value">{approvedTotal}</div>
          <div className="stat-meta">Active scheduled &amp; open windows</div>
        </button>

        <button
          type="button"
          className="stat-card"
          onClick={() => { setActiveTab('slots'); setStatusFilter('Approved'); }}
          style={{ textAlign: 'left', cursor: 'pointer' }}
        >
          <div className="stat-label">Open Slots</div>
          <div className="stat-value">{approvedSlots.length}</div>
          <div className="stat-meta">{slots.length} total slots defined</div>
        </button>

        <button
          type="button"
          className="stat-card red"
          onClick={() => { setActiveTab('appointments'); setStatusFilter('Rejected'); }}
          style={{ textAlign: 'left', cursor: 'pointer' }}
        >
          <div className="stat-label">Rejected / Cancelled</div>
          <div className="stat-value">{rejectedTotal}</div>
          <div className="stat-meta">Across appointments &amp; slots</div>
        </button>
      </div>

      {/* Unified Section Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 }}>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'approvals' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('approvals')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Clock size={14} /> Pending Approval Queue
          <span className={`badge ${pendingTotal > 0 ? 'badge-yellow' : 'badge-grey'}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
            {pendingTotal}
          </span>
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'appointments' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('appointments')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Calendar size={14} /> Appointments
          <span className="badge badge-blue" style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
            {appointments.length}
          </span>
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'slots' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('slots')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Users size={14} /> Time Slots
          <span className="badge badge-blue" style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
            {slots.length}
          </span>
        </button>
      </div>

      {/* Filters Bar (for Appointments & Slots tabs) */}
      {activeTab !== 'approvals' && (
        <div className="card" style={{ padding: '12px 14px', marginBottom: 16 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(activeTab === 'appointments'
                ? ['all', ...APPOINTMENT_STATUSES]
                : ['all', ...SLOT_STATUSES]
              ).map(s => (
                <button
                  key={s}
                  type="button"
                  className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStatusFilter(s)}
                >
                  {s === 'all' ? 'All' : s}
                </button>
              ))}
            </div>

            <div style={{ position: 'relative', minWidth: 230 }}>
              <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-on-dark-muted)' }} />
              <input
                className="form-control"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder={`Search ${activeTab === 'slots' ? 'slots, dates, types...' : 'client, project, date...'}`}
                style={{ paddingLeft: 32, paddingTop: 6, paddingBottom: 6, fontSize: '0.82rem' }}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: PENDING APPROVAL QUEUE */}
      {activeTab === 'approvals' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div className="card-title" style={{ margin: 0 }}>
                Pending Client Appointment Requests ({pendingAppointments.length})
              </div>
            </div>
            {pendingAppointments.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>
                No pending client appointment bookings right now.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Client</th>
                      <th>Date</th>
                      <th>Time Slot</th>
                      <th>Type</th>
                      <th>Project</th>
                      <th>Notes</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingAppointments.map(a => (
                      <tr key={a.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{a.name}</div>
                          {a.email && <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>{a.email}</div>}
                        </td>
                        <td>{a.date}</td>
                        <td><span className="badge badge-blue">{a.time}</span></td>
                        <td>{a.type}</td>
                        <td>{a.project}</td>
                        <td style={{ maxWidth: 220, fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>{a.notes || '-'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAcceptAppointment(a)}>
                              <Check size={13} /> Accept
                            </button>
                            <button type="button" className="btn btn-sm btn-secondary" style={{ color: '#fca5a5', borderColor: 'rgba(239,68,68,0.4)' }} onClick={() => { setRejectModal({ kind: 'appointment', item: a }); setRejectReason(''); }}>
                              <XCircle size={13} /> Reject
                            </button>
                            <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditAppointment(a)}>
                              <Pencil size={13} /> Edit
                            </button>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => setDeleteConfirm({ kind: 'appointment', item: a })}>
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
          </div>

          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
              <div className="card-title" style={{ margin: 0 }}>
                Pending Client Slot Requests ({pendingSlots.length})
              </div>
            </div>
            {pendingSlots.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>
                No pending client slot requests right now.
              </div>
            ) : (
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Requested By</th>
                      <th>Date</th>
                      <th>Time Window</th>
                      <th>Type</th>
                      <th>Project</th>
                      <th>Seats</th>
                      <th>Notes</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pendingSlots.map(s => (
                      <tr key={s.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{s.requestedBy || 'Client Request'}</div>
                          {s.requestedEmail && <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>{s.requestedEmail}</div>}
                        </td>
                        <td>{s.date}</td>
                        <td><span className="badge badge-blue">{formatSlotWindow(s)}</span></td>
                        <td>{s.type}</td>
                        <td>{s.project || 'General'}</td>
                        <td style={{ fontFamily: 'var(--font-mono)' }}>{s.capacity}</td>
                        <td style={{ maxWidth: 200, fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>{s.notes || '-'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAcceptSlot(s)}>
                              <Check size={13} /> Accept
                            </button>
                            <button type="button" className="btn btn-sm btn-secondary" style={{ color: '#fca5a5', borderColor: 'rgba(239,68,68,0.4)' }} onClick={() => { setRejectModal({ kind: 'slot', item: s }); setRejectReason(''); }}>
                              <XCircle size={13} /> Reject
                            </button>
                            <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditSlot(s)}>
                              <Pencil size={13} /> Edit
                            </button>
                            <button type="button" className="btn btn-sm btn-danger" onClick={() => setDeleteConfirm({ kind: 'slot', item: s })}>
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
          </div>
        </div>
      )}

      {/* TAB 2: ALL APPOINTMENTS */}
      {activeTab === 'appointments' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Date</th>
                <th>Time Slot</th>
                <th>Type</th>
                <th>Project</th>
                <th>Notes</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredAppointments.map(a => (
                <tr key={a.id}>
                  <td>
                    <div style={{ fontWeight: 700 }}>{a.name}</div>
                    {a.email && <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>{a.email}</div>}
                  </td>
                  <td>{a.date}</td>
                  <td>
                    <span className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <Clock size={12} /> {a.time || '10:00 AM'}
                    </span>
                  </td>
                  <td>{a.type}</td>
                  <td>{a.project}</td>
                  <td style={{ maxWidth: 220, color: 'var(--text-on-dark-muted)', fontSize: '0.78rem' }}>
                    <div>{a.notes || '-'}</div>
                    {a.decisionNote && (
                      <div style={{ marginTop: 3, color: '#fbbf24', fontSize: '0.72rem' }}>
                        Note: {a.decisionNote}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`badge ${getStatusBadgeClass(a.status)}`}>
                      {a.status === 'Confirmed' ? 'Approved' : a.status}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {a.status !== 'Approved' && a.status !== 'Confirmed' && a.status !== 'Completed' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-primary"
                          onClick={() => handleAcceptAppointment(a)}
                        >
                          <Check size={13} /> Accept
                        </button>
                      )}
                      {a.status !== 'Rejected' && a.status !== 'Completed' && (
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          style={{ color: '#fca5a5', borderColor: 'rgba(239,68,68,0.4)' }}
                          onClick={() => { setRejectModal({ kind: 'appointment', item: a }); setRejectReason(''); }}
                        >
                          <XCircle size={13} /> Reject
                        </button>
                      )}
                      {isApprovedLike(a.status) && (
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          onClick={() => {
                            updateAppointmentStatus(a.id, 'Completed');
                            showToast('Marked appointment as completed', 'success');
                          }}
                        >
                          <CheckCircle2 size={13} /> Done
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => openEditAppointment(a)}
                      >
                        <Pencil size={13} /> Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => setDeleteConfirm({ kind: 'appointment', item: a })}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredAppointments.length === 0 && (
                <tr>
                  <td colSpan={8}>
                    <div className="empty-state">
                      <div className="empty-state-text">No appointments match your filter.</div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 3: MANAGE SLOTS */}
      {activeTab === 'slots' && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Window</th>
                <th>Type</th>
                <th>Project Scope</th>
                <th>Booked / Capacity</th>
                <th>Requested By / Notes</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredSlots.map(s => {
                const booked = slotBookingCounts[s.id] || 0;
                const cap = Math.max(1, Number(s.capacity) || 1);
                const status = s.status || 'Approved';
                return (
                  <tr key={s.id}>
                    <td style={{ fontWeight: 700 }}>{s.date}</td>
                    <td>
                      <span className="badge badge-blue">{formatSlotWindow(s)}</span>
                    </td>
                    <td>{s.type}</td>
                    <td>{s.project || 'General'}</td>
                    <td style={{ fontFamily: 'var(--font-mono)' }}>
                      {booked} / {cap}
                    </td>
                    <td style={{ maxWidth: 220, fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>
                      {s.requestedBy && (
                        <div style={{ color: 'var(--text-on-dark)', fontWeight: 600 }}>
                          {s.requestedBy}{s.requestedEmail ? ` (${s.requestedEmail})` : ''}
                        </div>
                      )}
                      <div>{s.notes || '-'}</div>
                    </td>
                    <td>
                      <span className={`badge ${getStatusBadgeClass(status)}`}>{status}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {status !== 'Approved' && (
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => handleAcceptSlot(s)}>
                            <Check size={13} /> Accept
                          </button>
                        )}
                        {status !== 'Rejected' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            style={{ color: '#fca5a5', borderColor: 'rgba(239,68,68,0.4)' }}
                            onClick={() => { setRejectModal({ kind: 'slot', item: s }); setRejectReason(''); }}
                          >
                            <XCircle size={13} /> Reject
                          </button>
                        )}
                        {status === 'Approved' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => openAddAppointment(s)}
                          >
                            <Plus size={13} /> Book
                          </button>
                        )}
                        <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditSlot(s)}>
                          <Pencil size={13} /> Edit
                        </button>
                        <button type="button" className="btn btn-sm btn-danger" onClick={() => setDeleteConfirm({ kind: 'slot', item: s })}>
                          <Trash2 size={13} /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filteredSlots.length === 0 && (
                <tr>
                  <td colSpan={8}>
                    <div className="empty-state">
                      <div className="empty-state-text">No time slots match your filter.</div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Appointment Modal */}
      {showAptModal && (
        <div className="modal-overlay" onClick={() => setShowAptModal(false)}>
          <div className="modal-box" style={{ maxWidth: 600 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                {editingApt ? 'Edit Appointment' : 'Add Appointment'}
              </div>
              <button type="button" className="btn-icon" onClick={() => setShowAptModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleAptSubmit}>
              <div className="modal-body">
                {registeredClients.length > 0 && (
                  <div style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'rgba(37,116,169,0.12)',
                    border: '1px solid rgba(93,173,226,0.28)',
                    marginBottom: 12,
                  }}>
                    <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                      <UserCheck size={14} style={{ color: '#5dade2' }} /> Quick-Pick Registered Client
                    </label>
                    <select
                      className="form-control"
                      value={selectedClientKey}
                      onChange={e => handleSelectClientInModal(e.target.value)}
                    >
                      <option value="">-- Optional: Select Registered Client to Auto-Fill --</option>
                      {registeredClients.map(c => {
                        const key = c.email || String(c.id);
                        return (
                          <option key={key} value={key}>{c.name} — {c.email}</option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Client Name *</label>
                    <input
                      className="form-control"
                      value={aptForm.name}
                      onChange={e => setAptForm(f => ({ ...f, name: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Client Email</label>
                    <input
                      className="form-control"
                      type="email"
                      value={aptForm.email}
                      onChange={e => setAptForm(f => ({ ...f, email: e.target.value }))}
                      placeholder="client@gmail.com"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Appointment Type</label>
                    <select
                      className="form-control"
                      value={aptForm.type}
                      onChange={e => setAptForm(f => ({ ...f, type: e.target.value }))}
                    >
                      {APPOINTMENT_TYPES.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Project *</label>
                    <select
                      className="form-control"
                      value={aptForm.project}
                      onChange={e => setAptForm(f => ({ ...f, project: e.target.value }))}
                    >
                      {(projects || []).map(p => (
                        <option key={p.id || p.name} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                {approvedSlots.length > 0 && (
                  <div className="form-group">
                    <label className="form-label">Link to Approved Open Slot (Optional)</label>
                    <select
                      className="form-control"
                      value={aptForm.slotId}
                      onChange={e => handleSelectSlotInAptModal(e.target.value)}
                    >
                      <option value="">-- Custom Date & Time --</option>
                      {approvedSlots.map(s => (
                        <option key={s.id} value={s.id}>
                          {s.date} | {formatSlotWindow(s)} | {s.type} ({s.project || 'General'})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Date *</label>
                    <InfraDatePicker
                      value={aptForm.date}
                      onChange={(iso) => setAptForm(f => ({ ...f, date: iso }))}
                      ariaLabel="Appointment Date"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time Slot *</label>
                    <input
                      className="form-control"
                      value={aptForm.time}
                      onChange={e => setAptForm(f => ({ ...f, time: e.target.value }))}
                      placeholder="10:00 AM"
                      required
                    />
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Approval Status</label>
                    <select
                      className="form-control"
                      value={aptForm.status}
                      onChange={e => setAptForm(f => ({ ...f, status: e.target.value }))}
                    >
                      {APPOINTMENT_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Admin Decision Note</label>
                    <input
                      className="form-control"
                      value={aptForm.decisionNote}
                      onChange={e => setAptForm(f => ({ ...f, decisionNote: e.target.value }))}
                      placeholder="Optional approval / rejection note"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Client Notes</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={aptForm.notes}
                    onChange={e => setAptForm(f => ({ ...f, notes: e.target.value }))}
                    placeholder="Visit agenda or instructions..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAptModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingApt ? 'Save Changes' : 'Add Appointment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add / Edit Slot Modal */}
      {showSlotModal && (
        <div className="modal-overlay" onClick={() => setShowSlotModal(false)}>
          <div className="modal-box" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                {editingSlot ? 'Edit Time Slot' : 'Add Time Slot'}
              </div>
              <button type="button" className="btn-icon" onClick={() => setShowSlotModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSlotSubmit}>
              <div className="modal-body">
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Date *</label>
                    <InfraDatePicker
                      value={slotForm.date}
                      onChange={(iso) => setSlotForm(f => ({ ...f, date: iso }))}
                      ariaLabel="Slot Date"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Slot Type *</label>
                    <select
                      className="form-control"
                      value={slotForm.type}
                      onChange={e => setSlotForm(f => ({ ...f, type: e.target.value }))}
                    >
                      {SLOT_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time From *</label>
                    <input
                      className="form-control"
                      type="time"
                      value={slotForm.timeFrom}
                      onChange={e => setSlotForm(f => ({ ...f, timeFrom: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time To *</label>
                    <input
                      className="form-control"
                      type="time"
                      value={slotForm.timeTo}
                      onChange={e => setSlotForm(f => ({ ...f, timeTo: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Visitor Capacity *</label>
                    <input
                      className="form-control"
                      type="number"
                      min={1}
                      max={50}
                      value={slotForm.capacity}
                      onChange={e => setSlotForm(f => ({ ...f, capacity: e.target.value }))}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Project Scope</label>
                    <select
                      className="form-control"
                      value={slotForm.project}
                      onChange={e => setSlotForm(f => ({ ...f, project: e.target.value }))}
                    >
                      <option value="General">All Projects / General</option>
                      {(projects || []).map(p => (
                        <option key={p.id || p.name} value={p.name}>{p.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Approval Status</label>
                  <select
                    className="form-control"
                    value={slotForm.status}
                    onChange={e => setSlotForm(f => ({ ...f, status: e.target.value }))}
                  >
                    {SLOT_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Notes (optional)</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={slotForm.notes}
                    onChange={e => setSlotForm(f => ({ ...f, notes: e.target.value }))}
                    placeholder="Site engineer escort, PPE instructions, etc..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowSlotModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingSlot ? 'Save Slot' : 'Add Slot'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reject Reason Modal */}
      {rejectModal && (
        <div className="modal-overlay" onClick={() => setRejectModal(null)}>
          <div className="modal-box" style={{ maxWidth: 440 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ color: '#fca5a5' }}>
                Reject {rejectModal.kind === 'appointment' ? 'Appointment' : 'Time Slot'}
              </div>
              <button type="button" className="btn-icon" onClick={() => setRejectModal(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleConfirmReject}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-on-dark)' }}>
                  {rejectModal.kind === 'appointment'
                    ? `Rejecting appointment for ${rejectModal.item.name} on ${rejectModal.item.date} (${rejectModal.item.time}).`
                    : `Rejecting slot on ${rejectModal.item.date} (${formatSlotWindow(rejectModal.item)}).`}
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Rejection Reason (Optional, shown to Client)</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                    placeholder="e.g., Site safety inspection ongoing; please pick afternoon slot..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setRejectModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-danger">
                  <XCircle size={14} /> Confirm Rejection
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm Modal */}
      {deleteConfirm && (
        <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
          <div className="modal-box" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ color: '#fca5a5' }}>
                Delete {deleteConfirm.kind === 'appointment' ? 'Appointment' : 'Time Slot'}
              </div>
              <button type="button" className="btn-icon" onClick={() => setDeleteConfirm(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body" style={{ fontSize: '0.86rem', lineHeight: 1.5 }}>
              {deleteConfirm.kind === 'appointment'
                ? `Are you sure you want to permanently remove the appointment for ${deleteConfirm.item.name} on ${deleteConfirm.item.date}?`
                : `Are you sure you want to permanently delete the time slot on ${deleteConfirm.item.date} (${formatSlotWindow(deleteConfirm.item)})?`}
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteConfirm(null)}>Cancel</button>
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
