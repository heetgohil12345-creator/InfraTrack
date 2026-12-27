import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import InfraDatePicker from '../../components/common/InfraDatePicker';

// ======== SAFETY DASHBOARD ========
export function SafetyDashboard() {
  const { checklist } = useApp();
  const { user } = useAuth();
  const doneCount = checklist.filter(c =>c.checked).length;
  const criticalUnchecked = checklist.filter(c =>c.critical && !c.checked).length;

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Safety Manager Dashboard</div>          <div className="page-subtitle">Site safety oversight for {user?.name}</div>        </div>      </div>
      <div className="card-grid card-grid-4"style={{ marginBottom: 24 }}>        <div className="stat-card"><div className="stat-label">Checklist Items</div><div className="stat-value">{checklist.length}</div></div>        <div className="stat-card green"><div className="stat-label">Checked</div><div className="stat-value">{doneCount}</div></div>        <div className="stat-card red"><div className="stat-label">Critical Pending</div><div className="stat-value">{criticalUnchecked}</div></div>        <div className="stat-card yellow"><div className="stat-label">Safety Score</div><div className="stat-value">{Math.round((doneCount / checklist.length) * 100)}%</div></div>      </div>
      <div className="card-grid card-grid-2">        <div className="card">          <div className="card-title"style={{ marginBottom: 14 }}>Quick Safety Status</div>          {[
            { label: 'PPE Compliance', score: 92 },
            { label: 'Fire Safety', score: 88 },
            { label: 'Electrical Safety', score: 95 },
            { label: 'Housekeeping', score: 78 },
          ].map(s =>(
            <div key={s.label} style={{ marginBottom: 12 }}>              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 5 }}>                <span>{s.label}</span>                <span style={{ fontWeight: 700, color: s.score >= 90 ? 'var(--col-green-light)' : s.score >= 80 ? 'var(--col-safety)' : '#e88' }}>{s.score}%</span>              </div>              <div className="progress-bar">                <div className={`progress-fill ${s.score >= 90 ? 'green' : s.score >= 80 ? 'yellow' : ''}`} style={{ width: `${s.score}%` }} />              </div>            </div>          ))}
        </div>
        <div className="card">          <div className="card-title"style={{ marginBottom: 14 }}>Recent Safety Alerts</div>          {[
            { type: 'Critical', msg: '2 workers without hard hats — Block B', time: '10:30 AM' },
            { type: 'Warning', msg: 'Scaffolding guardrail loose — Floor 4', time: '9:15 AM' },
            { type: 'Info', msg: 'Fire drill scheduled for 3:00 PM today', time: '8:00 AM' },
          ].map((alert, i) =>(
            <div key={i} style={{ padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 7, marginBottom: 8, borderLeft: `3px solid ${alert.type === 'Critical' ? 'var(--col-red)' : alert.type === 'Warning' ? 'var(--col-safety)' : 'var(--col-blue)'}` }}>              <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{alert.msg}</div>              <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)', marginTop: 3 }}>{alert.time}</div>            </div>          ))}
        </div>      </div>    </div>  );
}

// ======== FIRE SAFETY ========
export function FireSafety() {
  const { showToast } = useAuth();
  const [extinguishers, setExtinguishers] = useState([
    { id: 1, location: 'Block A - Ground Floor', type: 'CO2', lastInspected: '2024-11-15', nextDue: '2024-12-15', status: 'OK' },
    { id: 2, location: 'Block B - First Floor', type: 'DCP', lastInspected: '2024-11-10', nextDue: '2024-12-10', status: 'Due' },
    { id: 3, location: 'Canteen Area', type: 'Water', lastInspected: '2024-11-20', nextDue: '2024-12-20', status: 'OK' },
    { id: 4, location: 'Storage Area', type: 'CO2', lastInspected: '2024-10-25', nextDue: '2024-11-25', status: 'Overdue' },
  ]);

  const [drills, setDrills] = useState([
    { id: 1, date: '2024-11-25', type: 'Evacuation', participants: 45, result: 'Pass', time: '4 min 20 sec' },
    { id: 2, date: '2024-10-28', type: 'Fire Response', participants: 38, result: 'Pass', time: '5 min 10 sec' },
  ]);

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Fire Safety</div>          <div className="page-subtitle">Extinguisher logs & drill records</div>        </div>        <button className="btn btn-primary"onClick={() =>showToast('Fire drill scheduled!', 'success')}>Schedule Drill</button>      </div>
      <div className="card"style={{ marginBottom: 20 }}>        <div className="card-title"style={{ marginBottom: 14 }}>Fire Extinguisher Status</div>        <div className="table-wrap">          <table className="data-table">            <thead><tr><th>Location</th><th>Type</th><th>Last Inspected</th><th>Next Due</th><th>Status</th><th>Action</th></tr></thead>            <tbody>              {extinguishers.map(e =>(
                <tr key={e.id}>                  <td>{e.location}</td>                  <td>{e.type}</td>                  <td>{e.lastInspected}</td>                  <td>{e.nextDue}</td>                  <td><span className={`badge ${e.status === 'OK' ? 'badge-green' : e.status === 'Due' ? 'badge-yellow' : 'badge-red'}`}>{e.status}</span></td>                  <td>                    <button className="btn btn-sm btn-success"onClick={() =>{
                      setExtinguishers(prev =>prev.map(x =>x.id === e.id ? { ...x, lastInspected: new Date().toISOString().split('T')[0], status: 'OK' } : x));
                      showToast('Inspection recorded!', 'success');
                    }}>Inspect</button>                  </td>                </tr>              ))}
            </tbody>          </table>        </div>      </div>
      <div className="card">        <div className="card-title"style={{ marginBottom: 14 }}>Fire Drill Log</div>        <div className="table-wrap">          <table className="data-table">            <thead><tr><th>Date</th><th>Type</th><th>Participants</th><th>Evacuation Time</th><th>Result</th></tr></thead>            <tbody>              {drills.map(d =>(
                <tr key={d.id}>                  <td>{d.date}</td>                  <td>{d.type}</td>                  <td>{d.participants}</td>                  <td style={{ fontFamily: 'var(--font-mono)' }}>{d.time}</td>                  <td><span className={`badge ${d.result === 'Pass' ? 'badge-green' : 'badge-red'}`}>{d.result}</span></td>                </tr>              ))}
            </tbody>          </table>        </div>      </div>    </div>  );
}

// ======== ACCIDENT REPORT ========
export function AccidentReport() {
  const { showToast } = useAuth();
  const [reports, setReports] = useState([
    { id: 1, date: '2024-11-18', location: 'Block B, Floor 2', type: 'Near Miss', injured: 0, cause: 'Loose scaffolding plank', action: 'Scaffold inspected and secured', status: 'Closed' },
    { id: 2, date: '2024-10-30', location: 'Storage Yard', type: 'First Aid', injured: 1, cause: 'Slip on wet floor', action: 'Anti-skid mat installed, warning signs added', status: 'Closed' },
  ]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ date: '', location: '', type: 'Near Miss', injured: 0, cause: '', action: '' });

  function handleSubmit(e) {
    e.preventDefault();
    setReports(prev =>[...prev, { ...form, id: Date.now(), status: 'Open', injured: Number(form.injured) }]);
    showToast('Accident report filed!', form.type === 'Fatal' ? 'error' : 'warning');
    setShowModal(false);
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Accident & Compliance Report</div>          <div className="page-subtitle">Incident logging and RCA tracker</div>        </div>        <button className="btn btn-primary"onClick={() =>setShowModal(true)}>File Report</button>      </div>
      {reports.map(r =>(
        <div key={r.id} className="card"style={{ marginBottom: 14, borderLeft: `4px solid ${r.type === 'Fatal' ? 'var(--col-red)' : r.type === 'LTI' ? '#e88' : r.type === 'First Aid' ? 'var(--col-safety)' : 'var(--col-blue)'}` }}>          <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>            <div>              <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{r.type} — {r.location}</div>              <div style={{ fontSize: '0.77rem', color: 'var(--text-on-dark-muted)', marginTop: 3 }}>{r.date}</div>            </div>            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>              <span className={`badge ${r.type === 'Near Miss' ? 'badge-blue' : r.type === 'First Aid' ? 'badge-yellow' : 'badge-red'}`}>{r.type}</span>              <span className={`badge ${r.status === 'Closed' ? 'badge-green' : 'badge-red'}`}>{r.status}</span>            </div>          </div>          <div style={{ fontSize: '0.83rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.7 }}>            <div>Cause: {r.cause}</div>            <div>Action: {r.action}</div>            {r.injured >0 && <div>Injured: {r.injured} person(s)</div>}
          </div>        </div>      ))}

      {showModal && (
        <div className="modal-overlay"onClick={() =>setShowModal(false)}>          <div className="modal-box"onClick={e =>e.stopPropagation()}>            <div className="modal-header">              <div className="modal-title">File Accident Report</div>              <button className="btn-icon"onClick={() =>setShowModal(false)}></button>            </div>            <form onSubmit={handleSubmit}>              <div className="modal-body">                <div className="form-row form-row-2">                  <div className="form-group">                    <label className="form-label">Date *</label>                    <InfraDatePicker value={form.date} onChange={(iso) =>setForm(f =>({ ...f, date: iso }))} ariaLabel="Accident Date" required />                  </div>                  <div className="form-group">                    <label className="form-label">Incident Type *</label>                    <select className="form-control"value={form.type} onChange={e =>setForm(f =>({ ...f, type: e.target.value }))}>                      {['Near Miss', 'First Aid', 'LTI', 'Dangerous Occurrence', 'Fatal'].map(t =><option key={t}>{t}</option>)}
                    </select>                  </div>                </div>                <div className="form-row form-row-2">                  <div className="form-group">                    <label className="form-label">Location</label>                    <input className="form-control"value={form.location} onChange={e =>setForm(f =>({ ...f, location: e.target.value }))} required />                  </div>                  <div className="form-group">                    <label className="form-label">Persons Injured</label>                    <input className="form-control"type="number"value={form.injured} onChange={e =>setForm(f =>({ ...f, injured: e.target.value }))} />                  </div>                </div>                <div className="form-group">                  <label className="form-label">Root Cause *</label>                  <textarea className="form-control"value={form.cause} onChange={e =>setForm(f =>({ ...f, cause: e.target.value }))} required />                </div>                <div className="form-group">                  <label className="form-label">Corrective Action *</label>                  <textarea className="form-control"value={form.action} onChange={e =>setForm(f =>({ ...f, action: e.target.value }))} required />                </div>              </div>              <div className="modal-footer">                <button type="button"className="btn btn-secondary"onClick={() =>setShowModal(false)}>Cancel</button>                <button type="submit"className="btn btn-primary">Submit Report</button>              </div>            </form>          </div>        </div>      )}
    </div>  );
}
