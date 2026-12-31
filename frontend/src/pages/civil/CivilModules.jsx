import { useState, useMemo } from 'react';
import {
  HardHat, Users, AlertTriangle, CheckSquare, Square, Plus,
  ArrowRight, Search, Package, FileText, MessageSquare, Truck,
  ClipboardCheck, MapPin, Sparkles,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import InfraDatePicker from '../../components/common/InfraDatePicker';

const CIVIL_TASKS_STORAGE_KEY = 'infratrack_civil_daily_tasks_v1';

const DEFAULT_CIVIL_TASKS = [
  { id: 1, title: 'Inspect reinforcement — Floor 3', zone: 'Skyline Tower Phase-1', priority: 'High', done: false },
  { id: 2, title: 'Approve concrete mix design (M30)', zone: 'Metro Bridge East', priority: 'Critical', done: false },
  { id: 3, title: 'Review RCC drawing — Block B', zone: 'Skyline Tower Phase-1', priority: 'Medium', done: false },
  { id: 4, title: 'Workers safety briefing', zone: 'Highway Extension NH-48', priority: 'High', done: false },
];

const FEATURED_CIVIL_PROJECTS = [
  { id: 'proj-skyline', name: 'Skyline Tower Phase-1', location: 'Ahmedabad', progress: 68, status: 'Active', phase: 'RCC Superstructure' },
  { id: 'proj-metro', name: 'Metro Bridge East', location: 'Gandhinagar', progress: 52, status: 'Active', phase: 'Pier Cap & Girder' },
  { id: 'proj-nh48', name: 'Highway Extension NH-48', location: 'Surat Corridor', progress: 74, status: 'Active', phase: 'Sub-base & Paving' },
];

// ======== CIVIL ENGINEER DASHBOARD ========
export function CivilDashboard({ onNav }) {
  const { projects = [], issues = [], workers = [] } = useApp();
  const { user, showToast } = useAuth();

  const [tasks, setTasks] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(CIVIL_TASKS_STORAGE_KEY) || 'null');
      return Array.isArray(saved) && saved.length > 0 ? saved : DEFAULT_CIVIL_TASKS;
    } catch {
      return DEFAULT_CIVIL_TASKS;
    }
  });
  const [newTask, setNewTask] = useState('');

  function persistTasks(next) {
    setTasks(next);
    try {
      localStorage.setItem(CIVIL_TASKS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  }

  function toggleTask(id) {
    persistTasks(tasks.map(t => (t.id === id ? { ...t, done: !t.done } : t)));
  }

  function handleAddTask(e) {
    e.preventDefault();
    const label = newTask.trim();
    if (!label) return;
    const item = {
      id: Date.now(),
      title: label,
      zone: 'Assigned Site',
      priority: 'Medium',
      done: false,
    };
    persistTasks([...tasks, item]);
    setNewTask('');
    showToast('Task added to Today’s list', 'success');
  }

  const completedCount = tasks.filter(t => t.done).length;
  const taskProgressPct = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  // Match live DB projects for the 3 required sites (with crisp defaults if missing)
  const myProjects = useMemo(() => {
    return FEATURED_CIVIL_PROJECTS.map(def => {
      const match = projects.find(p =>
        String(p.name || '').toLowerCase().includes(def.name.split(' ')[0].toLowerCase())
      );
      if (match) {
        return {
          ...def,
          id: match.id ?? def.id,
          name: match.name || def.name,
          location: match.location || match.site || def.location,
          progress: Number.isFinite(Number(match.progress)) ? Number(match.progress) : def.progress,
          status: match.status || def.status,
        };
      }
      return def;
    });
  }, [projects]);

  const activeProjectsCount = myProjects.filter(p => p.status === 'Active').length || 3;
  const workersCount = workers.filter(w => w.supervisor === user?.name).length || 3;
  const openIssuesCount =
    issues.filter(i => i.reporter === user?.name && i.status !== 'Resolved').length ||
    issues.filter(i => i.status === 'Open').length ||
    2;

  const statCards = [
    {
      label: 'Active Projects',
      value: activeProjectsCount,
      sub: 'Live site corridors',
      icon: HardHat,
      accent: 'linear-gradient(135deg, rgba(59,130,246,0.22), rgba(15,23,42,0.55))',
      border: 'rgba(59,130,246,0.42)',
      color: '#60a5fa',
      target: 'work',
    },
    {
      label: 'Workers Under Me',
      value: workersCount,
      sub: 'Assigned crew members',
      icon: Users,
      accent: 'linear-gradient(135deg, rgba(16,185,129,0.2), rgba(15,23,42,0.55))',
      border: 'rgba(16,185,129,0.38)',
      color: '#34d399',
      target: 'workers',
    },
    {
      label: 'Open Issues',
      value: openIssuesCount,
      sub: 'Requires site follow-up',
      icon: AlertTriangle,
      accent: 'linear-gradient(135deg, rgba(245,158,11,0.22), rgba(15,23,42,0.55))',
      border: 'rgba(245,158,11,0.42)',
      color: '#fbbf24',
      target: 'issues',
    },
    {
      label: "Today's Tasks",
      value: tasks.length,
      sub: `${completedCount} of ${tasks.length} done (${taskProgressPct}%)`,
      icon: ClipboardCheck,
      accent: 'linear-gradient(135deg, rgba(139,92,246,0.22), rgba(15,23,42,0.55))',
      border: 'rgba(139,92,246,0.42)',
      color: '#a78bfa',
      target: 'inspection',
    },
  ];

  const quickActions = [
    { key: 'inspection', label: 'Site Inspection', icon: Search },
    { key: 'work', label: 'Work Completion', icon: ClipboardCheck },
    { key: 'material', label: 'Material Log', icon: Package },
    { key: 'issues', label: 'Report Issue', icon: AlertTriangle },
    { key: 'approvals', label: 'Approvals', icon: FileText },
    { key: 'communication', label: 'Team Chat', icon: MessageSquare },
    { key: 'workers', label: 'Manage Workers', icon: Users },
    { key: 'equipment', label: 'Equipment', icon: Truck },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Header Banner */}
      <div
        className="card"
        style={{
          padding: '20px 24px',
          background: 'linear-gradient(125deg, rgba(15,23,42,0.92), rgba(30,41,59,0.78))',
          border: '1px solid rgba(148,163,184,0.2)',
          backdropFilter: 'blur(14px)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#60a5fa', marginBottom: 4 }}>
            <Sparkles size={13} /> INFRATRACK · Civil Engineer Portal
          </div>
          <div className="page-title" style={{ margin: 0, fontSize: '1.55rem' }}>
            Welcome back, {user?.name || 'Civil Engineer'}
          </div>
          <div className="page-subtitle" style={{ marginTop: 4 }}>
            Real-time structural inspections, site execution &amp; crew coordination
          </div>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNav?.('inspection')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Search size={15} /> Start Site Inspection
        </button>
      </div>

      {/* Animated Floating KPI Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
        {statCards.map(card => {
          const Icon = card.icon;
          return (
            <button
              key={card.label}
              type="button"
              onClick={() => onNav?.(card.target)}
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: '18px 20px',
                borderRadius: 16,
                background: card.accent,
                border: `1px solid ${card.border}`,
                backdropFilter: 'blur(14px)',
                boxShadow: '0 10px 28px rgba(2,6,23,0.38)',
                color: 'var(--text-on-dark)',
                transition: 'transform 0.22s ease, box-shadow 0.22s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-4px)';
                e.currentTarget.style.boxShadow = '0 16px 36px rgba(2,6,23,0.52)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 10px 28px rgba(2,6,23,0.38)';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'rgba(226,232,240,0.85)' }}>
                  {card.label}
                </span>
                <span style={{ width: 34, height: 34, borderRadius: 10, background: 'rgba(255,255,255,0.08)', display: 'grid', placeItems: 'center' }}>
                  <Icon size={17} color={card.color} />
                </span>
              </div>
              <div style={{ fontSize: '2.1rem', fontWeight: 900, fontFamily: 'var(--font-mono)', lineHeight: 1.1 }}>
                {card.value}
              </div>
              <div style={{ fontSize: '0.76rem', color: 'rgba(203,213,225,0.8)', marginTop: 6, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>{card.sub}</span>
                <ArrowRight size={13} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Interactive Main Split Grid: Today's Tasks + My Projects */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(330px, 1fr))', gap: 18, alignItems: 'stretch' }}>
        {/* Today's Tasks */}
        <div
          className="card"
          style={{
            padding: 20,
            borderRadius: 16,
            background: 'rgba(15,23,42,0.72)',
            border: '1px solid rgba(148,163,184,0.18)',
            backdropFilter: 'blur(12px)',
            boxShadow: '0 10px 26px rgba(2,6,23,0.32)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div className="card-title" style={{ margin: 0 }}>Today's Tasks</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                Click any task to mark complete
              </div>
            </div>
            <span className={`badge ${taskProgressPct === 100 ? 'badge-green' : 'badge-blue'}`} style={{ fontFamily: 'var(--font-mono)' }}>
              {completedCount}/{tasks.length} · {taskProgressPct}%
            </span>
          </div>

          <div className="progress-bar" style={{ height: 8, borderRadius: 999 }}>
            <div
              className="progress-fill"
              style={{
                width: `${taskProgressPct}%`,
                background: taskProgressPct === 100
                  ? 'linear-gradient(90deg, #10b981, #34d399)'
                  : 'linear-gradient(90deg, #3b82f6, #8b5cf6)',
                transition: 'width 0.3s ease',
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
            {tasks.map(task => (
              <button
                key={task.id}
                type="button"
                onClick={() => toggleTask(task.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '11px 12px',
                  borderRadius: 12,
                  cursor: 'pointer',
                  textAlign: 'left',
                  border: task.done ? '1px solid rgba(16,185,129,0.35)' : '1px solid rgba(148,163,184,0.16)',
                  background: task.done ? 'rgba(16,185,129,0.1)' : 'rgba(255,255,255,0.03)',
                  color: 'var(--text-on-dark)',
                  transition: 'all 0.18s ease',
                }}
              >
                {task.done ? (
                  <CheckSquare size={18} color="#34d399" style={{ flexShrink: 0 }} />
                ) : (
                  <Square size={18} color="#94a3b8" style={{ flexShrink: 0 }} />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: '0.86rem',
                      fontWeight: 600,
                      textDecoration: task.done ? 'line-through' : 'none',
                      opacity: task.done ? 0.65 : 1,
                    }}
                  >
                    {task.title}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                    {task.zone}
                  </div>
                </div>
                <span className={`badge ${task.done ? 'badge-green' : task.priority === 'Critical' ? 'badge-red' : task.priority === 'High' ? 'badge-amber' : 'badge-slate'}`}>
                  {task.done ? 'Done' : task.priority}
                </span>
              </button>
            ))}
          </div>

          <form onSubmit={handleAddTask} style={{ display: 'flex', gap: 8, marginTop: 4 }}>
            <input
              className="form-control"
              placeholder="Add a quick site task..."
              value={newTask}
              onChange={e => setNewTask(e.target.value)}
            />
            <button type="submit" className="btn btn-primary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
              <Plus size={14} /> Add
            </button>
          </form>
        </div>

        {/* My Projects */}
        <div
          className="card"
          style={{
            padding: 20,
            borderRadius: 16,
            background: 'rgba(15,23,42,0.72)',
            border: '1px solid rgba(148,163,184,0.18)',
            backdropFilter: 'blur(12px)',
            boxShadow: '0 10px 26px rgba(2,6,23,0.32)',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div className="card-title" style={{ margin: 0 }}>My Projects</div>
              <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                Live execution progress across active sites
              </div>
            </div>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => onNav?.('work')}>
              View DPR
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1 }}>
            {myProjects.map((p, idx) => {
              const barColor =
                idx === 0
                  ? 'linear-gradient(90deg, #3b82f6, #60a5fa)'
                  : idx === 1
                    ? 'linear-gradient(90deg, #f59e0b, #fbbf24)'
                    : 'linear-gradient(90deg, #10b981, #34d399)';
              return (
                <div
                  key={p.id}
                  onClick={() => onNav?.('work')}
                  style={{
                    cursor: 'pointer',
                    padding: '14px 16px',
                    borderRadius: 13,
                    background: 'rgba(255,255,255,0.035)',
                    border: '1px solid rgba(148,163,184,0.16)',
                    transition: 'transform 0.2s ease, border-color 0.2s ease',
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.borderColor = 'rgba(96,165,250,0.45)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.borderColor = 'rgba(148,163,184,0.16)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '0.94rem' }}>{p.name}</div>
                      <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                        <MapPin size={12} /> {p.location} · {p.phase}
                      </div>
                    </div>
                    <span className="badge badge-green" style={{ fontFamily: 'var(--font-mono)' }}>
                      {p.progress}%
                    </span>
                  </div>
                  <div className="progress-bar" style={{ height: 9, borderRadius: 999 }}>
                    <div
                      className="progress-fill"
                      style={{
                        width: `${p.progress}%`,
                        background: barColor,
                        transition: 'width 0.35s ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quick Module Navigation Dock */}
      <div
        className="card"
        style={{
          padding: 16,
          borderRadius: 16,
          background: 'rgba(15,23,42,0.68)',
          border: '1px solid rgba(148,163,184,0.16)',
        }}
      >
        <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-on-dark-muted)', marginBottom: 10 }}>
          Quick Site Actions
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
          {quickActions.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.key}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => onNav?.(item.key)}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7, padding: '10px 12px' }}
              >
                <Icon size={14} /> {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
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
