import { useState } from 'react';
import { Calendar, CheckCircle2, Clock, UserCheck, Plus, Search, X, History } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { ROLE_LABELS } from '../../data/mockData';
import InfraDatePicker from '../../components/common/InfraDatePicker';

function createAuditId(offset = 0) {
  return Date.now() + offset + Math.random();
}

const STAFF_ATT_KEY = 'infratrack_staff_attendance_v1';
const STAFF_ATT_HISTORY_KEY = 'infratrack_staff_attendance_history_v1';

const STATUS_BADGE = {
  Present: 'badge-green',
  Late: 'badge-yellow',
  'Half-Day': 'badge-blue',
  Absent: 'badge-red',
};

function loadStaffAttendance() {
  try {
    const raw = JSON.parse(localStorage.getItem(STAFF_ATT_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function saveStaffAttendance(map) {
  try {
    localStorage.setItem(STAFF_ATT_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}

function loadAttendanceHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(STAFF_ATT_HISTORY_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

function saveAttendanceHistory(list) {
  try {
    localStorage.setItem(STAFF_ATT_HISTORY_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export default function EmployeeAttendance() {
  const { users } = useApp();
  const { user, showToast } = useAuth();
  const { settings } = useSettings();
  const defaultCheckIn = settings?.workflows?.attendanceDefaultCheckIn || '09:00 AM';
  const staffList = users.filter(u => u.role !== 'client');

  const todayStr = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [search, setSearch] = useState('');
  const [recordsByDate, setRecordsByDate] = useState(loadStaffAttendance);
  const [attHistory, setAttHistory] = useState(loadAttendanceHistory);
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyFilterDate, setHistoryFilterDate] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState({
    userId: staffList[0]?.id || '',
    date: todayStr,
    status: 'Present',
    checkIn: defaultCheckIn,
    remarks: '',
  });

  const dayMap = recordsByDate[selectedDate] || {};

  function getRecord(userId) {
    return dayMap[String(userId)] || { status: 'Present', checkIn: defaultCheckIn, remarks: '' };
  }

  function appendHistory(entries) {
    const list = Array.isArray(entries) ? entries : [entries];
    setAttHistory(prev => {
      const next = [...list, ...prev].slice(0, 500);
      saveAttendanceHistory(next);
      return next;
    });
  }

  function updateEmployeeStatus(userId, status, checkInOverride, remarksOverride) {
    const existing = getRecord(userId);
    const checkIn = checkInOverride !== undefined ? checkInOverride : (status === 'Absent' ? '-' : existing.checkIn || defaultCheckIn);
    const remarks = remarksOverride !== undefined ? remarksOverride : existing.remarks || '';
    const nextDay = {
      ...dayMap,
      [String(userId)]: { status, checkIn, remarks },
    };
    const next = { ...recordsByDate, [selectedDate]: nextDay };
    setRecordsByDate(next);
    saveStaffAttendance(next);

    const emp = staffList.find(u => String(u.id) === String(userId));
    appendHistory({
      id: createAuditId(),
      action: 'Updated',
      employeeName: emp?.name || `Staff #${userId}`,
      role: emp?.role || 'staff',
      roleLabel: emp?.roleLabel || '',
      date: selectedDate,
      status,
      checkIn,
      remarks,
      performedBy: user?.name || 'Admin',
      timestamp: new Date().toISOString(),
    });
  }

  function markAllPresent() {
    const nextDay = { ...dayMap };
    const nowIso = new Date().toISOString();
    const logEntries = [];
    staffList.forEach((u, idx) => {
      nextDay[String(u.id)] = { status: 'Present', checkIn: defaultCheckIn, remarks: '' };
      logEntries.push({
        id: createAuditId(idx),
        action: 'Bulk Marked',
        employeeName: u.name,
        role: u.role,
        roleLabel: u.roleLabel || '',
        date: selectedDate,
        status: 'Present',
        checkIn: defaultCheckIn,
        remarks: 'Mark All Present',
        performedBy: user?.name || 'Admin',
        timestamp: nowIso,
      });
    });
    const next = { ...recordsByDate, [selectedDate]: nextDay };
    setRecordsByDate(next);
    saveStaffAttendance(next);
    appendHistory(logEntries);
    showToast(`Marked all ${staffList.length} staff members Present for ${selectedDate}`, 'success');
  }

  function handleAddAttendance(e) {
    e.preventDefault();
    const targetUser = staffList.find(u => String(u.id) === String(addForm.userId));
    if (!targetUser) {
      showToast('Please select an employee', 'error');
      return;
    }
    const targetDate = addForm.date || selectedDate;
    const checkIn = addForm.status === 'Absent' ? '-' : (addForm.checkIn || defaultCheckIn);
    const remarks = addForm.remarks.trim();
    const existingDateMap = recordsByDate[targetDate] || {};
    const next = {
      ...recordsByDate,
      [targetDate]: {
        ...existingDateMap,
        [String(targetUser.id)]: {
          status: addForm.status,
          checkIn,
          remarks,
        },
      },
    };
    setRecordsByDate(next);
    saveStaffAttendance(next);
    appendHistory({
      id: createAuditId(),
      action: 'Added',
      employeeName: targetUser.name,
      role: targetUser.role,
      roleLabel: targetUser.roleLabel || '',
      date: targetDate,
      status: addForm.status,
      checkIn,
      remarks,
      performedBy: user?.name || 'Admin',
      timestamp: new Date().toISOString(),
    });
    setSelectedDate(targetDate);
    setShowAddModal(false);
    showToast(`Attendance saved for ${targetUser.name} (${addForm.status})`, 'success');
  }

  const filteredStaff = staffList.filter(u =>
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    (u.roleLabel || ROLE_LABELS[u.role] || u.role).toLowerCase().includes(search.toLowerCase())
  );

  const counts = staffList.reduce(
    (acc, u) => {
      const st = getRecord(u.id).status;
      acc[st] = (acc[st] || 0) + 1;
      return acc;
    },
    { Present: 0, Late: 0, 'Half-Day': 0, Absent: 0 }
  );

  return (
    <div>
      {/* Controls Row */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Calendar size={16} color="var(--col-mortar-light)" />
            <InfraDatePicker
              compact
              value={selectedDate}
              onChange={(iso) => setSelectedDate(iso)}
              ariaLabel="Attendance Date"
              style={{ width: 148 }}
            />
          </div>
          <div className="search-bar" style={{ minWidth: 210 }}>
            <Search size={15} color="var(--text-on-dark-muted)" />
            <input
              placeholder="Search employee or role..."
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowHistoryModal(true)}>
            <History size={14} /> Attendance History ({attHistory.length})
          </button>
          <button type="button" className="btn btn-secondary btn-sm" onClick={markAllPresent}>
            <UserCheck size={14} /> Mark All Present
          </button>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setAddForm({
                userId: staffList[0]?.id || '',
                date: selectedDate,
                status: 'Present',
                checkIn: defaultCheckIn,
                remarks: '',
              });
              setShowAddModal(true);
            }}
          >
            <Plus size={14} /> Add Employee Attendance
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 18 }}>
        <div className="stat-card green">
          <div className="stat-label">Present</div>
          <div className="stat-value">{counts.Present}</div>
          <div className="stat-meta">of {staffList.length} staff</div>
        </div>
        <div className="stat-card yellow">
          <div className="stat-label">Late</div>
          <div className="stat-value">{counts.Late}</div>
          <div className="stat-meta">{selectedDate}</div>
        </div>
        <div className="stat-card blue">
          <div className="stat-label">Half-Day</div>
          <div className="stat-value">{counts['Half-Day']}</div>
          <div className="stat-meta">{selectedDate}</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Absent</div>
          <div className="stat-value">{counts.Absent}</div>
          <div className="stat-meta">{selectedDate}</div>
        </div>
      </div>

      {/* Attendance Table */}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Employee</th>
              <th>Role</th>
              <th>Check-In</th>
              <th>Status</th>
              <th>Remarks</th>
              <th>Mark Attendance</th>
            </tr>
          </thead>
          <tbody>
            {filteredStaff.map(u => {
              const rec = getRecord(u.id);
              return (
                <tr key={u.id}>
                  <td style={{ fontWeight: 700 }}>{u.name}</td>
                  <td><span className="badge badge-blue">{u.roleLabel || ROLE_LABELS[u.role] || u.role}</span></td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>
                      <Clock size={12} /> {rec.checkIn || '-'}
                    </span>
                  </td>
                  <td><span className={`badge ${STATUS_BADGE[rec.status] || 'badge-grey'}`}>{rec.status}</span></td>
                  <td style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>{rec.remarks || '-'}</td>
                  <td>
                    <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                      {['Present', 'Late', 'Half-Day', 'Absent'].map(st => (
                        <button
                          key={st}
                          type="button"
                          className={`btn btn-sm ${rec.status === st ? 'btn-primary' : 'btn-secondary'}`}
                          style={{ padding: '4px 8px', fontSize: '0.72rem' }}
                          onClick={() => {
                            updateEmployeeStatus(u.id, st);
                            showToast(`${u.name} marked ${st}`, 'success');
                          }}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Add Employee Attendance Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-box modal-compact" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <CheckCircle2 size={16} />
                <span>Add Employee Attendance</span>
              </div>
              <button className="btn-icon" onClick={() => setShowAddModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleAddAttendance}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Employee *</label>
                  <select
                    className="form-control"
                    value={addForm.userId}
                    onChange={e => setAddForm(f => ({ ...f, userId: e.target.value }))}
                    required
                  >
                    {staffList.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name} ({u.roleLabel || ROLE_LABELS[u.role] || u.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="modal-grid-2">
                  <div className="form-group">
                    <label className="form-label">Date *</label>
                    <InfraDatePicker
                      value={addForm.date}
                      onChange={(iso) => setAddForm(f => ({ ...f, date: iso }))}
                      ariaLabel="New Attendance Date"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status *</label>
                    <select
                      className="form-control"
                      value={addForm.status}
                      onChange={e => setAddForm(f => ({ ...f, status: e.target.value }))}
                    >
                      {['Present', 'Late', 'Half-Day', 'Absent'].map(s => (
                        <option key={s} value={s}>{s}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Check-In Time</label>
                  <input
                    className="form-control"
                    value={addForm.checkIn}
                    onChange={e => setAddForm(f => ({ ...f, checkIn: e.target.value }))}
                    placeholder="e.g. 09:00 AM"
                    disabled={addForm.status === 'Absent'}
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Remarks (optional)</label>
                  <input
                    className="form-control"
                    value={addForm.remarks}
                    onChange={e => setAddForm(f => ({ ...f, remarks: e.target.value }))}
                    placeholder="Site shift, leave reason, etc."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Attendance</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Attendance History Modal */}
      {showHistoryModal && (
        <div className="modal-overlay" onClick={() => setShowHistoryModal(false)}>
          <div className="modal-box" style={{ maxWidth: 860 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <History size={16} />
                <span>Employee Attendance History</span>
              </div>
              <button className="btn-icon" onClick={() => setShowHistoryModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>Filter by Date:</span>
                  <InfraDatePicker
                    compact
                    value={historyFilterDate}
                    onChange={(iso) => setHistoryFilterDate(iso)}
                    ariaLabel="Filter Attendance History by Date"
                    style={{ width: 148 }}
                  />
                  {historyFilterDate && (
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => setHistoryFilterDate('')}>
                      Clear Date
                    </button>
                  )}
                </div>
                {attHistory.length > 0 && (
                  <button
                    type="button"
                    className="btn btn-sm btn-danger"
                    onClick={() => {
                      setAttHistory([]);
                      saveAttendanceHistory([]);
                      showToast('Attendance history cleared', 'warning');
                    }}
                  >
                    Clear History
                  </button>
                )}
              </div>

              {attHistory.filter(h => !historyFilterDate || h.date === historyFilterDate).length === 0 ? (
                <div style={{ textAlign: 'center', padding: 32, color: 'var(--text-on-dark-muted)', fontSize: '0.86rem' }}>
                  No attendance history recorded yet. Mark or add employee attendance to see history here.
                </div>
              ) : (
                <div className="table-wrap" style={{ maxHeight: 380, overflowY: 'auto' }}>
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Logged At</th>
                        <th>Employee</th>
                        <th>Role</th>
                        <th>Att. Date</th>
                        <th>Status</th>
                        <th>Check-In</th>
                        <th>Remarks</th>
                        <th>By</th>
                      </tr>
                    </thead>
                    <tbody>
                      {attHistory
                        .filter(h => !historyFilterDate || h.date === historyFilterDate)
                        .map(h => (
                          <tr key={h.id}>
                            <td className="text-xs text-muted">{new Date(h.timestamp).toLocaleString('en-IN')}</td>
                            <td style={{ fontWeight: 600 }}>{h.employeeName}</td>
                            <td><span className="badge badge-blue">{h.roleLabel || ROLE_LABELS[h.role] || h.role}</span></td>
                            <td>{h.date}</td>
                            <td><span className={`badge ${STATUS_BADGE[h.status] || 'badge-grey'}`}>{h.status}</span></td>
                            <td className="text-xs">{h.checkIn}</td>
                            <td className="text-xs text-muted">{h.remarks || '-'}</td>
                            <td className="text-xs">{h.performedBy}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
