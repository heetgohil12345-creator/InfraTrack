import { useState } from 'react';
import { ShieldCheck, Check, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';

export default function AdminSafetyChecklist() {
  const { checklist, toggleCheck, addChecklistItem } = useApp();
  const { showToast } = useAuth();
  const [category, setCategory] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ item: '', category: 'PPE', description: '' });

  const categories = ['all', ...new Set(checklist.map(c => c.category))];
  const filtered = category === 'all' ? checklist : checklist.filter(c => c.category === category);
  const doneCount = checklist.filter(c => c.checked).length;
  const pct = checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0;

  function handleToggle(id) {
    toggleCheck(id);
    showToast('Checklist updated', 'success');
  }

  function submitAudit() {
    if (pct < 100) {
      showToast(`${checklist.length - doneCount} items not checked — complete all before submitting`, 'error');
      return;
    }
    showToast('Safety audit submitted successfully!', 'success');
  }

  function handleAdd(e) {
    e.preventDefault();
    if (!form.item) { showToast('Rule name is required', 'error'); return; }
    addChecklistItem(form);
    showToast('Safety rule added!', 'success');
    setShowModal(false);
    setForm({ item: '', category: 'PPE', description: '' });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Safety Checklist" icon={ShieldCheck} variant="green" size={32} />
            <span>Safety Checklist</span>
          </div>
          <div className="page-subtitle">Daily site safety audit — {doneCount}/{checklist.length} items checked</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-secondary" onClick={() => setShowModal(true)}>Add Rule</button>
          <button className="btn btn-primary" onClick={submitAudit}>Submit Audit</button>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
          <span style={{ fontWeight: 600 }}>Audit Progress</span>
          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: pct === 100 ? 'var(--col-green-light)' : pct > 60 ? 'var(--col-blue-light)' : '#e88' }}>{pct}%</span>
        </div>
        <div className="progress-bar" style={{ height: 12 }}>
          <div className={`progress-fill ${pct === 100 ? 'green' : 'yellow'}`} style={{ width: `${pct}%` }} />
        </div>
        {pct === 100 && <div style={{ color: 'var(--col-green-light)', fontSize: '0.82rem', marginTop: 8 }}>All safety items checked! Ready to submit.</div>}
      </div>

      <div style={{ display: 'flex', gap: 6, marginBottom: 18, flexWrap: 'wrap' }}>
        {categories.map(c => (
          <button key={c} className={`btn btn-sm ${category === c ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setCategory(c)}>
            {c === 'all' ? 'All' : c}
          </button>
        ))}
      </div>

      <div>
        {filtered.map(item => (
          <div key={item.id} className={`checklist-item ${item.checked ? 'checked' : ''}`} onClick={() => handleToggle(item.id)}>
            <div className="checklist-check">{item.checked && <Check size={13} color="#fff" strokeWidth={3} />}</div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.86rem', fontWeight: 500, color: item.checked ? 'var(--text-on-dark-muted)' : 'var(--text-on-dark)', textDecoration: item.checked ? 'line-through' : 'none' }}>
                {item.item}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                <span className="badge badge-grey" style={{ fontSize: '0.68rem' }}>{item.category}</span>
                {item.critical && <span className="badge badge-red" style={{ fontSize: '0.68rem' }}>Critical</span>}
              </div>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Safety Rule</div>
              <button className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Safety Rule / Item *</label>
                  <input className="form-control" value={form.item} onChange={e => setForm(f => ({ ...f, item: e.target.value }))} placeholder="e.g. Safety harness worn above 2m" required />
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <select className="form-control" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                    {['PPE', 'Fire', 'Scaffolding', 'Electrical', 'Housekeeping', 'Equipment'].map(c => <option key={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Guidance / Description</label>
                  <input className="form-control" value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Add Rule</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
