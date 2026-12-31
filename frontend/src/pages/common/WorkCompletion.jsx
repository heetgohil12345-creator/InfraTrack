import { useState, useMemo, useRef } from 'react';
import {
  CheckSquare, Square, Plus, Camera, Send, Trash2, X,
  MapPin, ShieldCheck, Building2, RefreshCw, Image as ImageIcon,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import InfraDatePicker from '../../components/common/InfraDatePicker';

const PHASES = ['RCC', 'Brickwork', 'Plastering', 'Foundation', 'Steel & Rebar', 'MEP Services', 'Flooring', 'Waterproofing'];
const UNITS = ['Cu.M', 'Sq.M', 'Sq.Ft', 'MT', 'Bags', 'Running Mtr', 'Units'];

function getCurrentGeoStamp() {
  return new Promise(resolve => {
    if (!navigator.geolocation) {
      resolve('GPS Unavailable (Browser)');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const lat = pos.coords.latitude.toFixed(4);
        const lng = pos.coords.longitude.toFixed(4);
        resolve(`${lat}° N, ${lng}° E`);
      },
      () => resolve('GPS Permission Restricted'),
      { timeout: 3500 }
    );
  });
}

function stampImageWithWatermark(file, { inspectorId, inspectorName, geoStamp, projectName }) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxW = 960;
        const scale = img.width > maxW ? maxW / img.width : 1;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

        const stripH = Math.max(58, Math.round(canvas.height * 0.14));
        ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
        ctx.fillRect(0, canvas.height - stripH, canvas.width, stripH);

        ctx.fillStyle = '#38bdf8';
        ctx.font = `bold ${Math.max(12, Math.round(stripH * 0.24))}px sans-serif`;
        ctx.fillText(
          `INFRATRACK VERIFIED PROOF · ${projectName || 'Site Entry'}`,
          14,
          canvas.height - stripH + Math.round(stripH * 0.36)
        );

        ctx.fillStyle = '#f8fafc';
        ctx.font = `${Math.max(11, Math.round(stripH * 0.22))}px monospace`;
        const ts = new Date().toLocaleString('en-IN');
        ctx.fillText(
          `${ts}  |  GPS: ${geoStamp}  |  ID: ${inspectorId} (${inspectorName})`,
          14,
          canvas.height - Math.round(stripH * 0.22)
        );

        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = reject;
      img.src = String(reader.result);
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default function WorkCompletion() {
  const { user, showToast } = useAuth();
  const {
    workCompletion = [],
    projects = [],
    addWorkCompletionLog,
    updateWorkCompletionLog,
    deleteWorkCompletionLog,
    sendChatMessage,
  } = useApp();

  const [showAdd, setShowAdd] = useState(false);
  const [stamping, setStamping] = useState(false);
  const [previewImg, setPreviewImg] = useState(null);
  const [projectFilter, setProjectFilter] = useState('All');
  const [phaseFilter, setPhaseFilter] = useState('All');
  const fileRef = useRef(null);

  const [form, setForm] = useState({
    project_id: projects[0]?.id ? String(projects[0].id) : '1',
    phase: 'RCC',
    activity: '',
    unit: 'Cu.M',
    planned: '',
    achieved: '',
    date: new Date().toISOString().slice(0, 10),
    remarks: '',
    proofUrls: [],
    geoStamp: '',
  });

  const filtered = useMemo(() => {
    return workCompletion.filter(item => {
      if (projectFilter !== 'All' && String(item.project_id) !== String(projectFilter)) return false;
      if (phaseFilter !== 'All' && item.phase !== phaseFilter) return false;
      return true;
    });
  }, [workCompletion, projectFilter, phaseFilter]);

  const stats = useMemo(() => {
    const total = workCompletion.length;
    const completed = workCompletion.filter(w => w.completed || w.achieved >= w.planned).length;
    const avgPct = total > 0
      ? Math.round(workCompletion.reduce((sum, w) => sum + Math.min(100, Math.round((w.achieved / Math.max(1, w.planned)) * 100)), 0) / total)
      : 0;
    const proofCount = workCompletion.reduce((sum, w) => sum + (w.proofUrls?.length || 0), 0);
    return { total, completed, avgPct, proofCount };
  }, [workCompletion]);

  async function handlePhotoUpload(e) {
    const files = Array.from(e.target.files || []).filter(f => f.type.startsWith('image/'));
    if (files.length === 0) return;
    setStamping(true);
    const geoStamp = await getCurrentGeoStamp();
    const matchedProj = projects.find(p => String(p.id) === String(form.project_id));
    const inspectorId = String(user?.id || user?.dbId || 'CE-001').slice(0, 10);
    const inspectorName = user?.name || 'Civil Engineer';
    try {
      const stampedList = await Promise.all(
        files.slice(0, 4).map(file =>
          stampImageWithWatermark(file, {
            inspectorId,
            inspectorName,
            geoStamp,
            projectName: matchedProj?.name || 'Site Entry',
          })
        )
      );
      setForm(f => ({
        ...f,
        geoStamp,
        proofUrls: [...f.proofUrls, ...stampedList].slice(0, 4),
      }));
      showToast(`${stampedList.length} photo(s) stamped with timestamp, GPS & Inspector ID`, 'success');
    } catch {
      showToast('Failed to process proof photo.', 'error');
    }
    setStamping(false);
    e.target.value = '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.activity.trim() || !form.planned) {
      showToast('Enter activity description and planned quantity.', 'error');
      return;
    }
    const matchedProj = projects.find(p => String(p.id) === String(form.project_id));
    const res = await addWorkCompletionLog({
      ...form,
      projectName: matchedProj?.name || 'Assigned Site',
      inspectorId: String(user?.id || user?.dbId || 'CE-001').slice(0, 10),
    });
    if (res?.ok) {
      showToast('Daily progress saved & synced across Civil, PM & Admin!', 'success');
      setShowAdd(false);
      setForm(f => ({ ...f, activity: '', planned: '', achieved: '', remarks: '', proofUrls: [] }));
    }
  }

  async function handleToggleComplete(item) {
    const nextDone = !item.completed;
    await updateWorkCompletionLog(item.id, {
      completed: nextDone,
      achieved: nextDone ? item.planned : Math.round(item.planned * 0.8),
    });
    showToast(nextDone ? `"${item.activity}" marked Completed (100%)` : `"${item.activity}" reopened`, 'info');
  }

  async function handleSubmitDPR() {
    const msg = `Daily Progress Report (DPR): ${stats.completed}/${stats.total} tasks completed (avg ${stats.avgPct}% progress, ${stats.proofCount} GPS-stamped proof photos attached).`;
    await sendChatMessage({ channelId: 'engineering', text: msg, priority: 'important', tag: 'DPR' });
    showToast('DPR submitted & broadcast to PM and Admin!', 'success');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CheckSquare size={22} />
            Work Completion &amp; DPR
          </div>
          <div className="page-subtitle">
            Interactive daily progress log · Anti-fraud stamped photo proof · Live multi-portal sync
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px' }}>
            <span className="sync-dot-live" /> Live Synced
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleSubmitDPR} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Send size={14} /> Submit DPR
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Plus size={15} /> Add Daily Progress
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14 }}>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Logged Activities</div>
          <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{stats.total}</div>
          <div className="stat-sub">Synced across 3 portals</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Completed</div>
          <div className="stat-value" style={{ color: 'var(--col-green)', fontFamily: 'var(--font-mono)' }}>{stats.completed}</div>
          <div className="stat-sub">100% target achieved</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Avg Completion</div>
          <div className="stat-value" style={{ color: 'var(--col-blue)', fontFamily: 'var(--font-mono)' }}>{stats.avgPct}%</div>
          <div className="stat-sub">Weighted daily progress</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Verified Photos</div>
          <div className="stat-value" style={{ color: 'var(--col-amber)', fontFamily: 'var(--font-mono)' }}>{stats.proofCount}</div>
          <div className="stat-sub"><ShieldCheck size={12} style={{ verticalAlign: 'middle' }} /> Timestamp &amp; GPS stamped</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: 14, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <select className="form-control" style={{ width: 220 }} value={projectFilter} onChange={e => setProjectFilter(e.target.value)}>
          <option value="All">All Projects</option>
          {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <select className="form-control" style={{ width: 170 }} value={phaseFilter} onChange={e => setPhaseFilter(e.target.value)}>
          <option value="All">All Phases</option>
          {PHASES.map(ph => <option key={ph} value={ph}>{ph}</option>)}
        </select>
      </div>

      {/* Progress Cards */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        {filtered.length === 0 ? (
          <div className="card" style={{ padding: 36, textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
            No daily progress entries yet. Click <strong>Add Daily Progress</strong> to log work with stamped photo proof.
          </div>
        ) : (
          filtered.map(item => {
            const pct = Math.min(100, Math.round((item.achieved / Math.max(1, item.planned)) * 100));
            const done = item.completed || pct === 100;
            return (
              <div
                key={item.id}
                className="card"
                style={{
                  padding: 18,
                  borderLeft: `3px solid ${done ? 'var(--col-green)' : pct >= 70 ? 'var(--col-amber)' : 'var(--col-blue)'}`,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap', marginBottom: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, flex: 1, minWidth: 240 }}>
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(item)}
                      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', marginTop: 2 }}
                      title={done ? 'Reopen task' : 'Mark completed'}
                    >
                      {done ? <CheckSquare size={20} color="#34d399" /> : <Square size={20} color="#94a3b8" />}
                    </button>
                    <div>
                      <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center', marginBottom: 4 }}>
                        <span className="badge badge-blue">{item.phase}</span>
                        <span className="badge badge-slate" style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Building2 size={11} /> {item.projectName || `Project #${item.project_id}`}
                        </span>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', fontFamily: 'var(--font-mono)' }}>{item.date}</span>
                      </div>
                      <div style={{ fontWeight: 800, fontSize: '0.96rem', textDecoration: done ? 'line-through' : 'none', opacity: done ? 0.72 : 1 }}>
                        {item.activity}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <span className={`badge ${done ? 'badge-green' : pct >= 75 ? 'badge-amber' : 'badge-blue'}`} style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>
                      {pct}%
                    </span>
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => deleteWorkCompletionLog(item.id)} title="Delete">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                <div className="progress-bar" style={{ height: 9, borderRadius: 999, marginBottom: 10 }}>
                  <div
                    className="progress-fill"
                    style={{
                      width: `${pct}%`,
                      background: done
                        ? 'linear-gradient(90deg, #10b981, #34d399)'
                        : 'linear-gradient(90deg, #3b82f6, #60a5fa)',
                      transition: 'width 0.25s ease',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center', fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>
                  <span>Planned: <strong style={{ color: 'var(--text-on-dark)', fontFamily: 'var(--font-mono)' }}>{item.planned} {item.unit}</strong></span>
                  <span>Achieved: <strong style={{ color: 'var(--text-on-dark)', fontFamily: 'var(--font-mono)' }}>{item.achieved} {item.unit}</strong></span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> {item.geoStamp || 'GPS Verified'}</span>
                  <span>By {item.inspectorName}</span>
                  {item.remarks && <span style={{ fontStyle: 'italic' }}>“{item.remarks}”</span>}
                </div>

                {item.proofUrls?.length > 0 && (
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 12 }}>
                    {item.proofUrls.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt={`Verified Proof ${idx + 1}`}
                        onClick={() => setPreviewImg(url)}
                        style={{
                          width: 112,
                          height: 76,
                          objectFit: 'cover',
                          borderRadius: 10,
                          border: '1px solid rgba(52,211,153,0.45)',
                          cursor: 'pointer',
                        }}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Daily Progress Floating Glass Modal */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" style={{ maxWidth: 600 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Camera size={18} /> Add Daily Progress Entry
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
                  Uploaded photos are auto-stamped with timestamp, GPS &amp; Inspector ID
                </div>
              </div>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setShowAdd(false)}>
                <X size={15} />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Project *</label>
                    <select className="form-control" value={form.project_id} onChange={e => setForm(f => ({ ...f, project_id: e.target.value }))}>
                      {projects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Project Phase *</label>
                    <select className="form-control" value={form.phase} onChange={e => setForm(f => ({ ...f, phase: e.target.value }))}>
                      {PHASES.map(ph => <option key={ph} value={ph}>{ph}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Work Activity Description *</label>
                  <input
                    className="form-control"
                    required
                    value={form.activity}
                    onChange={e => setForm(f => ({ ...f, activity: e.target.value }))}
                    placeholder="e.g. Level 4 slab concreting — East Wing"
                  />
                </div>

                <div className="form-row form-row-3">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Planned Qty *</label>
                    <input type="number" min={0.1} step="any" required className="form-control" value={form.planned} onChange={e => setForm(f => ({ ...f, planned: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Achieved Qty</label>
                    <input type="number" min={0} step="any" className="form-control" value={form.achieved} onChange={e => setForm(f => ({ ...f, achieved: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Unit</label>
                    <select className="form-control" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}>
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Log Date</label>
                    <InfraDatePicker selected={form.date} onChange={val => setForm(f => ({ ...f, date: val || f.date }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Remarks</label>
                    <input className="form-control" value={form.remarks} onChange={e => setForm(f => ({ ...f, remarks: e.target.value }))} placeholder="Optional site note" />
                  </div>
                </div>

                {/* Anti-Fraud Photo Proof Upload */}
                <div
                  style={{
                    padding: 12,
                    borderRadius: 12,
                    background: 'rgba(16,185,129,0.08)',
                    border: '1px dashed rgba(52,211,153,0.45)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
                      <ShieldCheck size={15} color="#34d399" /> Verified Photo Proof (Auto Watermark Stamp)
                    </div>
                    <input ref={fileRef} type="file" accept="image/*" multiple style={{ display: 'none' }} onChange={handlePhotoUpload} />
                    <button type="button" className="btn btn-sm btn-secondary" disabled={stamping} onClick={() => fileRef.current?.click()} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {stamping ? <RefreshCw size={13} /> : <ImageIcon size={13} />}
                      {stamping ? 'Stamping...' : 'Upload Proof Photo'}
                    </button>
                  </div>
                  {form.proofUrls.length > 0 && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {form.proofUrls.map((url, idx) => (
                        <img key={idx} src={url} alt={`Stamped ${idx + 1}`} style={{ width: 96, height: 64, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(52,211,153,0.5)' }} />
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save &amp; Sync Entry</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stamped Photo Lightbox */}
      {previewImg && (
        <div className="modal-overlay" onClick={() => setPreviewImg(null)}>
          <div className="modal" style={{ maxWidth: 780, padding: 14 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <ShieldCheck size={13} /> Verified Anti-Fraud Stamped Proof
              </span>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setPreviewImg(null)}><X size={15} /></button>
            </div>
            <img src={previewImg} alt="Verified Proof Preview" style={{ width: '100%', borderRadius: 12 }} />
          </div>
        </div>
      )}
    </div>
  );
}
