import { useState } from 'react';
import { Mail, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import ValidationHint from '../../components/common/ValidationHint';
import {
  isAlphabeticalName,
  isGmailAddress,
  isValidIndianPhone,
  ALPHA_NAME_ERROR,
  GMAIL_ONLY_ERROR,
  PHONE_FORMAT_ERROR,
  ALPHA_NAME_PATTERN,
  GMAIL_PATTERN,
  INDIAN_PHONE_PATTERN,
  getAlphaNameHint,
  getGmailHint,
  getIndianPhoneHint,
  normalizeIndianPhoneInput,
} from '../../utils/sanitize';

export default function ManageEnquiries() {
  const { enquiries, projectTypes, addEnquiry, updateEnquiry } = useApp();
  const { showToast } = useAuth();
  const activeTypes = projectTypes.filter(t => t.isActive !== false).map(t => t.name);
  const typeOptions = activeTypes.length > 0 ? activeTypes : ['Residential', 'Commercial', 'Industrial', 'Infrastructure'];
  const [selected, setSelected] = useState(null);
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', type: typeOptions[0], msg: '' });

  const filtered = filter === 'all' ? enquiries : enquiries.filter(e => e.status === filter);
  const statusColors = { New: 'badge-blue', Contacted: 'badge-green', Closed: 'badge-grey' };

  function changeStatus(id, status) {
    updateEnquiry(id, { status });
    showToast(`Enquiry marked as ${status}`, 'success');
  }

  function handleAdd(e) {
    e.preventDefault();
    if (!form.name || !form.msg) { showToast('Name and message are required', 'error'); return; }
    if (!isAlphabeticalName(form.name)) { showToast(ALPHA_NAME_ERROR, 'error'); return; }
    if (form.email && !isGmailAddress(form.email)) { showToast(GMAIL_ONLY_ERROR, 'error'); return; }
    if (form.phone && !isValidIndianPhone(form.phone)) { showToast(PHONE_FORMAT_ERROR, 'error'); return; }
    addEnquiry(form);
    showToast('Enquiry added!', 'success');
    setShowModal(false);
    setForm({ name: '', email: '', phone: '', type: typeOptions[0], msg: '' });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Manage Enquiries" icon={Mail} variant="blue" size={32} />
            <span>Manage Enquiries</span>
          </div>
          <div className="page-subtitle">{enquiries.length} enquiries | {enquiries.filter(e => e.status === 'New').length} new</div>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>Add Enquiry</button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
        {['all', 'New', 'Contacted', 'Closed'].map(s => (
          <button key={s} className={`btn btn-sm ${filter === s ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(s)}>
            {s === 'all' ? 'All' : s}
          </button>
        ))}
      </div>

      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap' }}>
        <div style={{ flex: 2, minWidth: 300 }}>
          {filtered.map(e => (
            <div key={e.id} onClick={() => setSelected(e)}
              style={{ padding: '14px 16px', background: selected?.id === e.id ? 'rgba(37,116,169,0.18)' : 'rgba(255,255,255,0.03)', border: `1px solid ${selected?.id === e.id ? 'rgba(93,173,226,0.45)' : 'rgba(255,255,255,0.08)'}`, borderRadius: 10, marginBottom: 10, cursor: 'pointer', transition: 'all 0.15s' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{e.name}</div>
                <span className={`badge ${statusColors[e.status] || 'badge-grey'}`}>{e.status}</span>
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>{e.type} | {e.date}</div>
              <div style={{ fontSize: '0.82rem', color: 'var(--col-mortar)', marginTop: 5 }}>{e.msg.slice(0, 80)}...</div>
            </div>
          ))}
        </div>

        {selected && (
          <div style={{ flex: 1, minWidth: 260 }}>
            <div className="card">
              <div style={{ fontWeight: 800, fontSize: '1rem', marginBottom: 14 }}>Enquiry Details</div>
              {[['Name', selected.name], ['Email', selected.email], ['Phone', selected.phone], ['Type', selected.type], ['Date', selected.date]].map(([k, v]) => (
                <div key={k} style={{ display: 'flex', gap: 10, marginBottom: 8, fontSize: '0.84rem' }}>
                  <span style={{ color: 'var(--text-on-dark-muted)', width: 60 }}>{k}</span>
                  <span style={{ fontWeight: 600 }}>{v}</span>
                </div>
              ))}
              <div style={{ marginTop: 10, padding: 12, background: 'rgba(255,255,255,0.04)', borderRadius: 7, fontSize: '0.84rem', lineHeight: 1.6, color: 'var(--text-on-dark-muted)' }}>
                {selected.msg}
              </div>
              <div style={{ marginTop: 14, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button className="btn btn-sm btn-primary" onClick={() => changeStatus(selected.id, 'Contacted')}>Mark Contacted</button>
                <button className="btn btn-sm btn-secondary" onClick={() => changeStatus(selected.id, 'Closed')}>Close</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Enquiry</div>
              <button className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="modal-body">
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Client Name *</label>
                    <input
                      className="form-control"
                      value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      pattern={ALPHA_NAME_PATTERN}
                      title={ALPHA_NAME_ERROR}
                      required
                    />
                    <ValidationHint message={getAlphaNameHint(form.name)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Project Type</label>
                    <select className="form-control" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                      {typeOptions.map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Email (@gmail.com)</label>
                    <input
                      className="form-control"
                      type="email"
                      value={form.email}
                      onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                      pattern={GMAIL_PATTERN}
                      title={GMAIL_ONLY_ERROR}
                      placeholder="client@gmail.com"
                    />
                    <ValidationHint message={getGmailHint(form.email)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Phone (10 digits, 6–9)</label>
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
                    />
                    <ValidationHint message={getIndianPhoneHint(form.phone)} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Requirement / Message *</label>
                  <textarea className="form-control" value={form.msg} onChange={e => setForm(f => ({ ...f, msg: e.target.value }))} required />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Enquiry</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
