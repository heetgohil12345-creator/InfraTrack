import { useState, useMemo, useRef, useCallback } from 'react';
import {
  FileText, Download, Printer, Calendar, Users, Wallet, ClipboardList,
  Layers, Package, Truck, ShieldCheck, Camera, CreditCard,
  Maximize2, X, History, CheckCircle2, AlertTriangle
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ROLE_LABELS } from '../../data/mockData';
import { useIsMobile } from '../../hooks/useIsMobile';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';
import {
  DEFAULT_SITE_LOCATIONS,
  loadCustomLocations,
  addCustomLocationValue,
  mergeLocationOptions,
} from '../../utils/locations';
import { ExecutiveFilterBar } from '../../components/common/ModularDashboard';

const STAFF_ATT_KEY = 'infratrack_staff_attendance_v1';

const REPORT_TYPES = [
  { key: 'all', label: 'All-in-One Suite', desc: 'Complete executive packet across all active modules & UI screenshots', icon: Layers },
  { key: 'projects', label: 'Project Management', desc: 'Active sites, budget vs spent utilization & delivery progress', icon: ClipboardList },
  { key: 'inventory', label: 'Manage Inventory', desc: 'Site stock balances, reorder alerts, suppliers & valuation', icon: Package },
  { key: 'equipment', label: 'Equipment Status', desc: 'Fleet units, exact physical locations & maintenance status', icon: Truck },
  { key: 'payments', label: 'Payment Details', desc: 'Vendor invoices, payment modes & settlement ledger', icon: CreditCard },
  { key: 'safety', label: 'Safety Checklist', desc: 'Site safety audit score & critical rule compliance', icon: ShieldCheck },
  { key: 'attendance', label: 'Attendance', desc: 'Daily staff presence, check-ins & worker attendance logs', icon: Calendar },
  { key: 'salary', label: 'Manage Salary', desc: 'Compensation breakdown, bonuses, deductions & net pay', icon: Wallet },
  { key: 'staff', label: 'Staff Directory', desc: 'Role distribution & verified directory roster', icon: Users },
];

function loadStaffAttMap() {
  try {
    const raw = JSON.parse(localStorage.getItem(STAFF_ATT_KEY) || '{}');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
}

function ExecutiveDonut({ title, segments, subtitle }) {
  const total = segments.reduce((sum, s) => sum + s.val, 0);
  const r = 46;
  const cx = 56;
  const cy = 56;
  const circumference = 2 * Math.PI * r;
  const COLORS = ['var(--chart-c1)', 'var(--chart-c2)', 'var(--chart-c3)', 'var(--chart-c4)', 'var(--chart-c5)'];

  const computed = segments.reduce((acc, s, idx) => {
    const prevOffset = acc.length > 0 ? acc[acc.length - 1].nextOffset : 0;
    const pct = total > 0 ? s.val / total : 0;
    const dash = pct * circumference;
    const gap = circumference - dash;
    acc.push({
      ...s,
      dash,
      gap,
      currentOffset: prevOffset,
      nextOffset: prevOffset + pct,
      color: COLORS[idx % COLORS.length],
    });
    return acc;
  }, []);

  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 12 }}>
        <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>{title}</div>
        {subtitle && <span style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>{subtitle}</span>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <svg width="112" height="112" viewBox="0 0 112 112" style={{ flexShrink: 0 }} className="donut-svg">
          <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="14" />
          {total > 0 && computed.map((s, i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill="none"
              stroke={s.color}
              strokeWidth="14"
              strokeDasharray={`${s.dash} ${s.gap}`}
              strokeDashoffset={-s.currentOffset * circumference}
              transform="rotate(-90 56 56)"
            />
          ))}
          <text x="56" y="60" textAnchor="middle" fill="var(--text-on-dark)" fontSize="16" fontWeight="800">
            {total}
          </text>
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1, minWidth: 115 }}>
          {computed.map(s => (
            <div key={s.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.78rem' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-on-dark-muted)' }}>
                <span style={{ width: 9, height: 9, borderRadius: '50%', background: s.color, display: 'inline-block' }} />
                {s.label}
              </span>
              <strong style={{ fontFamily: 'var(--font-mono)' }}>{s.val}</strong>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function ExecutiveBarChart({ title, bars }) {
  const maxVal = Math.max(1, ...bars.map(b => b.val));
  const BAR_COLORS = ['var(--chart-c1)', 'var(--chart-c2)', 'var(--chart-c3)', 'var(--chart-c4)', 'var(--chart-c5)'];

  return (
    <div className="card" style={{ padding: 16 }}>
      <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 12 }}>{title}</div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 124, paddingTop: 18, borderBottom: '1px solid rgba(148,163,184,0.18)' }}>
        {bars.map((b, i) => (
          <div key={b.label} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', height: '100%', justifyContent: 'flex-end' }}>
            <span style={{ fontSize: '0.72rem', fontWeight: 700, fontFamily: 'var(--font-mono)', marginBottom: 4 }}>{b.val}</span>
            <div
              style={{
                width: '70%',
                maxWidth: 32,
                height: `${Math.max(10, (b.val / maxVal) * 76)}%`,
                background: BAR_COLORS[i % BAR_COLORS.length],
                borderRadius: '6px 6px 0 0',
                transition: 'height 0.25s ease',
              }}
            />
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
        {bars.map(b => (
          <div key={b.label} style={{ flex: 1, textAlign: 'center', fontSize: '0.7rem', color: 'var(--text-on-dark-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {b.label}
          </div>
        ))}
      </div>
    </div>
  );
}

function ReportItemCard({ title, subtitle, badgeText, badgeClass = 'badge-blue', meta = [], extra = null }) {
  return (
    <div className="reports-item-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 700, fontSize: '0.94rem', lineHeight: 1.3, wordBreak: 'break-word' }}>{title}</div>
          {subtitle && (
            <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', marginTop: 3, wordBreak: 'break-word' }}>
              {subtitle}
            </div>
          )}
        </div>
        {badgeText && (
          <span className={`badge ${badgeClass}`} style={{ flexShrink: 0 }}>{badgeText}</span>
        )}
      </div>

      {extra}

      {meta.length > 0 && (
        <div className="reports-item-meta-grid">
          {meta.map(([label, val, accent]) => (
            <div key={label} style={{ minWidth: 0 }}>
              <div style={{ fontSize: '0.67rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-on-dark-muted)' }}>
                {label}
              </div>
              <div
                className="text-mono"
                style={{
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  marginTop: 2,
                  color: accent || 'var(--text-on-dark)',
                  wordBreak: 'break-word',
                }}
              >
                {val}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ReportModuleSection({
  icon,
  variant = 'blue',
  title,
  subtitle,
  items,
  expanded,
  onToggleExpand,
  emptyText = 'No matching records for the active filter.',
  renderItem,
}) {
  const previewLimit = 6;
  const visible = expanded ? items : items.slice(0, previewLimit);

  return (
    <section className="card" style={{ padding: '22px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BrandMark name={title} icon={icon} variant={variant} size={34} radius={10} />
          <div>
            <div className="card-title" style={{ marginBottom: 2 }}>{title}</div>
            {subtitle && (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>{subtitle}</div>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="badge badge-blue text-mono" style={{ padding: '5px 11px' }}>
            {items.length} record{items.length === 1 ? '' : 's'}
          </span>
          {items.length > previewLimit && (
            <button type="button" className="btn btn-sm btn-secondary" onClick={onToggleExpand}>
              {expanded ? 'Show Compact' : `Show All (${items.length})`}
            </button>
          )}
        </div>
      </div>

      {items.length === 0 ? (
        <div className="empty-state" style={{ padding: '28px 16px' }}>
          <div className="empty-state-text">{emptyText}</div>
        </div>
      ) : (
        <div className="reports-module-card-grid">
          {visible.map(renderItem)}
        </div>
      )}
    </section>
  );
}

export default function GenerateReports() {
  const isMobile = useIsMobile();
  const {
    users, salaries, projects, inventory, equipment, payments,
    checklist, appointments, enquiries, attendance, issues, branches,
    reportLogs, logGeneratedReport,
  } = useApp();
  const { user, showToast } = useAuth();
  const isAdmin = user?.role === 'admin';

  const todayStr = new Date().toISOString().split('T')[0];
  const monthStart = `${todayStr.slice(0, 7)}-01`;

  const [reportType, setReportType] = useState(null);
  const [locationFilter, setLocationFilter] = useState('all');
  const [customLocations, setCustomLocations] = useState(() => loadCustomLocations());
  const [dateMode, setDateMode] = useState('single'); // 'single' | 'range' | 'all'
  const [specificDate, setSpecificDate] = useState(todayStr);
  const [fromDate, setFromDate] = useState(monthStart);
  const [toDate, setToDate] = useState(todayStr);
  const [searchQuery, setSearchQuery] = useState('');
  const [screenshots, setScreenshots] = useState([]);
  const [capturing, setCapturing] = useState(false);
  const [zoomShot, setZoomShot] = useState(null);
  const [showExportHistory, setShowExportHistory] = useState(false);
  const [expandedSections, setExpandedSections] = useState({});

  const toggleSectionExpand = (key) => {
    setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const executivePreviewRef = useRef(null);
  const operationsBoardRef = useRef(null);

  const staffUsers = useMemo(() => users.filter(u => u.role !== 'client'), [users]);

  const allLocations = useMemo(() => mergeLocationOptions(
    DEFAULT_SITE_LOCATIONS,
    customLocations,
    (branches || []).map(b => b.name),
    projects.map(p => p.site),
    inventory.map(i => i.location),
    payments.map(p => p.location),
    equipment.map(e => e.physicalLocation)
  ), [customLocations, branches, projects, inventory, payments, equipment]);

  function handleAddLocation(rawVal) {
    const res = addCustomLocationValue(rawVal, customLocations);
    if (!res.ok) {
      showToast(res.error, 'error');
      return false;
    }
    setCustomLocations(res.list);
    setLocationFilter(res.value);
    showToast(`Added location "${res.value}" to reports filter!`, 'success');
    return true;
  }

  const matchesLocation = useCallback((text) => {
    if (locationFilter === 'all') return true;
    const t = String(text || '').toLowerCase();
    const f = locationFilter.toLowerCase();
    return t === f || t.includes(f) || f.includes(t);
  }, [locationFilter]);

  const matchesDate = useCallback((dateStr) => {
    if (dateMode === 'all') return true;
    const d = (dateStr || '').slice(0, 10);
    if (!d) return false;
    if (dateMode === 'single') return d === specificDate;
    if (dateMode === 'range') {
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    }
    return true;
  }, [dateMode, specificDate, fromDate, toDate]);

  const q = searchQuery.trim().toLowerCase();

  const attendanceRows = useMemo(() => {
    const map = loadStaffAttMap();
    const rows = [];
    Object.keys(map).sort().reverse().forEach(d => {
      if (!matchesDate(d)) return;
      const dayObj = map[d] || {};
      staffUsers.forEach(u => {
        const rec = dayObj[String(u.id)];
        if (rec) {
          rows.push({
            date: d, name: u.name, role: u.roleLabel || ROLE_LABELS[u.role] || u.role,
            status: rec.status || 'Present', checkIn: rec.checkIn || '-', remarks: rec.remarks || '-',
          });
        }
      });
    });

    if (rows.length === 0 && dateMode === 'single') {
      staffUsers.forEach(u => {
        rows.push({
          date: specificDate, name: u.name, role: u.roleLabel || ROLE_LABELS[u.role] || u.role,
          status: 'Present', checkIn: '09:00 AM', remarks: 'Scheduled Shift',
        });
      });
    }
    return q ? rows.filter(r => r.name.toLowerCase().includes(q) || r.role.toLowerCase().includes(q) || r.status.toLowerCase().includes(q)) : rows;
  }, [staffUsers, dateMode, specificDate, matchesDate, q]);

  const filteredWorkerAttendance = useMemo(() => attendance.filter(a => matchesDate(a.date)), [attendance, matchesDate]);

  const salaryRows = useMemo(() => {
    const list = dateMode === 'all'
      ? salaries
      : salaries.filter(s => {
          const dateCandidate = (s.paidAt || '').slice(0, 10) || (s.month ? `${s.month}-07` : '');
          return matchesDate(dateCandidate);
        });
    const base = list.length > 0 ? list : salaries;
    return q ? base.filter(s => s.name.toLowerCase().includes(q) || (s.role || '').toLowerCase().includes(q) || (s.status || '').toLowerCase().includes(q)) : base;
  }, [salaries, dateMode, matchesDate, q]);

  const filteredStaffRows = useMemo(() => {
    const base = dateMode === 'all'
      ? staffUsers
      : (() => {
          const byCreated = staffUsers.filter(u => matchesDate((u.createdAt || '').slice(0, 10)));
          return byCreated.length > 0 ? byCreated : staffUsers;
        })();
    return q ? base.filter(u => u.name.toLowerCase().includes(q) || (u.roleLabel || ROLE_LABELS[u.role] || u.role).toLowerCase().includes(q) || (u.department || '').toLowerCase().includes(q)) : base;
  }, [staffUsers, dateMode, matchesDate, q]);

  const filteredProjects = useMemo(() => {
    const byLoc = projects.filter(p => matchesLocation(p.site));
    const base = dateMode === 'all'
      ? byLoc
      : (() => {
          const matched = byLoc.filter(p => matchesDate(p.startDate) || matchesDate(p.endDate));
          return matched.length > 0 ? matched : byLoc;
        })();
    return q ? base.filter(p => p.name.toLowerCase().includes(q) || p.site.toLowerCase().includes(q) || p.pm.toLowerCase().includes(q)) : base;
  }, [projects, dateMode, matchesDate, matchesLocation, q]);

  const filteredInventory = useMemo(() => {
    const byLoc = inventory.filter(i => matchesLocation(i.location));
    return q
      ? byLoc.filter(i => i.name.toLowerCase().includes(q) || (i.category || '').toLowerCase().includes(q) || (i.supplier || '').toLowerCase().includes(q))
      : byLoc;
  }, [inventory, matchesLocation, q]);

  const filteredEquipment = useMemo(() => {
    const byLoc = equipment.filter(e => matchesLocation(e.physicalLocation) || matchesLocation(e.project));
    return q
      ? byLoc.filter(e => e.name.toLowerCase().includes(q) || (e.type || '').toLowerCase().includes(q) || (e.physicalLocation || '').toLowerCase().includes(q))
      : byLoc;
  }, [equipment, matchesLocation, q]);

  const filteredPayments = useMemo(() => {
    const byLoc = payments.filter(p => matchesLocation(p.location));
    return q
      ? byLoc.filter(p => (p.invoice || '').toLowerCase().includes(q) || (p.party || '').toLowerCase().includes(q) || (p.status || '').toLowerCase().includes(q))
      : byLoc;
  }, [payments, matchesLocation, q]);

  const filteredSafety = useMemo(() => {
    return q ? checklist.filter(c => c.item.toLowerCase().includes(q) || c.category.toLowerCase().includes(q)) : checklist;
  }, [checklist, q]);

  const roleBreakdown = useMemo(() => {
    const counts = {};
    staffUsers.forEach(u => {
      const label = u.roleLabel || ROLE_LABELS[u.role] || u.role;
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts);
  }, [staffUsers]);

  const filteredAppointments = useMemo(() => appointments.filter(a => matchesDate(a.date)), [appointments, matchesDate]);
  const filteredEnquiries = useMemo(() => enquiries.filter(e => matchesDate(e.date)), [enquiries, matchesDate]);

  const dateLabel =
    dateMode === 'single'
      ? `Date: ${specificDate}`
      : dateMode === 'range'
      ? `Range: ${fromDate || '...'} to ${toDate || '...'}`
      : 'All Dates';
  const locLabel = locationFilter === 'all' ? 'All Locations' : locationFilter;

  const totalBudget = filteredProjects.reduce((sum, p) => sum + (Number(p.budget) || 0), 0);
  const totalSpent = filteredProjects.reduce((sum, p) => sum + (Number(p.spent) || 0), 0);
  const totalInventoryValue = filteredInventory.reduce((sum, i) => sum + (Number(i.qty) || 0) * (Number(i.price) || 0), 0);
  const totalPaymentsAmount = filteredPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const totalNetSalary = salaryRows.reduce((sum, s) => sum + ((Number(s.base) || 0) + (Number(s.allowance) || 0) - (Number(s.deduction) || 0)), 0);

  const presentCount = attendanceRows.filter(r => r.status === 'Present').length;
  const lateCount = attendanceRows.filter(r => r.status === 'Late').length;
  const halfDayCount = attendanceRows.filter(r => r.status === 'Half-Day').length;
  const absentCount = attendanceRows.filter(r => r.status === 'Absent').length;
  const lowStockCount = filteredInventory.filter(i => i.qty <= i.minQty * 1.3).length;
  const operationalEqCount = filteredEquipment.filter(e => e.status === 'Operational' || e.status === 'In Use').length;
  const safetyCompliancePct = filteredSafety.length > 0 ? Math.round((filteredSafety.filter(c => c.checked).length / filteredSafety.length) * 100) : 0;

  const activeReportMeta = REPORT_TYPES.find(r => r.key === reportType) || REPORT_TYPES[0];

  const moduleCounts = {
    all: filteredProjects.length + filteredInventory.length + filteredEquipment.length + filteredPayments.length,
    projects: filteredProjects.length,
    inventory: filteredInventory.length,
    equipment: filteredEquipment.length,
    payments: filteredPayments.length,
    safety: filteredSafety.length,
    attendance: attendanceRows.length,
    salary: salaryRows.length,
    staff: filteredStaffRows.length,
  };

  function resetFilters() {
    setReportType(null);
    setLocationFilter('all');
    setDateMode('single');
    setSpecificDate(todayStr);
    setFromDate(monthStart);
    setToDate(todayStr);
    setSearchQuery('');
    showToast('Report filters & selection reset.', 'info');
  }

  async function captureDashboardScreenshots(silent = false) {
    if (!reportType) {
      if (!silent) showToast('Click any report module first to capture its visual view.', 'info');
      return [];
    }
    setCapturing(true);
    const captured = [];
    const stamp = new Date().toLocaleTimeString('en-IN');
    const targets = [
      { id: 'exec', title: 'Executive Analytics Dashboard', ref: executivePreviewRef },
      { id: 'ops', title: 'Operations & Fleet Visual Board', ref: operationsBoardRef },
    ];

    try {
      for (const t of targets) {
        if (!t.ref.current) continue;
        const canvas = await html2canvas(t.ref.current, {
          backgroundColor: '#181A2F',
          scale: 1.5,
          useCORS: true,
          logging: false,
        });
        const rect = t.ref.current.getBoundingClientRect();
        captured.push({
          id: t.id,
          title: t.title,
          dataUrl: canvas.toDataURL('image/png'),
          ratio: rect.width > 0 ? rect.height / rect.width : 0.52,
          capturedAt: stamp,
          scope: `${locLabel} • ${dateLabel}`,
        });
      }
      if (captured.length > 0) {
        setScreenshots(captured);
        if (!silent) showToast(`Captured ${captured.length} live UI screenshots!`, 'success');
      }
      return captured;
    } catch {
      if (!silent) showToast('Could not capture visual screenshot; tables still export.', 'warning');
      return [];
    } finally {
      setCapturing(false);
    }
  }

  async function downloadPdf() {
    if (!reportType) {
      showToast('Please click any report module below (or All-in-One Suite) before downloading.', 'info');
      return;
    }
    let activeShots = screenshots;
    if (activeShots.length === 0) {
      activeShots = await captureDashboardScreenshots(true);
    }

    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 36;
    let y = 0;

    // Cover Banner
    doc.setFillColor(24, 26, 47);
    doc.rect(0, 0, pageW, 82, 'F');
    doc.setFillColor(180, 24, 45);
    doc.rect(0, 82, pageW, 4, 'F');

    doc.setTextColor(253, 164, 129);
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text('INFRATRACK EXECUTIVE INTELLIGENCE SUITE', margin, 26);

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(17);
    doc.text(activeReportMeta.label, margin, 48);

    doc.setTextColor(200, 205, 220);
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Location: ${locLabel}   |   ${dateLabel}   |   Generated: ${new Date().toLocaleString('en-IN')}`, margin, 68);

    y = 104;

    // KPI Cards Row
    const kpiW = (pageW - margin * 2 - 24) / 4;
    const kpis = [
      { label: 'BUDGET SANCTIONED', val: `Rs.${(totalBudget / 100000).toFixed(1)}L`, sub: `Spent Rs.${(totalSpent / 100000).toFixed(1)}L`, accent: [55, 65, 92] },
      { label: 'INVENTORY VALUE', val: `Rs.${(totalInventoryValue / 100000).toFixed(1)}L`, sub: `${lowStockCount} low stock`, accent: [74, 124, 89] },
      { label: 'EQUIPMENT FLEET', val: `${operationalEqCount}/${filteredEquipment.length}`, sub: 'operational / in use', accent: [253, 164, 129] },
      { label: 'SAFETY & PAYROLL', val: `${safetyCompliancePct}%`, sub: `Net Rs.${(totalNetSalary / 1000).toFixed(0)}K`, accent: [180, 24, 45] },
    ];

    kpis.forEach((k, idx) => {
      const x = margin + idx * (kpiW + 8);
      doc.setFillColor(244, 246, 251);
      doc.roundedRect(x, y, kpiW, 56, 6, 6, 'F');
      doc.setFillColor(...k.accent);
      doc.rect(x, y, 4, 56, 'F');
      doc.setTextColor(90, 98, 120);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.text(k.label, x + 10, y + 16);
      doc.setTextColor(24, 26, 47);
      doc.setFontSize(13.5);
      doc.text(k.val, x + 10, y + 35);
      doc.setTextColor(110, 118, 140);
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.text(k.sub, x + 10, y + 48);
    });

    y += 74;

    // Embedded UI Screenshots
    for (const shot of activeShots) {
      const maxImgW = pageW - margin * 2;
      const ratio = shot.ratio || 0.52;
      const imgH = Math.min(245, maxImgW * ratio);
      const imgW = imgH / ratio;
      if (y + imgH + 34 > pageH - 40) {
        doc.addPage();
        y = 40;
      }
      doc.setTextColor(24, 26, 47);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(`Embedded Screenshot: ${shot.title}`, margin, y);
      y += 8;
      try {
        doc.addImage(shot.dataUrl, 'PNG', margin, y, imgW, imgH);
        y += imgH + 18;
      } catch {
        // Continue with structured tables if an image cannot be decoded
      }
    }

    const addSectionTable = (title, head, body) => {
      if (y > pageH - 110) {
        doc.addPage();
        y = 40;
      }
      doc.setTextColor(24, 26, 47);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(title, margin, y);
      y += 8;

      autoTable(doc, {
        startY: y,
        head: [head],
        body: body.length > 0 ? body : [['No records found for selected filter', ...Array(head.length - 1).fill('')]],
        margin: { left: margin, right: margin },
        styles: { fontSize: 8, cellPadding: 5, textColor: [30, 34, 53] },
        headStyles: { fillColor: [36, 46, 73], textColor: [255, 255, 255], fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [246, 248, 252] },
      });
      y = doc.lastAutoTable.finalY + 20;
    };

    if (reportType === 'all' || reportType === 'projects') {
      addSectionTable(
        `Project Management (${filteredProjects.length} Projects)`,
        ['Project', 'Type', 'Site Location', 'PM', 'Progress', 'Budget', 'Spent', 'Status'],
        filteredProjects.map(p => [
          p.name, p.type, p.site, p.pm, `${p.progress}%`,
          `Rs.${(p.budget / 100000).toFixed(1)}L`, `Rs.${(p.spent / 100000).toFixed(1)}L`, p.status,
        ])
      );
    }

    if (reportType === 'all' || reportType === 'inventory') {
      addSectionTable(
        `Manage Inventory (${filteredInventory.length} Items)`,
        ['Material', 'Category', 'Location', 'Qty', 'Unit', 'Min Qty', 'Unit Price', 'Supplier'],
        filteredInventory.map(i => [
          i.name, i.category, i.location || 'Central Store',
          String(i.qty), i.unit, String(i.minQty), `Rs.${i.price}`, i.supplier,
        ])
      );
    }

    if (reportType === 'all' || reportType === 'equipment') {
      addSectionTable(
        `Equipment Status (${filteredEquipment.length} Units)`,
        ['Equipment', 'Type', 'Physical Location', 'Project', 'Operator', 'Last Service', 'Status'],
        filteredEquipment.map(e => [
          e.name, e.type, e.physicalLocation || '-', e.project || '-',
          e.operator || '-', e.lastService || '-', e.status,
        ])
      );
    }

    if (reportType === 'all' || reportType === 'payments') {
      addSectionTable(
        `Payment Details (${filteredPayments.length} Transactions)`,
        ['Invoice', 'Party', 'Site', 'Amount', 'Date', 'Mode', 'Status'],
        filteredPayments.map(p => [
          p.invoice, p.party, p.location || 'Central Office',
          `Rs.${Number(p.amount || 0).toLocaleString('en-IN')}`, p.date, p.mode, p.status,
        ])
      );
    }

    if (reportType === 'all' || reportType === 'safety') {
      addSectionTable(
        `Safety Checklist (${filteredSafety.length} Rules — ${safetyCompliancePct}% Complied)`,
        ['Category', 'Rule', 'Priority', 'Status'],
        filteredSafety.map(c => [
          c.category, c.item, c.critical ? 'Critical' : 'Standard', c.checked ? 'Complied' : (c.complianceStatus || 'Pending'),
        ])
      );
    }

    if (reportType === 'all' || reportType === 'staff') {
      addSectionTable(
        `Staff Directory (${filteredStaffRows.length} Staff)`,
        ['Name', 'Role', 'Department', 'Email', 'Phone', 'Created'],
        filteredStaffRows.map(u => [
          u.name, u.roleLabel || ROLE_LABELS[u.role] || u.role, u.department || '-',
          u.email, u.phone || '-', (u.createdAt || '').slice(0, 10) || '-',
        ])
      );
    }

    if (reportType === 'all' || reportType === 'attendance') {
      addSectionTable(
        `Employee Attendance (${attendanceRows.length} Records)`,
        ['Date', 'Employee', 'Role', 'Status', 'Check-In', 'Remarks'],
        attendanceRows.map(r => [r.date, r.name, r.role, r.status, r.checkIn, r.remarks])
      );
      if (filteredWorkerAttendance.length > 0) {
        addSectionTable(
          `Site Worker Attendance (${filteredWorkerAttendance.length} Days)`,
          ['Date', 'Present', 'Absent', 'Late', 'Total'],
          filteredWorkerAttendance.map(a => [a.date, a.present, a.absent, a.late, a.total])
        );
      }
    }

    if (reportType === 'all' || reportType === 'salary') {
      addSectionTable(
        `Manage Salary & Payroll (${salaryRows.length} Records)`,
        ['Staff Name', 'Role', 'Month', 'Base', 'Bonus', 'Deduction', 'Net Pay', 'Status'],
        salaryRows.map(s => {
          const net = (Number(s.base) || 0) + (Number(s.allowance) || 0) - (Number(s.deduction) || 0);
          return [
            s.name, s.roleLabel || ROLE_LABELS[s.role] || s.role, s.month || '-',
            `Rs.${Number(s.base || 0).toLocaleString('en-IN')}`,
            `+Rs.${Number(s.allowance || 0).toLocaleString('en-IN')}`,
            `-Rs.${Number(s.deduction || 0).toLocaleString('en-IN')}`,
            `Rs.${net.toLocaleString('en-IN')}`, s.status,
          ];
        })
      );
    }

    if (reportType === 'all' && (filteredAppointments.length > 0 || filteredEnquiries.length > 0)) {
      if (filteredAppointments.length > 0) {
        addSectionTable(
          `Client Appointments (${filteredAppointments.length})`,
          ['Client', 'Date', 'Time', 'Type', 'Project', 'Status'],
          filteredAppointments.map(a => [a.name, a.date, a.time || '-', a.type, a.project, a.status])
        );
      }
      if (filteredEnquiries.length > 0) {
        addSectionTable(
          `Client Enquiries (${filteredEnquiries.length})`,
          ['Client', 'Date', 'Type', 'Budget', 'Status', 'Message'],
          filteredEnquiries.map(e => [e.name, e.date, e.type, e.budget || '-', e.status, (e.msg || '').slice(0, 60)])
        );
      }
    }

    const pageCount = doc.internal.getNumberOfPages();
    for (let i = 1; i <= pageCount; i += 1) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(130, 138, 155);
      doc.text(`INFRATRACK • ${activeReportMeta.label} • ${locLabel} (${dateLabel})`, margin, pageH - 18);
      doc.text(`Page ${i} of ${pageCount}`, pageW - margin, pageH - 18, { align: 'right' });
    }

    const fileSuffix = dateMode === 'single' ? specificDate : dateMode === 'range' ? `${fromDate}_to_${toDate}` : 'all';
    doc.save(`INFRATRACK_${reportType}_${fileSuffix}.pdf`);

    logGeneratedReport({
      reportType,
      locationFilter: locLabel,
      dateMode,
      startDate: dateMode === 'single' ? specificDate : dateMode === 'range' ? fromDate : null,
      endDate: dateMode === 'single' ? specificDate : dateMode === 'range' ? toDate : null,
      recordCount: moduleCounts[reportType] || 0,
      summaryText: `${activeReportMeta.label} | ${locLabel} | ${dateLabel}`,
    });

    showToast('Executive PDF with embedded UI screenshots downloaded!', 'success');
  }

  const showModuleSection = (key) => Boolean(reportType && (reportType === 'all' || reportType === key));
  const activeCount = reportType ? (moduleCounts[reportType] || 0) : 0;

  return (
    <div className="reports-executive-stack">
      {/* Sticky High-Contrast Executive Header Toolbar */}
      <header className="reports-sticky-header">
        <div>
          <div className="page-title">
            <BrandMark name="Generate Reports" icon={FileText} variant="blue" size={34} />
            <span>Generate Reports</span>
          </div>
          <div className="page-subtitle">
            {reportType
              ? `Viewing ${activeReportMeta.label} • ${locLabel} • ${dateLabel}`
              : 'Select any report module below to display its metrics & cards on screen'}
          </div>
        </div>
        <div className="reports-sticky-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setShowExportHistory(true)}>
            <History size={15} /> Export Logs ({reportLogs.length})
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => captureDashboardScreenshots(false)}
            disabled={capturing}
          >
            <Camera size={15} /> {capturing ? 'Capturing...' : 'Capture UI'}
          </button>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => { window.print(); showToast('Opened Print / Save PDF dialog', 'info'); }}
          >
            <Printer size={15} /> Print
          </button>
          <button type="button" className="btn btn-primary" onClick={downloadPdf}>
            <Download size={15} /> {isMobile ? 'PDF Report' : 'Download Executive PDF'}
          </button>
        </div>
      </header>

      {/* Centralized Filter & Report Launcher Studio */}
      <ExecutiveFilterBar
        search={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search inside selected report..."
        locationValue={locationFilter}
        onLocationChange={setLocationFilter}
        locations={allLocations}
        locationLabel="Location Filter"
        canAddLocation={isAdmin}
        onAddLocation={handleAddLocation}
        chipsClassName="reports-selector-grid"
        scopePills={(
          <>
            <span className="badge badge-blue" style={{ padding: '5px 11px', fontSize: '0.75rem' }}>
              Scope: {locLabel}
            </span>
            <span className="badge badge-green" style={{ padding: '5px 11px', fontSize: '0.75rem' }}>
              {dateLabel}
            </span>
            <span className="badge badge-yellow text-mono" style={{ padding: '5px 11px', fontSize: '0.75rem' }}>
              {reportType ? `${activeReportMeta.label}: ${activeCount} Records` : 'No Report Selected'}
            </span>
            {reportType && (
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => setReportType(null)}
                style={{ padding: '4px 10px', fontSize: '0.73rem' }}
              >
                <X size={12} /> Close Report
              </button>
            )}
          </>
        )}
        chips={REPORT_TYPES.map(rt => {
          const Icon = rt.icon;
          const active = reportType === rt.key;
          return (
            <button
              key={rt.key}
              type="button"
              className={`btn reports-selector-btn ${active ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setReportType(prev => (prev === rt.key ? null : rt.key))}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                <Icon size={15} style={{ flexShrink: 0 }} />
                <span style={{ fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {rt.label}
                </span>
              </span>
              <span
                className="text-mono"
                style={{
                  fontSize: '0.72rem',
                  padding: '2px 8px',
                  borderRadius: 99,
                  flexShrink: 0,
                  background: active ? 'rgba(0,0,0,0.24)' : 'rgba(148,163,184,0.18)',
                }}
              >
                {moduleCounts[rt.key]}
              </span>
            </button>
          );
        })}
        extraControls={(
          <>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ marginBottom: 6, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Calendar size={12} /> Date Scope
              </label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center', height: 40 }}>
                {[
                  { key: 'single', label: 'Specific Date' },
                  { key: 'range', label: 'Date Range' },
                  { key: 'all', label: 'All Dates' },
                ].map(m => (
                  <button
                    key={m.key}
                    type="button"
                    className={`btn btn-sm ${dateMode === m.key ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setDateMode(m.key)}
                    style={{ height: 40, padding: '0 12px', whiteSpace: 'nowrap' }}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {dateMode === 'single' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" style={{ marginBottom: 6 }}>Specific Date</label>
                <div style={{ height: 40, display: 'flex', alignItems: 'center' }}>
                  <InfraDatePicker
                    compact
                    value={specificDate}
                    onChange={(iso) => setSpecificDate(iso)}
                    ariaLabel="Specific Report Date"
                    style={{ width: 158, height: 40 }}
                  />
                </div>
              </div>
            )}

            {dateMode === 'range' && (
              <>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ marginBottom: 6 }}>From Date</label>
                  <div style={{ height: 40, display: 'flex', alignItems: 'center' }}>
                    <InfraDatePicker
                      compact
                      value={fromDate}
                      onChange={(iso) => setFromDate(iso)}
                      ariaLabel="Report From Date"
                      style={{ width: 154, height: 40 }}
                    />
                  </div>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" style={{ marginBottom: 6 }}>To Date</label>
                  <div style={{ height: 40, display: 'flex', alignItems: 'center' }}>
                    <InfraDatePicker
                      compact
                      value={toDate}
                      minDate={fromDate}
                      onChange={(iso) => setToDate(iso)}
                      ariaLabel="Report To Date"
                      style={{ width: 154, height: 40 }}
                    />
                  </div>
                </div>
              </>
            )}
          </>
        )}
        onReset={resetFilters}
      />

      {/* Empty On-Demand Launcher State (when no report is clicked yet) */}
      {!reportType && (
        <section className="card" style={{ padding: '44px 28px', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
            <BrandMark name="Select Report" icon={FileText} variant="blue" size={46} radius={14} />
          </div>
          <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.18rem', fontWeight: 800, marginBottom: 8 }}>
            Click Any Report Module Above to Preview
          </div>
          <div style={{ fontSize: '0.86rem', color: 'var(--text-on-dark-muted)', maxWidth: 560, margin: '0 auto 22px', lineHeight: 1.6 }}>
            Only the report you select appears on screen. Choose an individual module (like Project Management, Manage Inventory, or Safety Checklist) or open the All-in-One Suite.
          </div>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
            {REPORT_TYPES.slice(1, 5).map(rt => {
              const Icon = rt.icon;
              return (
                <button
                  key={rt.key}
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setReportType(rt.key)}
                >
                  <Icon size={15} /> Open {rt.label}
                </button>
              );
            })}
            <button type="button" className="btn btn-primary" onClick={() => setReportType('all')}>
              <Layers size={15} /> Open All-in-One Suite
            </button>
          </div>
        </section>
      )}

      {/* PANEL 1 (Captured into Screenshot 1): Shown only when a report is selected */}
      {reportType && (
      <section ref={executivePreviewRef} className="card" style={{ padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
          <div>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.22rem', fontWeight: 800 }}>
              {activeReportMeta.label} — Executive Summary
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginTop: 3 }}>
              {locLabel} • {dateLabel} • {activeCount} Matching Records
            </div>
          </div>
          <span className="badge badge-blue" style={{ padding: '6px 12px' }}>{activeReportMeta.desc}</span>
        </div>

        <div className="card-grid card-grid-4" style={{ gap: 18, marginBottom: reportType === 'all' ? 22 : 0 }}>
          {(reportType === 'all' || reportType === 'projects') && (
          <div className="stat-card blue" style={{ padding: '20px 22px' }}>
            <div className="stat-label">Sanctioned Budget</div>
            <div className="stat-value">₹{(totalBudget / 100000).toFixed(1)}L</div>
            <div className="stat-meta">
              Spent: ₹{(totalSpent / 100000).toFixed(1)}L ({totalBudget > 0 ? Math.round((totalSpent / totalBudget) * 100) : 0}%)
            </div>
            <div className="progress-bar" style={{ height: 6, marginTop: 6 }}>
              <div className="progress-fill" style={{ width: `${totalBudget > 0 ? Math.min(100, Math.round((totalSpent / totalBudget) * 100)) : 0}%` }} />
            </div>
          </div>
          )}
          {(reportType === 'all' || reportType === 'inventory') && (
          <div className="stat-card green" style={{ padding: '20px 22px' }}>
            <div className="stat-label">Inventory Valuation</div>
            <div className="stat-value">₹{(totalInventoryValue / 100000).toFixed(1)}L</div>
            <div className="stat-meta">{filteredInventory.length} SKUs • {lowStockCount} low stock alert{lowStockCount === 1 ? '' : 's'}</div>
          </div>
          )}
          {(reportType === 'all' || reportType === 'equipment') && (
          <div className="stat-card yellow" style={{ padding: '20px 22px' }}>
            <div className="stat-label">Equipment Fleet</div>
            <div className="stat-value">{operationalEqCount}/{filteredEquipment.length}</div>
            <div className="stat-meta">{filteredEquipment.filter(e => e.status === 'Under Maintenance').length} under maintenance</div>
          </div>
          )}
          {(reportType === 'all' || reportType === 'safety' || reportType === 'salary' || reportType === 'payments') && (
          <div className="stat-card red" style={{ padding: '20px 22px' }}>
            <div className="stat-label">Safety &amp; Payroll</div>
            <div className="stat-value">{safetyCompliancePct}%</div>
            <div className="stat-meta">Payroll ₹{(totalNetSalary / 1000).toFixed(1)}K • Ledger ₹{(totalPaymentsAmount / 100000).toFixed(1)}L</div>
          </div>
          )}
          {(reportType === 'attendance' || reportType === 'staff') && (
          <div className="stat-card blue" style={{ padding: '20px 22px' }}>
            <div className="stat-label">{reportType === 'attendance' ? 'Present Staff' : 'Active Roster'}</div>
            <div className="stat-value">{reportType === 'attendance' ? presentCount : filteredStaffRows.length}</div>
            <div className="stat-meta">{reportType === 'attendance' ? `${lateCount} late • ${absentCount} absent` : `${roleBreakdown.length} distinct roles`}</div>
          </div>
          )}
        </div>

        {reportType === 'all' && (
        <div className="card-grid card-grid-3" style={{ gap: 18 }}>
          <ExecutiveDonut
            title="Attendance Status"
            subtitle={`${attendanceRows.length} entries`}
            segments={[
              { label: 'Present', val: presentCount },
              { label: 'Late', val: lateCount },
              { label: 'Half-Day', val: halfDayCount },
              { label: 'Absent', val: absentCount },
            ]}
          />
          <ExecutiveBarChart
            title="Staff by Role"
            bars={roleBreakdown.map(([label, val]) => ({ label: label.split(' ')[0], val }))}
          />
          <div className="card" style={{ padding: 18 }}>
            <div style={{ fontWeight: 700, fontSize: '0.88rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertTriangle size={15} color="var(--col-mortar)" /> Key Operational Highlights
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, fontSize: '0.82rem', color: 'var(--text-on-dark-muted)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Low / Critical Stock Items</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-on-dark)' }}>{lowStockCount}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Equipment Under Maintenance</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-on-dark)' }}>{filteredEquipment.filter(e => e.status === 'Under Maintenance').length}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Pending Payments</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-on-dark)' }}>{filteredPayments.filter(p => p.status !== 'Paid').length}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Open Site Issues</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-on-dark)' }}>{issues.filter(i => i.status !== 'Resolved').length}</strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>Client Visits Scheduled</span>
                <strong style={{ fontFamily: 'var(--font-mono)', color: 'var(--text-on-dark)' }}>{filteredAppointments.length}</strong>
              </div>
            </div>
          </div>
        </div>
        )}
      </section>
      )}

      {/* PANEL 2 (Captured into Screenshot 2): Operations & Fleet Snapshot (All-in-One Suite only) */}
      {reportType === 'all' && (
      <section ref={operationsBoardRef} className="card-grid card-grid-2" style={{ gap: 20 }}>
        <div className="card" style={{ padding: '20px 22px' }}>
          <div className="card-title" style={{ marginBottom: 16 }}>
            Project Progress &amp; Budget Utilization ({filteredProjects.length})
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {filteredProjects.slice(0, 5).map(p => (
              <div key={p.id}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 5 }}>
                  <span style={{ fontWeight: 600 }}>{p.name} <span style={{ color: 'var(--text-on-dark-muted)' }}>({p.site})</span></span>
                  <span style={{ fontFamily: 'var(--font-mono)' }}>{p.progress}% • ₹{(p.spent / 100000).toFixed(1)}L / ₹{(p.budget / 100000).toFixed(1)}L</span>
                </div>
                <div className="progress-bar" style={{ height: 8 }}>
                  <div className={`progress-fill ${p.progress >= 75 ? 'green' : ''}`} style={{ width: `${p.progress}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="card" style={{ padding: '20px 22px' }}>
          <div className="card-title" style={{ marginBottom: 16 }}>
            Equipment Physical Locations &amp; Imagery ({filteredEquipment.length})
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))', gap: 12 }}>
            {filteredEquipment.slice(0, 4).map(e => (
              <div key={e.id} style={{ borderRadius: 10, overflow: 'hidden', border: '1px solid rgba(148,163,184,0.2)', background: 'rgba(0,0,0,0.16)' }}>
                {e.imageUrl && <img src={e.imageUrl} alt={e.name} style={{ width: '100%', height: 84, objectFit: 'cover', display: 'block' }} />}
                <div style={{ padding: '10px 12px' }}>
                  <div style={{ fontWeight: 700, fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{e.name}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', marginTop: 2 }}>{e.physicalLocation}</div>
                  <span className={`badge ${e.status === 'Operational' || e.status === 'In Use' ? 'badge-green' : e.status === 'Under Maintenance' ? 'badge-red' : 'badge-grey'}`} style={{ marginTop: 6, fontSize: '0.65rem' }}>
                    {e.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
      )}

      {/* Embedded UI Screenshots Hub (only when a report is open) */}
      {reportType && (
      <section className="card" style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: screenshots.length > 0 ? 16 : 0 }}>
          <div>
            <div className="card-title" style={{ marginBottom: 3 }}>
              Integrated Dashboard UI Screenshots
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>
              {screenshots.length > 0
                ? 'Live high-resolution UI captures attached and ready for PDF embedding.'
                : 'Click "Capture UI" or "Download Executive PDF" to capture and embed live dashboard screenshots.'}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => captureDashboardScreenshots(false)} disabled={capturing}>
              <Camera size={14} /> {screenshots.length > 0 ? 'Refresh Captures' : 'Capture Now'}
            </button>
            {screenshots.length > 0 && (
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setScreenshots([])}>
                Clear
              </button>
            )}
          </div>
        </div>

        {screenshots.length > 0 && (
          <div className="card-grid card-grid-2" style={{ gap: 16 }}>
            {screenshots.map(shot => (
              <div key={shot.id} style={{ borderRadius: 12, border: '1px solid rgba(148,163,184,0.22)', overflow: 'hidden', background: '#181A2F' }}>
                <div style={{ padding: '10px 14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.84rem', color: '#fff' }}>{shot.title}</div>
                    <div style={{ fontSize: '0.7rem', color: '#a9b3cc' }}>{shot.capturedAt} • {shot.scope}</div>
                  </div>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => setZoomShot(shot)}>
                    <Maximize2 size={12} /> Inspect
                  </button>
                </div>
                <img src={shot.dataUrl} alt={shot.title} style={{ width: '100%', maxHeight: 220, objectFit: 'contain', display: 'block', padding: 8 }} />
              </div>
            ))}
          </div>
        )}
      </section>
      )}

      {/* Modular Executive Breakdown Cards (replacing dense tables) */}
      {showModuleSection('projects') && (
        <ReportModuleSection
          icon={ClipboardList}
          variant="blue"
          title="Project Management"
          subtitle={`Site delivery metrics & budgets (${locLabel})`}
          items={filteredProjects}
          expanded={Boolean(expandedSections.projects)}
          onToggleExpand={() => toggleSectionExpand('projects')}
          renderItem={(p) => (
            <ReportItemCard
              key={p.id}
              title={p.name}
              subtitle={`${p.type} • ${p.site}`}
              badgeText={p.status}
              badgeClass={p.status === 'Active' ? 'badge-green' : p.status === 'On Hold' ? 'badge-red' : 'badge-blue'}
              extra={(
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', marginBottom: 4 }}>
                    <span>Completion</span>
                    <strong className="text-mono">{p.progress}%</strong>
                  </div>
                  <div className="progress-bar" style={{ height: 6 }}>
                    <div className={`progress-fill ${p.progress >= 75 ? 'green' : ''}`} style={{ width: `${p.progress}%` }} />
                  </div>
                </div>
              )}
              meta={[
                ['Project Manager', p.pm || '-'],
                ['Budget', `₹${(Number(p.budget || 0) / 100000).toFixed(1)}L`],
                ['Spent', `₹${(Number(p.spent || 0) / 100000).toFixed(1)}L`],
                ['Remaining', `₹${(Math.max(0, (Number(p.budget) || 0) - (Number(p.spent) || 0)) / 100000).toFixed(1)}L`],
              ]}
            />
          )}
        />
      )}

      {showModuleSection('inventory') && (
        <ReportModuleSection
          icon={Package}
          variant="green"
          title="Manage Inventory"
          subtitle={`Site materials, stock levels & valuation (${locLabel})`}
          items={filteredInventory}
          expanded={Boolean(expandedSections.inventory)}
          onToggleExpand={() => toggleSectionExpand('inventory')}
          renderItem={(i) => (
            <ReportItemCard
              key={i.id}
              title={i.name}
              subtitle={`${i.category} • ${i.location || 'Central Store'}`}
              badgeText={`${i.qty} ${i.unit}`}
              badgeClass={i.qty <= i.minQty ? 'badge-red' : 'badge-green'}
              meta={[
                ['Minimum Stock', `${i.minQty} ${i.unit}`],
                ['Unit Price', `₹${Number(i.price || 0).toLocaleString('en-IN')}`],
                ['Total Value', `₹${((Number(i.qty) || 0) * (Number(i.price) || 0)).toLocaleString('en-IN')}`],
                ['Supplier', i.supplier || '-'],
              ]}
            />
          )}
        />
      )}

      {showModuleSection('equipment') && (
        <ReportModuleSection
          icon={Truck}
          variant="peach"
          title="Equipment Status"
          subtitle={`Fleet deployment & maintenance (${locLabel})`}
          items={filteredEquipment}
          expanded={Boolean(expandedSections.equipment)}
          onToggleExpand={() => toggleSectionExpand('equipment')}
          renderItem={(e) => (
            <ReportItemCard
              key={e.id}
              title={e.name}
              subtitle={`${e.type} • ${e.physicalLocation || '-'}`}
              badgeText={e.status}
              badgeClass={e.status === 'Operational' || e.status === 'In Use' ? 'badge-green' : e.status === 'Under Maintenance' ? 'badge-red' : 'badge-grey'}
              meta={[
                ['Project', e.project || '-'],
                ['Operator', e.operator || '-'],
                ['Last Service', e.lastService || '-'],
                ['Site Location', e.physicalLocation || '-'],
              ]}
            />
          )}
        />
      )}

      {showModuleSection('payments') && (
        <ReportModuleSection
          icon={CreditCard}
          variant="blue"
          title="Payment Details"
          subtitle={`Vendor settlements & invoice ledger (${locLabel})`}
          items={filteredPayments}
          expanded={Boolean(expandedSections.payments)}
          onToggleExpand={() => toggleSectionExpand('payments')}
          renderItem={(p) => (
            <ReportItemCard
              key={p.id}
              title={p.invoice}
              subtitle={`${p.party} • ${p.location || 'Central Office'}`}
              badgeText={p.status}
              badgeClass={p.status === 'Paid' ? 'badge-green' : p.status === 'Pending' ? 'badge-yellow' : 'badge-red'}
              meta={[
                ['Amount', `₹${Number(p.amount || 0).toLocaleString('en-IN')}`],
                ['Payment Date', p.date || '-'],
                ['Mode', p.mode || '-'],
                ['Site', p.location || 'Central Office'],
              ]}
            />
          )}
        />
      )}

      {showModuleSection('safety') && (
        <ReportModuleSection
          icon={ShieldCheck}
          variant="green"
          title="Safety Checklist"
          subtitle={`Compliance audit summary (${safetyCompliancePct}% Complied)`}
          items={filteredSafety}
          expanded={Boolean(expandedSections.safety)}
          onToggleExpand={() => toggleSectionExpand('safety')}
          renderItem={(c) => (
            <ReportItemCard
              key={c.id}
              title={c.item}
              subtitle={c.category}
              badgeText={c.checked ? 'Complied' : (c.complianceStatus || 'Pending')}
              badgeClass={c.checked ? 'badge-green' : 'badge-yellow'}
              meta={[
                ['Priority', c.critical ? 'Critical' : 'Standard', c.critical ? 'var(--col-red-light)' : undefined],
                ['Category', c.category || '-'],
              ]}
            />
          )}
        />
      )}

      {showModuleSection('staff') && (
        <ReportModuleSection
          icon={Users}
          variant="blue"
          title="Staff Directory"
          subtitle="Active personnel, assigned roles & contacts"
          items={filteredStaffRows}
          expanded={Boolean(expandedSections.staff)}
          onToggleExpand={() => toggleSectionExpand('staff')}
          renderItem={(u) => (
            <ReportItemCard
              key={u.id}
              title={u.name}
              subtitle={u.email}
              badgeText={u.roleLabel || ROLE_LABELS[u.role] || u.role}
              badgeClass="badge-blue"
              meta={[
                ['Department', u.department || '-'],
                ['Phone', u.phone || '-'],
                ['Joined', (u.createdAt || '').slice(0, 10) || '-'],
                ['Portal', (ROLE_LABELS[u.role] || u.role)],
              ]}
            />
          )}
        />
      )}

      {showModuleSection('attendance') && (
        <ReportModuleSection
          icon={Calendar}
          variant="peach"
          title="Employee Attendance"
          subtitle={`Daily check-in & shift status (${dateLabel})`}
          items={attendanceRows}
          expanded={Boolean(expandedSections.attendance)}
          onToggleExpand={() => toggleSectionExpand('attendance')}
          renderItem={(r, idx) => (
            <ReportItemCard
              key={`${r.date}-${r.name}-${idx}`}
              title={r.name}
              subtitle={`${r.role} • ${r.date}`}
              badgeText={r.status}
              badgeClass={r.status === 'Present' ? 'badge-green' : r.status === 'Late' ? 'badge-yellow' : 'badge-red'}
              meta={[
                ['Check-In', r.checkIn || '-'],
                ['Date', r.date || '-'],
                ['Remarks', r.remarks || '-'],
                ['Role', r.role || '-'],
              ]}
            />
          )}
        />
      )}

      {showModuleSection('salary') && (
        <ReportModuleSection
          icon={Wallet}
          variant="green"
          title="Manage Salary & Payroll"
          subtitle="Monthly base pay, allowances, deductions & disbursement"
          items={salaryRows}
          expanded={Boolean(expandedSections.salary)}
          onToggleExpand={() => toggleSectionExpand('salary')}
          renderItem={(s) => {
            const net = (Number(s.base) || 0) + (Number(s.allowance) || 0) - (Number(s.deduction) || 0);
            return (
              <ReportItemCard
                key={s.id}
                title={s.name}
                subtitle={`${s.roleLabel || ROLE_LABELS[s.role] || s.role} • ${s.month || '-'}`}
                badgeText={s.status}
                badgeClass={s.status === 'Paid' ? 'badge-green' : 'badge-yellow'}
                meta={[
                  ['Base Pay', `₹${Number(s.base || 0).toLocaleString('en-IN')}`],
                  ['Bonus', `+₹${Number(s.allowance || 0).toLocaleString('en-IN')}`, 'var(--col-green-light)'],
                  ['Deduction', `-₹${Number(s.deduction || 0).toLocaleString('en-IN')}`, '#e88'],
                  ['Net Pay', `₹${net.toLocaleString('en-IN')}`, 'var(--col-mortar-light)'],
                ]}
              />
            );
          }}
        />
      )}

      {/* Screenshot Lightbox */}
      {zoomShot && (
        <div className="modal-overlay" onClick={() => setZoomShot(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 880 }}>
            <div className="modal-header">
              <div className="modal-title">{zoomShot.title}</div>
              <button className="btn-icon" onClick={() => setZoomShot(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              <img src={zoomShot.dataUrl} alt={zoomShot.title} style={{ width: '100%', borderRadius: 10 }} />
            </div>
          </div>
        </div>
      )}

      {/* Export History Modal */}
      {showExportHistory && (
        <div className="modal-overlay" onClick={() => setShowExportHistory(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 780 }}>
            <div className="modal-header">
              <div className="modal-title">Generated Report History ({reportLogs.length})</div>
              <button className="btn-icon" onClick={() => setShowExportHistory(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              {reportLogs.length === 0 ? (
                <div className="empty-state">
                  <CheckCircle2 size={24} color="var(--col-mortar)" />
                  <div className="empty-state-text">Download a PDF report to record export logs in Supabase.</div>
                </div>
              ) : (
                <div className="reports-module-card-grid">
                  {reportLogs.map(log => (
                    <ReportItemCard
                      key={log.report_id}
                      title={log.report_type}
                      subtitle={log.location_filter}
                      badgeText={`${log.record_count} rows`}
                      badgeClass="badge-blue"
                      meta={[
                        ['Date Mode', log.date_mode || '-'],
                        ['Generated By', log.generated_by || '-'],
                        ['Timestamp', String(log.created_at || '').slice(0, 16).replace('T', ' ')],
                      ]}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
