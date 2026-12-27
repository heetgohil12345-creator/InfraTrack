import { useState } from 'react';
import { BarChart3, HardHat, Users, Package, ClipboardList, Truck, AlertTriangle, CheckCircle2, UserPlus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { MATERIAL_CONSUMPTION } from '../../data/mockData';
import BrandMark from '../../components/common/BrandMark';
import { CreateUserModal } from './CreateUser';

function StatCard({ label, value, sub, color = 'blue', onClick }) {
  return (
    <div
      className={`stat-card ${color}`}
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
      style={onClick ? { cursor: 'pointer' } : undefined}
    >
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      {sub && <div className="stat-meta">{sub}</div>}
    </div>
  );
}

function BarChart({ data, keys, colors, title, onClick }) {
  const maxVal = Math.max(1, ...data.flatMap(d => keys.map(k => d[k] || 0)));
  const legendSwatches = ['var(--chart-c1)', 'var(--chart-c3)', 'var(--chart-c2)', 'var(--chart-c4)'];

  return (
    <div
      className="card"
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
      style={{ flex: 1, minWidth: 280, cursor: onClick ? 'pointer' : undefined }}
    >
      <div className="card-title" style={{ marginBottom: 8 }}>
        <BrandMark name={title} icon={Package} variant="blue" size={26} />
        <span>{title}</span>
      </div>
      <div className="chart-wrap">
        <div className="chart-bars" style={{ gap: 14, height: 140 }}>
          {data.map((d, i) => (
            <div
              key={i}
              style={{
                flex: 1,
                display: 'flex',
                flexDirection: 'row',
                gap: 4,
                alignItems: 'flex-end',
                justifyContent: 'center',
                height: '100%',
                position: 'relative',
              }}
            >
              {keys.map((k, ki) => (
                <div
                  key={k}
                  className={`chart-bar ${colors[ki] || ''}`}
                  style={{
                    flex: 1,
                    minWidth: 10,
                    maxWidth: 18,
                    height: `${Math.max(8, (d[k] / maxVal) * 100)}%`,
                    position: 'relative',
                  }}
                >
                  <span className="chart-val">{d[k]}</span>
                </div>
              ))}
              <span className="chart-label">{d.month}</span>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 16, marginTop: 10, flexWrap: 'wrap' }}>
        {keys.map((k, ki) => (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
            <div style={{ width: 10, height: 10, borderRadius: 3, background: legendSwatches[ki % legendSwatches.length] }} />
            {k.charAt(0).toUpperCase() + k.slice(1)}
          </div>
        ))}
      </div>
    </div>
  );
}

function DonutChart({ segments, title, icon: Icon = HardHat, variant = 'green', onClick }) {
  const total = segments.reduce((a, s) =>a + s.val, 0);
  const r = 52, cx = 60, cy = 60;
  const circumference = 2 * Math.PI * r;
  const COLORS = ['var(--chart-c1)', 'var(--chart-c2)', 'var(--chart-c3)', 'var(--chart-c4)', 'var(--chart-c5)'];

  let runningOffset = 0;
  const computedSegments = segments.map((s) =>{
    const pct = total >0 ? s.val / total : 0;
    const dash = pct * circumference;
    const gap = circumference - dash;
    const currentOffset = runningOffset;
    runningOffset += pct;
    return { ...s, dash, gap, currentOffset };
  });

  return (
    <div
      className="card"
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
      style={{ flex: 1, minWidth: 220, cursor: onClick ? 'pointer' : undefined }}
    >
      <div className="card-title">        <BrandMark name={title} icon={Icon} variant={variant} size={26} />        <span>{title}</span>      </div>      <div className="donut-wrap"style={{ marginTop: 12 }}>        <svg width="120"height="120"className="donut-svg"viewBox="0 0 120 120">          <circle cx={cx} cy={cy} r={r} fill="none"stroke="rgba(255,255,255,0.08)"strokeWidth="16" />          {total >0 && computedSegments.map((s, i) =>(
            <circle key={i} cx={cx} cy={cy} r={r}
              fill="none"stroke={COLORS[i % COLORS.length]} strokeWidth="16"
              strokeDasharray={`${s.dash} ${s.gap}`}
              strokeDashoffset={-s.currentOffset * circumference}
              transform="rotate(-90 60 60)"
            />          ))}
          <text x="60"y="65"textAnchor="middle"fontSize="14"fontWeight="800"fill="white">{total}</text>        </svg>        <div className="donut-legend">          {segments.map((s, i) =>(
            <div key={i} className="donut-legend-row">              <div className="donut-dot"style={{ background: COLORS[i % COLORS.length] }} />              <span style={{ fontSize: '0.8rem' }}>{s.label}</span>              <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>{s.val}</span>            </div>          ))}
        </div>      </div>
    </div>  );
}

export default function AdminDashboard({ onNav }) {
  const { projects, users, inventory, issues, attendance, equipment } = useApp();
  const [showCreateUser, setShowCreateUser] = useState(false);

  const activeProjects = projects.filter(p =>p.status === 'Active' || p.status === 'In Progress').length;
  const totalBudget = projects.reduce((a, p) =>a + p.budget, 0);
  const totalSpent = projects.reduce((a, p) =>a + p.spent, 0);
  const todayAtt = attendance[attendance.length - 1];
  const lowStock = inventory.filter(i =>i.qty <= i.minQty * 1.2).length;

  const projectStatusSegments = [
    { label: 'Active', val: activeProjects },
    { label: 'Completed', val: projects.filter(p =>p.status === 'Completed').length },
    { label: 'Planning', val: projects.filter(p =>p.status === 'Planning').length },
  ];

  const roleSegments = [
    { label: 'Admin', val: users.filter(u =>u.role === 'admin').length },
    { label: 'PM', val: users.filter(u =>u.role === 'pm').length },
    { label: 'Civil', val: users.filter(u =>u.role === 'civil').length },
    { label: 'Material', val: users.filter(u =>u.role === 'material').length },
    { label: 'Safety', val: users.filter(u =>u.role === 'safety').length },
  ];

  const openIssues = issues.filter(i =>i.status !== 'Resolved').length;

  return (
    <div>
      <div className="page-header" style={{ alignItems: 'center' }}>
        <div>
          <div className="page-title">
            <BrandMark name="Home" icon={BarChart3} variant="blue" size={34} />
            <span>Home</span>
          </div>
          <div className="page-subtitle">Real-time overview of all construction operations</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap', marginLeft: 'auto' }}>
          <div className="text-xs text-muted">
            {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
          </div>
          <button type="button" className="btn btn-primary" onClick={() => setShowCreateUser(true)}>
            <UserPlus size={15} /> Create User
          </button>
        </div>
      </div>
      {/* Stat Cards */}
      <div className="card-grid card-grid-4 mb-20">
        <StatCard label="Active Projects" value={activeProjects} sub={`${projects.length} total projects`} color="blue" onClick={() => onNav?.('projects')} />
        <StatCard label="Total Budget" value={`₹${(totalBudget / 100000).toFixed(1)}L`} sub={`Spent: ₹${(totalSpent / 100000).toFixed(1)}L`} color="green" onClick={() => onNav?.('payments')} />
        <StatCard label="Today's Attendance" value={todayAtt ? todayAtt.present : 0} sub={todayAtt ? `Absent: ${todayAtt.absent} | Late: ${todayAtt.late}` : 'No records yet'} color="yellow" onClick={() => onNav?.('staff', { tab: 'attendance' })} />
        <StatCard label="Low Stock Alerts" value={lowStock} sub={`${inventory.length} total items`} color="red" onClick={() => onNav?.('inventory')} />
      </div>
      {/* Charts Row */}
      <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', marginBottom: 20 }}>
        <BarChart
          title="Material Consumption (Bags/CuM)"
          data={MATERIAL_CONSUMPTION}
          keys={['cement', 'sand', 'aggregate']}
          colors={['blue', 'green', 'yellow']}
          onClick={() => onNav?.('inventory')}
        />
        <DonutChart title="Project Status" segments={projectStatusSegments} icon={HardHat} variant="green" onClick={() => onNav?.('projects')} />
        <DonutChart title="Staff by Role" segments={roleSegments} icon={Users} variant="blue" onClick={() => onNav?.('staff', { tab: 'staff' })} />
      </div>
      {/* Active Projects + Recent Issues */}
      <div className="card-grid card-grid-2">        <div className="card" onClick={() => onNav?.('projects')} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>          <div className="card-title mb-16">            <BrandMark name="Active Projects"icon={ClipboardList} variant="blue"size={26} />            <span>Active Projects</span>          </div>          <div className="table-wrap">            <table className="data-table">              <thead>                <tr><th>Project</th><th>Type</th><th>Site</th><th>PM</th><th>Progress</th><th>Budget</th><th>Status</th></tr>              </thead>              <tbody>                {projects.slice(0, 4).map(p =>(
                  <tr key={p.id}>                    <td style={{ fontWeight: 600 }}>{p.name}</td>                    <td className="text-xs text-muted">{p.type}</td>                    <td className="text-xs">{p.site}</td>                    <td className="text-xs">{p.pm}</td>                    <td style={{ minWidth: 90 }}>                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>                        <div className="progress-bar"style={{ flex: 1 }}>                          <div className={`progress-fill ${p.progress >= 75 ? 'green' : ''}`} style={{ width: `${p.progress}%`, background: p.progress >= 75 ? 'var(--col-green)' : 'var(--col-blue-light)' }} />                        </div>                        <span className="text-xs text-mono">{p.progress}%</span>                      </div>                    </td>                    <td className="text-mono text-xs">₹{(p.budget / 100000).toFixed(1)}L</td>                    <td><span className={`badge ${p.status === 'Active' ? 'badge-green' : p.status === 'Completed' ? 'badge-blue' : 'badge-grey'}`}>{p.status}</span></td>                  </tr>                ))}
              </tbody>            </table>          </div>        </div>
        <div className="card" onClick={() => onNav?.('safety')} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>          <div className="card-title mb-16">            <BrandMark name="Site Issues"icon={AlertTriangle} variant="green"size={26} />            <span>Site Issues ({openIssues} Open)</span>          </div>          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>            {issues.map(i =>(
              <div key={i.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 12px', background: 'rgba(255,255,255,0.04)', borderRadius: 8, border: '1px solid rgba(255,255,255,0.08)' }}>                <div>                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{i.title}</div>                  <div className="text-xs text-muted">{i.project} · {i.reporter} · {i.date}</div>                </div>                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>                  <span className={`badge ${i.severity === 'High' ? 'badge-red' : i.severity === 'Medium' ? 'badge-blue' : 'badge-grey'}`}>{i.severity}</span>                  <span className={`badge ${i.status === 'Resolved' ? 'badge-green' : 'badge-blue'}`}>{i.status}</span>                </div>              </div>            ))}
            {issues.length === 0 && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>                <CheckCircle2 size={16} color="var(--col-green-light)" />                <span>No active issues logged.</span>              </div>            )}
          </div>        </div>      </div>
      {/* Equipment Quick Summary */}
      <div className="card mt-20" onClick={() => onNav?.('equipment')} role="button" tabIndex={0} style={{ cursor: 'pointer' }}>        <div className="card-title mb-16">          <BrandMark name="Equipment Overview"icon={Truck} variant="blue"size={26} />          <span>Equipment Overview</span>        </div>        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap' }}>          <div className="badge badge-green"style={{ fontSize: '0.82rem', padding: '6px 14px' }}>            Operational: {useApp().equipment.filter(e =>e.status === 'Operational' || e.status === 'In Use').length}
          </div>          <div className="badge badge-blue"style={{ fontSize: '0.82rem', padding: '6px 14px' }}>            Under Maintenance: {useApp().equipment.filter(e =>e.status === 'Under Maintenance').length}
          </div>          <div className="badge badge-grey"style={{ fontSize: '0.82rem', padding: '6px 14px' }}>            Idle: {useApp().equipment.filter(e =>e.status === 'Idle').length}
          </div>        </div>      </div>
      {showCreateUser && <CreateUserModal onClose={() => setShowCreateUser(false)} />}
    </div>  );
}
