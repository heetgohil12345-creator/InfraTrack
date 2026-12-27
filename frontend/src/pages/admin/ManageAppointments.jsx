import { useState } from 'react';
import { Calendar, Clock, CheckCircle2, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';

export default function ManageAppointments() {
  const { appointments, addAppointment, updateAppointmentStatus, projects } = useApp();
  const { showToast } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [form, setForm] = useState({ name: '', date: '', time: '10:00 AM', type: 'Site Visit', project: projects[0]?.name || 'Skyline Tower Phase-1', notes: '' });

  const filtered = statusFilter === 'all' ? appointments : appointments.filter(a => a.status === statusFilter);

  function handleSubmit(e) {
    e.preventDefault();
    addAppointment(form);
    showToast('Appointment added!', 'success');
    setShowModal(false);
    setForm({ name: '', date: '', time: '10:00 AM', type: 'Site Visit', project: projects[0]?.name || 'Skyline Tower Phase-1', notes: '' });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMark name="Manage Appointments" icon={Calendar} variant="peach" size={30} radius={9} />
            <span>Client Appointments</span>
          </div>
          <div className="page-subtitle">Schedule, confirm, and track client site visit timings</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Appointment</button>
      </div>

      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {['all', 'Pending', 'Confirmed', 'Completed'].map(s => (
          <button
            key={s}
            type="button"
            className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setStatusFilter(s)}
          >
            {s === 'all' ? `All (${appointments.length})` : `${s} (${appointments.filter(a => a.status === s).length})`}
          </button>
        ))}
      </div>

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
            {filtered.map(a => (
              <tr key={a.id}>
                <td style={{ fontWeight: 700 }}>{a.name}</td>
                <td>{a.date}</td>
                <td>
                  <span className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Clock size={12} /> {a.time || '10:00 AM'}
                  </span>
                </td>
                <td>{a.type}</td>
                <td>{a.project}</td>
                <td style={{ maxWidth: 200, color: 'var(--text-on-dark-muted)', fontSize: '0.78rem' }}>{a.notes || '-'}</td>
                <td>
                  <span className={`badge ${a.status === 'Confirmed' ? 'badge-green' : a.status === 'Completed' ? 'badge-blue' : 'badge-yellow'}`}>
                    {a.status}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {a.status === 'Pending' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-primary"
                        onClick={() => {
                          updateAppointmentStatus(a.id, 'Confirmed');
                          showToast(`Confirmed appointment for ${a.name} at ${a.time}`, 'success');
                        }}
                      >
                        Confirm
                      </button>
                    )}
                    {a.status === 'Confirmed' && (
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
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">New Appointment</div>
              <button className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Client Name</label>
                    <input className="form-control" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Appointment Type</label>
                    <select className="form-control" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                      {['Site Visit', 'Consultation', 'Project Review', 'Contract Signing'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date</label>
                    <InfraDatePicker value={form.date} onChange={(iso) => setForm(f => ({ ...f, date: iso }))} ariaLabel="Appointment Date" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Time</label>
                    <input className="form-control" value={form.time} onChange={e => setForm(f => ({ ...f, time: e.target.value }))} placeholder="10:00 AM" required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Project (optional)</label>
                  <input className="form-control" value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))} />
                </div>
                <div className="form-group">
                  <label className="form-label">Notes (optional)</label>
                  <textarea className="form-control" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Schedule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
