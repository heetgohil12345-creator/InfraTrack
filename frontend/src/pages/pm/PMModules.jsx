import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { GANTT_DATA } from '../../data/mockData';

// ======== PM DASHBOARD ========
export function PMDashboard() {
  const { projects, issues, attendance, appointments, enquiries } = useApp();
  const { user } = useAuth();
  const myProjects = projects.filter(p =>p.pm === user?.name);
  const todayAtt = attendance[attendance.length - 1];

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Project Manager Dashboard</div>          <div className="page-subtitle">Good morning, {user?.name} — here's your overview</div>        </div>      </div>
      <div className="card-grid card-grid-4"style={{ marginBottom: 24 }}>        <div className="stat-card"><div className="stat-label">My Projects</div><div className="stat-value">{myProjects.length}</div></div>        <div className="stat-card green"><div className="stat-label">Active</div><div className="stat-value">{myProjects.filter(p =>p.status === 'Active').length}</div></div>        <div className="stat-card yellow"><div className="stat-label">Today's Attendance</div><div className="stat-value">{todayAtt?.present}</div><div className="stat-meta">of {todayAtt?.total} workers</div></div>        <div className="stat-card red"><div className="stat-label">Open Issues</div><div className="stat-value">{issues.filter(i =>i.status === 'Open').length}</div></div>      </div>
      <div className="card-grid card-grid-2" style={{ marginBottom: 24 }}>        {myProjects.map(p =>(
          <div key={p.id} className="card">            <div style={{ fontWeight: 800, fontSize: '1rem', marginBottom: 4 }}>{p.name}</div>            <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginBottom: 14 }}>{p.site} | {p.type}</div>            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>              <div className="progress-bar"style={{ flex: 1 }}>                <div className="progress-fill"style={{ width: `${p.progress}%` }} />              </div>              <span style={{ fontWeight: 700, fontSize: '0.85rem' }}>{p.progress}%</span>            </div>            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>              <span>Budget: ₹{(p.budget / 100000).toFixed(1)}L</span>              <span>Spent: ₹{(p.spent / 100000).toFixed(1)}L</span>              <span className={`badge ${p.status === 'Active' ? 'badge-green' : 'badge-grey'}`}>{p.status}</span>            </div>          </div>        ))}
      </div>
      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-title" style={{ marginBottom: 12 }}>Client Appointments &amp; Site Visit Timings ({appointments.length})</div>
        {appointments.length === 0 ? (
          <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>No client appointments scheduled yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Client</th><th>Date</th><th>Time Slot</th><th>Type</th><th>Project</th><th>Status</th></tr>
              </thead>
              <tbody>
                {appointments.map(a => (
                  <tr key={a.id}>
                    <td style={{ fontWeight: 600 }}>{a.name}</td>
                    <td>{a.date}</td>
                    <td><span className="badge badge-blue">{a.time || '10:00 AM'}</span></td>
                    <td>{a.type}</td>
                    <td>{a.project}</td>
                    <td><span className={`badge ${a.status === 'Confirmed' ? 'badge-green' : a.status === 'Completed' ? 'badge-blue' : 'badge-yellow'}`}>{a.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <div className="card">
        <div className="card-title" style={{ marginBottom: 12 }}>Recent Client Enquiries ({enquiries.length})</div>
        {enquiries.length === 0 ? (
          <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>No client enquiries yet.</div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Client</th><th>Type</th><th>Date</th><th>Message</th><th>Status</th></tr>
              </thead>
              <tbody>
                {enquiries.slice(0, 6).map(e => (
                  <tr key={e.id}>
                    <td style={{ fontWeight: 600 }}>{e.name}</td>
                    <td>{e.type}</td>
                    <td>{e.date}</td>
                    <td style={{ maxWidth: 260, color: 'var(--text-on-dark-muted)' }}>{e.msg}</td>
                    <td><span className={`badge ${e.status === 'Contacted' ? 'badge-green' : e.status === 'Closed' ? 'badge-grey' : 'badge-blue'}`}>{e.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>  );
}

// ======== GANTT CHART / PROJECT PLANNING ========
export function ProjectPlanning() {
  const WEEK_COUNT = 44;
  const statusColors = { done: '#4a7c59', active: '#8b4513', pending: '#3a3a3a' };

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Project Planning — Gantt Chart</div>          <div className="page-subtitle">Skyline Tower Phase-1 — Task Schedule</div>        </div>      </div>
      <div className="card"style={{ overflowX: 'auto' }}>        <div style={{ minWidth: 700 }}>          {/* Header */}
          <div style={{ display: 'flex', marginBottom: 8 }}>            <div style={{ width: 180, flexShrink: 0 }} />            <div style={{ flex: 1, display: 'flex' }}>              {Array.from({ length: 12 }, (_, i) =>(
                <div key={i} style={{ flex: 1, textAlign: 'center', fontSize: '0.7rem', color: 'var(--text-on-dark-muted)', borderLeft: '1px solid rgba(255,255,255,0.04)' }}>                  W{i * 4 + 1}
                </div>              ))}
            </div>          </div>          {/* Rows */}
          {GANTT_DATA.map(task =>(
            <div key={task.id} style={{ display: 'flex', alignItems: 'center', marginBottom: 6 }}>              <div style={{ width: 180, flexShrink: 0, fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', paddingRight: 10 }}>                <div style={{ fontWeight: 600, color: 'var(--text-on-dark)', fontSize: '0.78rem' }}>{task.task}</div>                <div style={{ fontSize: '0.7rem' }}>{task.assignee}</div>              </div>              <div style={{ flex: 1, height: 26, background: 'rgba(255,255,255,0.03)', borderRadius: 4, position: 'relative', overflow: 'hidden' }}>                <div style={{
                  position: 'absolute',
                  left: `${(task.start / WEEK_COUNT) * 100}%`,
                  width: `${(task.duration / WEEK_COUNT) * 100}%`,
                  height: '100%',
                  background: statusColors[task.status],
                  borderRadius: 4,
                  display: 'flex', alignItems: 'center', paddingLeft: 6,
                  fontSize: '0.68rem', color: '#fff', fontWeight: 600,
                }}>                  {task.status === 'done' ? '' : task.status === 'active' ? '▶' : '○'}
                </div>              </div>            </div>          ))}
          {/* Legend */}
          <div style={{ display: 'flex', gap: 16, marginTop: 12 }}>            {[['Done', '#4a7c59'], ['Active', '#8b4513'], ['Pending', '#3a3a3a']].map(([l, c]) =>(
              <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--text-on-dark-muted)' }}>                <div style={{ width: 14, height: 10, background: c, borderRadius: 2 }} />{l}
              </div>            ))}
          </div>        </div>      </div>    </div>  );
}

// ======== PM MONITORING ========
export function PMMonitoring() {
  const { projects } = useApp();
  const { user } = useAuth();
  const myProjects = projects.filter(p =>p.pm === user?.name);

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Project Monitoring</div>          <div className="page-subtitle">S-Curve analysis and delay tracking</div>        </div>      </div>
      {myProjects.map(p =>{
        const budgetUsedPct = Math.round((p.spent / p.budget) * 100);
        const isOverBudget = budgetUsedPct >p.progress;
        return (
          <div key={p.id} className="card"style={{ marginBottom: 18 }}>            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>              <div>                <div style={{ fontWeight: 800, fontSize: '1rem' }}>{p.name}</div>                <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>{p.site}</div>              </div>              <span className={`badge ${p.status === 'Active' ? 'badge-green' : 'badge-grey'}`}>{p.status}</span>            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>              <div>                <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginBottom: 5 }}>Physical Progress</div>                <div className="progress-bar">                  <div className="progress-fill"style={{ width: `${p.progress}%` }} />                </div>                <div style={{ marginTop: 4, fontSize: '0.78rem', fontWeight: 700 }}>{p.progress}% complete</div>              </div>              <div>                <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginBottom: 5 }}>Budget Utilized</div>                <div className="progress-bar">                  <div className={`progress-fill ${isOverBudget ? '' : 'green'}`} style={{ width: `${Math.min(budgetUsedPct, 100)}%`, background: isOverBudget ? 'var(--col-red)' : undefined }} />                </div>                <div style={{ marginTop: 4, fontSize: '0.78rem', fontWeight: 700, color: isOverBudget ? '#e88' : 'inherit' }}>                  {budgetUsedPct}% {isOverBudget ? 'Over budget pace' : 'On track'}
                </div>              </div>            </div>
            <div style={{ marginTop: 14, display: 'flex', gap: 14, fontSize: '0.82rem', flexWrap: 'wrap' }}>              <div>Start: <strong>{p.startDate}</strong></div>              <div>End: <strong>{p.endDate}</strong></div>              <div>Budget: <strong>₹{(p.budget / 100000).toFixed(1)}L</strong></div>              <div>Spent: <strong>₹{(p.spent / 100000).toFixed(1)}L</strong></div>            </div>          </div>        );
      })}
    </div>  );
}

// ======== PM AI COST PREDICTION ========
export function AICostPrediction() {
  const { showToast } = useAuth();
  const [area, setArea] = useState('');
  const [type, setType] = useState('Residential');
  const [floors, setFloors] = useState('');
  const [quality, setQuality] = useState('Standard');
  const [result, setResult] = useState(null);

  const RATES = { Residential: { Standard: 1800, Premium: 2600, Luxury: 3800 }, Commercial: { Standard: 2200, Premium: 3200, Luxury: 4500 }, Industrial: { Standard: 1500, Premium: 2000, Luxury: 2800 } };

  function predict() {
    if (!area || !floors) { showToast('Enter area and floors', 'error'); return; }
    const rate = RATES[type]?.[quality] || 2000;
    const builtUp = Number(area) * Number(floors) * 1.15;
    const base = builtUp * rate;
    const civil = base * 0.55;
    const finishing = base * 0.20;
    const mep = base * 0.15;
    const overhead = base * 0.10;
    setResult({ total: base, civil, finishing, mep, overhead, builtUp, rate });
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">AI Cost Prediction</div>          <div className="page-subtitle">ML-powered construction cost estimation</div>        </div>      </div>
      <div className="card-grid card-grid-2">        <div className="card">          <div className="card-title"style={{ marginBottom: 16 }}>Project Parameters</div>          <div className="form-group">            <label className="form-label">Project Type</label>            <select className="form-control"value={type} onChange={e =>setType(e.target.value)}>              {['Residential', 'Commercial', 'Industrial'].map(t =><option key={t}>{t}</option>)}
            </select>          </div>          <div className="form-row form-row-2">            <div className="form-group">              <label className="form-label">Plinth Area (sqft)</label>              <input className="form-control"type="number"value={area} onChange={e =>setArea(e.target.value)} placeholder="e.g. 5000" />            </div>            <div className="form-group">              <label className="form-label">Number of Floors</label>              <input className="form-control"type="number"value={floors} onChange={e =>setFloors(e.target.value)} placeholder="e.g. 10" />            </div>          </div>          <div className="form-group">            <label className="form-label">Quality Specification</label>            <select className="form-control"value={quality} onChange={e =>setQuality(e.target.value)}>              {['Standard', 'Premium', 'Luxury'].map(q =><option key={q}>{q}</option>)}
            </select>          </div>          <button className="btn btn-primary"style={{ width: '100%', marginTop: 4 }} onClick={predict}>Predict Cost</button>        </div>
        {result && (
          <div className="card">            <div className="card-title"style={{ marginBottom: 16 }}>AI Prediction Result</div>            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: 'var(--col-mortar-light)', fontFamily: 'var(--font-mono)', marginBottom: 4 }}>              ₹{(result.total / 10000000).toFixed(2)} Cr
            </div>            <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginBottom: 18 }}>              Built-up: {Math.round(result.builtUp).toLocaleString()} sqft @ ₹{result.rate}/sqft
            </div>            {[
              ['Civil Work (55%)', result.civil],
              ['Finishing (20%)', result.finishing],
              ['MEP Services (15%)', result.mep],
              ['Overhead (10%)', result.overhead],
            ].map(([label, val]) =>(
              <div key={label} style={{ marginBottom: 10 }}>                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>                  <span>{label}</span>                  <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>₹{(val / 100000).toFixed(1)}L</span>                </div>                <div className="progress-bar">                  <div className="progress-fill"style={{ width: `${(val / result.total) * 100}%` }} />                </div>              </div>            ))}
            <div style={{ marginTop: 14, padding: '10px 12px', background: 'rgba(212,160,23,0.1)', border: '1px solid rgba(212,160,23,0.2)', borderRadius: 7, fontSize: '0.78rem', color: 'var(--col-safety)' }}>               AI estimate ±15% accuracy. Factor in local material prices, labour rates, and site conditions.
            </div>          </div>        )}
      </div>    </div>  );
}

// ======== PM AI MATERIAL PREDICTION ========
export function AIMaterialPrediction() {
  const { projects } = useApp();
  const { user } = useAuth();
  const myProjects = projects.filter(p =>p.pm === user?.name);
  const [selectedProject, setSelectedProject] = useState(myProjects[0]?.id || '');

  const project = myProjects.find(p =>p.id === Number(selectedProject));
  const remainingPct = project ? (100 - project.progress) / 100 : 0;

  const MATERIALS = [
    { name: 'Cement (OPC 53)', base: 2400, unit: 'Bags', urgency: remainingPct >0.5 ? 'High' : 'Medium' },
    { name: 'Steel Rebar', base: 85, unit: 'MT', urgency: 'High' },
    { name: 'River Sand', base: 600, unit: 'Cu.M', urgency: 'Medium' },
    { name: 'Coarse Aggregate', base: 550, unit: 'Cu.M', urgency: 'Medium' },
    { name: 'Bricks', base: 80000, unit: 'Units', urgency: 'Low' },
  ];

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">AI Material Prediction</div>          <div className="page-subtitle">Smart material requirement forecasting</div>        </div>      </div>
      <div className="card"style={{ marginBottom: 18 }}>        <div className="form-group"style={{ marginBottom: 0 }}>          <label className="form-label">Select Project</label>          <select className="form-control"style={{ maxWidth: 350 }} value={selectedProject} onChange={e =>setSelectedProject(e.target.value)}>            {myProjects.map(p =><option key={p.id} value={p.id}>{p.name}</option>)}
          </select>        </div>      </div>
      {project && (
        <>          <div className="card"style={{ marginBottom: 18, display: 'flex', alignItems: 'center', gap: 24, flexWrap: 'wrap' }}>            <div>              <div style={{ fontWeight: 800, fontSize: '1rem' }}>{project.name}</div>              <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginTop: 3 }}>{project.progress}% complete — {Math.round(remainingPct * 100)}% remaining</div>            </div>            <div className="progress-bar"style={{ flex: 1, minWidth: 200 }}>              <div className="progress-fill"style={{ width: `${project.progress}%` }} />            </div>          </div>
          <div className="table-wrap">            <table className="data-table">              <thead><tr><th>Material</th><th>Remaining Needed</th><th>Unit</th><th>Est. Cost</th><th>Urgency</th><th>Reorder?</th></tr></thead>              <tbody>                {MATERIALS.map(m =>{
                  const qty = Math.round(m.base * remainingPct);
                  const cost = qty * (m.name.includes('Cement') ? 380 : m.name.includes('Steel') ? 58000 : m.name.includes('Sand') ? 1200 : m.name.includes('Aggregate') ? 950 : 8);
                  return (
                    <tr key={m.name}>                      <td style={{ fontWeight: 600 }}>{m.name}</td>                      <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{qty.toLocaleString()}</td>                      <td>{m.unit}</td>                      <td style={{ fontFamily: 'var(--font-mono)' }}>₹{(cost / 100000).toFixed(1)}L</td>                      <td><span className={`badge ${m.urgency === 'High' ? 'badge-red' : m.urgency === 'Medium' ? 'badge-yellow' : 'badge-grey'}`}>{m.urgency}</span></td>                      <td>{m.urgency !== 'Low' ? <span className="badge badge-brick">Order Now</span>: <span className="badge badge-grey">Wait</span>}</td>                    </tr>                  );
                })}
              </tbody>            </table>          </div>        </>      )}
    </div>  );
}

// ======== PM APPROVALS ========
export function PMApprovals() {
  const { showToast } = useAuth();
  const [requests, setRequests] = useState([
    { id: 1, type: 'Material', item: 'Extra Cement — 200 Bags', requester: 'Ravi Kumar', date: '2024-12-06', status: 'Pending' },
    { id: 2, type: 'Equipment', item: 'Crane rental extension — 15 days', requester: 'Mihir Shah', date: '2024-12-05', status: 'Pending' },
    { id: 3, type: 'Material', item: 'Steel Rebar 5 MT', requester: 'Ravi Kumar', date: '2024-12-04', status: 'Approved' },
    { id: 4, type: 'Leave', item: 'Leave request — 3 days', requester: 'Suresh Yadav', date: '2024-12-03', status: 'Rejected' },
  ]);

  function action(id, status) {
    setRequests(prev =>prev.map(r =>r.id === id ? { ...r, status } : r));
    showToast(`Request ${status}`, status === 'Approved' ? 'success' : 'warning');
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Approvals</div>          <div className="page-subtitle">Material, equipment, and leave approval queue</div>        </div>      </div>
      {requests.map(r =>(
        <div key={r.id} className="card"style={{ marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>          <div>            <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{r.item}</div>            <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginTop: 4 }}>              <span className="badge badge-grey"style={{ marginRight: 6 }}>{r.type}</span>              {r.requester} | {r.date}
            </div>          </div>          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>            <span className={`badge ${r.status === 'Approved' ? 'badge-green' : r.status === 'Rejected' ? 'badge-red' : 'badge-yellow'}`}>{r.status}</span>            {r.status === 'Pending' && (
              <>                <button className="btn btn-sm btn-success"onClick={() =>action(r.id, 'Approved')}>Approve</button>                <button className="btn btn-sm btn-danger"onClick={() =>action(r.id, 'Rejected')}>Reject</button>              </>            )}
          </div>        </div>      ))}
    </div>  );
}

// ======== PM COMMUNICATION ========
export function PMCommunication() {
  const { user } = useAuth();
  const [messages, setMessages] = useState([
    { id: 1, from: 'Ravi Kumar', role: 'Civil Engineer', msg: 'Foundation work completed on Block A. Starting columns tomorrow.', time: '9:30 AM', read: true },
    { id: 2, from: 'Sneha Mehta', role: 'Material Manager', msg: 'Cement stock is low — ordered 500 bags, arriving Thursday.', time: '11:15 AM', read: true },
    { id: 3, from: 'Yash Sharma', role: 'Safety Manager', msg: 'Safety audit done — 2 critical items flagged. Report sent.', time: '2:00 PM', read: false },
  ]);
  const [newMsg, setNewMsg] = useState('');

  function sendMsg() {
    if (!newMsg.trim()) return;
    setMessages(prev =>[...prev, { id: Date.now(), from: user?.name, role: 'Project Manager', msg: newMsg, time: 'Just now', read: true }]);
    setNewMsg('');
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Team Communication</div>          <div className="page-subtitle">Messages, meeting notes, site updates</div>        </div>      </div>
      <div className="card">        <div style={{ maxHeight: 380, overflowY: 'auto', marginBottom: 14 }}>          {messages.map(m =>(
            <div key={m.id} style={{ padding: '12px 14px', background: m.read ? 'rgba(255,255,255,0.03)' : 'rgba(139,69,19,0.1)', border: `1px solid ${m.read ? 'rgba(255,255,255,0.05)' : 'rgba(139,69,19,0.25)'}`, borderRadius: 8, marginBottom: 10 }}>              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>                <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{m.from} <span className="badge badge-grey"style={{ fontSize: '0.68rem', marginLeft: 6 }}>{m.role}</span></div>                <span style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>{m.time}</span>              </div>              <div style={{ fontSize: '0.84rem', color: 'var(--text-on-dark-muted)' }}>{m.msg}</div>            </div>          ))}
        </div>        <div style={{ display: 'flex', gap: 10 }}>          <input className="form-control"value={newMsg} onChange={e =>setNewMsg(e.target.value)} placeholder="Type a message to your team..."onKeyDown={e =>e.key === 'Enter' && sendMsg()} />          <button className="btn btn-primary"onClick={sendMsg}>Send </button>        </div>      </div>    </div>  );
}

// ======== CE ATTENDANCE (PM VIEW) ========
export function CEAttendance() {
  const { attendance } = useApp();
  const CE_NAMES = ['Ravi Kumar', 'Mihir Shah', 'Suresh Yadav', 'Ram Singh', 'Mohan Patel'];

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Civil Engineer Attendance</div>          <div className="page-subtitle">Daily attendance roll for engineering team</div>        </div>      </div>
      <div className="table-wrap">        <table className="data-table">          <thead>            <tr><th>Name</th>{attendance.map(a =><th key={a.date}>{new Date(a.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</th>)}</tr>          </thead>          <tbody>            {CE_NAMES.map((name, i) =>(
              <tr key={name}>                <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{name}</td>                {attendance.map((a, j) =>{
                  const status = (i + j) % 7 === 5 ? 'A' : (i + j) % 9 === 0 ? 'L' : 'P';
                  return (
                    <td key={a.date} style={{ textAlign: 'center' }}>                      <span className={`badge ${status === 'P' ? 'badge-green' : status === 'A' ? 'badge-red' : 'badge-yellow'}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>                        {status}
                      </span>                    </td>                  );
                })}
              </tr>            ))}
          </tbody>        </table>      </div>      <div style={{ display: 'flex', gap: 12, marginTop: 10 }}>        {[['P', 'Present', 'badge-green'], ['A', 'Absent', 'badge-red'], ['L', 'Late', 'badge-yellow']].map(([k, l, c]) =>(
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>            <span className={`badge ${c}`} style={{ fontSize: '0.68rem', padding: '1px 6px' }}>{k}</span>{l}
          </div>        ))}
      </div>    </div>  );
}

// ======== PM MANAGE ISSUES ========
export function PMIssues() {
  const { issues, addIssue, resolveIssue } = useApp();
  const { showToast } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', project: '', severity: 'Medium', category: 'Structural', reporter: 'Project Manager' });

  function handleSubmit(e) {
    e.preventDefault();
    addIssue(form);
    showToast('Issue reported!', 'success');
    setShowModal(false);
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Manage Issues</div>          <div className="page-subtitle">{issues.filter(i =>i.status === 'Open').length} open issues</div>        </div>        <button className="btn btn-primary"onClick={() =>setShowModal(true)}>Report Issue</button>      </div>
      <div className="table-wrap">        <table className="data-table">          <thead><tr><th>Issue</th><th>Category</th><th>Project</th><th>Reporter</th><th>Severity</th><th>Status</th><th>Action</th></tr></thead>          <tbody>            {issues.map(issue =>(
              <tr key={issue.id}>                <td style={{ fontWeight: 600 }}>{issue.title}</td>                <td>{issue.category}</td>                <td style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>{issue.project}</td>                <td>{issue.reporter}</td>                <td><span className={`badge ${issue.severity === 'High' ? 'badge-red' : issue.severity === 'Medium' ? 'badge-yellow' : 'badge-grey'}`}>{issue.severity}</span></td>                <td><span className={`badge ${issue.status === 'Resolved' ? 'badge-green' : issue.status === 'In Progress' ? 'badge-yellow' : 'badge-red'}`}>{issue.status}</span></td>                <td>                  {issue.status !== 'Resolved' && (
                    <button className="btn btn-sm btn-success"onClick={() =>{ resolveIssue(issue.id); showToast('Issue resolved', 'success'); }}>Resolve</button>                  )}
                </td>              </tr>            ))}
          </tbody>        </table>      </div>
      {showModal && (
        <div className="modal-overlay"onClick={() =>setShowModal(false)}>          <div className="modal-box"onClick={e =>e.stopPropagation()}>            <div className="modal-header">              <div className="modal-title">Report Issue</div>              <button className="btn-icon"onClick={() =>setShowModal(false)}></button>            </div>            <form onSubmit={handleSubmit}>              <div className="modal-body">                <div className="form-group">                  <label className="form-label">Issue Title *</label>                  <input className="form-control"value={form.title} onChange={e =>setForm(f =>({ ...f, title: e.target.value }))} required />                </div>                <div className="form-row form-row-2">                  <div className="form-group">                    <label className="form-label">Severity</label>                    <select className="form-control"value={form.severity} onChange={e =>setForm(f =>({ ...f, severity: e.target.value }))}>                      {['Low', 'Medium', 'High'].map(s =><option key={s}>{s}</option>)}
                    </select>                  </div>                  <div className="form-group">                    <label className="form-label">Category</label>                    <select className="form-control"value={form.category} onChange={e =>setForm(f =>({ ...f, category: e.target.value }))}>                      {['Structural', 'Electrical', 'Plumbing', 'Safety', 'Equipment'].map(c =><option key={c}>{c}</option>)}
                    </select>                  </div>                </div>                <div className="form-group">                  <label className="form-label">Project</label>                  <input className="form-control"value={form.project} onChange={e =>setForm(f =>({ ...f, project: e.target.value }))} />                </div>              </div>              <div className="modal-footer">                <button type="button"className="btn btn-secondary"onClick={() =>setShowModal(false)}>Cancel</button>                <button type="submit"className="btn btn-primary">Report</button>              </div>            </form>          </div>        </div>      )}
    </div>  );
}
