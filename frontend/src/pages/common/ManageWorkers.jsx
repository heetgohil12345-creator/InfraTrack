import { useState, useMemo } from 'react';
import {
  Users, Plus, Clock, Wallet, Search, Download, Trash2, X,
  LogIn, LogOut, CheckCircle2, MapPin,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

const TRADES = ['Mason', 'Carpenter', 'Electrician', 'Welder', 'Bar Bender', 'Plumber', 'Painter', 'Helper', 'Operator'];
const WORKER_STATUSES = ['Active', 'On Leave', 'Inactive'];

export default function ManageWorkers() {
  const { user, showToast } = useAuth();
  const {
    workers = [],
    workerLogs = [],
    activeBranchNames = [],
    addWorker,
    updateWorker,
    deleteWorker,
    recordWorkerAttendanceLog,
  } = useApp();

  const [tab, setTab] = useState('directory'); // 'directory' | 'logs'
  const [search, setSearch] = useState('');
  const [tradeFilter, setTradeFilter] = useState('All');
  const [showAdd, setShowAdd] = useState(false);
  const [errors, setErrors] = useState({});

  const todayStr = new Date().toISOString().slice(0, 10);

  const [form, setForm] = useState({
    name: '',
    trade: 'Mason',
    daily_rate: '750',
    phone: '',
    site: activeBranchNames[0] || 'Ahmedabad',
    status: 'Active',
  });

  const filteredWorkers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return workers.filter(w => {
      const trade = w.trade || w.role || 'Mason';
      if (tradeFilter !== 'All' && trade !== tradeFilter) return false;
      if (!q) return true;
      return (
        String(w.name || '').toLowerCase().includes(q) ||
        String(trade).toLowerCase().includes(q) ||
        String(w.site || w.location || '').toLowerCase().includes(q) ||
        String(w.phone || '').toLowerCase().includes(q)
      );
    });
  }, [workers, search, tradeFilter]);

  const stats = useMemo(() => {
    const total = workers.length;
    const active = workers.filter(w => (w.status || 'Active') === 'Active').length;
    const todayLogs = workerLogs.filter(l => l.log_date === todayStr);
    const punchedIn = todayLogs.filter(l => l.status === 'Present').length;
    const totalWagesToday = todayLogs.reduce((sum, l) => sum + (Number(l.generated_wage) || 0), 0);
    return { total, active, punchedIn, totalWagesToday };
  }, [workers, workerLogs, todayStr]);

  async function handleAddSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.name.trim()) errs.name = 'Worker name is required.';
    if (!form.daily_rate || Number(form.daily_rate) < 100) errs.daily_rate = 'Enter a valid daily rate (₹100+).';
    if (form.phone && !/^\d{10}$/.test(form.phone.replace(/\D/g, ''))) {
      errs.phone = 'Phone must be 10 digits.';
    }
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }
    setErrors({});
    const res = await addWorker({
      ...form,
      supervisor: user?.name || 'Supervisor',
    });
    if (res?.ok) {
      showToast(`${form.name} added & synced across portals!`, 'success');
      setShowAdd(false);
      setForm(f => ({ ...f, name: '', phone: '', daily_rate: '750' }));
    }
  }

  async function handlePunch(worker, mode) {
    const res = await recordWorkerAttendanceLog({ worker, mode, log_date: todayStr });
    if (res?.ok) {
      const label = mode === 'punch_in' ? 'Punched In' : mode === 'punch_out' ? 'Punched Out (Wage Calculated)' : 'Marked Absent';
      showToast(`${worker.name}: ${label}`, mode === 'absent' ? 'warning' : 'success');
    }
  }

  function handleExportWagesCsv() {
    const header = ['Date', 'Worker', 'Trade', 'Punch In', 'Punch Out', 'Hours Worked', 'Daily Rate (INR)', 'Generated Wage (INR)', 'Status'];
    const rows = workerLogs.map(l => [
      l.log_date, l.workerName, l.trade, l.punch_in || '—', l.punch_out || '—',
      l.hours_worked, l.daily_rate_snapshot, l.generated_wage, l.status,
    ]);
    const csv = [header, ...rows].map(r => r.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `infratrack-worker-wages-${todayStr}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Worker wages CSV exported!', 'success');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Users size={22} />
            Manage Workers &amp; Wages
          </div>
          <div className="page-subtitle">
            Workforce roster, punch-in/out time tracking &amp; automated daily wage calculation
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px' }}>
            <span className="sync-dot-live" /> Live Synced
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportWagesCsv} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Download size={14} /> Export Wages
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Plus size={15} /> Add Worker
          </button>
        </div>
      </div>

      {/* Live KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14 }}>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Total Workers</div>
          <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{stats.total}</div>
          <div className="stat-sub">Real-time database count</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Active Workforce</div>
          <div className="stat-value" style={{ color: 'var(--col-green)', fontFamily: 'var(--font-mono)' }}>{stats.active}</div>
          <div className="stat-sub"><CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> Deployed on sites</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Punched In Today</div>
          <div className="stat-value" style={{ color: 'var(--col-blue)', fontFamily: 'var(--font-mono)' }}>{stats.punchedIn}</div>
          <div className="stat-sub"><Clock size={12} style={{ verticalAlign: 'middle' }} /> {todayStr}</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Wages Generated Today</div>
          <div className="stat-value" style={{ color: 'var(--col-amber)', fontFamily: 'var(--font-mono)' }}>₹{stats.totalWagesToday.toLocaleString('en-IN')}</div>
          <div className="stat-sub"><Wallet size={12} style={{ verticalAlign: 'middle' }} /> Auto-calculated (8h base)</div>
        </div>
      </div>

      {/* Tabs & Filters */}
      <div className="card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="tabs" style={{ marginBottom: 0 }}>
          <button type="button" className={`tab ${tab === 'directory' ? 'active' : ''}`} onClick={() => setTab('directory')}>
            Worker Directory ({workers.length})
          </button>
          <button type="button" className={`tab ${tab === 'logs' ? 'active' : ''}`} onClick={() => setTab('logs')}>
            Attendance &amp; Wage Logs ({workerLogs.length})
          </button>
        </div>

        {tab === 'directory' && (
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="search-bar" style={{ flex: 1, minWidth: 210 }}>
              <Search size={15} color="var(--text-on-dark-muted)" />
              <input placeholder="Search worker name, trade, site, or phone..." value={search} onChange={e => setSearch(e.target.value)} />
            </div>
            <select className="form-control" style={{ width: 165 }} value={tradeFilter} onChange={e => setTradeFilter(e.target.value)}>
              <option value="All">All Trades</option>
              {TRADES.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        )}
      </div>

      {/* Directory Tab */}
      {tab === 'directory' ? (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Worker</th>
                  <th>Trade</th>
                  <th>Daily Rate</th>
                  <th>Site</th>
                  <th>Status</th>
                  <th>Today Log</th>
                  <th style={{ textAlign: 'right' }}>Punch / Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredWorkers.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 32, color: 'var(--text-on-dark-muted)' }}>
                      No workers match this filter. Click <strong>Add Worker</strong> to enroll workforce.
                    </td>
                  </tr>
                ) : (
                  filteredWorkers.map(w => {
                    const todayLog = workerLogs.find(l => String(l.worker_id) === String(w.id) && l.log_date === todayStr);
                    const rate = Number(w.daily_rate ?? w.dailyRate ?? 650);
                    return (
                      <tr key={w.id}>
                        <td>
                          <div style={{ fontWeight: 700 }}>{w.name}</div>
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>{w.phone || 'No phone'}</div>
                        </td>
                        <td><span className="badge badge-blue">{w.trade || w.role || 'Mason'}</span></td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>₹{rate}/day</td>
                        <td style={{ fontSize: '0.82rem' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <MapPin size={12} /> {w.site || w.location || 'Ahmedabad'}
                          </span>
                        </td>
                        <td>
                          <select
                            className="form-control"
                            style={{ width: 105, padding: '4px 7px', fontSize: '0.76rem' }}
                            value={w.status || 'Active'}
                            onChange={e => updateWorker(w.id, { status: e.target.value })}
                          >
                            {WORKER_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                          </select>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                          {todayLog ? (
                            <span>
                              In: {todayLog.punch_in || '—'} · Out: {todayLog.punch_out || '—'}
                              {todayLog.generated_wage > 0 && <strong style={{ color: '#34d399', marginLeft: 6 }}>₹{todayLog.generated_wage}</strong>}
                            </span>
                          ) : (
                            <span style={{ color: 'var(--text-on-dark-muted)' }}>Not logged</span>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                            <button type="button" className="btn btn-sm btn-primary" onClick={() => handlePunch(w, 'punch_in')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <LogIn size={12} /> In
                            </button>
                            <button type="button" className="btn btn-sm btn-success" onClick={() => handlePunch(w, 'punch_out')} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                              <LogOut size={12} /> Out
                            </button>
                            <button type="button" className="btn btn-sm btn-secondary" onClick={() => deleteWorker(w.id)} title="Delete Worker">
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Worker</th>
                  <th>Trade</th>
                  <th>Punch In</th>
                  <th>Punch Out</th>
                  <th style={{ textAlign: 'right' }}>Hours Worked</th>
                  <th style={{ textAlign: 'right' }}>Rate / Day</th>
                  <th style={{ textAlign: 'right' }}>Generated Wage</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {workerLogs.length === 0 ? (
                  <tr>
                    <td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--text-on-dark-muted)' }}>
                      No attendance &amp; wage logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  workerLogs.map(log => (
                    <tr key={log.id}>
                      <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{log.log_date}</td>
                      <td style={{ fontWeight: 700 }}>{log.workerName}</td>
                      <td><span className="badge badge-slate">{log.trade}</span></td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{log.punch_in || '—'}</td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{log.punch_out || '—'}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{log.hours_worked}h</td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>₹{log.daily_rate_snapshot}</td>
                      <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800, color: '#34d399' }}>₹{log.generated_wage}</td>
                      <td><span className={`badge ${log.status === 'Present' ? 'badge-green' : 'badge-red'}`}>{log.status}</span></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Floating Glassmorphic Add Worker Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Users size={18} /> Add New Worker
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
                  Updates active workforce count across Civil, PM &amp; Admin portals instantly
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowAdd(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleAddSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Full Name *</label>
                  <input
                    className="form-control"
                    value={form.name}
                    onChange={e => { setForm(f => ({ ...f, name: e.target.value })); setErrors(er => ({ ...er, name: '' })); }}
                    placeholder="e.g. Ramesh Patel"
                    style={errors.name ? { borderColor: '#ef4444' } : undefined}
                  />
                  {errors.name && <div style={{ fontSize: '0.71rem', color: '#fca5a5', marginTop: 4 }}>{errors.name}</div>}
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Trade / Skill *</label>
                    <select className="form-control" value={form.trade} onChange={e => setForm(f => ({ ...f, trade: e.target.value }))}>
                      {TRADES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Daily Rate (₹) *</label>
                    <input
                      type="number"
                      min={100}
                      className="form-control"
                      value={form.daily_rate}
                      onChange={e => { setForm(f => ({ ...f, daily_rate: e.target.value })); setErrors(er => ({ ...er, daily_rate: '' })); }}
                      style={errors.daily_rate ? { borderColor: '#ef4444' } : undefined}
                    />
                    {errors.daily_rate && <div style={{ fontSize: '0.71rem', color: '#fca5a5', marginTop: 4 }}>{errors.daily_rate}</div>}
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Phone (10 digits)</label>
                    <input
                      className="form-control"
                      value={form.phone}
                      onChange={e => { setForm(f => ({ ...f, phone: e.target.value })); setErrors(er => ({ ...er, phone: '' })); }}
                      placeholder="9825012345"
                      style={errors.phone ? { borderColor: '#ef4444' } : undefined}
                    />
                    {errors.phone && <div style={{ fontSize: '0.71rem', color: '#fca5a5', marginTop: 4 }}>{errors.phone}</div>}
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Assigned Site</label>
                    <select className="form-control" value={form.site} onChange={e => setForm(f => ({ ...f, site: e.target.value }))}>
                      {(activeBranchNames.length ? activeBranchNames : ['Ahmedabad', 'Gandhinagar', 'Surat', 'Vadodara', 'Rajkot']).map(loc => (
                        <option key={loc} value={loc}>{loc}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Status</label>
                  <select className="form-control" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                    {WORKER_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save &amp; Sync Worker</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
