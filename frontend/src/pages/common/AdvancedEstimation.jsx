import { useState, useMemo } from 'react';
import {
  Calculator, Boxes, TrendingUp, Building2, MapPin, Layers, Clock,
  Send, CheckCircle2, Download, Printer, RefreshCw, AlertTriangle,
  Sparkles, Wallet, Users, MessageSquare,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

const BASE_RATES = {
  Residential: { Standard: 1850, Premium: 2650, Luxury: 3850 },
  Commercial: { Standard: 2250, Premium: 3250, Luxury: 4600 },
  Industrial: { Standard: 1550, Premium: 2050, Luxury: 2850 },
  Infrastructure: { Standard: 2400, Premium: 3400, Luxury: 4800 },
  Healthcare: { Standard: 2800, Premium: 3900, Luxury: 5400 },
  Educational: { Standard: 1950, Premium: 2700, Luxury: 3600 },
};

const LOCATION_INDEX = {
  Ahmedabad: 1.0,
  Gandhinagar: 1.02,
  Surat: 1.05,
  Vadodara: 0.98,
  Rajkot: 0.95,
};

const MATERIAL_NORMS = [
  { key: 'cement', name: 'Cement (OPC 53)', perSqft: 0.42, unit: 'Bags', rate: 395, match: 'cement' },
  { key: 'steel', name: 'Steel Rebar (TMT)', perSqft: 0.0042, unit: 'MT', rate: 62000, match: 'steel' },
  { key: 'sand', name: 'River Sand', perSqft: 0.068, unit: 'Cu.M', rate: 1200, match: 'sand' },
  { key: 'aggregate', name: 'Coarse Aggregate', perSqft: 0.055, unit: 'Cu.M', rate: 950, match: 'aggregate' },
  { key: 'bricks', name: 'AAC Blocks / Bricks', perSqft: 8.5, unit: 'Units', rate: 8, match: 'brick' },
  { key: 'paint', name: 'Primer & Exterior Paint', perSqft: 0.018, unit: 'Litres', rate: 285, match: 'paint' },
];

const PHASES = [
  { name: 'Site Prep & Excavation', share: 0.08, window: 'Phase 1 · Month 1–2' },
  { name: 'Foundation & Substructure', share: 0.18, window: 'Phase 2 · Month 2–4' },
  { name: 'RCC Superstructure', share: 0.34, window: 'Phase 3 · Month 4–10' },
  { name: 'MEP, HVAC & Finishing', share: 0.30, window: 'Phase 4 · Month 9–15' },
  { name: 'Testing, Safety & Handover', share: 0.10, window: 'Phase 5 · Final 2 Mo' },
];

export default function AdvancedEstimation({ initialTab = 'cost' }) {
  const { user, showToast } = useAuth();
  const {
    projects = [],
    projectTypes = [],
    activeBranchNames = [],
    inventory = [],
    approvalRequests = [],
    teamAttendance = {},
    chatMessages = [],
    addApprovalRequest,
    sendChatMessage,
  } = useApp();

  const [tab, setTab] = useState(initialTab); // 'cost' | 'materials' | 'tracking'

  const availableTypes = useMemo(() => {
    const names = projectTypes.map(t => t.name).filter(Boolean);
    return names.length > 0 ? names : Object.keys(BASE_RATES);
  }, [projectTypes]);

  const availableLocations = useMemo(() => {
    return activeBranchNames.length > 0 ? activeBranchNames : Object.keys(LOCATION_INDEX);
  }, [activeBranchNames]);

  const [selectedProjectId, setSelectedProjectId] = useState(projects[0]?.id ? String(projects[0].id) : '');
  const [type, setType] = useState(availableTypes[0] || 'Residential');
  const [location, setLocation] = useState(availableLocations[0] || 'Ahmedabad');
  const [area, setArea] = useState('5000');
  const [floors, setFloors] = useState('6');
  const [quality, setQuality] = useState('Standard');
  const [contingencyPct, setContingencyPct] = useState('8');
  const [months, setMonths] = useState('14');
  const [busy, setBusy] = useState(false);

  const selectedProject = useMemo(
    () => projects.find(p => String(p.id) === String(selectedProjectId)) || null,
    [projects, selectedProjectId]
  );

  function handleProjectChange(pid) {
    setSelectedProjectId(pid);
    const p = projects.find(item => String(item.id) === String(pid));
    if (p) {
      if (p.type) setType(p.type);
      if (p.location || p.site) setLocation(p.location || p.site);
    }
  }

  function handleReset() {
    setSelectedProjectId('');
    setType('Residential');
    setLocation(availableLocations[0] || 'Ahmedabad');
    setArea('5000');
    setFloors('6');
    setQuality('Standard');
    setContingencyPct('8');
    setMonths('14');
  }

  const estimation = useMemo(() => {
    const plinth = Math.max(0, Number(area) || 0);
    const floorCount = Math.max(0, Number(floors) || 0);
    const duration = Math.max(1, Number(months) || 12);
    const contRate = Math.max(0, Math.min(30, Number(contingencyPct) || 0)) / 100;
    if (plinth <= 0 || floorCount <= 0) return null;

    const rateTable = BASE_RATES[type] || BASE_RATES.Residential;
    const baseRate = rateTable[quality] || rateTable.Standard;
    const locMult = LOCATION_INDEX[location] ?? 1.0;
    const effectiveRate = Math.round(baseRate * locMult);
    const builtUp = Math.round(plinth * floorCount * 1.15);
    const baseCost = builtUp * effectiveRate;
    const contingency = Math.round(baseCost * contRate);
    const totalCost = baseCost + contingency;

    const progressPct = selectedProject ? Math.min(100, Math.max(0, Number(selectedProject.progress) || 0)) : 0;
    const remainingRatio = Math.max(0.1, (100 - progressPct) / 100);

    const breakdown = [
      { label: 'Core Materials (Cement, Steel, Aggregates)', pct: 42, value: baseCost * 0.42, color: '#3b82f6' },
      { label: 'Skilled & Site Labor', pct: 22, value: baseCost * 0.22, color: '#10b981' },
      { label: 'MEP, Electrical & Finishing', pct: 18, value: baseCost * 0.18, color: '#8b5cf6' },
      { label: 'Equipment & Machinery Lease', pct: 10, value: baseCost * 0.10, color: '#f59e0b' },
      { label: 'Site Safety & Overhead', pct: 8, value: baseCost * 0.08, color: '#64748b' },
    ];

    const phases = PHASES.map(ph => ({
      ...ph,
      amount: Math.round(totalCost * ph.share),
    }));

    const materials = MATERIAL_NORMS.map(norm => {
      const totalQty = Math.round(builtUp * norm.perSqft);
      const remainingQty = Math.round(totalQty * remainingRatio);
      const invMatch = inventory.find(i =>
        String(i.name || i.material || '').toLowerCase().includes(norm.match)
      );
      const inStock = Number(invMatch?.quantity ?? invMatch?.qty ?? 0);
      const shortage = Math.max(0, remainingQty - inStock);
      const estCost = remainingQty * norm.rate;
      const urgency = shortage <= 0 ? 'Low' : remainingRatio > 0.5 ? 'High' : 'Medium';
      return {
        ...norm,
        totalQty,
        remainingQty,
        inStock,
        shortage,
        estCost,
        urgency,
      };
    });

    const totalMaterialCost = materials.reduce((sum, m) => sum + m.estCost, 0);
    const projectBudget = Number(selectedProject?.budget || 0);
    const projectSpent = Number(selectedProject?.spent || 0);
    const variance = projectBudget > 0 ? projectBudget - totalCost : null;

    return {
      builtUp,
      effectiveRate,
      locMult,
      baseCost,
      contingency,
      totalCost,
      duration,
      monthlyBurn: Math.round(totalCost / duration),
      breakdown,
      phases,
      materials,
      totalMaterialCost,
      progressPct,
      remainingRatio,
      projectBudget,
      projectSpent,
      variance,
    };
  }, [area, floors, type, location, quality, contingencyPct, months, selectedProject, inventory]);

  const fmtCr = (val) => `₹${(Number(val || 0) / 10000000).toFixed(2)} Cr`;
  const fmtL = (val) => `₹${(Number(val || 0) / 100000).toFixed(2)} L`;

  function handleExportCsv() {
    if (!estimation) return;
    const rows = [
      ['INFRATRACK Advanced Estimation Report'],
      ['Project', selectedProject?.name || `Custom ${type}`],
      ['Location', location],
      ['Built-Up Area (sq.ft)', estimation.builtUp],
      ['Effective Rate (INR/sq.ft)', estimation.effectiveRate],
      ['Total Estimated Cost (INR)', estimation.totalCost],
      ['Contingency (INR)', estimation.contingency],
      [],
      ['COST BREAKDOWN', 'Share %', 'Amount (INR)'],
      ...estimation.breakdown.map(b => [b.label, b.pct, Math.round(b.value)]),
      [],
      ['MATERIAL FORECAST', 'Remaining Qty', 'In Stock', 'Shortage', 'Unit', 'Est. Cost (INR)', 'Urgency'],
      ...estimation.materials.map(m => [m.name, m.remainingQty, m.inStock, m.shortage, m.unit, m.estCost, m.urgency]),
    ];
    const csv = rows.map(r => r.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `infratrack-estimation-${(selectedProject?.name || type).toLowerCase().replaceAll(/\s+/g, '-')}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Estimation CSV report exported!', 'success');
  }

  async function handleSubmitBudgetApproval() {
    if (!estimation) return;
    setBusy(true);
    const projName = selectedProject?.name || `${type} Project (${location})`;
    const res = await addApprovalRequest({
      title: `Budget & BOM Clearance — ${projName} (${fmtCr(estimation.totalCost)})`,
      category: 'Budget',
      priority: estimation.totalCost > 50000000 ? 'High' : 'Medium',
      project: projName,
      location,
      qty: 1,
      unitPrice: estimation.totalCost,
      estimatedCost: estimation.totalCost,
      description: `Advanced Estimation: ${estimation.builtUp.toLocaleString('en-IN')} sq.ft built-up (${floors} floors, ${quality} @ ₹${estimation.effectiveRate}/sq.ft). Remaining material BOM: ${fmtL(estimation.totalMaterialCost)}.`,
      submittedBy: user?.name || 'Project Manager',
      submittedRole: user?.role || 'pm',
      submittedEmail: user?.email || '',
    });
    setBusy(false);
    if (res?.ok) showToast(`Submitted ${res.request.id} to Approvals Hub`, 'success');
  }

  async function handleRequestMaterialApproval(mat) {
    const qtyToOrder = mat.shortage > 0 ? mat.shortage : mat.remainingQty;
    const projName = selectedProject?.name || `${type} Project (${location})`;
    const res = await addApprovalRequest({
      title: `Procure ${mat.name} — ${qtyToOrder.toLocaleString('en-IN')} ${mat.unit}`,
      category: 'Material',
      priority: mat.urgency === 'High' ? 'High' : 'Medium',
      project: projName,
      location,
      qty: qtyToOrder,
      unitPrice: mat.rate,
      estimatedCost: qtyToOrder * mat.rate,
      description: `Auto-generated from Advanced Estimation (${estimation.progressPct}% complete, stock on hand: ${mat.inStock} ${mat.unit}).`,
      submittedBy: user?.name || 'Project Manager',
      submittedRole: user?.role || 'pm',
      submittedEmail: user?.email || '',
    });
    if (res?.ok) showToast(`Material approval ${res.request.id} raised`, 'success');
  }

  async function handleShareForecast(channelId = 'engineering') {
    if (!estimation) return;
    const projName = selectedProject?.name || `${type} Project (${location})`;
    const text = `Advanced Estimation for ${projName}: Total ${fmtCr(estimation.totalCost)} (${estimation.builtUp.toLocaleString('en-IN')} sq.ft @ ₹${estimation.effectiveRate}/sq.ft) · Remaining Material BOM ${fmtL(estimation.totalMaterialCost)} · Avg burn ${fmtL(estimation.monthlyBurn)}/mo.`;
    const res = await sendChatMessage({ channelId, text, priority: 'important', tag: 'Estimation' });
    if (res?.ok) showToast(`Forecast shared to #${channelId}`, 'success');
  }

  const budgetApprovals = useMemo(
    () => approvalRequests.filter(r => r.category === 'Budget' || r.category === 'Material').slice(0, 6),
    [approvalRequests]
  );

  const forecastMessages = useMemo(
    () => chatMessages.filter(m => m.tag === 'Estimation' || m.tag === 'Cost Forecast' || m.channelId === 'materials').slice(-5).reverse(),
    [chatMessages]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Sparkles size={22} />
            Advanced Estimation
          </div>
          <div className="page-subtitle">
            Unified Cost Prediction, Material Forecasting &amp; Real-Time Budget Tracking Hub
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleReset} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <RefreshCw size={14} /> Reset
          </button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={handleExportCsv} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Download size={14} /> Export CSV
          </button>
          <button type="button" className="btn btn-sm btn-secondary" onClick={() => window.print()} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Printer size={14} /> Print / PDF
          </button>
          <button
            type="button"
            className="btn btn-sm btn-primary"
            disabled={busy || !estimation}
            onClick={handleSubmitBudgetApproval}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <CheckCircle2 size={14} /> Send to Approvals
          </button>
        </div>
      </div>

      {/* Unified Parameter Bar */}
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12 }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Building2 size={12} /> Project</label>
            <select className="form-control" value={selectedProjectId} onChange={e => handleProjectChange(e.target.value)}>
              <option value="">Custom Estimate</option>
              {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Layers size={12} /> Type</label>
            <select className="form-control" value={type} onChange={e => setType(e.target.value)}>
              {availableTypes.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> Location</label>
            <select className="form-control" value={location} onChange={e => setLocation(e.target.value)}>
              {availableLocations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Plinth Area (sq.ft)</label>
            <input type="number" min={100} className="form-control" value={area} onChange={e => setArea(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Floors</label>
            <input type="number" min={1} className="form-control" value={floors} onChange={e => setFloors(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Quality</label>
            <select className="form-control" value={quality} onChange={e => setQuality(e.target.value)}>
              {['Standard', 'Premium', 'Luxury'].map(q => <option key={q} value={q}>{q}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label">Contingency %</label>
            <input type="number" min={0} max={30} className="form-control" value={contingencyPct} onChange={e => setContingencyPct(e.target.value)} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Clock size={12} /> Months</label>
            <input type="number" min={1} max={120} className="form-control" value={months} onChange={e => setMonths(e.target.value)} />
          </div>
        </div>
      </div>

      {/* Mode Tabs */}
      <div className="tabs" style={{ marginBottom: 0, flexWrap: 'wrap', gap: 6 }}>
        <button type="button" className={`tab ${tab === 'cost' ? 'active' : ''}`} onClick={() => setTab('cost')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Calculator size={14} /> Cost Breakdown &amp; Cashflow
        </button>
        <button type="button" className={`tab ${tab === 'materials' ? 'active' : ''}`} onClick={() => setTab('materials')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Boxes size={14} /> Material Forecasting
        </button>
        <button type="button" className={`tab ${tab === 'tracking' ? 'active' : ''}`} onClick={() => setTab('tracking')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Wallet size={14} /> Real-Time Budget &amp; Sync
        </button>
      </div>

      {!estimation ? (
        <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
          Enter valid plinth area and floor count to generate cost and material forecasts.
        </div>
      ) : (
        <>
          {/* Hero Summary KPIs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 14 }}>
            <div className="stat-card" style={{ padding: 16 }}>
              <div className="stat-label">Total Estimated Cost</div>
              <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{fmtCr(estimation.totalCost)}</div>
              <div className="stat-sub">₹{estimation.effectiveRate.toLocaleString('en-IN')}/sq.ft ({estimation.locMult.toFixed(2)}× loc)</div>
            </div>
            <div className="stat-card" style={{ padding: 16 }}>
              <div className="stat-label">Built-Up Area</div>
              <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{estimation.builtUp.toLocaleString('en-IN')}</div>
              <div className="stat-sub">sq.ft incl. 1.15× circulation</div>
            </div>
            <div className="stat-card" style={{ padding: 16 }}>
              <div className="stat-label">Remaining Material BOM</div>
              <div className="stat-value" style={{ color: 'var(--col-blue)', fontFamily: 'var(--font-mono)' }}>{fmtL(estimation.totalMaterialCost)}</div>
              <div className="stat-sub">{Math.round(estimation.remainingRatio * 100)}% work remaining</div>
            </div>
            <div className="stat-card" style={{ padding: 16 }}>
              <div className="stat-label">Avg Monthly Burn</div>
              <div className="stat-value" style={{ color: 'var(--col-amber)', fontFamily: 'var(--font-mono)' }}>{fmtL(estimation.monthlyBurn)}</div>
              <div className="stat-sub">Over {estimation.duration} months</div>
            </div>
          </div>

          {/* TAB 1: COST BREAKDOWN & CASHFLOW */}
          {tab === 'cost' && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18 }}>
              <div className="card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 7 }}>
                    <TrendingUp size={16} /> Category Cost Visualization
                  </div>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleShareForecast('engineering')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                    <Send size={12} /> Share
                  </button>
                </div>

                <div style={{ display: 'flex', height: 14, borderRadius: 999, overflow: 'hidden', marginBottom: 18 }}>
                  {estimation.breakdown.map(b => (
                    <div key={b.label} title={`${b.label}: ${b.pct}%`} style={{ width: `${b.pct}%`, background: b.color }} />
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {estimation.breakdown.map(b => (
                    <div key={b.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                          <span style={{ width: 9, height: 9, borderRadius: 3, background: b.color }} />
                          {b.label}
                        </span>
                        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtL(b.value)} ({b.pct}%)</span>
                      </div>
                      <div className="progress-bar">
                        <div className="progress-fill" style={{ width: `${b.pct}%`, background: b.color }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.08)', fontWeight: 800, fontSize: '0.96rem' }}>
                  Phase-Wise Cashflow Schedule
                </div>
                <div className="table-wrap">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Phase</th>
                        <th>Window</th>
                        <th style={{ textAlign: 'right' }}>Weight</th>
                        <th style={{ textAlign: 'right' }}>Projected</th>
                      </tr>
                    </thead>
                    <tbody>
                      {estimation.phases.map(ph => (
                        <tr key={ph.name}>
                          <td style={{ fontWeight: 700 }}>{ph.name}</td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>{ph.window}</td>
                          <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{Math.round(ph.share * 100)}%</td>
                          <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtL(ph.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: MATERIAL FORECASTING */}
          {tab === 'materials' && (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem' }}>Intelligent Material Requirement Forecast</div>
                  <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)' }}>
                    {selectedProject ? `${selectedProject.name} · ${estimation.progressPct}% complete` : 'Full-build baseline'} · Cross-referenced with live inventory
                  </div>
                </div>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleShareForecast('materials')} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                  <Send size={13} /> Post BOM to #materials
                </button>
              </div>
              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Material</th>
                      <th style={{ textAlign: 'right' }}>Remaining Needed</th>
                      <th style={{ textAlign: 'right' }}>In Stock</th>
                      <th style={{ textAlign: 'right' }}>Shortage</th>
                      <th style={{ textAlign: 'right' }}>Est. Cost</th>
                      <th>Urgency</th>
                      <th style={{ textAlign: 'right' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {estimation.materials.map(m => (
                      <tr key={m.key}>
                        <td style={{ fontWeight: 700 }}>{m.name}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{m.remainingQty.toLocaleString('en-IN')} {m.unit}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', color: 'var(--text-on-dark-muted)' }}>{m.inStock.toLocaleString('en-IN')}</td>
                        <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700, color: m.shortage > 0 ? 'var(--col-red)' : 'var(--col-green)' }}>
                          {m.shortage > 0 ? m.shortage.toLocaleString('en-IN') : 'Covered'}
                        </td>
                        <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{fmtL(m.estCost)}</td>
                        <td>
                          <span className={`badge ${m.urgency === 'High' ? 'badge-red' : m.urgency === 'Medium' ? 'badge-amber' : 'badge-green'}`}>
                            {m.urgency}
                          </span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <button type="button" className="btn btn-sm btn-primary" onClick={() => handleRequestMaterialApproval(m)}>
                            Request Approval
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: REAL-TIME BUDGET TRACKING & CROSS-MODULE SYNC */}
          {tab === 'tracking' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {estimation.variance !== null && (
                <div
                  className="card"
                  style={{
                    padding: 16,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    borderLeft: `3px solid ${estimation.variance >= 0 ? 'var(--col-green)' : 'var(--col-red)'}`,
                  }}
                >
                  <AlertTriangle size={18} color={estimation.variance >= 0 ? 'var(--col-green)' : 'var(--col-red)'} />
                  <div style={{ fontSize: '0.86rem' }}>
                    <strong>{selectedProject?.name}</strong> live budget is <strong>{fmtCr(estimation.projectBudget)}</strong> (Spent: <strong>{fmtCr(estimation.projectSpent)}</strong>).
                    Forecast variance: <strong style={{ color: estimation.variance >= 0 ? 'var(--col-green)' : 'var(--col-red)' }}>
                      {estimation.variance >= 0 ? `+${fmtL(estimation.variance)} under estimate` : `${fmtL(Math.abs(estimation.variance))} over budget`}
                    </strong>.
                  </div>
                </div>
              )}

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 14 }}>
                <div className="card" style={{ padding: 18 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
                    <CheckCircle2 size={16} /> Linked Approvals ({budgetApprovals.length})
                  </div>
                  {budgetApprovals.length === 0 ? (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>No budget or material approvals yet.</div>
                  ) : (
                    budgetApprovals.map(a => (
                      <div key={a.id} style={{ padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.8rem', display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                        <span style={{ fontWeight: 600 }}>{a.title}</span>
                        <span className="badge badge-slate" style={{ flexShrink: 0 }}>{a.status}</span>
                      </div>
                    ))
                  )}
                </div>

                <div className="card" style={{ padding: 18 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Users size={16} /> Team Attendance Sync
                  </div>
                  <div style={{ fontSize: '0.84rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.6 }}>
                    Tracking <strong>{Object.keys(teamAttendance).length}</strong> active role-table members feeding labor &amp; supervision cost tracking across all projects.
                  </div>
                </div>

                <div className="card" style={{ padding: 18 }}>
                  <div style={{ fontWeight: 800, fontSize: '0.92rem', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 7 }}>
                    <MessageSquare size={16} /> Recent Forecast Updates
                  </div>
                  {forecastMessages.length === 0 ? (
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>No forecast messages posted yet.</div>
                  ) : (
                    forecastMessages.map(m => (
                      <div key={m.id} style={{ padding: '7px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.78rem' }}>
                        <strong>{m.from}:</strong> {m.text}
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
