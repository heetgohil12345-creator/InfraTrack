import { useState, useMemo, useEffect } from 'react';
import {
  Clock, Users, CheckCircle2, AlertTriangle, XCircle, Calendar,
  Search, ShieldCheck, Database, History, Lock, UserCheck, X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import InfraDatePicker from '../../components/common/InfraDatePicker';

const ROLE_META = {
  pm: { label: 'Project Manager', table: 'project_manager', badge: 'badge-blue', selfLogged: true },
  civil: { label: 'Civil Engineer', table: 'civil_engineer', badge: 'badge-cyan', selfLogged: true },
  safety: { label: 'Safety Manager', table: 'safety_manager', badge: 'badge-amber', selfLogged: true },
  material: { label: 'Material Manager', table: 'material_manager', badge: 'badge-purple', selfLogged: true },
  worker: { label: 'Worker', table: 'worker', badge: 'badge-green', selfLogged: false },
  operator: { label: 'Equipment Operator', table: 'equipment_status', badge: 'badge-slate', selfLogged: false },
};

const ROLE_TABS = [
  { key: 'all', label: 'All Team' },
  { key: 'pm', label: 'Project Managers' },
  { key: 'civil', label: 'Civil Engineers' },
  { key: 'safety', label: 'Safety Managers' },
  { key: 'material', label: 'Material Managers' },
  { key: 'worker', label: 'Workers' },
  { key: 'operator', label: 'Operators' },
];

const STATUS_BADGE = {
  Present: 'badge-green',
  Late: 'badge-amber',
  'On Leave': 'badge-blue',
  Absent: 'badge-red',
  'Not Marked': 'badge-slate',
};

export default function TeamAttendance({ embedded = false }) {
  const { user, showToast } = useAuth();
  const {
    users,
    workers,
    equipment,
    teamAttendance,
    recordTeamAttendance,
    evaluateAttendanceWindow,
    getMemberAttendanceHistory,
  } = useApp();
  const { settings } = useSettings();
  const workflows = settings?.workflows;

  const [selectedDate, setSelectedDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [now, setNow] = useState(() => new Date());
  const [historyMember, setHistoryMember] = useState(null);
  const [savingKey, setSavingKey] = useState(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const canViewLive = user?.role === 'admin' || user?.role === 'pm';

  const checkInWin = useMemo(
    () => evaluateAttendanceWindow(workflows, 'check_in', now),
    [evaluateAttendanceWindow, workflows, now]
  );
  const checkOutWin = useMemo(
    () => evaluateAttendanceWindow(workflows, 'check_out', now),
    [evaluateAttendanceWindow, workflows, now]
  );

  // Unified roster strictly EXCLUDING Admin and Client
  const roster = useMemo(() => {
    const list = [];

    (users || []).forEach(u => {
      const r = String(u.role || '').toLowerCase();
      if (!['pm', 'civil', 'safety', 'material'].includes(r)) return;
      const meta = ROLE_META[r];
      const entityId = u.dbId ?? u.id;
      const key = `${meta.table}:${entityId}`;
      const dayRecord = teamAttendance?.[key]?.[selectedDate] || null;
      list.push({
        key,
        entityId,
        role: r,
        roleLabel: meta.label,
        table: meta.table,
        selfLogged: true,
        name: u.name || 'Staff Member',
        email: u.email || '',
        site: u.department || meta.label,
        phone: u.phone || '',
        record: dayRecord,
        status: dayRecord?.status || 'Not Marked',
      });
    });

    (workers || []).forEach(w => {
      const entityId = w.id ?? w.worker_id;
      const meta = ROLE_META.worker;
      const key = `${meta.table}:${entityId}`;
      const dayRecord = teamAttendance?.[key]?.[selectedDate] || null;
      list.push({
        key,
        entityId,
        role: 'worker',
        roleLabel: w.role ? `Worker · ${w.role}` : meta.label,
        table: meta.table,
        selfLogged: false,
        name: w.name || 'Site Worker',
        email: w.email || '',
        site: w.site || w.location || 'Site Crew',
        phone: w.phone || w.contact || '',
        record: dayRecord,
        status: dayRecord?.status || 'Not Marked',
      });
    });

    (equipment || []).forEach(eq => {
      const opName = String(eq.operator || eq.operator_name || '').trim();
      if (!opName) return;
      const entityId = eq.id ?? eq.equipment_id;
      const meta = ROLE_META.operator;
      const key = `${meta.table}:${entityId}`;
      const dayRecord = teamAttendance?.[key]?.[selectedDate] || null;
      list.push({
        key,
        entityId,
        role: 'operator',
        roleLabel: meta.label,
        table: meta.table,
        selfLogged: false,
        name: opName,
        email: eq.name || eq.equipment_name || 'Assigned Machine',
        site: eq.location || eq.physical_location || 'Equipment Yard',
        phone: '',
        record: dayRecord,
        status: dayRecord?.status || 'Not Marked',
      });
    });

    return list;
  }, [users, workers, equipment, teamAttendance, selectedDate]);

  const roleCounts = useMemo(() => {
    const counts = { all: roster.length, pm: 0, civil: 0, safety: 0, material: 0, worker: 0, operator: 0 };
    roster.forEach(m => {
      if (counts[m.role] !== undefined) counts[m.role] += 1;
    });
    return counts;
  }, [roster]);

  const filteredRoster = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roster.filter(m => {
      if (roleFilter !== 'all' && m.role !== roleFilter) return false;
      if (!q) return true;
      return (
        String(m.name || '').toLowerCase().includes(q) ||
        String(m.roleLabel || '').toLowerCase().includes(q) ||
        String(m.site || '').toLowerCase().includes(q) ||
        String(m.table || '').toLowerCase().includes(q) ||
        String(m.email || '').toLowerCase().includes(q)
      );
    });
  }, [roster, roleFilter, search]);

  const stats = useMemo(() => {
    const base = roleFilter === 'all' ? roster : filteredRoster;
    let present = 0;
    let late = 0;
    let absentOrLeave = 0;
    let notMarked = 0;
    base.forEach(m => {
      if (m.status === 'Present') present += 1;
      else if (m.status === 'Late') late += 1;
      else if (m.status === 'Absent' || m.status === 'On Leave') absentOrLeave += 1;
      else notMarked += 1;
    });
    const attendanceRate = base.length > 0 ? Math.round(((present + late) / base.length) * 100) : 0;
    return { total: base.length, present, late, absentOrLeave, notMarked, attendanceRate };
  }, [roster, filteredRoster, roleFilter]);

  if (!canViewLive) {
    return (
      <div className="card" style={{ padding: 36, textAlign: 'center', maxWidth: 560, margin: '24px auto' }}>
        <Lock size={30} color="var(--col-red)" style={{ marginBottom: 12 }} />
        <div style={{ fontSize: '1.08rem', fontWeight: 800, marginBottom: 8 }}>
          Admin &amp; Project Manager Access Only
        </div>
        <div style={{ fontSize: '0.86rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.55 }}>
          Live Team Attendance is restricted to Administration and Project Management portals. Please open your{' '}
          <strong>My Profile</strong> page to record your own daily check-in and check-out within the active time window.
        </div>
      </div>
    );
  }

  async function handleFieldMark(member, status, mode = 'check_in') {
    setSavingKey(member.key);
    const res = await recordTeamAttendance({
      role: member.role,
      entityId: member.entityId,
      name: member.name,
      email: member.email,
      site: member.site,
      date: selectedDate,
      mode,
      status,
      via: user?.role === 'admin' ? 'admin_portal' : 'pm_portal',
      loggedBy: user?.name || user?.email || 'Manager',
      adminOverride: true,
      workflows,
    });
    setSavingKey(null);
    if (!res?.ok) {
      showToast(res?.error || 'Could not save attendance.', 'error');
      return;
    }
    showToast(`${member.name} marked ${res.entry.status} in ${res.table}`, 'success');
  }

  const historyRows = historyMember
    ? getMemberAttendanceHistory(historyMember.role, historyMember.entityId)
    : [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      {!embedded && (
        <div className="page-header" style={{ marginBottom: 0 }}>
          <div>
            <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <UserCheck size={22} />
              Team Attendance
            </div>
            <div className="page-subtitle">
              Unified live attendance console · Role-specific database sync (Admin &amp; Client excluded)
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 11px' }}>
              <Clock size={13} /> {checkInWin.nowLabel}
            </span>
            <span className={`badge ${checkInWin.allowed ? 'badge-green' : 'badge-red'}`} style={{ padding: '6px 11px' }}>
              Check-In: {checkInWin.windowStart}–{checkInWin.windowEnd} · {checkInWin.allowed ? 'OPEN' : 'LOCKED'}
            </span>
            <span className={`badge ${checkOutWin.allowed ? 'badge-green' : 'badge-slate'}`} style={{ padding: '6px 11px' }}>
              Check-Out: {checkOutWin.windowStart}–{checkOutWin.windowEnd}
            </span>
          </div>
        </div>
      )}

      {/* Policy Bar */}
      <div
        className="card"
        style={{
          padding: '14px 18px',
          display: 'grid',
          gridTemplateColumns: '1fr auto',
          alignItems: 'center',
          gap: 14,
          borderLeft: `3px solid ${checkInWin.enforced ? 'var(--col-amber)' : 'var(--col-green)'}`,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.83rem', lineHeight: 1.45 }}>
          <ShieldCheck size={17} color="var(--col-amber)" style={{ flexShrink: 0 }} />
          <span>
            <strong>Mandatory Time-Window Policy:</strong> Portal roles (PM, Civil, Safety, Material) check in{' '}
            <strong>exclusively inside their My Profile view</strong> between {checkInWin.windowStart}–{checkInWin.windowEnd}{' '}
            (Late after {checkInWin.lateAfter}). Every log routes directly to its dedicated role table.
          </span>
        </div>
        <span className="badge badge-slate" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
          <Database size={12} /> 6 Tables Synced
        </span>
      </div>

      {/* KPI Metrics Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14 }}>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Roster Shown</div>
          <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{stats.total}</div>
          <div className="stat-sub"><Users size={12} style={{ verticalAlign: 'middle' }} /> {stats.attendanceRate}% checked in</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Present</div>
          <div className="stat-value" style={{ color: 'var(--col-green)', fontFamily: 'var(--font-mono)' }}>{stats.present}</div>
          <div className="stat-sub"><CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> On-time entries</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Late</div>
          <div className="stat-value" style={{ color: 'var(--col-amber)', fontFamily: 'var(--font-mono)' }}>{stats.late}</div>
          <div className="stat-sub"><AlertTriangle size={12} style={{ verticalAlign: 'middle' }} /> After {checkInWin.lateAfter}</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Absent / Leave</div>
          <div className="stat-value" style={{ color: 'var(--col-red)', fontFamily: 'var(--font-mono)' }}>{stats.absentOrLeave}</div>
          <div className="stat-sub"><XCircle size={12} style={{ verticalAlign: 'middle' }} /> Flagged or approved</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Not Marked</div>
          <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{stats.notMarked}</div>
          <div className="stat-sub"><Calendar size={12} style={{ verticalAlign: 'middle' }} /> {selectedDate}</div>
        </div>
      </div>

      {/* Role-Based Tabs + Filters */}
      <div className="card" style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div className="tabs" style={{ marginBottom: 0, flexWrap: 'wrap', gap: 6 }}>
          {ROLE_TABS.map(tab => (
            <button
              key={tab.key}
              type="button"
              className={`tab ${roleFilter === tab.key ? 'active' : ''}`}
              onClick={() => setRoleFilter(tab.key)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '8px 14px' }}
            >
              <span>{tab.label}</span>
              <span
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '0.72rem',
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: roleFilter === tab.key ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.08)',
                }}
              >
                {roleCounts[tab.key] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(220px, 1fr) 200px', gap: 12, alignItems: 'center' }}>
          <div className="search-bar" style={{ width: '100%' }}>
            <Search size={15} color="var(--text-on-dark-muted)" />
            <input
              placeholder="Search member name, role, site, or database table..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          <InfraDatePicker
            selected={selectedDate}
            onChange={val => setSelectedDate(val || new Date().toISOString().slice(0, 10))}
            placeholder="Select Date"
          />
        </div>
      </div>

      {/* Strictly Aligned Live Roster Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ minWidth: 190 }}>Team Member</th>
                <th style={{ minWidth: 150 }}>Role</th>
                <th style={{ minWidth: 140 }}>Target Table</th>
                <th style={{ minWidth: 130 }}>Location / Unit</th>
                <th style={{ minWidth: 110 }}>Status</th>
                <th style={{ minWidth: 95 }}>Check-In</th>
                <th style={{ minWidth: 95 }}>Check-Out</th>
                <th style={{ minWidth: 170, textAlign: 'right' }}>Source / History</th>
              </tr>
            </thead>
            <tbody>
              {filteredRoster.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-on-dark-muted)' }}>
                    No team members match this role tab or search filter.
                  </td>
                </tr>
              ) : (
                filteredRoster.map(member => (
                  <tr key={member.key}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <div
                          style={{
                            width: 32,
                            height: 32,
                            borderRadius: 9,
                            background: 'rgba(255,255,255,0.08)',
                            display: 'grid',
                            placeItems: 'center',
                            fontWeight: 800,
                            fontSize: '0.78rem',
                            flexShrink: 0,
                          }}
                        >
                          {String(member.name || 'T').slice(0, 1).toUpperCase()}
                        </div>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{member.name}</div>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {member.email || member.phone || 'No contact listed'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className={`badge ${ROLE_META[member.role]?.badge || 'badge-slate'}`}>
                        {member.roleLabel}
                      </span>
                    </td>
                    <td>
                      <code style={{ fontSize: '0.73rem', padding: '3px 7px', borderRadius: 6, background: 'rgba(255,255,255,0.06)' }}>
                        {member.table}
                      </code>
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>{member.site || '—'}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[member.status] || 'badge-slate'}`}>
                        {member.status}
                      </span>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{member.record?.checkIn || '—'}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{member.record?.checkOut || '—'}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        {member.selfLogged ? (
                          <span className="badge badge-blue" style={{ fontSize: '0.7rem', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Lock size={10} /> Profile Only
                          </span>
                        ) : (
                          <>
                            <button
                              type="button"
                              className="btn btn-sm btn-primary"
                              disabled={savingKey === member.key}
                              onClick={() => handleFieldMark(member, 'Present', 'check_in')}
                            >
                              In
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              disabled={savingKey === member.key}
                              onClick={() => handleFieldMark(member, member.record?.status || 'Present', 'check_out')}
                            >
                              Out
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-secondary"
                              disabled={savingKey === member.key}
                              onClick={() => handleFieldMark(member, 'Absent', 'check_in')}
                            >
                              Abs
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          title="View Attendance History"
                          onClick={() => setHistoryMember(member)}
                          style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '5px 8px' }}
                        >
                          <History size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* History Modal */}
      {historyMember && (
        <div className="modal-overlay" onClick={() => setHistoryMember(null)}>
          <div className="modal" style={{ maxWidth: 580 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title">{historyMember.name} — Attendance Log</div>
                <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)' }}>
                  {historyMember.roleLabel} · Table: <code>{historyMember.table}</code>
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setHistoryMember(null)}>
                <X size={15} />
              </button>
            </div>
            <div className="modal-body" style={{ maxHeight: 400, overflowY: 'auto' }}>
              {historyRows.length === 0 ? (
                <div style={{ padding: 24, textAlign: 'center', color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>
                  No attendance logs recorded yet for this team member.
                </div>
              ) : (
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Check-In</th>
                      <th>Check-Out</th>
                      <th>Logged Via</th>
                    </tr>
                  </thead>
                  <tbody>
                    {historyRows.map(row => (
                      <tr key={row.date}>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{row.date}</td>
                        <td><span className={`badge ${STATUS_BADGE[row.status] || 'badge-slate'}`}>{row.status}</span></td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{row.checkIn || '—'}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{row.checkOut || '—'}</td>
                        <td style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>{row.via || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
