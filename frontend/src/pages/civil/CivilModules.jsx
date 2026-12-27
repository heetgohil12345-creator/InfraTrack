import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import InfraDatePicker from '../../components/common/InfraDatePicker';

// ======== CIVIL ENGINEER DASHBOARD ========
export function CivilDashboard() {
  const { projects, issues, workers } = useApp();
  const { user } = useAuth();

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Civil Engineer Dashboard</div>          <div className="page-subtitle">Site operations overview for {user?.name}</div>        </div>      </div>
      <div className="card-grid card-grid-4"style={{ marginBottom: 24 }}>        <div className="stat-card"><div className="stat-label">Active Projects</div><div className="stat-value">{projects.filter(p =>p.status === 'Active').length}</div></div>        <div className="stat-card green"><div className="stat-label">Workers Under Me</div><div className="stat-value">{workers.filter(w =>w.supervisor === user?.name).length || 3}</div></div>        <div className="stat-card yellow"><div className="stat-label">Open Issues</div><div className="stat-value">{issues.filter(i =>i.reporter === user?.name && i.status !== 'Resolved').length || issues.filter(i =>i.status === 'Open').length}</div></div>        <div className="stat-card"><div className="stat-label">Today Tasks</div><div className="stat-value">4</div></div>      </div>
      <div className="card-grid card-grid-2">        <div className="card">          <div className="card-title"style={{ marginBottom: 14 }}>Today's Tasks</div>          {['Inspect reinforcement - Floor 3', 'Approve concrete mix design', 'Review RCC drawing - Block B', 'Workers safety briefing'].map((t, i) =>(
            <div key={i} className="checklist-item">              <div className="checklist-check" />              <div style={{ fontSize: '0.85rem' }}>{t}</div>            </div>          ))}
        </div>        <div className="card">          <div className="card-title"style={{ marginBottom: 14 }}>My Projects</div>          {projects.filter(p =>p.status === 'Active').slice(0, 3).map(p =>(
            <div key={p.id} style={{ marginBottom: 14 }}>              <div style={{ fontWeight: 600, fontSize: '0.88rem', marginBottom: 6 }}>{p.name}</div>              <div className="progress-bar">                <div className="progress-fill"style={{ width: `${p.progress}%` }} />              </div>              <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)', marginTop: 3 }}>{p.progress}% complete</div>            </div>          ))}
        </div>      </div>    </div>  );
}

// ======== SITE INSPECTION ========
export function SiteInspection() {
  const { showToast } = useAuth();
  const [items, setItems] = useState([
    { id: 1, zone: 'Block A - Foundation', item: 'Rebar cover maintained', status: 'Pass', priority: 'Critical' },
    { id: 2, zone: 'Block A - Foundation', item: 'Shuttering properly fixed', status: 'Pass', priority: 'High' },
    { id: 3, zone: 'Block B - Columns', item: 'Column verticality checked', status: 'Fail', priority: 'Critical' },
    { id: 4, zone: 'Block B - Columns', item: 'Concrete cover adequate', status: 'Pass', priority: 'High' },
    { id: 5, zone: 'Site General', item: 'Site clean and debris-free', status: 'Pass', priority: 'Low' },
    { id: 6, zone: 'Site General', item: 'Safety signs in place', status: 'Pending', priority: 'Medium' },
  ]);
  const [note, setNote] = useState('');

  function toggleStatus(id) {
    setItems(prev =>prev.map(i =>i.id === id ? { ...i, status: i.status === 'Pass' ? 'Fail' : i.status === 'Fail' ? 'Pending' : 'Pass' } : i));
  }

  function submitReport() {
    const fails = items.filter(i =>i.status === 'Fail').length;
    if (fails >0) showToast(`Report submitted with ${fails} failure(s) — escalated to PM`, 'warning');
    else showToast('Site inspection report submitted!', 'success');
  }

  const zones = [...new Set(items.map(i =>i.zone))];

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Site Inspection</div>          <div className="page-subtitle">Daily site quality inspection checklist</div>        </div>        <button className="btn btn-primary"onClick={submitReport}>Submit Report</button>      </div>
      {zones.map(zone =>(
        <div key={zone} className="card"style={{ marginBottom: 16 }}>          <div className="card-title"style={{ marginBottom: 12 }}>{zone}</div>          {items.filter(i =>i.zone === zone).map(item =>(
            <div key={item.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', background: 'rgba(255,255,255,0.03)', borderRadius: 7, marginBottom: 8, cursor: 'pointer', border: `1px solid ${item.status === 'Fail' ? 'rgba(192,57,43,0.3)' : item.status === 'Pass' ? 'rgba(74,124,89,0.2)' : 'rgba(255,255,255,0.06)'}` }}
              onClick={() =>toggleStatus(item.id)}>              <div style={{ width: 28, height: 28, borderRadius: '50%', background: item.status === 'Pass' ? 'var(--col-green)' : item.status === 'Fail' ? 'var(--col-red)' : 'rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '0.8rem', color: '#fff', fontWeight: 700 }}>                {item.status === 'Pass' ? '' : item.status === 'Fail' ? '' : '?'}
              </div>              <div style={{ flex: 1 }}>                <div style={{ fontSize: '0.85rem', fontWeight: 500 }}>{item.item}</div>                <span className={`badge ${item.priority === 'Critical' ? 'badge-red' : item.priority === 'High' ? 'badge-yellow' : 'badge-grey'}`} style={{ fontSize: '0.68rem', marginTop: 4 }}>{item.priority}</span>              </div>              <span className={`badge ${item.status === 'Pass' ? 'badge-green' : item.status === 'Fail' ? 'badge-red' : 'badge-grey'}`}>{item.status}</span>            </div>          ))}
        </div>      ))}

      <div className="card">        <div className="card-title"style={{ marginBottom: 10 }}>Inspector Notes</div>        <textarea className="form-control"value={note} onChange={e =>setNote(e.target.value)} placeholder="Add inspection notes, observations, or actions required..."style={{ minHeight: 100 }} />      </div>    </div>  );
}

// ======== MATERIAL CONSUMPTION ========
export function MaterialConsumption() {
  const { showToast } = useAuth();
  const [logs, setLogs] = useState([
    { id: 1, date: '2024-12-06', material: 'Cement', qty: 45, unit: 'Bags', purpose: 'Column casting Block A', entered: 'Ravi Kumar' },
    { id: 2, date: '2024-12-06', material: 'Steel Rebar', qty: 1.2, unit: 'MT', purpose: 'Roof slab reinforcement', entered: 'Ravi Kumar' },
    { id: 3, date: '2024-12-05', material: 'River Sand', qty: 12, unit: 'Cu.M', purpose: 'Masonry mortar', entered: 'Mihir Shah' },
  ]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ date: new Date().toISOString().split('T')[0], material: '', qty: '', unit: 'Bags', purpose: '' });

  function handleSubmit(e) {
    e.preventDefault();
    setLogs(prev =>[...prev, { ...form, id: Date.now(), entered: 'Ravi Kumar' }]);
    showToast('Consumption logged!', 'success');
    setShowModal(false);
    setForm({ date: new Date().toISOString().split('T')[0], material: '', qty: '', unit: 'Bags', purpose: '' });
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Material Consumption</div>          <div className="page-subtitle">Daily material usage log</div>        </div>        <button className="btn btn-primary"onClick={() =>setShowModal(true)}>Log Consumption</button>      </div>
      <div className="table-wrap">        <table className="data-table">          <thead><tr><th>Date</th><th>Material</th><th>Quantity</th><th>Unit</th><th>Purpose</th><th>Entered By</th></tr></thead>          <tbody>            {logs.map(log =>(
              <tr key={log.id}>                <td>{log.date}</td>                <td style={{ fontWeight: 600 }}>{log.material}</td>                <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{log.qty}</td>                <td>{log.unit}</td>                <td style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.82rem' }}>{log.purpose}</td>                <td>{log.entered}</td>              </tr>            ))}
          </tbody>        </table>      </div>
      {showModal && (
        <div className="modal-overlay"onClick={() =>setShowModal(false)}>          <div className="modal-box"onClick={e =>e.stopPropagation()}>            <div className="modal-header">              <div className="modal-title">Log Material Consumption</div>              <button className="btn-icon"onClick={() =>setShowModal(false)}></button>            </div>            <form onSubmit={handleSubmit}>              <div className="modal-body">                <div className="form-row form-row-2">                  <div className="form-group">                    <label className="form-label">Date</label>                    <InfraDatePicker value={form.date} onChange={(iso) =>setForm(f =>({ ...f, date: iso }))} ariaLabel="Consumption Date" />                  </div>                  <div className="form-group">                    <label className="form-label">Material</label>                    <input className="form-control"value={form.material} onChange={e =>setForm(f =>({ ...f, material: e.target.value }))} placeholder="e.g. Cement"required />                  </div>                  <div className="form-group">                    <label className="form-label">Quantity</label>                    <input className="form-control"type="number"value={form.qty} onChange={e =>setForm(f =>({ ...f, qty: e.target.value }))} required />                  </div>                  <div className="form-group">                    <label className="form-label">Unit</label>                    <select className="form-control"value={form.unit} onChange={e =>setForm(f =>({ ...f, unit: e.target.value }))}>                      {['Bags', 'MT', 'Cu.M', 'Litres', 'Units', 'Mtr'].map(u =><option key={u}>{u}</option>)}
                    </select>                  </div>                </div>                <div className="form-group">                  <label className="form-label">Purpose / Activity</label>                  <input className="form-control"value={form.purpose} onChange={e =>setForm(f =>({ ...f, purpose: e.target.value }))} placeholder="e.g. Column casting Block A"required />                </div>              </div>              <div className="modal-footer">                <button type="button"className="btn btn-secondary"onClick={() =>setShowModal(false)}>Cancel</button>                <button type="submit"className="btn btn-primary">Save Log</button>              </div>            </form>          </div>        </div>      )}
    </div>  );
}

// ======== WORK COMPLETION ========
export function WorkCompletion() {
  const { showToast } = useAuth();
  const [tasks, setTasks] = useState([
    { id: 1, activity: 'RCC Column - C3, C4, C5', unit: 'Cu.M', planned: 12, achieved: 10, date: '2024-12-06', remarks: '' },
    { id: 2, activity: 'Brickwork - Floor 2 South', unit: 'Sq.M', planned: 80, achieved: 80, date: '2024-12-06', remarks: 'Completed' },
    { id: 3, activity: 'Plastering - Floor 1', unit: 'Sq.M', planned: 120, achieved: 95, date: '2024-12-06', remarks: 'Material issue - short 25 sqm' },
  ]);

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Work Completion</div>          <div className="page-subtitle">Daily progress log — {new Date().toLocaleDateString('en-IN')}</div>        </div>        <button className="btn btn-primary"onClick={() =>showToast('DPR submitted to PM!', 'success')}>Submit DPR</button>      </div>
      {tasks.map(t =>{
        const pct = Math.round((t.achieved / t.planned) * 100);
        return (
          <div key={t.id} className="card"style={{ marginBottom: 14 }}>            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>              <div>                <div style={{ fontWeight: 700 }}>{t.activity}</div>                <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginTop: 3 }}>{t.date}</div>              </div>              <span className={`badge ${pct === 100 ? 'badge-green' : pct >= 80 ? 'badge-yellow' : 'badge-red'}`}>{pct}%</span>            </div>            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>              <div className="progress-bar"style={{ flex: 1 }}>                <div className={`progress-fill ${pct === 100 ? 'green' : ''}`} style={{ width: `${pct}%` }} />              </div>            </div>            <div style={{ display: 'flex', gap: 16, fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>              <span>Planned: <strong style={{ color: 'var(--text-on-dark)' }}>{t.planned} {t.unit}</strong></span>              <span>Achieved: <strong style={{ color: 'var(--text-on-dark)' }}>{t.achieved} {t.unit}</strong></span>              {t.remarks && <span>{t.remarks}</span>}
            </div>          </div>        );
      })}
    </div>  );
}

// ======== CE MANAGE WORKERS ========
export function ManageWorkers() {
  const { workers, setWorkers } = useApp();
  const { showToast } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', trade: 'Mason', daily: '', status: 'Active', supervisor: 'Ravi Kumar', attendance: 0 });

  function handleSubmit(e) {
    e.preventDefault();
    setWorkers(prev =>[...prev, { ...form, id: Date.now(), daily: Number(form.daily) }]);
    showToast('Worker added!', 'success');
    setShowModal(false);
    setForm({ name: '', trade: 'Mason', daily: '', status: 'Active', supervisor: 'Ravi Kumar', attendance: 0 });
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Manage Workers</div>          <div className="page-subtitle">{workers.filter(w =>w.status === 'Active').length} active workers on site</div>        </div>        <button className="btn btn-primary"onClick={() =>setShowModal(true)}>Add Worker</button>      </div>
      <div className="card-grid card-grid-auto">        {workers.map(w =>(
          <div key={w.id} className="card">            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>              <div className="navbar-avatar"style={{ width: 40, height: 40, fontSize: '0.9rem' }}>{w.name[0]}</div>              <div>                <div style={{ fontWeight: 700 }}>{w.name}</div>                <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)' }}>{w.trade}</div>              </div>              <span className={`badge ${w.status === 'Active' ? 'badge-green' : 'badge-grey'}`} style={{ marginLeft: 'auto' }}>{w.status}</span>            </div>            <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.7 }}>              <div>Daily: ₹{w.daily}</div>              <div>Attendance: {w.attendance} days</div>              <div>‍ Supervisor: {w.supervisor}</div>            </div>          </div>        ))}
      </div>
      {showModal && (
        <div className="modal-overlay"onClick={() =>setShowModal(false)}>          <div className="modal-box"onClick={e =>e.stopPropagation()}>            <div className="modal-header">              <div className="modal-title">Add Worker</div>              <button className="btn-icon"onClick={() =>setShowModal(false)}></button>            </div>            <form onSubmit={handleSubmit}>              <div className="modal-body">                <div className="form-row form-row-2">                  <div className="form-group">                    <label className="form-label">Worker Name *</label>                    <input className="form-control"value={form.name} onChange={e =>setForm(f =>({ ...f, name: e.target.value }))} required />                  </div>                  <div className="form-group">                    <label className="form-label">Trade</label>                    <select className="form-control"value={form.trade} onChange={e =>setForm(f =>({ ...f, trade: e.target.value }))}>                      {['Mason', 'Carpenter', 'Welder', 'Plumber', 'Electrician', 'Helper'].map(t =><option key={t}>{t}</option>)}
                    </select>                  </div>                  <div className="form-group">                    <label className="form-label">Daily Rate (₹)</label>                    <input className="form-control"type="number"value={form.daily} onChange={e =>setForm(f =>({ ...f, daily: e.target.value }))} required />                  </div>                  <div className="form-group">                    <label className="form-label">Status</label>                    <select className="form-control"value={form.status} onChange={e =>setForm(f =>({ ...f, status: e.target.value }))}>                      {['Active', 'Inactive'].map(s =><option key={s}>{s}</option>)}
                    </select>                  </div>                </div>              </div>              <div className="modal-footer">                <button type="button"className="btn btn-secondary"onClick={() =>setShowModal(false)}>Cancel</button>                <button type="submit"className="btn btn-primary">Add</button>              </div>            </form>          </div>        </div>      )}
    </div>  );
}

// ======== CE ATTENDANCE ========
export function CivilAttendance() {
  const { showToast } = useAuth();
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' });
  const [status, setStatus] = useState('');

  function markAttendance(s) {
    setStatus(s);
    showToast(`Attendance marked: ${s}`, 'success');
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">My Attendance</div>          <div className="page-subtitle">{today}</div>        </div>      </div>
      <div className="card"style={{ maxWidth: 400, marginBottom: 24 }}>        <div className="card-title"style={{ marginBottom: 14 }}>Mark Today's Attendance</div>        {!status ? (
          <div style={{ display: 'flex', gap: 10 }}>            <button className="btn btn-success"style={{ flex: 1 }} onClick={() =>markAttendance('Present')}>Present</button>            <button className="btn btn-danger"style={{ flex: 1 }} onClick={() =>markAttendance('On Leave')}>On Leave</button>          </div>        ) : (
          <div style={{ padding: '14px 16px', background: status === 'Present' ? 'rgba(74,124,89,0.15)' : 'rgba(212,160,23,0.1)', borderRadius: 8, border: `1px solid ${status === 'Present' ? 'rgba(74,124,89,0.3)' : 'rgba(212,160,23,0.3)'}`, textAlign: 'center', fontWeight: 700 }}>            {status === 'Present' ? '' : ''} Attendance marked: <span style={{ color: status === 'Present' ? 'var(--col-green-light)' : 'var(--col-safety)' }}>{status}</span>          </div>        )}
      </div>
      <div className="card">        <div className="card-title"style={{ marginBottom: 14 }}>Monthly Attendance Summary</div>        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', marginBottom: 14 }}>          {[['Present', 22, 'var(--col-green-light)'], ['Absent', 2, '#e88'], ['Leave', 1, 'var(--col-safety)']].map(([l, v, c]) =>(
            <div key={l} style={{ textAlign: 'center' }}>              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: c, fontFamily: 'var(--font-mono)' }}>{v}</div>              <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>{l}</div>            </div>          ))}
        </div>        <div className="progress-bar">          <div className="progress-fill green"style={{ width: '88%' }} />        </div>        <div style={{ marginTop: 6, fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>88% attendance this month</div>      </div>    </div>  );
}
