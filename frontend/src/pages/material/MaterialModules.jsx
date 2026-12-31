import { useState, useMemo } from 'react';
import {
  Package, AlertTriangle, Truck, Wrench, ShoppingCart,
  Search, ArrowUpDown, ArrowRight, CheckCircle2, MessageSquare, FileText,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';

// ======== MATERIAL & EQUIPMENT MANAGER DASHBOARD ========
export function MaterialDashboard({ onNav }) {
  const { inventory = [], equipment = [], purchaseOrders = [] } = useApp();
  const { user } = useAuth();

  const [eqSearch, setEqSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [sortBy, setSortBy] = useState({ key: 'name', dir: 'asc' });

  const lowStockItems = useMemo(
    () => inventory.filter(i => Number(i.qty) <= Number(i.minQty) * 1.3),
    [inventory]
  );
  const operationalCount = useMemo(
    () => equipment.filter(e => e.status === 'Operational').length,
    [equipment]
  );
  const maintenanceCount = useMemo(
    () => equipment.filter(e => e.status === 'Under Maintenance').length,
    [equipment]
  );
  const activePOCount = useMemo(
    () => purchaseOrders.filter(po => po.status !== 'Delivered').length,
    [purchaseOrders]
  );

  function toggleSort(key) {
    setSortBy(prev => ({
      key,
      dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc',
    }));
  }

  const filteredEquipment = useMemo(() => {
    const q = eqSearch.trim().toLowerCase();
    const list = equipment.filter(e => {
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (!q) return true;
      return (
        String(e.name || '').toLowerCase().includes(q) ||
        String(e.type || '').toLowerCase().includes(q) ||
        String(e.location || e.physical_location || '').toLowerCase().includes(q) ||
        String(e.operator || e.operator_name || '').toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      const av = String(a[sortBy.key] ?? a[`${sortBy.key}_name`] ?? '').toLowerCase();
      const bv = String(b[sortBy.key] ?? b[`${sortBy.key}_name`] ?? '').toLowerCase();
      if (av < bv) return sortBy.dir === 'asc' ? -1 : 1;
      if (av > bv) return sortBy.dir === 'asc' ? 1 : -1;
      return 0;
    });
  }, [equipment, eqSearch, statusFilter, sortBy]);

  const kpiWidgets = [
    {
      label: 'Total Inventory Items',
      value: inventory.length,
      sub: 'Open inventory ledger',
      icon: Package,
      color: '#60a5fa',
      border: 'rgba(59,130,246,0.38)',
      target: 'inventory',
    },
    {
      label: 'Low Stock Alerts',
      value: lowStockItems.length,
      sub: 'Reorder threshold flagged',
      icon: AlertTriangle,
      color: '#fbbf24',
      border: 'rgba(245,158,11,0.42)',
      target: 'inventory',
    },
    {
      label: 'Equipment Operational',
      value: operationalCount,
      sub: `${maintenanceCount} under maintenance`,
      icon: Truck,
      color: '#34d399',
      border: 'rgba(16,185,129,0.4)',
      target: 'status',
    },
    {
      label: 'Active Purchase Orders',
      value: activePOCount,
      sub: `${purchaseOrders.length} total POs tracked`,
      icon: ShoppingCart,
      color: '#a78bfa',
      border: 'rgba(139,92,246,0.42)',
      target: 'purchase',
    },
  ];

  const statusBadge = (status) =>
    status === 'Operational' ? 'badge-green' : status === 'Under Maintenance' ? 'badge-amber' : 'badge-slate';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      {/* Header */}
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Wrench size={22} />
            Material &amp; Equipment Dashboard
          </div>
          <div className="page-subtitle">
            Interactive supply chain, live PO sync &amp; fleet overview for {user?.name || 'Manager'}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          <span className="badge badge-green" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px' }}>
            <span className="sync-dot-live" /> Live Synced
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => onNav?.('purchase')}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <ShoppingCart size={14} /> Open Purchase Orders
          </button>
        </div>
      </div>

      {/* Interactive Clickable KPI Widgets */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        {kpiWidgets.map(w => {
          const Icon = w.icon;
          return (
            <button
              key={w.label}
              type="button"
              onClick={() => onNav?.(w.target)}
              style={{
                textAlign: 'left',
                cursor: 'pointer',
                padding: '18px 20px',
                borderRadius: 16,
                background: 'linear-gradient(145deg, rgba(15,23,42,0.88), rgba(30,41,59,0.72))',
                border: `1px solid ${w.border}`,
                backdropFilter: 'blur(12px)',
                color: 'var(--text-on-dark)',
                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
              }}
              onMouseEnter={e => {
                e.currentTarget.style.transform = 'translateY(-3px)';
                e.currentTarget.style.boxShadow = '0 14px 30px rgba(2,6,23,0.45)';
              }}
              onMouseLeave={e => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = 'none';
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-on-dark-muted)' }}>
                  {w.label}
                </span>
                <Icon size={17} color={w.color} />
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 900, fontFamily: 'var(--font-mono)', lineHeight: 1.1 }}>
                {w.value}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-on-dark-muted)', marginTop: 6, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>{w.sub}</span>
                <ArrowRight size={13} color={w.color} />
              </div>
            </button>
          );
        })}
      </div>

      {/* Zero-Latency Navigation Dock */}
      <div className="card" style={{ padding: 14, display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => onNav?.('inventory')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Package size={14} /> Manage Inventory
        </button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => onNav?.('purchase')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ShoppingCart size={14} /> Purchase Orders
        </button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => onNav?.('status')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Truck size={14} /> Equipment Status
        </button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => onNav?.('approvals')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <FileText size={14} /> Approvals Hub
        </button>
        <button type="button" className="btn btn-sm btn-secondary" onClick={() => onNav?.('communication')} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <MessageSquare size={14} /> Team Chat
        </button>
      </div>

      {/* Low Stock Alerts */}
      <div className="card" style={{ padding: 18 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, gap: 10, flexWrap: 'wrap' }}>
          <div className="card-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
            <AlertTriangle size={17} color="#fbbf24" /> Low Stock Alerts ({lowStockItems.length})
          </div>
          <button type="button" className="btn btn-sm btn-primary" onClick={() => onNav?.('purchase')}>
            Create PO
          </button>
        </div>
        {lowStockItems.length === 0 ? (
          <div style={{ fontSize: '0.84rem', color: 'var(--text-on-dark-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <CheckCircle2 size={15} color="#34d399" /> All stocked materials are above minimum reorder thresholds.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
            {lowStockItems.map(item => (
              <div
                key={item.id}
                onClick={() => onNav?.('purchase')}
                style={{
                  cursor: 'pointer',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '10px 13px',
                  background: 'rgba(245,158,11,0.08)',
                  border: '1px solid rgba(245,158,11,0.28)',
                  borderRadius: 11,
                }}
              >
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.86rem' }}>{item.name}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>Min: {item.minQty} {item.unit}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: item.qty <= item.minQty ? '#fca5a5' : '#fbbf24' }}>{item.qty}</div>
                  <div style={{ fontSize: '0.7rem', color: 'var(--text-on-dark-muted)' }}>{item.unit}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Fully Searchable, Sortable Equipment Table */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div style={{ padding: '16px 18px', borderBottom: '1px solid rgba(255,255,255,0.08)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <div className="card-title" style={{ margin: 0 }}>Fleet &amp; Equipment Directory ({filteredEquipment.length})</div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <div className="search-bar" style={{ width: 230 }}>
              <Search size={14} color="var(--text-on-dark-muted)" />
              <input
                placeholder="Search equipment, type, site..."
                value={eqSearch}
                onChange={e => setEqSearch(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {['All', 'Operational', 'Under Maintenance', 'Idle'].map(st => (
                <button
                  key={st}
                  type="button"
                  className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setStatusFilter(st)}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {[
                  ['name', 'Equipment Name'],
                  ['type', 'Type'],
                  ['location', 'Site Location'],
                  ['operator', 'Operator'],
                  ['status', 'Status'],
                ].map(([key, label]) => (
                  <th
                    key={key}
                    onClick={() => toggleSort(key)}
                    style={{ cursor: 'pointer', userSelect: 'none' }}
                    title={`Sort by ${label}`}
                  >
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      {label}
                      <ArrowUpDown size={12} style={{ opacity: sortBy.key === key ? 1 : 0.4 }} />
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredEquipment.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 28, color: 'var(--text-on-dark-muted)' }}>
                    No equipment records match this search or status filter.
                  </td>
                </tr>
              ) : (
                filteredEquipment.map(e => (
                  <tr key={e.id} onClick={() => onNav?.('status')} style={{ cursor: 'pointer' }}>
                    <td style={{ fontWeight: 700 }}>{e.name}</td>
                    <td><span className="badge badge-slate">{e.type}</span></td>
                    <td style={{ fontSize: '0.82rem' }}>{e.location || e.physical_location || '—'}</td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-on-dark-muted)' }}>{e.operator || e.operator_name || 'Unassigned'}</td>
                    <td><span className={`badge ${statusBadge(e.status)}`}>{e.status}</span></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Reuse admin inventory
export { default as MatInventory } from '../admin/ManageInventory';

// ======== PURCHASE MATERIAL ========
export function PurchaseMaterial() {
  const { showToast } = useAuth();
  const [orders, setOrders] = useState([
    { id: 1, material: 'Cement (OPC 53)', qty: 500, unit: 'Bags', supplier: 'Ultratech', date: '2024-12-01', status: 'Delivered', amount: 190000 },
    { id: 2, material: 'River Sand', qty: 100, unit: 'Cu.M', supplier: 'Local Supplier', date: '2024-12-05', status: 'In Transit', amount: 120000 },
    { id: 3, material: 'Steel Rebar 12mm', qty: 10, unit: 'MT', supplier: 'JSW Steel', date: '2024-12-07', status: 'Ordered', amount: 580000 },
  ]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ material: '', qty: '', unit: 'Bags', supplier: '', amount: '' });

  function handleSubmit(e) {
    e.preventDefault();
    setOrders(prev =>[...prev, { ...form, id: Date.now(), date: new Date().toISOString().split('T')[0], status: 'Ordered', qty: Number(form.qty), amount: Number(form.amount) }]);
    showToast('Purchase order created!', 'success');
    setShowModal(false);
    setForm({ material: '', qty: '', unit: 'Bags', supplier: '', amount: '' });
  }

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Purchase Material & Equipment</div>          <div className="page-subtitle">Purchase order management</div>        </div>        <button className="btn btn-primary"onClick={() =>setShowModal(true)}>New PO</button>      </div>
      <div className="table-wrap">        <table className="data-table">          <thead><tr><th>Material</th><th>Qty</th><th>Unit</th><th>Supplier</th><th>Date</th><th>Amount</th><th>Status</th></tr></thead>          <tbody>            {orders.map(o =>(
              <tr key={o.id}>                <td style={{ fontWeight: 600 }}>{o.material}</td>                <td style={{ fontFamily: 'var(--font-mono)' }}>{o.qty}</td>                <td>{o.unit}</td>                <td>{o.supplier}</td>                <td>{o.date}</td>                <td style={{ fontFamily: 'var(--font-mono)' }}>₹{o.amount.toLocaleString()}</td>                <td><span className={`badge ${o.status === 'Delivered' ? 'badge-green' : o.status === 'In Transit' ? 'badge-yellow' : 'badge-blue'}`}>{o.status}</span></td>              </tr>            ))}
          </tbody>        </table>      </div>
      {showModal && (
        <div className="modal-overlay"onClick={() =>setShowModal(false)}>          <div className="modal-box"onClick={e =>e.stopPropagation()}>            <div className="modal-header">              <div className="modal-title">New Purchase Order</div>              <button className="btn-icon"onClick={() =>setShowModal(false)}></button>            </div>            <form onSubmit={handleSubmit}>              <div className="modal-body">                <div className="form-group">                  <label className="form-label">Material/Equipment *</label>                  <input className="form-control"value={form.material} onChange={e =>setForm(f =>({ ...f, material: e.target.value }))} required />                </div>                <div className="form-row form-row-3">                  <div className="form-group">                    <label className="form-label">Quantity</label>                    <input className="form-control"type="number"value={form.qty} onChange={e =>setForm(f =>({ ...f, qty: e.target.value }))} required />                  </div>                  <div className="form-group">                    <label className="form-label">Unit</label>                    <select className="form-control"value={form.unit} onChange={e =>setForm(f =>({ ...f, unit: e.target.value }))}>                      {['Bags', 'MT', 'Cu.M', 'Units', 'Litres'].map(u =><option key={u}>{u}</option>)}
                    </select>                  </div>                  <div className="form-group">                    <label className="form-label">Total Amount (₹)</label>                    <input className="form-control"type="number"value={form.amount} onChange={e =>setForm(f =>({ ...f, amount: e.target.value }))} required />                  </div>                </div>                <div className="form-group">                  <label className="form-label">Supplier</label>                  <input className="form-control"value={form.supplier} onChange={e =>setForm(f =>({ ...f, supplier: e.target.value }))} required />                </div>              </div>              <div className="modal-footer">                <button type="button"className="btn btn-secondary"onClick={() =>setShowModal(false)}>Cancel</button>                <button type="submit"className="btn btn-primary">Create PO</button>              </div>            </form>          </div>        </div>      )}
    </div>  );
}

// ======== VENDOR FEEDBACK ========
export function VendorFeedback() {
  const { showToast } = useAuth();
  const [feedbacks, setFeedbacks] = useState([
    { id: 1, vendor: 'Ultratech Cement', category: 'Cement', rating: 5, delivery: 'On Time', quality: 'Excellent', comment: 'Consistent quality, reliable delivery.' },
    { id: 2, vendor: 'JSW Steel', category: 'Steel', rating: 4, delivery: 'Delayed', quality: 'Good', comment: 'Minor 2-day delay but quality is great.' },
    { id: 3, vendor: 'Local Supplier', category: 'Sand', rating: 3, delivery: 'On Time', quality: 'Average', comment: 'Quality inconsistent — needs improvement.' },
  ]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ vendor: '', category: '', rating: 4, delivery: 'On Time', quality: 'Good', comment: '' });

  function handleSubmit(e) {
    e.preventDefault();
    setFeedbacks(prev =>[...prev, { ...form, id: Date.now(), rating: Number(form.rating) }]);
    showToast('Feedback submitted!', 'success');
    setShowModal(false);
  }

  const stars = (n) =>'⭐'.repeat(n) + ''.repeat(5 - n);

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">⭐ Vendor Feedback</div>          <div className="page-subtitle">Rate and review material suppliers</div>        </div>        <button className="btn btn-primary"onClick={() =>setShowModal(true)}>Add Feedback</button>      </div>
      <div className="card-grid card-grid-auto">        {feedbacks.map(f =>(
          <div key={f.id} className="card">            <div style={{ fontWeight: 800, fontSize: '0.95rem', marginBottom: 4 }}>{f.vendor}</div>            <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginBottom: 10 }}>{f.category}</div>            <div style={{ fontSize: '1.1rem', letterSpacing: 2, marginBottom: 10 }}>{stars(f.rating)}</div>            <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>              <span className={`badge ${f.delivery === 'On Time' ? 'badge-green' : 'badge-yellow'}`}>{f.delivery}</span>              <span className={`badge ${f.quality === 'Excellent' ? 'badge-green' : f.quality === 'Good' ? 'badge-blue' : 'badge-yellow'}`}>{f.quality}</span>            </div>            <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.5, fontStyle: 'italic' }}>"{f.comment}"</div>          </div>        ))}
      </div>
      {showModal && (
        <div className="modal-overlay"onClick={() =>setShowModal(false)}>          <div className="modal-box"onClick={e =>e.stopPropagation()}>            <div className="modal-header">              <div className="modal-title">⭐ Vendor Feedback</div>              <button className="btn-icon"onClick={() =>setShowModal(false)}></button>            </div>            <form onSubmit={handleSubmit}>              <div className="modal-body">                <div className="form-row form-row-2">                  <div className="form-group">                    <label className="form-label">Vendor Name *</label>                    <input className="form-control"value={form.vendor} onChange={e =>setForm(f =>({ ...f, vendor: e.target.value }))} required />                  </div>                  <div className="form-group">                    <label className="form-label">Category</label>                    <input className="form-control"value={form.category} onChange={e =>setForm(f =>({ ...f, category: e.target.value }))} />                  </div>                  <div className="form-group">                    <label className="form-label">Rating (1-5)</label>                    <select className="form-control"value={form.rating} onChange={e =>setForm(f =>({ ...f, rating: e.target.value }))}>                      {[1, 2, 3, 4, 5].map(n =><option key={n} value={n}>{n} Star{n >1 ? 's' : ''}</option>)}
                    </select>                  </div>                  <div className="form-group">                    <label className="form-label">Delivery</label>                    <select className="form-control"value={form.delivery} onChange={e =>setForm(f =>({ ...f, delivery: e.target.value }))}>                      {['On Time', 'Delayed', 'Early'].map(d =><option key={d}>{d}</option>)}
                    </select>                  </div>                  <div className="form-group">                    <label className="form-label">Quality</label>                    <select className="form-control"value={form.quality} onChange={e =>setForm(f =>({ ...f, quality: e.target.value }))}>                      {['Excellent', 'Good', 'Average', 'Poor'].map(q =><option key={q}>{q}</option>)}
                    </select>                  </div>                </div>                <div className="form-group">                  <label className="form-label">Comment</label>                  <textarea className="form-control"value={form.comment} onChange={e =>setForm(f =>({ ...f, comment: e.target.value }))} />                </div>              </div>              <div className="modal-footer">                <button type="button"className="btn btn-secondary"onClick={() =>setShowModal(false)}>Cancel</button>                <button type="submit"className="btn btn-primary">Submit</button>              </div>            </form>          </div>        </div>      )}
    </div>  );
}
