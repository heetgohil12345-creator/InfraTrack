import { useState } from 'react';
import {
  LayoutDashboard, HardHat, ClipboardList, TrendingUp, AlertTriangle,
  CheckCircle2, FileText, Calendar, Mail, MessageSquare, Calculator,
  Boxes, Truck, ArrowRight, Clock, MapPin
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import ProjectPlanningMonitoring from './ProjectPlanningMonitoring';

// ======== PM DASHBOARD ========
function PMStatTile({ label, value, meta, accent = 'blue', icon: Icon, onClick }) {
  return (
    <div
      className={`stat-card ${accent}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      style={{
        cursor: 'pointer',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        transition: 'transform 0.15s ease, box-shadow 0.15s ease',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <span className="stat-label">{label}</span>
        {Icon && <Icon size={15} style={{ opacity: 0.78, flexShrink: 0 }} />}
      </div>
      <div className="stat-value" style={{ marginTop: 4 }}>{value}</div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, marginTop: 4 }}>
        <span className="stat-meta">{meta}</span>
        <ArrowRight size={13} style={{ opacity: 0.65, flexShrink: 0 }} />
      </div>
    </div>
  );
}

function PMProjectStatusDonut({ projects, onClick }) {
  const activeCount = projects.filter(p => p.status === 'Active' || p.status === 'In Progress').length;
  const planningCount = projects.filter(p => p.status === 'Planning').length;
  const completedCount = projects.filter(p => p.status === 'Completed').length;
  const segments = [
    { label: 'Active', val: activeCount, color: 'var(--chart-c1)' },
    { label: 'Planning', val: planningCount, color: 'var(--chart-c3)' },
    { label: 'Completed', val: completedCount, color: 'var(--chart-c2)' },
  ];
  const total = segments.reduce((sum, s) => sum + s.val, 0);
  const r = 46;
  const cx = 56;
  const cy = 56;
  const circumference = 2 * Math.PI * r;
  let offset = 0;
  const computed = segments.map(s => {
    const pct = total > 0 ? s.val / total : 0;
    const dash = pct * circumference;
    const gap = circumference - dash;
    const cur = offset;
    offset += pct;
    return { ...s, dash, gap, offset: cur };
  });

  const avgProgress = projects.length > 0
    ? Math.round(projects.reduce((sum, p) => sum + (Number(p.progress) || 0), 0) / projects.length)
    : 0;

  return (
    <div
      className="card"
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick?.();
        }
      }}
      style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 14 }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div className="card-title" style={{ marginBottom: 0 }}>
          <BrandMark name="Project Status" icon={HardHat} variant="blue" size={26} />
          <span>Portfolio Status</span>
        </div>
        <span className="badge badge-blue" style={{ fontFamily: 'var(--font-mono)' }}>Avg {avgProgress}%</span>
      </div>

      <div className="donut-wrap" style={{ alignItems: 'center', gap: 18 }}>
        <svg width="112" height="112" viewBox="0 0 112 112" className="donut-svg" style={{ flexShrink: 0 }}>
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="14" />
          {total > 0 && computed.map((s, idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="14"
              strokeDasharray={`${s.dash} ${s.gap}`}
              strokeDashoffset={-s.offset * circumference}
              transform="rotate(-90 56 56)"
            />
          ))}
          <text x="56" y="61" textAnchor="middle" fontSize="16" fontWeight="800" fill="var(--text-on-dark)">
            {total}
          </text>
        </svg>

        <div className="donut-legend" style={{ flex: 1 }}>
          {computed.map(s => (
            <div key={s.label} className="donut-legend-row">
              <div className="donut-dot" style={{ background: s.color }} />
              <span style={{ fontSize: '0.82rem' }}>{s.label}</span>
              <span style={{ marginLeft: 'auto', fontWeight: 700, fontSize: '0.82rem', fontFamily: 'var(--font-mono)' }}>
                {s.val}
              </span>
            </div>
          ))}
          <div style={{ marginTop: 8, fontSize: '0.74rem', color: 'var(--text-on-dark-muted)', display: 'flex', alignItems: 'center', gap: 4 }}>
            <span>Open Project Monitoring</span>
            <ArrowRight size={12} />
          </div>
        </div>
      </div>
    </div>
  );
}

export function PMDashboard({ onNav }) {
  const {
    projects,
    issues,
    attendance,
    appointments,
    slots,
    enquiries,
    productApprovals,
    equipment,
    communication,
  } = useApp();
  const { user } = useAuth();
  const [projectStatusTab, setProjectStatusTab] = useState('all');

  const assignedProjects = projects.filter(p => p.pm === user?.name);
  const showingAllPortfolio = assignedProjects.length === 0;
  const scopedProjects = showingAllPortfolio ? projects : assignedProjects;

  const filteredProjects = projectStatusTab === 'all'
    ? scopedProjects
    : scopedProjects.filter(p =>
        projectStatusTab === 'Active'
          ? (p.status === 'Active' || p.status === 'In Progress')
          : p.status === projectStatusTab
      );

  const activeProjectsCount = scopedProjects.filter(p => p.status === 'Active' || p.status === 'In Progress').length;
  const totalBudget = scopedProjects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
  const totalSpent = scopedProjects.reduce((sum, p) => sum + (Number(p.spent) || 0), 0);
  const budgetPct = totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0;

  const todayAtt = attendance[attendance.length - 1];
  const openIssues = issues.filter(i => i.status !== 'Resolved');
  const highIssuesCount = openIssues.filter(i => i.severity === 'High').length;

  const pendingProductApprovals = productApprovals.filter(a => a.status === 'Pending').length;
  const pendingAppointments = appointments.filter(a => a.status === 'Pending').length;
  const pendingSlots = slots.filter(s => s.status === 'Pending').length;
  const newEnquiries = enquiries.filter(e => e.status === 'New' || !e.seen).length;
  const operationalEquipment = equipment.filter(e => e.status === 'Operational' || e.status === 'In Use').length;
  const totalPendingQueue = pendingProductApprovals + pendingAppointments + pendingSlots;

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const navTo = (key) => onNav?.(key);

  const statusBadgeClass = (st) => {
    if (st === 'Approved' || st === 'Confirmed' || st === 'Contacted' || st === 'Resolved' || st === 'Active') return 'badge-green';
    if (st === 'Completed' || st === 'New') return 'badge-blue';
    if (st === 'Rejected' || st === 'Resent' || st === 'High' || st === 'Open') return 'badge-red';
    if (st === 'Cancelled' || st === 'Closed') return 'badge-grey';
    return 'badge-yellow';
  };

  return (
    <div>
      {/* Executive Header & Quick Actions */}
      <div className="page-header" style={{ alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <div>
          <div className="page-title">
            <BrandMark name="PM Dashboard" icon={LayoutDashboard} variant="blue" size={34} />
            <span>Project Manager Dashboard</span>
          </div>
          <div className="page-subtitle">
            {greeting}, {user?.name || 'Project Manager'} &mdash; {showingAllPortfolio ? 'viewing full portfolio overview' : `managing ${assignedProjects.length} assigned project${assignedProjects.length !== 1 ? 's' : ''}`} &middot;{' '}
            {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginLeft: 'auto' }}>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => navTo('planning')}>
            <ClipboardList size={14} /> Gantt Plan
          </button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => navTo('approvals')}>
            <FileText size={14} /> Approvals ({pendingProductApprovals})
          </button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => navTo('communication')}>
            <MessageSquare size={14} /> Team Chat
          </button>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => navTo('issues')}>
            <AlertTriangle size={14} /> Issues ({openIssues.length})
          </button>
        </div>
      </div>

      {/* Primary Actionable KPI Cards */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 18 }}>
        <PMStatTile
          label={showingAllPortfolio ? 'Portfolio Projects' : 'My Projects'}
          value={scopedProjects.length}
          meta={`${activeProjectsCount} active site${activeProjectsCount !== 1 ? 's' : ''}`}
          accent="blue"
          icon={HardHat}
          onClick={() => navTo('monitoring')}
        />
        <PMStatTile
          label="Today's Attendance"
          value={todayAtt ? `${todayAtt.present}/${todayAtt.total}` : '0'}
          meta={todayAtt ? `Absent: ${todayAtt.absent} | Late: ${todayAtt.late}` : 'View attendance roll'}
          accent="yellow"
          icon={CheckCircle2}
          onClick={() => navTo('attendance')}
        />
        <PMStatTile
          label="Pending Approvals"
          value={totalPendingQueue}
          meta={`${pendingProductApprovals} materials • ${pendingAppointments + pendingSlots} visits`}
          accent="green"
          icon={FileText}
          onClick={() => navTo('approvals')}
        />
        <PMStatTile
          label="Open Site Issues"
          value={openIssues.length}
          meta={highIssuesCount > 0 ? `${highIssuesCount} high severity` : 'All tracked cleanly'}
          accent="red"
          icon={AlertTriangle}
          onClick={() => navTo('issues')}
        />
      </div>

      {/* Interactive Analytics + Command Action Hub */}
      <div className="card-grid card-grid-2" style={{ marginBottom: 20 }}>
        <PMProjectStatusDonut projects={scopedProjects} onClick={() => navTo('monitoring')} />

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
              <BrandMark name="Quick Workflows" icon={TrendingUp} variant="green" size={26} />
              <span>Action Center &amp; Shortcuts</span>
            </div>
            <span className="text-xs text-muted" style={{ fontFamily: 'var(--font-mono)' }}>
              ₹{(totalSpent / 100000).toFixed(1)}L / ₹{(totalBudget / 100000).toFixed(1)}L ({budgetPct}%)
            </span>
          </div>

          <div className="progress-bar" style={{ height: 8 }}>
            <div className="progress-fill" style={{ width: `${budgetPct}%` }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
            {[
              { label: 'Client Enquiries', count: `${newEnquiries} new`, sub: `${enquiries.length} total`, icon: Mail, target: 'enquiries' },
              { label: 'Appointments & Slots', count: `${pendingAppointments + pendingSlots} pending`, sub: `${appointments.length} bookings`, icon: Calendar, target: 'appointments' },
              { label: 'Cost Prediction', count: 'AI Forecast', sub: 'Budget variance', icon: Calculator, target: 'aicost' },
              { label: 'Material Forecast', count: 'AI Plan', sub: 'Reorder alerts', icon: Boxes, target: 'aimaterial' },
              { label: 'Equipment Fleet', count: `${operationalEquipment}/${equipment.length}`, sub: 'Operational', icon: Truck, target: 'equipment' },
              { label: 'Team Communication', count: `${communication.length || 3} msgs`, sub: 'Site updates', icon: MessageSquare, target: 'communication' },
            ].map(tile => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.target}
                  type="button"
                  onClick={() => navTo(tile.target)}
                  style={{
                    textAlign: 'left',
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    color: 'var(--text-on-dark)',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                    <Icon size={14} style={{ opacity: 0.8 }} />
                    <ArrowRight size={12} style={{ opacity: 0.5 }} />
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>{tile.label}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>
                    {tile.count} &middot; {tile.sub}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filterable Project Portfolio Cards */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <div className="card-title" style={{ marginBottom: 0 }}>
            <BrandMark name="Assigned Projects" icon={HardHat} variant="blue" size={26} />
            <span>{showingAllPortfolio ? 'Portfolio Projects' : 'My Assigned Projects'} ({filteredProjects.length})</span>
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['all', 'Active', 'Planning', 'Completed'].map(st => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${projectStatusTab === st ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setProjectStatusTab(st)}
              >
                {st === 'all' ? 'All' : st}
              </button>
            ))}
          </div>
        </div>

        {filteredProjects.length === 0 ? (
          <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem', padding: 14, textAlign: 'center' }}>
            No projects in this status category.
          </div>
        ) : (
          <div className="card-grid card-grid-2">
            {filteredProjects.map(p => (
              <div
                key={p.id}
                role="button"
                tabIndex={0}
                onClick={() => navTo('monitoring')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navTo('monitoring');
                  }
                }}
                style={{
                  padding: '14px 16px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>{p.name}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', display: 'flex', alignItems: 'center', gap: 5, marginTop: 2 }}>
                      <MapPin size={12} /> {p.site} &middot; {p.type}
                    </div>
                  </div>
                  <span className={`badge ${statusBadgeClass(p.status)}`}>{p.status}</span>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <div className="progress-bar" style={{ flex: 1 }}>
                    <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                  </div>
                  <span style={{ fontWeight: 700, fontSize: '0.82rem', fontFamily: 'var(--font-mono)' }}>{p.progress}%</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, fontSize: '0.76rem', color: 'var(--text-on-dark-muted)' }}>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>
                    Budget: ₹{(Number(p.budget) / 100000).toFixed(1)}L &middot; Spent: ₹{(Number(p.spent) / 100000).toFixed(1)}L
                  </span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button type="button" className="btn btn-sm btn-secondary" style={{ padding: '2px 8px', fontSize: '0.7rem' }} onClick={(e) => { e.stopPropagation(); navTo('planning'); }}>
                      Gantt
                    </button>
                    <button type="button" className="btn btn-sm btn-secondary" style={{ padding: '2px 8px', fontSize: '0.7rem' }} onClick={(e) => { e.stopPropagation(); navTo('aicost'); }}>
                      Cost AI
                    </button>
                    <button type="button" className="btn btn-sm btn-secondary" style={{ padding: '2px 8px', fontSize: '0.7rem' }} onClick={(e) => { e.stopPropagation(); navTo('aimaterial'); }}>
                      Materials
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Tables Row: Client Appointments & Recent Enquiries */}
      <div className="card-grid card-grid-2" style={{ marginBottom: 20 }}>
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
              <BrandMark name="Appointments" icon={Calendar} variant="peach" size={24} />
              <span>Appointments &amp; Visits ({appointments.length})</span>
            </div>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => navTo('appointments')}>
              Manage <ArrowRight size={12} />
            </button>
          </div>
          {appointments.length === 0 ? (
            <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>No client appointments scheduled yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Client</th><th>Schedule</th><th>Project</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {appointments.slice(0, 5).map(a => (
                    <tr
                      key={a.id}
                      onClick={() => navTo('appointments')}
                      style={{ cursor: 'pointer' }}
                      title="Open Appointments & Slots"
                    >
                      <td style={{ fontWeight: 600 }}>{a.name}</td>
                      <td>
                        <div style={{ fontSize: '0.78rem' }}>{a.date}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <Clock size={10} /> {a.time || '10:00 AM'}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.78rem' }}>{a.project}</td>
                      <td>
                        <span className={`badge ${statusBadgeClass(a.status)}`}>
                          {a.status === 'Confirmed' ? 'Approved' : a.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
              <BrandMark name="Enquiries" icon={Mail} variant="blue" size={24} />
              <span>Client Enquiries ({enquiries.length})</span>
            </div>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => navTo('enquiries')}>
              Manage <ArrowRight size={12} />
            </button>
          </div>
          {enquiries.length === 0 ? (
            <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>No client enquiries yet.</div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Client</th><th>Type</th><th>Message</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {enquiries.slice(0, 5).map(e => (
                    <tr
                      key={e.id}
                      onClick={() => navTo('enquiries')}
                      style={{ cursor: 'pointer' }}
                      title="Open Manage Enquiries"
                    >
                      <td>
                        <div style={{ fontWeight: 600 }}>{e.name}</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>{e.date}</div>
                      </td>
                      <td style={{ fontSize: '0.78rem' }}>{e.type}</td>
                      <td style={{ maxWidth: 190, color: 'var(--text-on-dark-muted)', fontSize: '0.78rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {e.msg}
                      </td>
                      <td>
                        <span className={`badge ${statusBadgeClass(e.status)}`}>{e.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Open Issues & Team Communication Snapshot */}
      <div className="card-grid card-grid-2">
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
              <BrandMark name="Site Issues" icon={AlertTriangle} variant="green" size={24} />
              <span>Site Issues ({openIssues.length} Open)</span>
            </div>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => navTo('issues')}>
              View All <ArrowRight size={12} />
            </button>
          </div>
          {issues.length === 0 ? (
            <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>No site issues reported.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {issues.slice(0, 4).map(i => (
                <div
                  key={i.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navTo('issues')}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      navTo('issues');
                    }
                  }}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 8,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.08)',
                    cursor: 'pointer',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{i.title}</div>
                    <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
                      {i.project} &middot; {i.reporter} &middot; {i.date}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <span className={`badge ${statusBadgeClass(i.severity)}`}>{i.severity}</span>
                    <span className={`badge ${statusBadgeClass(i.status)}`}>{i.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
              <BrandMark name="Team Communication" icon={MessageSquare} variant="blue" size={24} />
              <span>Team Communication Feed</span>
            </div>
            <button type="button" className="btn btn-sm btn-primary" onClick={() => navTo('communication')}>
              Open Chat <ArrowRight size={12} />
            </button>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {(communication.length > 0
              ? communication.slice(-3).reverse().map((m, idx) => ({
                  id: m.message_id || idx,
                  sender: m.sender_role ? `${m.sender_role.toUpperCase()} Team` : 'Team Update',
                  text: m.message_text || '',
                  meta: m.sent_at ? new Date(m.sent_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : 'Recent',
                }))
              : [
                  { id: 'c1', sender: 'Civil Engineer', text: 'Foundation work completed on Block A. Starting columns tomorrow.', meta: '9:30 AM' },
                  { id: 'c2', sender: 'Material Manager', text: 'Cement stock reorder scheduled — arriving Thursday morning.', meta: '11:15 AM' },
                  { id: 'c3', sender: 'Safety Manager', text: 'Weekly PPE & scaffold inspection completed; 2 items under review.', meta: '2:00 PM' },
                ]
            ).map(msg => (
              <div
                key={msg.id}
                role="button"
                tabIndex={0}
                onClick={() => navTo('communication')}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navTo('communication');
                  }
                }}
                style={{
                  padding: '10px 12px',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  cursor: 'pointer',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                  <span style={{ fontWeight: 700, fontSize: '0.82rem' }}>{msg.sender}</span>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>{msg.meta}</span>
                </div>
                <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.45 }}>
                  {msg.text}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ======== UNIFIED PROJECT PLANNING & MONITORING ========
export { default as ProjectPlanningMonitoring } from './ProjectPlanningMonitoring';

export function ProjectPlanning() {
  return <ProjectPlanningMonitoring initialTab="gantt" />;
}

export function PMMonitoring() {
  return <ProjectPlanningMonitoring initialTab="monitoring" />;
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

// ======== UNIFIED INCIDENT & ISSUE MANAGEMENT ========
export { default as PMIssues } from '../common/ManageIssues';
