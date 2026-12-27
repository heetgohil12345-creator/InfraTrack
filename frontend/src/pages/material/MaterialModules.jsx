import { useState } from 'react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import ManageInventory from '../admin/ManageInventory';

// ======== MATERIAL MANAGER DASHBOARD ========
export function MaterialDashboard() {
  const { inventory, equipment } = useApp();
  const { user } = useAuth();
  const lowStock = inventory.filter(i =>i.qty <= i.minQty * 1.3).length;
  const operational = equipment.filter(e =>e.status === 'Operational').length;

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Material & Equipment Dashboard</div>          <div className="page-subtitle">Supply chain and equipment overview for {user?.name}</div>        </div>      </div>
      <div className="card-grid card-grid-4"style={{ marginBottom: 24 }}>        <div className="stat-card"><div className="stat-label">Total Items</div><div className="stat-value">{inventory.length}</div></div>        <div className="stat-card yellow"><div className="stat-label">Low Stock</div><div className="stat-value">{lowStock}</div></div>        <div className="stat-card green"><div className="stat-label">Equipment Operational</div><div className="stat-value">{operational}</div></div>        <div className="stat-card red"><div className="stat-label">Under Maintenance</div><div className="stat-value">{equipment.filter(e =>e.status === 'Under Maintenance').length}</div></div>      </div>
      <div className="card-grid card-grid-2">        <div className="card">          <div className="card-title"style={{ marginBottom: 14 }}>Low Stock Alerts</div>          {inventory.filter(i =>i.qty <= i.minQty * 1.3).map(item =>(
            <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', background: 'rgba(212,160,23,0.08)', border: '1px solid rgba(212,160,23,0.2)', borderRadius: 7, marginBottom: 8 }}>              <div>                <div style={{ fontWeight: 600, fontSize: '0.85rem' }}>{item.name}</div>                <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>Min: {item.minQty} {item.unit}</div>              </div>              <div style={{ textAlign: 'right' }}>                <div style={{ fontFamily: 'var(--font-mono)', fontWeight: 800, color: item.qty <= item.minQty ? '#e88' : 'var(--col-safety)' }}>{item.qty}</div>                <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>{item.unit}</div>              </div>            </div>          ))}
        </div>
        <div className="card">          <div className="card-title"style={{ marginBottom: 14 }}>Equipment Summary</div>          {equipment.map(e =>(
            <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 10px', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>              <div>                <div style={{ fontSize: '0.84rem', fontWeight: 600 }}>{e.name}</div>                <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>{e.type}</div>              </div>              <span className={`badge ${e.status === 'Operational' ? 'badge-green' : e.status === 'Under Maintenance' ? 'badge-yellow' : 'badge-grey'}`} style={{ fontSize: '0.7rem' }}>{e.status}</span>            </div>          ))}
        </div>      </div>    </div>  );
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
