import { useState } from 'react';
import { Package, Search, MapPin, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';

export default function ManageInventory({ readOnly = false }) {
  const { inventory, projects, addInventoryItem, updateInventoryItem, deleteInventoryItem } = useApp();
  const { showToast } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [form, setForm] = useState({
    name: '', category: 'Binding', unit: 'Bags', qty: '', minQty: '', price: '', supplier: '', location: 'Ahmedabad',
  });

  const CATEGORIES = ['Binding', 'Metal', 'Aggregate', 'Masonry', 'Formwork', 'Finishing', 'Plumbing', 'Other'];
  const categories = ['all', ...new Set(inventory.map(i => i.category).filter(Boolean))];
  const knownSites = [...new Set([
    ...projects.map(p => p.site).filter(Boolean),
    ...inventory.map(i => i.location).filter(Boolean),
    'Central Store',
  ])];
  const locationOptions = ['all', ...knownSites];

  const filtered = inventory.filter(i =>
    (categoryFilter === 'all' || i.category === categoryFilter) &&
    (locationFilter === 'all' || (i.location || 'Central Store') === locationFilter) &&
    (i.name.toLowerCase().includes(search.toLowerCase()) ||
      (i.supplier || '').toLowerCase().includes(search.toLowerCase()) ||
      (i.location || '').toLowerCase().includes(search.toLowerCase()))
  );

  function openAdd() {
    setSelected(null);
    setForm({
      name: '', category: 'Binding', unit: 'Bags', qty: '', minQty: '', price: '', supplier: '',
      location: projects[0]?.site || 'Ahmedabad',
    });
    setShowModal(true);
  }

  function openEdit(item) {
    setSelected(item);
    setForm({
      name: item.name,
      category: item.category,
      unit: item.unit,
      qty: item.qty,
      minQty: item.minQty,
      price: item.price,
      supplier: item.supplier,
      location: item.location || 'Ahmedabad',
    });
    setShowModal(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const data = {
      ...form,
      qty: Math.max(0, Number(form.qty) || 0),
      minQty: Math.max(0, Number(form.minQty) || 0),
      price: Math.max(0, Number(form.price) || 0),
      location: form.location?.trim() || 'Central Store',
    };
    if (selected) {
      await updateInventoryItem(selected.id, data);
      showToast('Inventory item updated across database!', 'success');
    } else {
      await addInventoryItem(data);
      showToast('Inventory item added to database!', 'success');
    }
    setShowModal(false);
  }

  const stockStatus = (item) => {
    if (item.qty <= item.minQty) return { label: 'Critical', cls: 'badge-red' };
    if (item.qty <= item.minQty * 1.3) return { label: 'Low', cls: 'badge-yellow' };
    return { label: 'OK', cls: 'badge-green' };
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Manage Inventory" icon={Package} variant="blue" size={32} />
            <span>{readOnly ? 'View Inventory' : 'Manage Inventory'}</span>
          </div>
          <div className="page-subtitle">
            {inventory.length} items | {inventory.filter(i => i.qty <= i.minQty * 1.2).length} low stock alerts
          </div>
        </div>
        {!readOnly && <button className="btn btn-primary" onClick={openAdd}>Add Item</button>}
      </div>

      <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 200 }}>
          <Search size={15} color="var(--text-on-dark-muted)" />
          <input placeholder="Search materials, supplier, or site..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select
          className="form-control"
          style={{ width: 170 }}
          aria-label="Filter by location"
          value={locationFilter}
          onChange={e => setLocationFilter(e.target.value)}
        >
          {locationOptions.map(loc => (
            <option key={loc} value={loc}>{loc === 'all' ? 'All Locations' : loc}</option>
          ))}
        </select>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {categories.map(c => (
            <button
              key={c}
              className={`btn btn-sm ${categoryFilter === c ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setCategoryFilter(c)}
            >
              {c === 'all' ? 'All' : c}
            </button>
          ))}
        </div>
      </div>

      <div className="card-grid card-grid-4" style={{ marginBottom: 20 }}>
        {[
          { label: 'Total Items', val: filtered.length, color: 'blue' },
          { label: 'Low Stock', val: filtered.filter(i => i.qty <= i.minQty * 1.3).length, color: 'yellow' },
          { label: 'Critical', val: filtered.filter(i => i.qty <= i.minQty).length, color: 'red' },
          { label: 'Total Value', val: `₹${(filtered.reduce((a, i) => a + i.qty * i.price, 0) / 100000).toFixed(1)}L`, color: 'green' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ fontSize: '1.5rem' }}>{s.val}</div>
          </div>
        ))}
      </div>

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Material</th>
              <th>Category</th>
              <th>Location</th>
              <th>Qty</th>
              <th>Unit</th>
              <th>Min Qty</th>
              <th>Price/Unit</th>
              <th>Supplier</th>
              <th>Status</th>
              {!readOnly && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map(item => {
              const st = stockStatus(item);
              return (
                <tr key={item.id}>
                  <td><strong>{item.name}</strong></td>
                  <td>{item.category}</td>
                  <td>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.8rem' }}>
                      <MapPin size={12} color="var(--col-mortar)" /> {item.location || 'Central Store'}
                    </span>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>{Number(item.qty).toLocaleString()}</td>
                  <td>{item.unit}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>{item.minQty}</td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>₹{Number(item.price).toLocaleString()}</td>
                  <td>{item.supplier}</td>
                  <td><span className={`badge ${st.cls}`}>{st.label}</span></td>
                  {!readOnly && (
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button className="btn btn-sm btn-secondary" onClick={() => openEdit(item)}>Edit</button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={() => { deleteInventoryItem(item.id); showToast('Item deleted', 'warning'); }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{selected ? 'Edit Item' : 'Add Item'}</div>
              <button className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Material Name *</label>
                    <input className="form-control" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Site Location *</label>
                    <input
                      className="form-control"
                      list="inventory-site-options"
                      value={form.location}
                      onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                      placeholder="e.g. Ahmedabad"
                      required
                    />
                    <datalist id="inventory-site-options">
                      {knownSites.map(s => <option key={s} value={s} />)}
                    </datalist>
                  </div>
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-control" value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))}>
                      {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input className="form-control" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="Bags / MT / Cu.M" />
                  </div>
                </div>
                <div className="form-row form-row-3">
                  <div className="form-group">
                    <label className="form-label">Quantity</label>
                    <input className="form-control" type="number" min="0" value={form.qty} onChange={e => setForm(f => ({ ...f, qty: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Min Qty</label>
                    <input className="form-control" type="number" min="0" value={form.minQty} onChange={e => setForm(f => ({ ...f, minQty: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Price/Unit (₹)</label>
                    <input className="form-control" type="number" min="0" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier</label>
                  <input className="form-control" value={form.supplier} onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{selected ? 'Update' : 'Add'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
