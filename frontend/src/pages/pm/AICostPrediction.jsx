import { useState, useMemo } from 'react';
import {
  Calculator, Sparkles, Building2, MapPin, Layers, Clock,
  Send, CheckCircle2, Printer, TrendingUp, AlertTriangle, RefreshCw,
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

const PHASES = [
  { name: 'Site Prep & Excavation', share: 0.08, window: 'Month 1–2' },
  { name: 'Foundation & Substructure', share: 0.18, window: 'Month 2–4' },
  { name: 'RCC Superstructure', share: 0.34, window: 'Month 4–10' },
  { name: 'MEP, HVAC & Finishing', share: 0.30, window: 'Month 9–15' },
  { name: 'Testing, Safety & Handover', share: 0.10, window: 'Final 2 Months' },
];

export default function AICostPrediction() {
  const { user, showToast } = useAuth();
  const {
    projects,
    projectTypes,
    activeBranchNames,
    addApprovalRequest,
    sendChatMessage,
  } = useApp();

  const availableTypes = useMemo(() => {
    const names = (projectTypes || []).map(t => t.name).filter(Boolean);
    return names.length > 0 ? names : Object.keys(BASE_RATES);
  }, [projectTypes]);

  const availableLocations = useMemo(() => {
    return activeBranchNames?.length ? activeBranchNames : Object.keys(LOCATION_INDEX);
  }, [activeBranchNames]);

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [type, setType] = useState(availableTypes[0] || 'Residential');
  const [location, setLocation] = useState(availableLocations[0] || 'Ahmedabad');
  const [area, setArea] = useState('5000');
  const [floors, setFloors] = useState('6');
  const [quality, setQuality] = useState('Standard');
  const [contingencyPct, setContingencyPct] = useState('8');
  const [months, setMonths] = useState('14');
  const [submitting, setSubmitting] = useState(false);

  const selectedProject = useMemo(
    () => (projects || []).find(p => String(p.id) === String(selectedProjectId)),
    [projects, selectedProjectId]
  );

  function handleSelectProject(pid) {
    setSelectedProjectId(pid);
    const proj = (projects || []).find(p => String(p.id) === String(pid));
    if (proj) {
      if (proj.type) setType(proj.type);
      if (proj.location || proj.site) setLocation(proj.location || proj.site);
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

  const estimate = useMemo(() => {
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
    };
  }, [area, floors, type, location, quality, contingencyPct, months]);

  const fmtCr = (val) => `₹${(val / 10000000).toFixed(2)} Cr`;
  const fmtL = (val) => `₹${(val / 100000).toFixed(2)} L`;

  async function handleSendToApproval() {
    if (!estimate) return;
    setSubmitting(true);
    const projName = selectedProject?.name || `${type} Project (${location})`;
    const res = await addApprovalRequest({
      title: `Budget Clearance — ${projName} (${fmtCr(estimate.totalCost)})`,
      category: 'Budget',
      priority: estimate.totalCost > 50000000 ? 'High' : 'Medium',
      project: projName,
      location,
      qty: 1,
      unitPrice: estimate.totalCost,
      estimatedCost: estimate.totalCost,
      description: `AI Cost Prediction: ${estimate.builtUp.toLocaleString('en-IN')} sq.ft built-up (${floors} floors, ${quality} grade @ ₹${estimate.effectiveRate}/sq.ft incl. ${contingencyPct}% contingency over ${estimate.duration} months).`,
      submittedBy: user?.name || 'Project Manager',
      submittedRole: user?.role || 'pm',
      submittedEmail: user?.email || '',
    });
    setSubmitting(false);
    if (res?.ok) {
      showToast(`Submitted ${res.request.id} to Approvals Hub`, 'success');
    }
  }

  async function handleShareToChat() {
    if (!estimate) return;
    const projName = selectedProject?.name || `${type} Project (${location})`;
    const msg = `AI Cost Forecast for ${projName}: ${fmtCr(estimate.totalCost)} (${estimate.builtUp.toLocaleString('en-IN')} sq.ft @ ₹${estimate.effectiveRate}/sq.ft, ${quality} grade, ${estimate.duration} mos, burn ~${fmtL(estimate.monthlyBurn)}/mo).`;
    const res = await sendChatMessage({
      channelId: 'engineering',
      text: msg,
      priority: 'important',
      tag: 'Cost Forecast',
    });
    if (res?.ok) {
      showToast('Forecast shared to #engineering chat', 'success');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Calculator size={22} />
            AI Cost Prediction
          </div>
          <div className="page-subtitle">
            Parametric construction cost modeling · Integrated with Approvals &amp; Team Communication
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={handleReset}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <RefreshCw size={14} /> Reset
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => window.print()}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Printer size={14} /> Print Estimate
          </button>
        </div>
      </div>

      {/* Main Responsive Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 18, alignItems: 'start' }}>
        {/* Left: Input Parameters */}
        <div className="card" style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ fontWeight: 800, fontSize: '0.98rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={17} color="var(--col-amber)" />
            Project Input Parameters
          </div>

          <div className="form-group" style={{ marginBottom: 0 }}>
            <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <Building2 size={13} /> Link Existing Project (Optional)
            </label>
            <select
              className="form-control"
              value={selectedProjectId}
              onChange={e => handleSelectProject(e.target.value)}
            >
              <option value="">Custom Estimate</option>
              {(projects || []).map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div className="form-row form-row-2">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <Layers size={13} /> Project Type
              </label>
              <select className="form-control" value={type} onChange={e => setType(e.target.value)}>
                {availableTypes.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={13} /> Site Location
              </label>
              <select className="form-control" value={location} onChange={e => setLocation(e.target.value)}>
                {availableLocations.map(loc => <option key={loc} value={loc}>{loc}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row form-row-2">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Plinth Area (sq.ft)</label>
              <input
                type="number"
                min={100}
                className="form-control"
                value={area}
                onChange={e => setArea(e.target.value)}
                placeholder="e.g. 5000"
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Number of Floors</label>
              <input
                type="number"
                min={1}
                className="form-control"
                value={floors}
                onChange={e => setFloors(e.target.value)}
                placeholder="e.g. 6"
              />
            </div>
          </div>

          <div className="form-row form-row-3">
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Quality Grade</label>
              <select className="form-control" value={quality} onChange={e => setQuality(e.target.value)}>
                {['Standard', 'Premium', 'Luxury'].map(q => <option key={q} value={q}>{q}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Contingency (%)</label>
              <input
                type="number"
                min={0}
                max={30}
                className="form-control"
                value={contingencyPct}
                onChange={e => setContingencyPct(e.target.value)}
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <Clock size={12} /> Duration (mo)
              </label>
              <input
                type="number"
                min={1}
                max={120}
                className="form-control"
                value={months}
                onChange={e => setMonths(e.target.value)}
              />
            </div>
          </div>

          <div
            style={{
              padding: '10px 12px',
              borderRadius: 10,
              background: 'rgba(245,158,11,0.1)',
              border: '1px solid rgba(245,158,11,0.28)',
              fontSize: '0.76rem',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              lineHeight: 1.45,
            }}
          >
            <AlertTriangle size={15} color="var(--col-amber)" style={{ flexShrink: 0 }} />
            <span>
              Location index for <strong>{location}</strong> is <strong>{(LOCATION_INDEX[location] ?? 1.0).toFixed(2)}×</strong>. Estimates assume 1.15× circulation &amp; wall factor (±12% variance).
            </span>
          </div>
        </div>

        {/* Right: Structured Output Display */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {!estimate ? (
            <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
              Enter valid plinth area and floor count to generate an instant cost forecast.
            </div>
          ) : (
            <>
              {/* Hero Estimate Banner */}
              <div className="card" style={{ padding: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <div style={{ fontSize: '0.74rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-on-dark-muted)' }}>
                      Total Estimated Budget
                    </div>
                    <div style={{ fontSize: '2.25rem', fontWeight: 900, fontFamily: 'var(--font-mono)', lineHeight: 1.15, marginTop: 4 }}>
                      {fmtCr(estimate.totalCost)}
                    </div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginTop: 4 }}>
                      {estimate.builtUp.toLocaleString('en-IN')} sq.ft built-up · ₹{estimate.effectiveRate.toLocaleString('en-IN')}/sq.ft
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={submitting}
                      onClick={handleSendToApproval}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      <CheckCircle2 size={14} /> Send to Approvals
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={handleShareToChat}
                      style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      <Send size={14} /> Share to Chat
                    </button>
                  </div>
                </div>

                {/* Output Sub-KPIs */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: 10, marginTop: 16 }}>
                  <div style={{ padding: 11, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-on-dark-muted)' }}>Base Construction</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '0.96rem', marginTop: 2 }}>{fmtCr(estimate.baseCost)}</div>
                  </div>
                  <div style={{ padding: 11, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-on-dark-muted)' }}>Contingency ({contingencyPct}%)</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '0.96rem', marginTop: 2 }}>{fmtL(estimate.contingency)}</div>
                  </div>
                  <div style={{ padding: 11, borderRadius: 10, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div style={{ fontSize: '0.7rem', color: 'var(--text-on-dark-muted)' }}>Avg Monthly Burn</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, fontSize: '0.96rem', marginTop: 2 }}>{fmtL(estimate.monthlyBurn)}</div>
                  </div>
                </div>
              </div>

              {/* Cost Breakdown Bars */}
              <div className="card" style={{ padding: 20 }}>
                <div style={{ fontWeight: 800, fontSize: '0.94rem', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 7 }}>
                  <TrendingUp size={16} /> Category Cost Breakdown
                </div>

                {/* Stacked Bar */}
                <div style={{ display: 'flex', height: 12, borderRadius: 999, overflow: 'hidden', marginBottom: 16 }}>
                  {estimate.breakdown.map(item => (
                    <div
                      key={item.label}
                      title={`${item.label}: ${item.pct}%`}
                      style={{ width: `${item.pct}%`, background: item.color }}
                    />
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {estimate.breakdown.map(item => (
                    <div key={item.label} style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 8, alignItems: 'center' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem' }}>
                        <span style={{ width: 9, height: 9, borderRadius: 3, background: item.color, flexShrink: 0 }} />
                        <span>{item.label}</span>
                        <span style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.73rem' }}>({item.pct}%)</span>
                      </div>
                      <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, fontSize: '0.83rem' }}>
                        {fmtL(item.value)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Phase-Wise Cashflow Schedule Table */}
      {estimate && (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '14px 18px', borderBottom: '1px solid rgba(255,255,255,0.08)', fontWeight: 800, fontSize: '0.94rem' }}>
            Phase-Wise Cashflow Forecast
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Construction Phase</th>
                  <th>Schedule Window</th>
                  <th style={{ textAlign: 'right' }}>Weight</th>
                  <th style={{ textAlign: 'right' }}>Projected Outflow</th>
                </tr>
              </thead>
              <tbody>
                {estimate.phases.map(ph => (
                  <tr key={ph.name}>
                    <td style={{ fontWeight: 700 }}>{ph.name}</td>
                    <td style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.82rem' }}>{ph.window}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)' }}>{Math.round(ph.share * 100)}%</td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{fmtL(ph.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
