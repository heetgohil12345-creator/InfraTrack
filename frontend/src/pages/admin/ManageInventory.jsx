import { useState } from 'react';
import { Package, Search, MapPin, X, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ROLES, normalizeRole, isPrimaryAdminEmail } from '../../utils/rbac';
import BrandMark from '../../components/common/BrandMark';
import ValidationHint from '../../components/common/ValidationHint';
import {
  ALPHA_NAME_PATTERN,
  ALPHA_NAME_ERROR,
  STRICT_NUMERIC_PATTERN,
  NUMERIC_ONLY_ERROR,
  isAlphabeticalName,
  normalizeAlphaInput,
  getAlphaNameHint,
  normalizeDecimalInput,
  isValidNonNegativeNumber,
  sanitizeText,
} from '../../utils/sanitize';
import { getActiveBranchNames, getUnifiedLocationHierarchy, matchesUnifiedLocation } from '../../utils/locations';
import UnifiedLocationFilter from '../../components/common/UnifiedLocationFilter';

const DEFAULT_CATEGORIES = ['Binding', 'Metal', 'Aggregate', 'Masonry', 'Formwork', 'Finishing', 'Plumbing', 'Other'];
const CUSTOM_INVENTORY_CATEGORIES_KEY = 'infratrack_custom_inventory_categories_v1';

function loadCustomCategories() {
  try {
    const raw = localStorage.getItem(CUSTOM_INVENTORY_CATEGORIES_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter(c => typeof c === 'string' && c.trim()) : [];
  } catch {
    return [];
  }
}

export default function ManageInventory({ readOnly = false }) {
  const { inventory, branches, projects, addInventoryItem, updateInventoryItem, deleteInventoryItem } = useApp();
  const { user, showToast } = useAuth();
  const isAdmin = normalizeRole(user?.role) === ROLES.ADMIN || isPrimaryAdminEmail(user?.email);

  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [customCategories, setCustomCategories] = useState(loadCustomCategories);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [form, setForm] = useState({
    name: '', category: 'Binding', unit: 'Bags', qty: '', minQty: '', price: '', supplier: '', location: '',
  });

  // Modal Site Location stays strictly synced to active sub-branches in Company Management;
  // Page filter uses the unified hierarchy (Company Sub-Branches + Active Projects).
  const activeBranchLocations = getActiveBranchNames(branches);
  const { allOptions: unifiedLocations } = getUnifiedLocationHierarchy(branches, projects);
  const safeLocationFilter = locationFilter === 'all' || unifiedLocations.includes(locationFilter)
    ? locationFilter
    : 'all';

  const categoryOptions = [...new Set([
    ...DEFAULT_CATEGORIES,
    ...customCategories,
    ...inventory.map(i => i.category).filter(Boolean),
  ])];
  const categories = ['all', ...new Set([...inventory.map(i => i.category).filter(Boolean), ...customCategories])];

  const filtered = inventory.filter(i =>
    (categoryFilter === 'all' || i.category === categoryFilter) &&
    matchesUnifiedLocation(i.location, safeLocationFilter, branches, projects) &&
    (i.name.toLowerCase().includes(search.toLowerCase()) ||
      (i.supplier || '').toLowerCase().includes(search.toLowerCase()) ||
      (i.location || '').toLowerCase().includes(search.toLowerCase()))
  );

  function handleAddCategory() {
    if (!isAdmin) return;
    const clean = sanitizeText(newCategoryName || '', 60);
    if (!clean) {
      showToast('Enter a category name.', 'error');
      return;
    }
    const existing = categoryOptions.find(c => c.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setForm(f => ({ ...f, category: existing }));
      setNewCategoryName('');
      setAddingCategory(false);
      showToast(`Selected existing category "${existing}".`, 'info');
      return;
    }
    const next = [...customCategories, clean];
    setCustomCategories(next);
    try {
      localStorage.setItem(CUSTOM_INVENTORY_CATEGORIES_KEY, JSON.stringify(next));
    } catch { /* ignore storage quota errors */ }
    setForm(f => ({ ...f, category: clean }));
    setNewCategoryName('');
    setAddingCategory(false);
    showToast(`Category "${clean}" added!`, 'success');
  }

  function handleRemoveCustomCategory(catName) {
    if (!isAdmin) return;
    const next = customCategories.filter(c => c !== catName);
    setCustomCategories(next);
    try {
      localStorage.setItem(CUSTOM_INVENTORY_CATEGORIES_KEY, JSON.stringify(next));
    } catch { /* ignore */ }
    if (form.category === catName) {
      setForm(f => ({ ...f, category: DEFAULT_CATEGORIES[0] }));
    }
    showToast(`Removed custom category "${catName}".`, 'info');
  }

  function openAdd() {
    setSelected(null);
    setAddingCategory(false);
    setNewCategoryName('');
    setForm({
      name: '', category: categoryOptions[0] || 'Binding', unit: 'Bags', qty: '', minQty: '', price: '', supplier: '',
      location: activeBranchLocations[0] || '',
    });
    setShowModal(true);
  }

  function openEdit(item) {
    setSelected(item);
    setAddingCategory(false);
    setNewCategoryName('');
    const validLocation = activeBranchLocations.includes(item.location) ? item.location : '';
    setForm({
      name: item.name || '',
      category: item.category || categoryOptions[0] || 'Binding',
      unit: item.unit || 'Bags',
      qty: String(item.qty ?? ''),
      minQty: String(item.minQty ?? ''),
      price: String(item.price ?? ''),
      supplier: item.supplier || '',
      location: validLocation,
    });
    setShowModal(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanName = sanitizeText(form.name || '');
    if (!isAlphabeticalName(cleanName)) {
      showToast(`Material Name: ${ALPHA_NAME_ERROR}`, 'error');
      return;
    }

    if (activeBranchLocations.length === 0) {
      showToast('No active sub-branches found in Company Management. Please add an active sub-branch first.', 'error');
      return;
    }
    const cleanLocation = String(form.location || '').trim();
    if (!activeBranchLocations.includes(cleanLocation)) {
      showToast('Please select an active sub-branch from Company Management.', 'error');
      return;
    }

    if (!isValidNonNegativeNumber(form.qty)) {
      showToast(`Quantity: ${NUMERIC_ONLY_ERROR}`, 'error');
      return;
    }
    if (!isValidNonNegativeNumber(form.minQty)) {
      showToast(`Minimum Quantity: ${NUMERIC_ONLY_ERROR}`, 'error');
      return;
    }
    if (!isValidNonNegativeNumber(form.price)) {
      showToast(`Price per Unit: ${NUMERIC_ONLY_ERROR}`, 'error');
      return;
    }

    const cleanSupplier = sanitizeText(form.supplier || '');
    if (!cleanSupplier) {
      showToast('Supplier Name is required.', 'error');
      return;
    }

    const data = {
      ...form,
      name: cleanName,
      supplier: cleanSupplier,
      qty: Number(form.qty),
      minQty: Number(form.minQty),
      price: Number(form.price),
      location: cleanLocation,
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
        <UnifiedLocationFilter
          value={safeLocationFilter}
          onChange={setLocationFilter}
          ariaLabel="Filter inventory by branch or active project"
          style={{ width: 220 }}
        />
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
                    <input
                      className="form-control"
                      value={form.name}
                      pattern={ALPHA_NAME_PATTERN}
                      title={ALPHA_NAME_ERROR}
                      onChange={e => setForm(f => ({ ...f, name: normalizeAlphaInput(e.target.value) }))}
                      placeholder="Alphabets only (e.g. OPC Cement)"
                      required
                    />
                    <ValidationHint message={getAlphaNameHint(form.name)} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Site Location *</label>
                    <select
                      className="form-control"
                      value={form.location}
                      onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
                      required
                    >
                      {activeBranchLocations.length === 0 ? (
                        <option value="">No active sub-branches in Company Management</option>
                      ) : (
                        <>
                          {!activeBranchLocations.includes(form.location) && (
                            <option value="">Select active sub-branch...</option>
                          )}
                          {activeBranchLocations.map(branch => (
                            <option key={branch} value={branch}>{branch}</option>
                          ))}
                        </>
                      )}
                    </select>
                  </div>
                </div>
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Category</label>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setAddingCategory(v => !v);
                            setNewCategoryName('');
                          }}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: 'var(--col-mortar)',
                            fontSize: '0.73rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            padding: 0,
                          }}
                        >
                          {addingCategory ? 'Cancel' : <><Plus size={12} /> Add Category</>}
                        </button>
                      )}
                    </div>
                    <select
                      className="form-control"
                      value={form.category}
                      onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                    >
                      {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {isAdmin && addingCategory && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <input
                          className="form-control"
                          value={newCategoryName}
                          onChange={e => setNewCategoryName(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              handleAddCategory();
                            }
                          }}
                          placeholder="New category name..."
                          maxLength={60}
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                          autoFocus
                        />
                        <button type="button" className="btn btn-sm btn-primary" onClick={handleAddCategory}>
                          Add
                        </button>
                      </div>
                    )}
                    {isAdmin && customCategories.length > 0 && (
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 6 }}>
                        {customCategories.map(cc => (
                          <span
                            key={cc}
                            className="badge badge-blue"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}
                          >
                            <span>{cc}</span>
                            <button
                              type="button"
                              onClick={() => handleRemoveCustomCategory(cc)}
                              aria-label={`Remove ${cc}`}
                              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                            >
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <input className="form-control" value={form.unit} onChange={e => setForm(f => ({ ...f, unit: e.target.value }))} placeholder="Bags / MT / Cu.M" />
                  </div>
                </div>
                <div className="form-row form-row-3">
                  <div className="form-group">
                    <label className="form-label">Quantity *</label>
                    <input
                      className="form-control"
                      type="text"
                      inputMode="decimal"
                      pattern={STRICT_NUMERIC_PATTERN}
                      title={NUMERIC_ONLY_ERROR}
                      value={form.qty}
                      onChange={e => setForm(f => ({ ...f, qty: normalizeDecimalInput(e.target.value) }))}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Minimum Quantity *</label>
                    <input
                      className="form-control"
                      type="text"
                      inputMode="decimal"
                      pattern={STRICT_NUMERIC_PATTERN}
                      title={NUMERIC_ONLY_ERROR}
                      value={form.minQty}
                      onChange={e => setForm(f => ({ ...f, minQty: normalizeDecimalInput(e.target.value) }))}
                      placeholder="0"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Price per Unit (₹) *</label>
                    <input
                      className="form-control"
                      type="text"
                      inputMode="decimal"
                      pattern={STRICT_NUMERIC_PATTERN}
                      title={NUMERIC_ONLY_ERROR}
                      value={form.price}
                      onChange={e => setForm(f => ({ ...f, price: normalizeDecimalInput(e.target.value) }))}
                      placeholder="0"
                      required
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier Name *</label>
                  <input
                    className="form-control"
                    value={form.supplier}
                    onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))}
                    placeholder="Enter supplier name"
                    required
                  />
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
