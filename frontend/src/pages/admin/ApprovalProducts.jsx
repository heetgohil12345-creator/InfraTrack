import { useState, useMemo, useRef, useEffect } from 'react';
import {
  CheckCircle2, Plus, Pencil, Trash2, X, Search, ChevronDown,
  Truck, Tag, Sparkles, ExternalLink, RotateCcw
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ROLES, normalizeRole, isPrimaryAdminEmail } from '../../utils/rbac';
import BrandMark from '../../components/common/BrandMark';
import { getActiveBranchNames } from '../../utils/locations';
import {
  sanitizeText,
  normalizeDecimalInput,
  isValidNonNegativeNumber,
  normalizeIndianPhoneInput,
  INDIAN_PHONE_PATTERN,
  PHONE_FORMAT_ERROR,
  STRICT_NUMERIC_PATTERN,
  NUMERIC_ONLY_ERROR,
} from '../../utils/sanitize';

const CUSTOM_PRODUCT_CATEGORIES_KEY = 'infratrack_custom_product_categories_v1';
const CUSTOM_PRODUCT_CATALOG_KEY = 'infratrack_custom_product_catalog_v1';
const BASELINE_CATEGORIES = ['Cement', 'Steel', 'Aggregate', 'Binding', 'Metal', 'Formwork', 'Finishing', 'Paint', 'Plumbing', 'Electrical', 'Safety', 'Machinery Parts', 'Other'];

function loadStoredJson(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : fallback;
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function saveStoredJson(key, list) {
  try {
    localStorage.setItem(key, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

function SearchableDropdown({
  label,
  value,
  onChange,
  onSelectOption,
  options,
  placeholder,
  required = false,
  headerAction = null,
  emptyCreateLabel = null,
  onEmptyCreate = null,
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    function handleOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const query = String(value || '').trim().toLowerCase();
  const filtered = useMemo(() => {
    if (!query) return options.slice(0, 12);
    return options
      .filter(opt =>
        opt.label.toLowerCase().includes(query) ||
        (opt.meta && opt.meta.toLowerCase().includes(query))
      )
      .slice(0, 12);
  }, [options, query]);

  return (
    <div className="form-group" ref={wrapRef} style={{ position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5, gap: 8 }}>
        <label className="form-label" style={{ marginBottom: 0 }}>
          {label}{required && ' *'}
        </label>
        {headerAction}
      </div>

      <div style={{ position: 'relative' }}>
        <input
          className="form-control"
          aria-label={ariaLabel || label}
          value={value}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={e => {
            onChange(e.target.value);
            setOpen(true);
          }}
          style={{ paddingRight: 34 }}
        />
        <button
          type="button"
          aria-label={`Toggle ${label} suggestions`}
          onClick={() => setOpen(v => !v)}
          style={{
            position: 'absolute',
            right: 8,
            top: '50%',
            transform: 'translateY(-50%)',
            background: 'none',
            border: 'none',
            color: 'var(--text-on-dark-muted)',
            cursor: 'pointer',
            display: 'inline-flex',
            padding: 4,
          }}
        >
          <ChevronDown size={15} />
        </button>
      </div>

      {open && (
        <div
          role="listbox"
          className="combo-listbox"
        >
          {filtered.map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="option"
              aria-selected={opt.value === value}
              className={`combo-option${opt.value === value ? ' is-selected' : ''}`}
              onClick={() => {
                onSelectOption(opt);
                setOpen(false);
              }}
            >
              <span style={{ fontWeight: 600 }}>{opt.label}</span>
              {opt.meta && (
                <span className="combo-option-meta">
                  {opt.meta}
                </span>
              )}
            </button>
          ))}

          {filtered.length === 0 && (
            <div style={{ padding: '10px 12px', fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>
              No matching records found.
            </div>
          )}

          {emptyCreateLabel && onEmptyCreate && (
            <button
              type="button"
              className="combo-option-create"
              onClick={() => {
                setOpen(false);
                onEmptyCreate(value);
              }}
            >
              <Plus size={13} /> {emptyCreateLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default function ApprovalProducts({ onNav = null }) {
  const {
    productApprovals, addProductApproval, updateProductApproval, deleteProductApproval,
    inventory, vendors, addVendor, equipment, addEquipment, branches,
  } = useApp();
  const { user, showToast } = useAuth();
  const isAdmin = normalizeRole(user?.role) === ROLES.ADMIN || isPrimaryAdminEmail(user?.email);

  const activeBranchLocations = getActiveBranchNames(branches);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [customCategories, setCustomCategories] = useState(() =>
    loadStoredJson(CUSTOM_PRODUCT_CATEGORIES_KEY, []).filter(c => typeof c === 'string' && c.trim())
  );
  const [customCatalog, setCustomCatalog] = useState(() =>
    loadStoredJson(CUSTOM_PRODUCT_CATALOG_KEY, []).filter(p => p && typeof p.name === 'string' && p.name.trim())
  );

  // Main form state
  const [form, setForm] = useState({
    product: '',
    vendor: '',
    category: 'Cement',
    qty: '',
    price: '',
    equipment: '',
    status: 'Pending',
  });
  const [priceHint, setPriceHint] = useState('');

  // Inline creation sub-panels
  const [addingProduct, setAddingProduct] = useState(false);
  const [newProductForm, setNewProductForm] = useState({ name: '', category: 'Cement', price: '', vendor: '' });

  const [addingVendor, setAddingVendor] = useState(false);
  const [newVendorForm, setNewVendorForm] = useState({
    name: '', category: 'Material Suppliers', contactPerson: '', phone: '', email: '', gst: '', site: '',
  });

  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');

  // Fallback Quick Equipment Manager modal when onNav isn't passed (or user wants inline quick add)
  const [showQuickEquipmentModal, setShowQuickEquipmentModal] = useState(false);
  const [quickEqForm, setQuickEqForm] = useState({ name: '', type: 'Crane', physicalLocation: '' });

  // Dynamic Categories merged from DB approvals, inventory, custom additions & baseline
  const categoryOptions = useMemo(() => {
    const set = new Set(BASELINE_CATEGORIES);
    customCategories.forEach(c => c && set.add(c.trim()));
    productApprovals.forEach(p => p?.category && set.add(p.category.trim()));
    inventory.forEach(i => i?.category && set.add(i.category.trim()));
    customCatalog.forEach(p => p?.category && set.add(p.category.trim()));
    return [...set].filter(Boolean);
  }, [customCategories, productApprovals, inventory, customCatalog]);

  // Unified Product Catalog + Historical Unit Pricing Map
  const productCatalog = useMemo(() => {
    const map = new Map();
    const register = (name, category, price, vendor, source) => {
      const cleanName = String(name || '').trim();
      if (!cleanName) return;
      const key = cleanName.toLowerCase();
      const prev = map.get(key) || { name: cleanName, category: '', price: null, vendor: '', source: '' };
      map.set(key, {
        name: cleanName,
        category: category || prev.category,
        price: (price !== undefined && price !== null && price !== '' && Number(price) >= 0) ? Number(price) : prev.price,
        vendor: vendor || prev.vendor,
        source: source || prev.source,
      });
    };

    // Baseline inventory items -> historical product entries
    inventory.forEach(i => register(i.name, i.category, i.price, i.supplier, 'Inventory'));
    // Existing / historical approval entries (override with latest quote if newer)
    [...productApprovals].reverse().forEach(a => register(a.product, a.category, a.price, a.vendor, 'Approval History'));
    // Admin-added catalog entries
    customCatalog.forEach(c => register(c.name, c.category, c.price, c.vendor, 'Catalog'));

    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [inventory, productApprovals, customCatalog]);

  const productOptions = useMemo(() => (
    productCatalog.map(p => ({
      value: p.name,
      label: p.name,
      meta: [
        p.price !== null ? `₹${Number(p.price).toLocaleString('en-IN')}` : null,
        p.category || null,
      ].filter(Boolean).join(' • '),
      record: p,
    }))
  ), [productCatalog]);

  // Unified Vendors list from Company Management DB + approvals + inventory
  const vendorOptions = useMemo(() => {
    const map = new Map();
    const register = (name, meta) => {
      const clean = String(name || '').trim();
      if (!clean || clean === '-') return;
      const key = clean.toLowerCase();
      if (!map.has(key)) {
        map.set(key, { value: clean, label: clean, meta });
      }
    };
    vendors.forEach(v => register(v.name, [v.category, v.site].filter(Boolean).join(' • ')));
    productApprovals.forEach(a => register(a.vendor, 'Historical Vendor'));
    inventory.forEach(i => register(i.supplier, 'Inventory Supplier'));
    return [...map.values()].sort((a, b) => a.label.localeCompare(b.label));
  }, [vendors, productApprovals, inventory]);

  function resetSubPanels() {
    setAddingProduct(false);
    setAddingVendor(false);
    setAddingCategory(false);
    setNewCategoryName('');
    setPriceHint('');
  }

  function openAdd() {
    setEditingItem(null);
    resetSubPanels();
    setForm({
      product: '',
      vendor: '',
      category: categoryOptions[0] || 'Cement',
      qty: '',
      price: '',
      equipment: '',
      status: 'Pending',
    });
    setShowModal(true);
  }

  function openEdit(item) {
    setEditingItem(item);
    resetSubPanels();
    setForm({
      product: item.product || '',
      vendor: item.vendor || '',
      category: item.category || categoryOptions[0] || 'Cement',
      qty: String(item.qty ?? ''),
      price: String(item.price ?? ''),
      equipment: item.equipment || '',
      status: item.status || 'Pending',
    });
    setShowModal(true);
  }

  function handleSelectProductOption(opt) {
    const rec = opt.record || {};
    const hasPrice = rec.price !== null && rec.price !== undefined;
    setForm(f => ({
      ...f,
      product: opt.value,
      ...(rec.category ? { category: rec.category } : {}),
      ...(hasPrice ? { price: String(rec.price) } : {}),
      ...(!f.vendor && rec.vendor ? { vendor: rec.vendor } : {}),
    }));
    if (hasPrice) {
      setPriceHint(`Auto-filled ₹${Number(rec.price).toLocaleString('en-IN')} from ${rec.source || 'historical data'} (editable)`);
    } else {
      setPriceHint('');
    }
  }

  function handleSaveInlineProduct() {
    const cleanName = sanitizeText(newProductForm.name || '', 120);
    if (!cleanName) {
      showToast('Enter a Product Name first.', 'error');
      return;
    }
    const rawPrice = newProductForm.price;
    if (rawPrice !== '' && !isValidNonNegativeNumber(rawPrice)) {
      showToast(`Default Unit Price: ${NUMERIC_ONLY_ERROR}`, 'error');
      return;
    }
    const parsedPrice = rawPrice !== '' ? Number(rawPrice) : null;
    const cat = newProductForm.category || form.category || categoryOptions[0] || 'Other';
    const vendorName = sanitizeText(newProductForm.vendor || '', 120);

    const entry = { name: cleanName, category: cat, price: parsedPrice, vendor: vendorName };
    const next = [
      ...customCatalog.filter(p => p.name.toLowerCase() !== cleanName.toLowerCase()),
      entry,
    ];
    setCustomCatalog(next);
    saveStoredJson(CUSTOM_PRODUCT_CATALOG_KEY, next);

    setForm(f => ({
      ...f,
      product: cleanName,
      category: cat,
      ...(parsedPrice !== null ? { price: String(parsedPrice) } : {}),
      ...(vendorName ? { vendor: vendorName } : {}),
    }));
    if (parsedPrice !== null) {
      setPriceHint(`Auto-filled ₹${parsedPrice.toLocaleString('en-IN')} from new catalog entry (editable)`);
    }
    setAddingProduct(false);
    setNewProductForm({ name: '', category: cat, price: '', vendor: '' });
    showToast(`Added product "${cleanName}"!`, 'success');
  }

  async function handleSaveInlineVendor() {
    const name = sanitizeText(newVendorForm.name || '', 120);
    const contactPerson = sanitizeText(newVendorForm.contactPerson || name, 100);
    const phone = normalizeIndianPhoneInput(newVendorForm.phone || '');
    const email = sanitizeText(newVendorForm.email || '', 100).toLowerCase();
    const gst = sanitizeText(newVendorForm.gst || '', 40).toUpperCase();
    const site = newVendorForm.site || activeBranchLocations[0] || '';

    if (!name) {
      showToast('Vendor Name is required.', 'error');
      return;
    }
    if (!phone || !/^[6-9]\d{9}$/.test(phone)) {
      showToast(PHONE_FORMAT_ERROR, 'error');
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showToast('Valid Vendor Email is required.', 'error');
      return;
    }
    if (!gst) {
      showToast('Vendor GST Number is required.', 'error');
      return;
    }

    const res = await addVendor({
      name,
      category: newVendorForm.category || 'Material Suppliers',
      contactPerson,
      phone,
      email,
      gst,
      site: site || 'Ahmedabad',
      status: 'Active',
    });
    if (res?.ok !== false) {
      setForm(f => ({ ...f, vendor: name }));
      setAddingVendor(false);
      setNewVendorForm({
        name: '', category: 'Material Suppliers', contactPerson: '', phone: '', email: '', gst: '', site: activeBranchLocations[0] || '',
      });
      showToast(`Vendor "${name}" registered and selected!`, 'success');
    }
  }

  function handleAddCategory() {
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
    saveStoredJson(CUSTOM_PRODUCT_CATEGORIES_KEY, next);
    setForm(f => ({ ...f, category: clean }));
    setNewCategoryName('');
    setAddingCategory(false);
    showToast(`Category "${clean}" added!`, 'success');
  }

  function handleRemoveCustomCategory(catName) {
    const next = customCategories.filter(c => c !== catName);
    setCustomCategories(next);
    saveStoredJson(CUSTOM_PRODUCT_CATEGORIES_KEY, next);
    if (form.category === catName) {
      setForm(f => ({ ...f, category: BASELINE_CATEGORIES[0] }));
    }
    showToast(`Removed custom category "${catName}".`, 'info');
  }

  async function handleQuickEquipmentAdd(e) {
    e.preventDefault();
    const name = sanitizeText(quickEqForm.name || '', 120);
    const physicalLocation = sanitizeText(quickEqForm.physicalLocation || activeBranchLocations[0] || '', 150);
    if (!name || !physicalLocation) {
      showToast('Equipment name and location are required.', 'error');
      return;
    }
    const res = await addEquipment({
      name,
      type: quickEqForm.type || 'Crane',
      physicalLocation,
      status: 'Operational',
      project: '-',
      operator: '-',
      lastService: new Date().toISOString().split('T')[0],
      imageUrls: [],
    });
    if (res?.ok !== false) {
      setForm(f => ({ ...f, equipment: name }));
      setQuickEqForm({ name: '', type: 'Crane', physicalLocation: activeBranchLocations[0] || '' });
      setShowQuickEquipmentModal(false);
      showToast(`Equipment "${name}" added and linked!`, 'success');
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const cleanProduct = sanitizeText(form.product || '', 120);
    const cleanVendor = sanitizeText(form.vendor || '', 120);
    const cleanCategory = sanitizeText(form.category || '', 60);

    if (!cleanProduct) {
      showToast('Product Name is required.', 'error');
      return;
    }
    if (!cleanVendor) {
      showToast('Vendor Name is required.', 'error');
      return;
    }
    if (!cleanCategory) {
      showToast('Category is required.', 'error');
      return;
    }
    if (!isValidNonNegativeNumber(form.qty) || Number(form.qty) <= 0) {
      showToast('Quantity must be greater than 0.', 'error');
      return;
    }
    if (!isValidNonNegativeNumber(form.price)) {
      showToast(`Unit Price: ${NUMERIC_ONLY_ERROR}`, 'error');
      return;
    }

    const payload = {
      product: cleanProduct,
      vendor: cleanVendor,
      category: cleanCategory,
      qty: Number(form.qty),
      price: Number(form.price),
      equipment: form.equipment || '',
      status: form.status || 'Pending',
    };

    if (editingItem) {
      await updateProductApproval(editingItem.id, payload);
      showToast(`Updated "${cleanProduct}" request!`, 'success');
    } else {
      await addProductApproval(payload);
      showToast(`Submitted "${cleanProduct}" for approval!`, 'success');
    }
    setShowModal(false);
    setEditingItem(null);
  }

  const q = search.trim().toLowerCase();
  const filtered = productApprovals.filter(item =>
    (statusFilter === 'all' || item.status === statusFilter) &&
    (!q ||
      (item.product || '').toLowerCase().includes(q) ||
      (item.vendor || '').toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q) ||
      (item.equipment || '').toLowerCase().includes(q))
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Approval of Products" icon={CheckCircle2} variant="blue" size={32} />
            <span>Approval of Products</span>
          </div>
          <div className="page-subtitle">
            Smart product &amp; vendor lookup, historical pricing prepopulation, machinery linking, and approval workflow
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => (onNav ? onNav('equipment') : setShowQuickEquipmentModal(true))}
          >
            <Truck size={15} /> Manage Equipment
          </button>
          <button type="button" className="btn btn-primary" onClick={openAdd}>
            <Plus size={15} /> Add Product Request
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 18 }}>
        {[
          { label: 'Total Requests', val: productApprovals.length, color: 'blue', filter: 'all' },
          { label: 'Pending Review', val: productApprovals.filter(p => p.status === 'Pending').length, color: 'yellow', filter: 'Pending' },
          { label: 'Approved', val: productApprovals.filter(p => p.status === 'Approved').length, color: 'green', filter: 'Approved' },
          { label: 'Rejected', val: productApprovals.filter(p => p.status === 'Rejected').length, color: 'red', filter: 'Rejected' },
        ].map(s => (
          <button
            key={s.label}
            type="button"
            className={`stat-card ${s.color}`}
            onClick={() => setStatusFilter(s.filter)}
            style={{ textAlign: 'left', cursor: 'pointer', width: '100%' }}
          >
            <div className="stat-label">{s.label}</div>
            <div className="stat-value" style={{ fontSize: '1.45rem' }}>{s.val}</div>
          </button>
        ))}
      </div>

      {/* Search & Status Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 220 }}>
          <Search size={15} color="var(--text-on-dark-muted)" />
          <input
            placeholder="Search products, vendors, categories, or linked equipment..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['all', 'Pending', 'Approved', 'Rejected'].map(st => (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'all' ? 'All' : st}
            </button>
          ))}
        </div>
      </div>

      {/* Approvals Table */}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Vendor</th>
              <th>Category</th>
              <th>Equipment</th>
              <th>Qty</th>
              <th>Unit Price</th>
              <th>Total Quote</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((item) => (
              <tr key={item.id}>
                <td><strong>{item.product}</strong></td>
                <td>{item.vendor}</td>
                <td><span className="badge badge-blue">{item.category}</span></td>
                <td>
                  {item.equipment ? (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.8rem' }}>
                      <Truck size={13} color="var(--col-mortar)" /> {item.equipment}
                    </span>
                  ) : (
                    <span style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.78rem' }}>General Material</span>
                  )}
                </td>
                <td className="text-mono">{Number(item.qty || 0).toLocaleString('en-IN')}</td>
                <td className="text-mono">₹{Number(item.price || 0).toLocaleString('en-IN')}</td>
                <td className="text-mono" style={{ fontWeight: 700 }}>
                  ₹{(Number(item.qty || 0) * Number(item.price || 0)).toLocaleString('en-IN')}
                </td>
                <td>
                  <span className={`badge ${item.status === 'Approved' ? 'badge-green' : item.status === 'Pending' ? 'badge-yellow' : 'badge-red'}`}>
                    {item.status}
                  </span>
                </td>
                <td>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(item)}>
                      <Pencil size={13} /> Edit
                    </button>
                    {item.status !== 'Approved' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-success"
                        onClick={() => {
                          updateProductApproval(item.id, { status: 'Approved' });
                          showToast(`Approved "${item.product}"`, 'success');
                        }}
                      >
                        Approve
                      </button>
                    )}
                    {item.status === 'Pending' && (
                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => {
                          updateProductApproval(item.id, { status: 'Rejected' });
                          showToast(`Rejected "${item.product}"`, 'warning');
                        }}
                      >
                        Reject
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => {
                        deleteProductApproval(item.id);
                        showToast(`Deleted "${item.product}"`, 'warning');
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={9}>
                  <div className="empty-state">
                    <div className="empty-state-text">No product requests matching filter</div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Product Request Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editingItem ? 'Edit Product Approval' : 'Add Product Request'}</div>
              <button type="button" className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row form-row-2">
                  {/* Searchable Product Name + Inline Add Product */}
                  <div>
                    <SearchableDropdown
                      label="Product Name"
                      value={form.product}
                      required
                      placeholder="Search existing products or type..."
                      options={productOptions}
                      onChange={(val) => {
                        setForm(f => ({ ...f, product: val }));
                        const exact = productCatalog.find(p => p.name.toLowerCase() === val.trim().toLowerCase());
                        if (exact && exact.price !== null) {
                          setForm(f => ({
                            ...f,
                            product: val,
                            price: String(exact.price),
                            ...(exact.category ? { category: exact.category } : {}),
                          }));
                          setPriceHint(`Auto-filled ₹${Number(exact.price).toLocaleString('en-IN')} from ${exact.source || 'historical data'} (editable)`);
                        } else {
                          setPriceHint('');
                        }
                      }}
                      onSelectOption={handleSelectProductOption}
                      emptyCreateLabel={form.product.trim() ? `Add Product "${form.product.trim()}"` : 'Create New Product'}
                      onEmptyCreate={(typed) => {
                        setNewProductForm({
                          name: typed.trim(),
                          category: form.category || categoryOptions[0] || 'Cement',
                          price: form.price || '',
                          vendor: form.vendor || '',
                        });
                        setAddingProduct(true);
                      }}
                      headerAction={(
                        <button
                          type="button"
                          onClick={() => {
                            setAddingProduct(v => !v);
                            setNewProductForm({
                              name: form.product.trim(),
                              category: form.category || categoryOptions[0] || 'Cement',
                              price: form.price || '',
                              vendor: form.vendor || '',
                            });
                          }}
                          style={{
                            background: 'none', border: 'none', color: 'var(--col-mortar)',
                            fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0,
                          }}
                        >
                          {addingProduct ? 'Close' : <><Plus size={12} /> Add Product</>}
                        </button>
                      )}
                    />
                  </div>

                  {/* Searchable Vendor + Inline Add Vendor */}
                  <div>
                    <SearchableDropdown
                      label="Vendor"
                      value={form.vendor}
                      required
                      placeholder="Search registered vendors or type..."
                      options={vendorOptions}
                      onChange={(val) => setForm(f => ({ ...f, vendor: val }))}
                      onSelectOption={(opt) => setForm(f => ({ ...f, vendor: opt.value }))}
                      emptyCreateLabel={form.vendor.trim() ? `Add Vendor "${form.vendor.trim()}"` : 'Register New Vendor'}
                      onEmptyCreate={(typed) => {
                        setNewVendorForm(v => ({
                          ...v,
                          name: typed.trim(),
                          site: v.site || activeBranchLocations[0] || '',
                        }));
                        setAddingVendor(true);
                      }}
                      headerAction={(
                        <button
                          type="button"
                          onClick={() => {
                            setAddingVendor(v => !v);
                            setNewVendorForm(nv => ({
                              ...nv,
                              name: form.vendor.trim() || nv.name,
                              site: nv.site || activeBranchLocations[0] || '',
                            }));
                          }}
                          style={{
                            background: 'none', border: 'none', color: 'var(--col-mortar)',
                            fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0,
                          }}
                        >
                          {addingVendor ? 'Close' : <><Plus size={12} /> Add Vendor</>}
                        </button>
                      )}
                    />
                  </div>
                </div>

                {/* Inline Add Product Drawer */}
                {addingProduct && (
                  <div
                    style={{
                      marginBottom: 14, padding: '12px 14px', borderRadius: 10,
                      background: 'rgba(253, 164, 129, 0.08)', border: '1px solid rgba(253, 164, 129, 0.3)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <strong style={{ fontSize: '0.82rem', color: 'var(--col-mortar)' }}>Quick Add Product to Catalog</strong>
                      <button type="button" className="btn-icon" onClick={() => setAddingProduct(false)} aria-label="Close Add Product">
                        <X size={13} />
                      </button>
                    </div>
                    <div className="form-row form-row-3">
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Product Name *</label>
                        <input
                          className="form-control"
                          value={newProductForm.name}
                          onChange={e => setNewProductForm(p => ({ ...p, name: e.target.value }))}
                          placeholder="e.g. TMT Steel 12mm"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Category</label>
                        <select
                          className="form-control"
                          value={newProductForm.category}
                          onChange={e => setNewProductForm(p => ({ ...p, category: e.target.value }))}
                        >
                          {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Default Price (₹)</label>
                        <input
                          className="form-control"
                          type="text"
                          inputMode="decimal"
                          value={newProductForm.price}
                          onChange={e => setNewProductForm(p => ({ ...p, price: normalizeDecimalInput(e.target.value) }))}
                          placeholder="e.g. 420"
                        />
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => setAddingProduct(false)}>Cancel</button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={handleSaveInlineProduct}>Save Product</button>
                    </div>
                  </div>
                )}

                {/* Inline Add Vendor Drawer */}
                {addingVendor && (
                  <div
                    style={{
                      marginBottom: 14, padding: '12px 14px', borderRadius: 10,
                      background: 'rgba(55, 65, 92, 0.25)', border: '1px solid rgba(148, 163, 184, 0.28)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                      <strong style={{ fontSize: '0.82rem', color: 'var(--col-mortar)' }}>Quick Register Vendor in Database</strong>
                      <button type="button" className="btn-icon" onClick={() => setAddingVendor(false)} aria-label="Close Add Vendor">
                        <X size={13} />
                      </button>
                    </div>
                    <div className="form-row form-row-3">
                      <div className="form-group" style={{ marginBottom: 8 }}>
                        <label className="form-label">Vendor Name *</label>
                        <input
                          className="form-control"
                          value={newVendorForm.name}
                          onChange={e => setNewVendorForm(v => ({ ...v, name: e.target.value }))}
                          placeholder="Company / Supplier"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 8 }}>
                        <label className="form-label">Contact Person</label>
                        <input
                          className="form-control"
                          value={newVendorForm.contactPerson}
                          onChange={e => setNewVendorForm(v => ({ ...v, contactPerson: e.target.value }))}
                          placeholder="Primary contact"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 8 }}>
                        <label className="form-label">Phone * (6–9, 10 digits)</label>
                        <input
                          className="form-control"
                          type="tel"
                          inputMode="numeric"
                          maxLength={10}
                          pattern={INDIAN_PHONE_PATTERN}
                          title={PHONE_FORMAT_ERROR}
                          value={newVendorForm.phone}
                          onChange={e => setNewVendorForm(v => ({ ...v, phone: normalizeIndianPhoneInput(e.target.value) }))}
                          placeholder="9876543210"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Email *</label>
                        <input
                          className="form-control"
                          type="email"
                          value={newVendorForm.email}
                          onChange={e => setNewVendorForm(v => ({ ...v, email: e.target.value }))}
                          placeholder="orders@vendor.com"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">GST Number *</label>
                        <input
                          className="form-control"
                          value={newVendorForm.gst}
                          onChange={e => setNewVendorForm(v => ({ ...v, gst: e.target.value.toUpperCase() }))}
                          placeholder="24AAACU1234A1Z5"
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Site Location</label>
                        <select
                          className="form-control"
                          value={newVendorForm.site}
                          onChange={e => setNewVendorForm(v => ({ ...v, site: e.target.value }))}
                        >
                          {activeBranchLocations.map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                      </div>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 10 }}>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => setAddingVendor(false)}>Cancel</button>
                      <button type="button" className="btn btn-sm btn-primary" onClick={handleSaveInlineVendor}>Save &amp; Select Vendor</button>
                    </div>
                  </div>
                )}

                <div className="form-row form-row-2">
                  {/* Dynamic Category + Inline Add Category */}
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Category *</label>
                      <button
                        type="button"
                        onClick={() => {
                          setAddingCategory(v => !v);
                          setNewCategoryName('');
                        }}
                        style={{
                          background: 'none', border: 'none', color: 'var(--col-mortar)',
                          fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0,
                        }}
                      >
                        {addingCategory ? 'Cancel' : <><Plus size={12} /> Add Category</>}
                      </button>
                    </div>
                    <select
                      className="form-control"
                      value={form.category}
                      onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                      required
                    >
                      {categoryOptions.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                    {addingCategory && (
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
                          placeholder="Enter new category..."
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
                          <span key={cc} className="badge badge-blue" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.68rem' }}>
                            <Tag size={10} />
                            <span>{cc}</span>
                            <button
                              type="button"
                              aria-label={`Remove category ${cc}`}
                              onClick={() => handleRemoveCustomCategory(cc)}
                              style={{ background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0, display: 'inline-flex' }}
                            >
                              <X size={11} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Equipment Integration + Manage Equipment Button */}
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5, gap: 6 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Equipment (Optional Link)</label>
                      <button
                        type="button"
                        onClick={() => setShowQuickEquipmentModal(true)}
                        style={{
                          background: 'none', border: 'none', color: 'var(--col-mortar)',
                          fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
                          display: 'inline-flex', alignItems: 'center', gap: 4, padding: 0,
                        }}
                      >
                        <Truck size={12} /> Manage Equipment
                      </button>
                    </div>
                    <select
                      className="form-control"
                      aria-label="Linked Equipment"
                      value={form.equipment}
                      onChange={e => setForm(f => ({ ...f, equipment: e.target.value }))}
                    >
                      <option value="">None / General Site Material</option>
                      {[...new Set([form.equipment, ...equipment.map(eq => eq.name)].filter(Boolean))].map(eqName => {
                        const eqObj = equipment.find(item => item.name === eqName);
                        return (
                          <option key={eqName} value={eqName}>
                            {eqObj ? `${eqObj.name} (${eqObj.type} — ${eqObj.physicalLocation})` : eqName}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {/* Quantity & Automated/Editable Unit Price */}
                <div className="form-row form-row-2">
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
                      placeholder="e.g. 500"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Unit Price (₹) *</label>
                      {priceHint && (
                        <button
                          type="button"
                          onClick={() => {
                            const match = productCatalog.find(p => p.name.toLowerCase() === form.product.trim().toLowerCase());
                            if (match && match.price !== null) {
                              setForm(f => ({ ...f, price: String(match.price) }));
                              setPriceHint(`Restored ₹${Number(match.price).toLocaleString('en-IN')} from historical data (editable)`);
                            }
                          }}
                          style={{
                            background: 'none', border: 'none', color: 'var(--text-on-dark-muted)',
                            fontSize: '0.7rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0,
                          }}
                        >
                          <RotateCcw size={10} /> Reset to Historical
                        </button>
                      )}
                    </div>
                    <input
                      className="form-control"
                      type="text"
                      inputMode="decimal"
                      pattern={STRICT_NUMERIC_PATTERN}
                      title={NUMERIC_ONLY_ERROR}
                      value={form.price}
                      onChange={e => {
                        setForm(f => ({ ...f, price: normalizeDecimalInput(e.target.value) }));
                        if (priceHint) setPriceHint('Custom quote price active');
                      }}
                      placeholder="Prepopulated or enter custom quote"
                      required
                    />
                    {priceHint && (
                      <div style={{ fontSize: '0.72rem', color: 'var(--col-mortar)', marginTop: 4, display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Sparkles size={11} /> {priceHint}
                      </div>
                    )}
                  </div>
                </div>

                {form.qty && form.price && isValidNonNegativeNumber(form.qty) && isValidNonNegativeNumber(form.price) && (
                  <div
                    style={{
                      padding: '8px 12px', borderRadius: 8, marginTop: 4,
                      background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(148,163,184,0.18)',
                      display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.82rem',
                    }}
                  >
                    <span style={{ color: 'var(--text-on-dark-muted)' }}>Estimated Total Approval Value</span>
                    <strong className="text-mono" style={{ fontSize: '0.96rem', color: 'var(--col-mortar)' }}>
                      ₹{(Number(form.qty) * Number(form.price)).toLocaleString('en-IN')}
                    </strong>
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingItem ? 'Save Changes' : 'Submit Request'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Manage Equipment Modal (Preserves form state, or navigate to full Equipment module) */}
      {showQuickEquipmentModal && (
        <div className="modal-overlay" style={{ zIndex: 2100 }} onClick={() => setShowQuickEquipmentModal(false)}>
          <div className="modal-box" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Truck size={17} color="var(--col-mortar)" />
                <span>Manage Equipment</span>
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {onNav && (
                  <button
                    type="button"
                    className="btn btn-sm btn-secondary"
                    onClick={() => {
                      setShowQuickEquipmentModal(false);
                      setShowModal(false);
                      onNav('equipment');
                    }}
                  >
                    <ExternalLink size={12} /> Full Equipment Page
                  </button>
                )}
                <button type="button" className="btn-icon" onClick={() => setShowQuickEquipmentModal(false)} aria-label="Close">
                  <X size={16} />
                </button>
              </div>
            </div>
            <div className="modal-body">
              <form onSubmit={handleQuickEquipmentAdd} style={{ marginBottom: 16 }}>
                <div className="form-row form-row-3">
                  <div className="form-group">
                    <label className="form-label">Equipment Name *</label>
                    <input
                      className="form-control"
                      value={quickEqForm.name}
                      onChange={e => setQuickEqForm(q => ({ ...q, name: e.target.value }))}
                      placeholder="e.g. Transit Mixer TM-4"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Type</label>
                    <input
                      className="form-control"
                      value={quickEqForm.type}
                      onChange={e => setQuickEqForm(q => ({ ...q, type: e.target.value }))}
                      placeholder="Crane / Mixer"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Site Location *</label>
                    <select
                      className="form-control"
                      value={quickEqForm.physicalLocation || activeBranchLocations[0] || ''}
                      onChange={e => setQuickEqForm(q => ({ ...q, physicalLocation: e.target.value }))}
                      required
                    >
                      {activeBranchLocations.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  </div>
                </div>
                <button type="submit" className="btn btn-sm btn-primary">
                  <Plus size={13} /> Add &amp; Link Equipment
                </button>
              </form>

              <div className="table-wrap" style={{ maxHeight: 220, overflowY: 'auto' }}>
                <table className="data-table">
                  <thead>
                    <tr><th>Equipment</th><th>Type</th><th>Location</th><th>Select</th></tr>
                  </thead>
                  <tbody>
                    {equipment.map(eq => (
                      <tr key={eq.id}>
                        <td><strong>{eq.name}</strong></td>
                        <td>{eq.type}</td>
                        <td style={{ fontSize: '0.78rem' }}>{eq.physicalLocation}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-sm btn-secondary"
                            onClick={() => {
                              setForm(f => ({ ...f, equipment: eq.name }));
                              setShowQuickEquipmentModal(false);
                              showToast(`Linked "${eq.name}"`, 'success');
                            }}
                          >
                            Link
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
