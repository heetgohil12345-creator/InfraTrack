import { useState, useMemo } from 'react';
import {
  Package, Plus, CheckCircle2, XCircle, Clock, Search,
  Download, Trash2, X, Building2, Truck,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import InfraDatePicker from '../../components/common/InfraDatePicker';

const UNITS = ['Bags', 'MT', 'Cu.M', 'Litres', 'Units', 'Mtr', 'Sq.Ft', 'Kg'];

const STATUS_BADGE = {
  Verified: 'badge-green',
  Pending: 'badge-amber',
  Rejected: 'badge-red',
};

export default function MaterialConsumption() {
  const { user, showToast } = useAuth();
  const {
    materialConsumption = [],
    projects = [],
    inventory = [],
    vendors = [],
    addMaterialConsumptionLog,
    updateMaterialConsumptionLog,
    deleteMaterialConsumptionLog,
  } = useApp();

  const canVerify = user?.role === 'admin' || user?.role === 'pm';

  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [vendorFilter, setVendorFilter] = useState('All');

  const [form, setForm] = useState({
    project_id: projects[0]?.id ? String(projects[0].id) : '1',
    material_name: '',
    quantity: '',
    unit: 'Bags',
    vendor_name: vendors[0]?.name || '',
    log_date: new Date().toISOString().slice(0, 10),
    purpose: '',
    status: canVerify ? 'Verified' : 'Pending',
  });

  const materialSuggestions = useMemo(() => {
    const set = new Set([
      'OPC 53 Cement (Ambuja)',
      'TMT Steel Rebar 16mm',
      'River Sand',
      'Coarse Aggregate (20mm)',
      'AAC Blocks',
      'Waterproofing Chemical',
    ]);
    inventory.forEach(i => {
      if (i.name || i.material) set.add(i.name || i.material);
    });
    return Array.from(set);
  }, [inventory]);

  const vendorOptions = useMemo(() => {
    const set = new Set();
    vendors.forEach(v => { if (v.name) set.add(v.name); });
    materialConsumption.forEach(m => { if (m.vendor_name) set.add(m.vendor_name); });
    return Array.from(set);
  }, [vendors, materialConsumption]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return materialConsumption.filter(m => {
      if (statusFilter !== 'All' && m.status !== statusFilter) return false;
      if (vendorFilter !== 'All' && m.vendor_name !== vendorFilter) return false;
      if (!q) return true;
      return (
        String(m.material_name || '').toLowerCase().includes(q) ||
        String(m.vendor_name || '').toLowerCase().includes(q) ||
        String(m.purpose || '').toLowerCase().includes(q) ||
        String(m.projectName || '').toLowerCase().includes(q) ||
        String(m.entered_by || '').toLowerCase().includes(q)
      );
    });
  }, [materialConsumption, search, statusFilter, vendorFilter]);

  const stats = useMemo(() => {
    const total = materialConsumption.length;
    const verified = materialConsumption.filter(m => m.status === 'Verified').length;
    const pending = materialConsumption.filter(m => m.status === 'Pending').length;
    const rejected = materialConsumption.filter(m => m.status === 'Rejected').length;
    return { total, verified, pending, rejected };
  }, [materialConsumption]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.material_name.trim() || !form.quantity) {
      showToast('Enter material name and quantity.', 'error');
      return;
    }
    const res = await addMaterialConsumptionLog(form);
    if (res?.ok) {
      showToast('Material usage saved & synced across Civil, PM & Admin!', 'success');
      setShowAdd(false);
      setForm(f => ({ ...f, material_name: '', quantity: '', purpose: '' }));
    }
  }

  async function handleVerifyStatus(item, nextStatus) {
    await updateMaterialConsumptionLog(item.id, { status: nextStatus });
    showToast(`${item.material_name} marked ${nextStatus}`, nextStatus === 'Verified' ? 'success' : 'warning');
  }

  function handleExportCsv() {
    const header = ['Date', 'Project', 'Material', 'Quantity', 'Unit', 'Vendor', 'Purpose', 'Status', 'Entered By', 'Verified By'];
    const rows = filtered.map(m => [
      m.log_date,
      m.projectName || `Project #${m.project_id}`,
      m.material_name,
      m.quantity,
      m.unit,
      m.vendor_name || '—',
      m.purpose || '—',
      m.status,
      m.entered_by,
      m.verified_by || '—',
    ]);
    const csv = [header, ...rows].map(r => r.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `infratrack-material-consumption-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Material consumption CSV exported!', 'success');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Package size={22} />
            Material Consumption
          </div>
          <div className="page-subtitle">
            Vendor-linked daily material tracking · Instant PM/Admin verification · Multi-portal live sync
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px' }}>
            <span className="sync-dot-live" /> Live Synced
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={handleExportCsv} style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Download size={14} /> Export CSV
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => setShowAdd(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Plus size={15} /> Log Material Usage
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14 }}>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Total Logs</div>
          <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>{stats.total}</div>
          <div className="stat-sub">Synced with database</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Verified</div>
          <div className="stat-value" style={{ color: 'var(--col-green)', fontFamily: 'var(--font-mono)' }}>{stats.verified}</div>
          <div className="stat-sub"><CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> Approved by PM/Admin</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Pending Review</div>
          <div className="stat-value" style={{ color: 'var(--col-amber)', fontFamily: 'var(--font-mono)' }}>{stats.pending}</div>
          <div className="stat-sub"><Clock size={12} style={{ verticalAlign: 'middle' }} /> Awaiting verification</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Rejected</div>
          <div className="stat-value" style={{ color: 'var(--col-red)', fontFamily: 'var(--font-mono)' }}>{stats.rejected}</div>
          <div className="stat-sub"><XCircle size={12} style={{ verticalAlign: 'middle' }} /> Flagged entries</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: 14, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 210 }}>
          <Search size={15} color="var(--text-on-dark-muted)" />
          <input
            placeholder="Search material, vendor, purpose, or engineer..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select className="form-control" style={{ width: 170 }} value={vendorFilter} onChange={e => setVendorFilter(e.target.value)}>
          <option value="All">All Vendors</option>
          {vendorOptions.map(v => <option key={v} value={v}>{v}</option>)}
        </select>
        <select className="form-control" style={{ width: 150 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          <option value="Pending">Pending</option>
          <option value="Verified">Verified</option>
          <option value="Rejected">Rejected</option>
        </select>
      </div>

      {/* Data Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Material</th>
                <th>Qty / Unit</th>
                <th>Vendor</th>
                <th>Project &amp; Purpose</th>
                <th>Entered By</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Verify / Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 32, color: 'var(--text-on-dark-muted)' }}>
                    No material usage logs found. Click <strong>Log Material Usage</strong> to add an entry.
                  </td>
                </tr>
              ) : (
                filtered.map(log => (
                  <tr key={log.id}>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{log.log_date}</td>
                    <td style={{ fontWeight: 700 }}>{log.material_name}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                      {log.quantity} <span style={{ fontWeight: 400, color: 'var(--text-on-dark-muted)' }}>{log.unit}</span>
                    </td>
                    <td>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.82rem' }}>
                        <Truck size={13} color="var(--text-on-dark-muted)" /> {log.vendor_name || '—'}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.8rem', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Building2 size={11} /> {log.projectName || `Project #${log.project_id}`}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>{log.purpose || '—'}</div>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{log.entered_by}</td>
                    <td>
                      <span className={`badge ${STATUS_BADGE[log.status] || 'badge-slate'}`}>{log.status}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', alignItems: 'center', flexWrap: 'wrap' }}>
                        {canVerify && log.status !== 'Verified' && (
                          <button type="button" className="btn btn-sm btn-success" onClick={() => handleVerifyStatus(log, 'Verified')}>
                            Verify
                          </button>
                        )}
                        {canVerify && log.status !== 'Rejected' && (
                          <button type="button" className="btn btn-sm btn-secondary" onClick={() => handleVerifyStatus(log, 'Rejected')}>
                            Reject
                          </button>
                        )}
                        <button type="button" className="btn btn-sm btn-secondary" title="Delete Entry" onClick={() => deleteMaterialConsumptionLog(log.id)}>
                          <Trash2 size={13} />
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

      {/* Floating Glassmorphic Modal: Log Material Usage */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Package size={18} /> Log Material Usage
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
                  Links vendor &amp; quantity directly to live multi-portal database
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
                    <label className="form-label">Date</label>
                    <InfraDatePicker selected={form.log_date} onChange={val => setForm(f => ({ ...f, log_date: val || f.log_date }))} />
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Material Name *</label>
                  <input
                    list="material-suggestions"
                    className="form-control"
                    required
                    value={form.material_name}
                    onChange={e => setForm(f => ({ ...f, material_name: e.target.value }))}
                    placeholder="Select or type material name..."
                  />
                  <datalist id="material-suggestions">
                    {materialSuggestions.map(m => <option key={m} value={m} />)}
                  </datalist>
                </div>

                <div className="form-row form-row-3">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Quantity *</label>
                    <input type="number" step="any" min={0.01} required className="form-control" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} placeholder="e.g. 45" />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Unit</label>
                    <select className="form-control" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}>
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Initial Status</label>
                    <select
                      className="form-control"
                      disabled={!canVerify}
                      value={canVerify ? form.status : 'Pending'}
                      onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    >
                      <option value="Pending">Pending</option>
                      {canVerify && <option value="Verified">Verified</option>}
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Linked Vendor</label>
                  <input
                    list="consumption-vendors"
                    className="form-control"
                    value={form.vendor_name}
                    onChange={e => setForm(f => ({ ...f, vendor_name: e.target.value }))}
                    placeholder="Select or type vendor name..."
                  />
                  <datalist id="consumption-vendors">
                    {vendorOptions.map(v => <option key={v} value={v} />)}
                  </datalist>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Purpose / Site Activity *</label>
                  <input
                    className="form-control"
                    required
                    value={form.purpose}
                    onChange={e => setForm(f => ({ ...f, purpose: e.target.value }))}
                    placeholder="e.g. Column casting Block A"
                  />
                </div>
              </div>
              <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save &amp; Sync</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
