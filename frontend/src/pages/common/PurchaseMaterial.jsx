import { useState, useMemo } from 'react';
import {
  ShoppingCart, Plus, Truck, CheckCircle2, Clock, Search,
  Download, Trash2, X, Building2, Calculator,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import InfraDatePicker from '../../components/common/InfraDatePicker';

const UNITS = ['Bags', 'MT', 'Cu.M', 'Litres', 'Units', 'Mtr', 'Sq.Ft'];
const PO_STATUSES = ['Ordered', 'In Transit', 'Delivered'];

const STATUS_BADGE = {
  Delivered: 'badge-green',
  'In Transit': 'badge-blue',
  Ordered: 'badge-amber',
};

export default function PurchaseMaterial() {
  const { showToast } = useAuth();
  const {
    purchaseOrders = [],
    projects = [],
    vendors = [],
    addPurchaseOrder,
    updatePurchaseOrder,
    deletePurchaseOrder,
  } = useApp();

  const [showAdd, setShowAdd] = useState(false);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  const [form, setForm] = useState({
    project_id: projects[0]?.id ? String(projects[0].id) : '1',
    material_name: '',
    category: 'Material',
    quantity: '100',
    unit: 'Bags',
    unit_price: '395',
    gst_rate: '18',
    supplier_name: vendors[0]?.name || '',
    order_date: new Date().toISOString().slice(0, 10),
    status: 'Ordered',
  });

  // Live automated PO calculations
  const calc = useMemo(() => {
    const qty = Math.max(0, Number(form.quantity) || 0);
    const price = Math.max(0, Number(form.unit_price) || 0);
    const gst = Math.max(0, Number(form.gst_rate) || 0);
    const subtotal = qty * price;
    const tax = subtotal * (gst / 100);
    const total = subtotal + tax;
    return { subtotal, tax, total };
  }, [form.quantity, form.unit_price, form.gst_rate]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return purchaseOrders.filter(po => {
      if (statusFilter !== 'All' && po.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(po.po_number || '').toLowerCase().includes(q) ||
        String(po.material_name || '').toLowerCase().includes(q) ||
        String(po.supplier_name || '').toLowerCase().includes(q) ||
        String(po.projectName || '').toLowerCase().includes(q)
      );
    });
  }, [purchaseOrders, search, statusFilter]);

  const stats = useMemo(() => {
    const totalValue = purchaseOrders.reduce((s, p) => s + (Number(p.total_amount) || 0), 0);
    return {
      total: purchaseOrders.length,
      delivered: purchaseOrders.filter(p => p.status === 'Delivered').length,
      inTransit: purchaseOrders.filter(p => p.status === 'In Transit').length,
      ordered: purchaseOrders.filter(p => p.status === 'Ordered').length,
      totalValue,
    };
  }, [purchaseOrders]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.material_name.trim()) {
      showToast('Enter material or equipment name.', 'error');
      return;
    }
    const res = await addPurchaseOrder(form);
    if (res?.ok) {
      showToast(`Created ${res.po.po_number} & synced live across portals!`, 'success');
      setShowAdd(false);
      setForm(f => ({ ...f, material_name: '', quantity: '100', unit_price: '' }));
    }
  }

  function handleExportCsv() {
    const header = ['PO #', 'Material / Equipment', 'Category', 'Quantity', 'Unit', 'Supplier', 'Date', 'Amount (INR)', 'Status'];
    const rows = filtered.map(p => [
      p.po_number, p.material_name, p.category, p.quantity, p.unit,
      p.supplier_name || '—', p.order_date, p.total_amount, p.status,
    ]);
    const csv = [header, ...rows].map(r => r.map(v => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `infratrack-purchase-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Purchase Orders CSV exported!', 'success');
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <ShoppingCart size={22} />
            Purchase Material &amp; Equipment
          </div>
          <div className="page-subtitle">
            Live Purchase Order tracking · Auto-calculated totals · Bidirectional sync across Material, PM &amp; Admin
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
            <Plus size={15} /> Add New PO
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 14 }}>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Total PO Value</div>
          <div className="stat-value" style={{ fontFamily: 'var(--font-mono)' }}>₹{(stats.totalValue / 100000).toFixed(2)}L</div>
          <div className="stat-sub">{stats.total} purchase orders</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Delivered</div>
          <div className="stat-value" style={{ color: 'var(--col-green)', fontFamily: 'var(--font-mono)' }}>{stats.delivered}</div>
          <div className="stat-sub"><CheckCircle2 size={12} style={{ verticalAlign: 'middle' }} /> Received on site</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">In Transit</div>
          <div className="stat-value" style={{ color: 'var(--col-blue)', fontFamily: 'var(--font-mono)' }}>{stats.inTransit}</div>
          <div className="stat-sub"><Truck size={12} style={{ verticalAlign: 'middle' }} /> En route to site</div>
        </div>
        <div className="stat-card" style={{ padding: 16 }}>
          <div className="stat-label">Ordered</div>
          <div className="stat-value" style={{ color: 'var(--col-amber)', fontFamily: 'var(--font-mono)' }}>{stats.ordered}</div>
          <div className="stat-sub"><Clock size={12} style={{ verticalAlign: 'middle' }} /> Awaiting dispatch</div>
        </div>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: 14, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 210 }}>
          <Search size={15} color="var(--text-on-dark-muted)" />
          <input placeholder="Search PO number, material, supplier, or project..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select className="form-control" style={{ width: 160 }} value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {PO_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
        </select>
      </div>

      {/* PO Data Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>PO #</th>
                <th>Material / Equipment</th>
                <th style={{ textAlign: 'right' }}>Quantity</th>
                <th>Unit</th>
                <th>Supplier</th>
                <th>Date</th>
                <th style={{ textAlign: 'right' }}>Amount</th>
                <th>Status</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--text-on-dark-muted)' }}>
                    No purchase orders found. Click <strong>Add New PO</strong> to create one.
                  </td>
                </tr>
              ) : (
                filtered.map(po => (
                  <tr key={po.id}>
                    <td><code style={{ fontSize: '0.75rem' }}>{po.po_number}</code></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{po.material_name}</div>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Building2 size={11} /> {po.projectName || `Project #${po.project_id}`} · {po.category}
                      </div>
                    </td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{po.quantity}</td>
                    <td>{po.unit}</td>
                    <td style={{ fontSize: '0.82rem' }}>{po.supplier_name || '—'}</td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{po.order_date}</td>
                    <td style={{ textAlign: 'right', fontFamily: 'var(--font-mono)', fontWeight: 800 }}>
                      ₹{Number(po.total_amount || 0).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <select
                        className="form-control"
                        style={{ width: 118, padding: '4px 8px', fontSize: '0.76rem', fontWeight: 700 }}
                        value={po.status}
                        onChange={e => updatePurchaseOrder(po.id, { status: e.target.value })}
                      >
                        {PO_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                      </select>
                      <div style={{ marginTop: 4 }}>
                        <span className={`badge ${STATUS_BADGE[po.status] || 'badge-slate'}`} style={{ fontSize: '0.64rem' }}>{po.status}</span>
                      </div>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" className="btn btn-sm btn-secondary" title="Delete PO" onClick={() => deletePurchaseOrder(po.id)}>
                        <Trash2 size={13} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add New PO Modal with Automated Calculations */}
      {showAdd && (
        <div className="modal-overlay" onClick={() => setShowAdd(false)}>
          <div className="modal" style={{ maxWidth: 590 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Calculator size={18} /> Add New Purchase Order
                </div>
                <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
                  Automated subtotal, GST &amp; grand total · Syncs live to PM &amp; Admin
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
                    <label className="form-label">Category</label>
                    <select className="form-control" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      <option value="Material">Material</option>
                      <option value="Equipment">Equipment</option>
                    </select>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Material / Equipment Name *</label>
                  <input className="form-control" required value={form.material_name} onChange={e => setForm(f => ({ ...f, material_name: e.target.value }))} placeholder="e.g. OPC 53 Cement (Ambuja)" />
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Supplier *</label>
                    <input
                      list="po-suppliers"
                      className="form-control"
                      required
                      value={form.supplier_name}
                      onChange={e => setForm(f => ({ ...f, supplier_name: e.target.value }))}
                      placeholder="Select or type supplier..."
                    />
                    <datalist id="po-suppliers">
                      {vendors.map(v => <option key={v.id} value={v.name} />)}
                    </datalist>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Order Date</label>
                    <InfraDatePicker selected={form.order_date} onChange={val => setForm(f => ({ ...f, order_date: val || f.order_date }))} />
                  </div>
                </div>

                <div className="form-row form-row-3">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Quantity *</label>
                    <input type="number" step="any" min={0.01} required className="form-control" value={form.quantity} onChange={e => setForm(f => ({ ...f, quantity: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Unit</label>
                    <select className="form-control" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}>
                      {UNITS.map(u => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Unit Price (₹) *</label>
                    <input type="number" step="any" min={0} required className="form-control" value={form.unit_price} onChange={e => setForm(f => ({ ...f, unit_price: e.target.value }))} />
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">GST Rate (%)</label>
                    <input type="number" min={0} max={28} className="form-control" value={form.gst_rate} onChange={e => setForm(f => ({ ...f, gst_rate: e.target.value }))} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label">Initial Status</label>
                    <select className="form-control" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                      {PO_STATUSES.map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                </div>

                {/* Live Auto-Calculation Summary */}
                <div
                  style={{
                    padding: '12px 16px',
                    borderRadius: 12,
                    background: 'rgba(59,130,246,0.1)',
                    border: '1px solid rgba(96,165,250,0.3)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, 1fr)',
                    gap: 10,
                    fontSize: '0.8rem',
                  }}
                >
                  <div>
                    <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.7rem' }}>Subtotal</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>₹{Math.round(calc.subtotal).toLocaleString('en-IN')}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.7rem' }}>GST ({form.gst_rate}%)</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>₹{Math.round(calc.tax).toLocaleString('en-IN')}</div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.7rem' }}>Grand Total</div>
                    <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 900, fontSize: '1rem', color: '#60a5fa' }}>
                      ₹{Math.round(calc.total).toLocaleString('en-IN')}
                    </div>
                  </div>
                </div>
              </div>
              <div className="modal-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowAdd(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create &amp; Sync PO</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
