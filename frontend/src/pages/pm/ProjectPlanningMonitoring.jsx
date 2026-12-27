import { useState, useMemo } from 'react';
import {
  ClipboardList, TrendingUp, Plus, Pencil, Trash2, X,
  RefreshCw, Calendar, CheckCircle2, AlertTriangle,
  Search, MapPin, Link2, SlidersHorizontal, HardHat
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';

const PHASES = ['Planning', 'Site Prep', 'Foundation', 'Structure', 'MEP', 'Finishing', 'Execution', 'Handover'];
const TASK_STATUSES = ['Pending', 'Active', 'On Hold', 'Completed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const PROJECT_STATUSES = ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'];

const STATUS_BAR_COLORS = {
  Completed: '#22c55e',
  Active: '#3b82f6',
  'On Hold': '#f59e0b',
  Pending: '#64748b',
};

function statusBadgeClass(st) {
  if (st === 'Completed' || st === 'Active') return st === 'Completed' ? 'badge-green' : 'badge-blue';
  if (st === 'On Hold' || st === 'Planning') return 'badge-yellow';
  if (st === 'Critical' || st === 'High') return 'badge-red';
  return 'badge-grey';
}

function parseDateMs(iso) {
  const t = new Date(iso || '').getTime();
  return Number.isNaN(t) ? null : t;
}

function formatShortDate(iso) {
  if (!iso) return '-';
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export default function ProjectPlanningMonitoring({ initialTab = 'gantt' }) {
  const {
    projects,
    projectTasks = [],
    staffList = [],
    issues = [],
    equipment = [],
    addProjectTask,
    updateProjectTask,
    deleteProjectTask,
    updateProject,
    refreshAll,
  } = useApp();
  const { user, showToast } = useAuth();

  const [activeTab, setActiveTab] = useState(
    initialTab === 'monitoring' ? 'monitoring' : initialTab === 'tasks' ? 'tasks' : 'gantt'
  );
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [phaseFilter, setPhaseFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [syncing, setSyncing] = useState(false);

  // Task Modal
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({
    name: '',
    phase: 'Execution',
    assignee: '',
    startDate: '',
    endDate: '',
    progress: 0,
    status: 'Pending',
    priority: 'Medium',
    dependency: '',
    notes: '',
  });

  // Quick Project Sync Modal (updates project_management directly)
  const [showProjectSyncModal, setShowProjectSyncModal] = useState(false);
  const [projectDraft, setProjectDraft] = useState({
    status: 'Active',
    progress: 0,
    spent: 0,
    startDate: '',
    endDate: '',
  });

  const [deleteTarget, setDeleteTarget] = useState(null);

  // Order PM's own assigned projects first, while keeping ALL Admin-synced projects accessible
  const orderedProjects = useMemo(() => {
    const mine = projects.filter(p => p.pm === user?.name);
    const others = projects.filter(p => p.pm !== user?.name);
    return [...mine, ...others];
  }, [projects, user?.name]);

  const activeProject = useMemo(() => {
    if (!orderedProjects.length) return null;
    return orderedProjects.find(p => String(p.id) === String(selectedProjectId)) || orderedProjects[0];
  }, [orderedProjects, selectedProjectId]);

  const activeProjectTasks = useMemo(() => {
    if (!activeProject) return [];
    return projectTasks.filter(t => String(t.projectId) === String(activeProject.id));
  }, [projectTasks, activeProject]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeProjectTasks.filter(t => {
      if (phaseFilter !== 'all' && t.phase !== phaseFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (q) {
        const hay = `${t.name} ${t.phase} ${t.assignee} ${t.dependency} ${t.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeProjectTasks, phaseFilter, statusFilter, searchQuery]);

  // Compute exact timeline window from real project & task dates (no hardcoded weeks!)
  const timelineMeta = useMemo(() => {
    const todayMs = new Date().setHours(0, 0, 0, 0);
    const allDates = [
      parseDateMs(activeProject?.startDate),
      parseDateMs(activeProject?.endDate),
      ...activeProjectTasks.map(t => parseDateMs(t.startDate)),
      ...activeProjectTasks.map(t => parseDateMs(t.endDate)),
    ].filter(v => v !== null);

    const minMs = allDates.length > 0 ? Math.min(...allDates) : todayMs;
    const maxMs = allDates.length > 0 ? Math.max(...allDates) : todayMs + 30 * 86400000;
    const spanMs = Math.max(7 * 86400000, maxMs - minMs);

    const pctFor = (iso) => {
      const ms = parseDateMs(iso);
      if (ms === null) return 0;
      return Math.min(100, Math.max(0, ((ms - minMs) / spanMs) * 100));
    };

    const todayPct = todayMs >= minMs && todayMs <= maxMs ? ((todayMs - minMs) / spanMs) * 100 : null;

    // Generate 6 evenly spaced axis labels
    const ticks = Array.from({ length: 6 }, (_, idx) => {
      const ms = minMs + (spanMs * idx) / 5;
      return new Date(ms).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    });

    // Elapsed percentage against project start -> end
    const pStart = parseDateMs(activeProject?.startDate);
    const pEnd = parseDateMs(activeProject?.endDate);
    let elapsedPct = 0;
    if (pStart !== null && pEnd !== null && pEnd > pStart) {
      elapsedPct = Math.round(Math.min(100, Math.max(0, ((todayMs - pStart) / (pEnd - pStart)) * 100)));
    }

    return { minMs, maxMs, spanMs, pctFor, todayPct, ticks, elapsedPct };
  }, [activeProject, activeProjectTasks]);

  const budgetUsedPct = activeProject && Number(activeProject.budget) > 0
    ? Math.round((Number(activeProject.spent) / Number(activeProject.budget)) * 100)
    : 0;
  const computedTaskAvg = activeProjectTasks.length > 0
    ? Math.round(activeProjectTasks.reduce((sum, t) => sum + (Number(t.progress) || 0), 0) / activeProjectTasks.length)
    : null;
  const completedTasksCount = activeProjectTasks.filter(t => t.status === 'Completed').length;
  const activeTasksCount = activeProjectTasks.filter(t => t.status === 'Active').length;
  const isOverBudgetPace = activeProject ? budgetUsedPct > (Number(activeProject.progress) || 0) : false;
  const isBehindSchedule = activeProject ? (Number(activeProject.progress) || 0) + 10 < timelineMeta.elapsedPct && activeProject.status !== 'Completed' : false;

  const linkedIssues = activeProject
    ? issues.filter(i => i.project === activeProject.name && i.status !== 'Resolved')
    : [];
  const linkedEquipment = activeProject
    ? equipment.filter(e => e.project === activeProject.name)
    : [];

  async function handleRefreshSync() {
    setSyncing(true);
    try {
      await refreshAll?.();
      showToast('Synced projects, schedules, and tasks with database', 'success');
    } finally {
      setSyncing(false);
    }
  }

  function openAddTask() {
    if (!activeProject) return;
    const defaultStart = activeProject.startDate || new Date().toISOString().split('T')[0];
    const defaultEnd = activeProject.endDate && activeProject.endDate >= defaultStart
      ? activeProject.endDate
      : defaultStart;
    setEditingTask(null);
    setTaskForm({
      name: '',
      phase: 'Execution',
      assignee: staffList[0]?.name || user?.name || 'Unassigned',
      startDate: defaultStart,
      endDate: defaultEnd,
      progress: 0,
      status: 'Pending',
      priority: 'Medium',
      dependency: '',
      notes: '',
    });
    setShowTaskModal(true);
  }

  function openEditTask(task) {
    setEditingTask(task);
    setTaskForm({
      name: task.name || '',
      phase: task.phase || 'Execution',
      assignee: task.assignee || '',
      startDate: task.startDate || '',
      endDate: task.endDate || '',
      progress: Number(task.progress) || 0,
      status: task.status || 'Pending',
      priority: task.priority || 'Medium',
      dependency: task.dependency || '',
      notes: task.notes || '',
    });
    setShowTaskModal(true);
  }

  async function handleSaveTask(e) {
    e.preventDefault();
    if (!activeProject) return;
    if (!taskForm.name.trim() || !taskForm.startDate || !taskForm.endDate) {
      showToast('Task name, start date, and end date are required', 'error');
      return;
    }
    if (taskForm.endDate < taskForm.startDate) {
      showToast('End date cannot be earlier than start date', 'error');
      return;
    }

    if (editingTask) {
      await updateProjectTask(editingTask.id, taskForm);
      showToast(`Task "${taskForm.name}" updated & project progress synced`, 'success');
    } else {
      await addProjectTask({ ...taskForm, projectId: activeProject.id });
      showToast(`Task "${taskForm.name}" added & project progress synced`, 'success');
    }
    setShowTaskModal(false);
    setEditingTask(null);
  }

  function openProjectSync() {
    if (!activeProject) return;
    setProjectDraft({
      status: activeProject.status || 'Active',
      progress: Number(activeProject.progress) || 0,
      spent: Number(activeProject.spent) || 0,
      startDate: activeProject.startDate || '',
      endDate: activeProject.endDate || '',
    });
    setShowProjectSyncModal(true);
  }

  async function handleSaveProjectSync(e) {
    e.preventDefault();
    if (!activeProject) return;
    if (projectDraft.endDate && projectDraft.startDate && projectDraft.endDate < projectDraft.startDate) {
      showToast('Project end date cannot be earlier than start date', 'error');
      return;
    }
    const res = await updateProject(activeProject.id, {
      status: projectDraft.status,
      progress: Math.min(100, Math.max(0, Number(projectDraft.progress) || 0)),
      spent: Math.max(0, Number(projectDraft.spent) || 0),
      startDate: projectDraft.startDate,
      endDate: projectDraft.endDate,
    });
    if (res?.ok !== false) {
      showToast(`Updated "${activeProject.name}" across PM & Admin portals`, 'success');
      setShowProjectSyncModal(false);
    }
  }

  async function handleConfirmDeleteTask() {
    if (!deleteTarget) return;
    await deleteProjectTask(deleteTarget.id);
    showToast(`Deleted task "${deleteTarget.name}" & recalculated progress`, 'warning');
    setDeleteTarget(null);
  }

  if (!activeProject) {
    return (
      <div>
        <div className="page-header">
          <div className="page-title">
            <BrandMark name="Planning & Monitoring" icon={ClipboardList} variant="blue" size={32} />
            <span>Project Planning &amp; Monitoring</span>
          </div>
        </div>
        <div className="card" style={{ padding: 40, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
          No projects found in the database yet. Once the Admin adds a project in Project Management, it appears here automatically.
        </div>
      </div>
    );
  }

  return (
    <div>
      {/* Header */}
      <div className="page-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <div className="page-title">
            <BrandMark name="Planning & Monitoring" icon={ClipboardList} variant="blue" size={32} />
            <span>Project Planning &amp; Monitoring</span>
          </div>
          <div className="page-subtitle">
            Unified workflow designer, real-time Gantt schedule, and Admin-synced progress tracking
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginLeft: 'auto' }}>
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleRefreshSync} disabled={syncing}>
            <RefreshCw size={14} /> {syncing ? 'Syncing...' : 'Sync DB'}
          </button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={openProjectSync}>
            <SlidersHorizontal size={14} /> Update Project Metrics
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={openAddTask}>
            <Plus size={14} /> Add Workflow Task
          </button>
        </div>
      </div>

      {/* Project Selector Strip (Synced 1-to-1 with Admin project_management) */}
      <div className="card" style={{ padding: '14px 16px', marginBottom: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <label className="form-label" style={{ marginBottom: 0, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <HardHat size={14} /> Active Project
            </label>
            <select
              className="form-control"
              style={{ minWidth: 240, width: 'auto', paddingTop: 6, paddingBottom: 6 }}
              value={activeProject.id}
              onChange={e => {
                setSelectedProjectId(e.target.value);
                setPhaseFilter('all');
                setStatusFilter('all');
              }}
            >
              {orderedProjects.map(p => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.site} ({p.status}){p.pm === user?.name ? ' ★' : ''}
                </option>
              ))}
            </select>
            <span className={`badge ${statusBadgeClass(activeProject.status)}`}>{activeProject.status}</span>
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <MapPin size={12} /> {activeProject.site}
            </span>
            <span>{activeProject.type}</span>
            <span>PM: <strong style={{ color: 'var(--text-on-dark)' }}>{activeProject.pm}</strong></span>
            <span>Client: <strong style={{ color: 'var(--text-on-dark)' }}>{activeProject.client}</strong></span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Calendar size={12} /> {formatShortDate(activeProject.startDate)} → {formatShortDate(activeProject.endDate)}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 16 }}>
        <div className="stat-card blue">
          <div className="stat-label">Physical Progress</div>
          <div className="stat-value">{activeProject.progress}%</div>
          <div className="stat-meta">
            {computedTaskAvg !== null
              ? `Live avg of ${activeProjectTasks.length} synced task${activeProjectTasks.length !== 1 ? 's' : ''}`
              : 'Synced with project_management'}
          </div>
        </div>
        <div className={`stat-card ${isOverBudgetPace ? 'red' : 'green'}`}>
          <div className="stat-label">Budget Utilized</div>
          <div className="stat-value">{budgetUsedPct}%</div>
          <div className="stat-meta">
            ₹{(Number(activeProject.spent) / 100000).toFixed(1)}L of ₹{(Number(activeProject.budget) / 100000).toFixed(1)}L
          </div>
        </div>
        <div className={`stat-card ${isBehindSchedule ? 'yellow' : 'blue'}`}>
          <div className="stat-label">Schedule Elapsed</div>
          <div className="stat-value">{timelineMeta.elapsedPct}%</div>
          <div className="stat-meta">
            {isBehindSchedule ? 'Behind schedule pace' : 'On schedule track'}
          </div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Workflow Tasks</div>
          <div className="stat-value">{completedTasksCount}/{activeProjectTasks.length}</div>
          <div className="stat-meta">
            {activeTasksCount} active &middot; {linkedIssues.length} open issues
          </div>
        </div>
      </div>

      {/* Unified View Switcher Tabs */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {[
          { key: 'gantt', label: 'Workflow & Gantt Timeline', icon: Calendar },
          { key: 'tasks', label: `Task Designer (${activeProjectTasks.length})`, icon: ClipboardList },
          { key: 'monitoring', label: 'Real-Time Monitoring & Portfolio', icon: TrendingUp },
        ].map(t => {
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              className={`btn btn-sm ${activeTab === t.key ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setActiveTab(t.key)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Icon size={14} /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DYNAMIC DATE-DRIVEN GANTT TIMELINE */}
      {activeTab === 'gantt' && (
        <div className="card" style={{ overflowX: 'auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div className="card-title" style={{ marginBottom: 0 }}>
              Live Schedule Timeline — {activeProject.name}
            </div>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
              {Object.entries(STATUS_BAR_COLORS).map(([label, color]) => (
                <span key={label} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <span style={{ width: 10, height: 10, borderRadius: 3, background: color, display: 'inline-block' }} />
                  {label}
                </span>
              ))}
            </div>
          </div>

          {activeProjectTasks.length === 0 ? (
            <div style={{ padding: 36, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
              <Calendar size={30} style={{ opacity: 0.6, marginBottom: 8 }} />
              <div style={{ fontWeight: 700, color: 'var(--text-on-dark)', marginBottom: 4 }}>
                No workflow tasks scheduled for {activeProject.name} yet
              </div>
              <div style={{ fontSize: '0.82rem', marginBottom: 14 }}>
                Create real tasks synced with the database — no dummy Gantt data is shown.
              </div>
              <button type="button" className="btn btn-primary btn-sm" onClick={openAddTask}>
                <Plus size={14} /> Add First Workflow Task
              </button>
            </div>
          ) : (
            <div style={{ minWidth: 740 }}>
              {/* Axis Header */}
              <div style={{ display: 'flex', marginBottom: 8 }}>
                <div style={{ width: 220, flexShrink: 0, fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-on-dark-muted)' }}>
                  TASK / PHASE / ASSIGNEE
                </div>
                <div style={{ flex: 1, display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', borderBottom: '1px solid rgba(255,255,255,0.08)', paddingBottom: 4 }}>
                  {timelineMeta.ticks.map((lbl, idx) => (
                    <span key={idx}>{lbl}</span>
                  ))}
                </div>
              </div>

              {/* Dynamic Task Bars */}
              {activeProjectTasks.map(task => {
                const left = timelineMeta.pctFor(task.startDate);
                const right = timelineMeta.pctFor(task.endDate);
                const width = Math.max(4, right - left);
                const barColor = STATUS_BAR_COLORS[task.status] || '#3b82f6';
                return (
                  <div
                    key={task.id}
                    style={{ display: 'flex', alignItems: 'center', marginBottom: 8 }}
                  >
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => openEditTask(task)}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openEditTask(task); } }}
                      style={{ width: 220, flexShrink: 0, paddingRight: 12, cursor: 'pointer' }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text-on-dark)' }}>
                        {task.name}
                      </div>
                      <div style={{ fontSize: '0.71rem', color: 'var(--text-on-dark-muted)' }}>
                        {task.phase} &middot; {task.assignee}
                        {task.dependency ? ` • Dep: ${task.dependency}` : ''}
                      </div>
                    </div>

                    <div
                      style={{
                        flex: 1,
                        height: 30,
                        background: 'rgba(255,255,255,0.04)',
                        borderRadius: 6,
                        position: 'relative',
                        overflow: 'hidden',
                        border: '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      {timelineMeta.todayPct !== null && (
                        <div
                          title="Today"
                          style={{
                            position: 'absolute',
                            top: 0,
                            bottom: 0,
                            left: `${timelineMeta.todayPct}%`,
                            width: 2,
                            background: 'rgba(251,191,36,0.85)',
                            zIndex: 2,
                          }}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => openEditTask(task)}
                        title={`${task.name}: ${task.startDate} → ${task.endDate} (${task.progress}% • ${task.status})`}
                        style={{
                          position: 'absolute',
                          left: `${left}%`,
                          width: `${width}%`,
                          top: 3,
                          bottom: 3,
                          background: 'rgba(15,23,42,0.55)',
                          border: `1px solid ${barColor}`,
                          borderRadius: 5,
                          padding: 0,
                          cursor: 'pointer',
                          overflow: 'hidden',
                          display: 'flex',
                          alignItems: 'center',
                        }}
                      >
                        <div
                          style={{
                            position: 'absolute',
                            left: 0,
                            top: 0,
                            bottom: 0,
                            width: `${Math.min(100, Math.max(0, Number(task.progress) || 0))}%`,
                            background: barColor,
                            opacity: 0.9,
                          }}
                        />
                        <span
                          style={{
                            position: 'relative',
                            zIndex: 1,
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            color: '#fff',
                            paddingLeft: 6,
                            whiteSpace: 'nowrap',
                            textShadow: '0 1px 2px rgba(0,0,0,0.65)',
                          }}
                        >
                          {task.progress}%
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INTERACTIVE TASK WORKFLOW DESIGNER */}
      {activeTab === 'tasks' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              <div style={{ position: 'relative', minWidth: 220 }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-on-dark-muted)' }} />
                <input
                  className="form-control"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search task, assignee, phase..."
                  style={{ paddingLeft: 32, paddingTop: 6, paddingBottom: 6, fontSize: '0.82rem' }}
                />
              </div>
              <select
                className="form-control"
                value={phaseFilter}
                onChange={e => setPhaseFilter(e.target.value)}
                style={{ width: 155, paddingTop: 6, paddingBottom: 6, fontSize: '0.82rem' }}
              >
                <option value="all">All Phases</option>
                {PHASES.map(ph => <option key={ph} value={ph}>{ph}</option>)}
              </select>
              <select
                className="form-control"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                style={{ width: 145, paddingTop: 6, paddingBottom: 6, fontSize: '0.82rem' }}
              >
                <option value="all">All Statuses</option>
                {TASK_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
              </select>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={openAddTask}>
              <Plus size={14} /> Add Task
            </button>
          </div>

          {filteredTasks.length === 0 ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--text-on-dark-muted)', fontSize: '0.85rem' }}>
              {activeProjectTasks.length === 0
                ? `No tasks defined yet for ${activeProject.name}. Add workflow tasks to drive the Gantt chart and auto-sync progress.`
                : 'No tasks match your current filters.'}
            </div>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Task &amp; Phase</th>
                    <th>Assignee</th>
                    <th>Schedule</th>
                    <th>Priority</th>
                    <th>Progress % (Auto-Syncs)</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTasks.map(task => (
                    <tr key={task.id}>
                      <td>
                        <div style={{ fontWeight: 700 }}>{task.name}</div>
                        <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)', display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                          <span>{task.phase}</span>
                          {task.dependency && (
                            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                              <Link2 size={10} /> After: {task.dependency}
                            </span>
                          )}
                        </div>
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>{task.assignee}</td>
                      <td style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>
                        {task.startDate} → {task.endDate}
                      </td>
                      <td>
                        <span className={`badge ${statusBadgeClass(task.priority)}`}>{task.priority}</span>
                      </td>
                      <td style={{ minWidth: 165 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            step={5}
                            value={Number(task.progress) || 0}
                            onChange={e => updateProjectTask(task.id, { progress: Number(e.target.value) })}
                            style={{ flex: 1, cursor: 'pointer' }}
                          />
                          <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.78rem', minWidth: 36 }}>
                            {task.progress}%
                          </span>
                        </div>
                      </td>
                      <td>
                        <select
                          className="form-control"
                          style={{ padding: '4px 8px', fontSize: '0.78rem', minWidth: 112 }}
                          value={task.status}
                          onChange={e => updateProjectTask(task.id, { status: e.target.value })}
                        >
                          {TASK_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                        </select>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEditTask(task)}>
                            <Pencil size={12} />
                          </button>
                          <button type="button" className="btn btn-sm btn-danger" onClick={() => setDeleteTarget(task)}>
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: REAL-TIME MONITORING & PORTFOLIO */}
      {activeTab === 'monitoring' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          <div className="card-grid card-grid-2">
            <div className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                <div className="card-title" style={{ marginBottom: 0 }}>
                  Pace &amp; Variance — {activeProject.name}
                </div>
                <button type="button" className="btn btn-sm btn-secondary" onClick={openProjectSync}>
                  Update Metrics
                </button>
              </div>
              {[
                { label: 'Physical Progress', val: Number(activeProject.progress) || 0, color: '#3b82f6' },
                { label: 'Budget Utilized', val: Math.min(100, budgetUsedPct), rawLabel: `${budgetUsedPct}%`, color: isOverBudgetPace ? '#ef4444' : '#22c55e' },
                { label: 'Schedule Elapsed', val: timelineMeta.elapsedPct, color: isBehindSchedule ? '#f59e0b' : '#8b5cf6' },
              ].map(m => (
                <div key={m.label} style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 5 }}>
                    <span>{m.label}</span>
                    <strong style={{ fontFamily: 'var(--font-mono)' }}>{m.rawLabel || `${m.val}%`}</strong>
                  </div>
                  <div className="progress-bar" style={{ height: 10 }}>
                    <div className="progress-fill" style={{ width: `${m.val}%`, background: m.color }} />
                  </div>
                </div>
              ))}
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                {isOverBudgetPace && (
                  <span className="badge badge-red" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <AlertTriangle size={11} /> Budget pace exceeds physical progress
                  </span>
                )}
                {isBehindSchedule && (
                  <span className="badge badge-yellow" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <AlertTriangle size={11} /> Schedule lag detected
                  </span>
                )}
                {!isOverBudgetPace && !isBehindSchedule && (
                  <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <CheckCircle2 size={11} /> On budget &amp; schedule track
                  </span>
                )}
              </div>
            </div>

            <div className="card">
              <div className="card-title" style={{ marginBottom: 12 }}>Site Resource &amp; Risk Snapshot</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.84rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Open Issues on Site</span>
                  <strong>{linkedIssues.length}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Assigned Equipment Units</span>
                  <strong>{linkedEquipment.length}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Completed Workflow Tasks</span>
                  <strong>{completedTasksCount} / {activeProjectTasks.length}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Allocated Budget</span>
                  <strong style={{ fontFamily: 'var(--font-mono)' }}>₹{(Number(activeProject.budget) / 100000).toFixed(2)}L</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Amount Spent</span>
                  <strong style={{ fontFamily: 'var(--font-mono)' }}>₹{(Number(activeProject.spent) / 100000).toFixed(2)}L</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-on-dark-muted)' }}>Remaining Budget</span>
                  <strong style={{ fontFamily: 'var(--font-mono)' }}>
                    ₹{(Math.max(0, Number(activeProject.budget) - Number(activeProject.spent)) / 100000).toFixed(2)}L
                  </strong>
                </div>
              </div>
            </div>
          </div>

          {/* All Admin-Synced Projects Comparison Table */}
          <div className="card">
            <div className="card-title" style={{ marginBottom: 12 }}>
              Synchronized Portfolio Overview ({orderedProjects.length} Projects)
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Project</th>
                    <th>Site / Type</th>
                    <th>PM</th>
                    <th>Tasks</th>
                    <th>Progress</th>
                    <th>Budget / Spent</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {orderedProjects.map(p => {
                    const pTasks = projectTasks.filter(t => String(t.projectId) === String(p.id));
                    const pDone = pTasks.filter(t => t.status === 'Completed').length;
                    const isCurrent = String(p.id) === String(activeProject.id);
                    return (
                      <tr
                        key={p.id}
                        onClick={() => setSelectedProjectId(p.id)}
                        style={{
                          cursor: 'pointer',
                          background: isCurrent ? 'rgba(59,130,246,0.12)' : undefined,
                        }}
                      >
                        <td style={{ fontWeight: 700 }}>{p.name}</td>
                        <td style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>{p.site} &middot; {p.type}</td>
                        <td style={{ fontSize: '0.8rem' }}>{p.pm}</td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{pDone}/{pTasks.length}</td>
                        <td style={{ minWidth: 110 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                            <div className="progress-bar" style={{ flex: 1 }}>
                              <div className="progress-fill" style={{ width: `${p.progress}%` }} />
                            </div>
                            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700 }}>{p.progress}%</span>
                          </div>
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                          ₹{(Number(p.budget) / 100000).toFixed(1)}L / ₹{(Number(p.spent) / 100000).toFixed(1)}L
                        </td>
                        <td><span className={`badge ${statusBadgeClass(p.status)}`}>{p.status}</span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Workflow Task Modal */}
      {showTaskModal && (
        <div className="modal-overlay" onClick={() => setShowTaskModal(false)}>
          <div className="modal-box" style={{ maxWidth: 600 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                {editingTask ? 'Edit Workflow Task' : 'Add Workflow Task'}
              </div>
              <button type="button" className="btn-icon" onClick={() => setShowTaskModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveTask}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Task Name *</label>
                  <input
                    className="form-control"
                    value={taskForm.name}
                    onChange={e => setTaskForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="e.g., RCC Column & Slab Level 3"
                    required
                  />
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Workflow Phase</label>
                    <select className="form-control" value={taskForm.phase} onChange={e => setTaskForm(f => ({ ...f, phase: e.target.value }))}>
                      {PHASES.map(ph => <option key={ph} value={ph}>{ph}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Assigned Staff Member</label>
                    <select className="form-control" value={taskForm.assignee} onChange={e => setTaskForm(f => ({ ...f, assignee: e.target.value }))}>
                      <option value="Unassigned">Unassigned</option>
                      {staffList.map(u => <option key={u.id} value={u.name}>{u.name} ({u.role})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date *</label>
                    <InfraDatePicker
                      value={taskForm.startDate}
                      onChange={iso => setTaskForm(f => ({ ...f, startDate: iso }))}
                      ariaLabel="Task Start Date"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">End Date *</label>
                    <InfraDatePicker
                      value={taskForm.endDate}
                      minDate={taskForm.startDate || undefined}
                      onChange={iso => setTaskForm(f => ({ ...f, endDate: iso }))}
                      ariaLabel="Task End Date"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-control" value={taskForm.status} onChange={e => setTaskForm(f => ({ ...f, status: e.target.value }))}>
                      {TASK_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Priority</label>
                    <select className="form-control" value={taskForm.priority} onChange={e => setTaskForm(f => ({ ...f, priority: e.target.value }))}>
                      {PRIORITIES.map(pr => <option key={pr} value={pr}>{pr}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Completion Progress ({taskForm.progress}%)</label>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={taskForm.progress}
                      onChange={e => setTaskForm(f => ({ ...f, progress: Number(e.target.value) }))}
                      style={{ width: '100%', marginTop: 8 }}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Depends On (Optional)</label>
                    <select className="form-control" value={taskForm.dependency} onChange={e => setTaskForm(f => ({ ...f, dependency: e.target.value }))}>
                      <option value="">None</option>
                      {activeProjectTasks
                        .filter(t => !editingTask || t.id !== editingTask.id)
                        .map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Notes / Deliverable</label>
                  <textarea
                    className="form-control"
                    rows={2}
                    value={taskForm.notes}
                    onChange={e => setTaskForm(f => ({ ...f, notes: e.target.value }))}
                    placeholder="Site milestone checks, material prerequisites..."
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowTaskModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingTask ? 'Save & Sync' : 'Add & Sync'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Project Metrics Modal (Direct Sync to project_management) */}
      {showProjectSyncModal && (
        <div className="modal-overlay" onClick={() => setShowProjectSyncModal(false)}>
          <div className="modal-box" style={{ maxWidth: 480 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Update Project Metrics</div>
              <button type="button" className="btn-icon" onClick={() => setShowProjectSyncModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSaveProjectSync}>
              <div className="modal-body">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginBottom: 12 }}>
                  Changes saved here write directly to <strong>project_management</strong> and appear identically on the Admin Panel.
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select className="form-control" value={projectDraft.status} onChange={e => setProjectDraft(f => ({ ...f, status: e.target.value }))}>
                      {PROJECT_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Progress %</label>
                    <input
                      className="form-control"
                      type="number"
                      min={0}
                      max={100}
                      value={projectDraft.progress}
                      onChange={e => setProjectDraft(f => ({ ...f, progress: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Spent Amount (₹)</label>
                    <input
                      className="form-control"
                      type="number"
                      min={0}
                      value={projectDraft.spent}
                      onChange={e => setProjectDraft(f => ({ ...f, spent: e.target.value }))}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Start Date</label>
                    <InfraDatePicker
                      value={projectDraft.startDate}
                      onChange={iso => setProjectDraft(f => ({ ...f, startDate: iso }))}
                      ariaLabel="Project Start Date"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Target End Date</label>
                  <InfraDatePicker
                    value={projectDraft.endDate}
                    minDate={projectDraft.startDate || undefined}
                    onChange={iso => setProjectDraft(f => ({ ...f, endDate: iso }))}
                    ariaLabel="Project End Date"
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowProjectSyncModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Sync to Database</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Task Confirm */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={() => setDeleteTarget(null)}>
          <div className="modal-box" style={{ maxWidth: 420 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ color: '#fca5a5' }}>Delete Workflow Task</div>
              <button type="button" className="btn-icon" onClick={() => setDeleteTarget(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body" style={{ fontSize: '0.86rem' }}>
              Delete <strong>{deleteTarget.name}</strong> from {activeProject.name}? Parent project progress will be recalculated automatically from remaining tasks.
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button type="button" className="btn btn-danger" onClick={handleConfirmDeleteTask}>Delete Task</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
