// Admin CRUD modules connected bidirectionally to AppContext & Supabase
import { useState } from 'react';
import { Clock, Hotel, CreditCard, X, Pencil, Search, Check, Trash2, Plus } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useIsMobile } from '../../hooks/useIsMobile';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';
import UnifiedLocationFilter from '../../components/common/UnifiedLocationFilter';
import { getUnifiedLocationHierarchy, matchesUnifiedLocation } from '../../utils/locations';

function CloudModule({
  title,
  icon: Icon,
  description,
  fields,
  items,
  columns,
  onAdd,
  onUpdate,
  onDelete,
  renderExtraAction,
  locationFieldKey = null,
  embedded = false,
  addLabel = 'Add New',
}) {
  const { branches, projects } = useApp();
  const { showToast } = useAuth();
  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [locationFilter, setLocationFilter] = useState('all');

  const { allOptions: unifiedLocations } = getUnifiedLocationHierarchy(branches, projects);
  const safeLocationFilter = locationFilter === 'all' || unifiedLocations.includes(locationFilter)
    ? locationFilter
    : 'all';

  const buildInitialForm = () => Object.fromEntries(
    fields.map(f => {
      if (f.type === 'unifiedLocation') return [f.key, unifiedLocations[0] || ''];
      if (f.type === 'select') return [f.key, f.options?.[0] || ''];
      return [f.key, ''];
    })
  );
  const [form, setForm] = useState(buildInitialForm);

  const visibleItems = locationFieldKey
    ? items.filter(item => matchesUnifiedLocation(item[locationFieldKey], safeLocationFilter, branches, projects))
    : items;

  function openAdd() {
    setEditingItem(null);
    setForm(buildInitialForm());
    setShowModal(true);
  }

  function openEdit(item) {
    setEditingItem(item);
    setForm(Object.fromEntries(fields.map(f => {
      const fallback = f.type === 'unifiedLocation'
        ? (unifiedLocations[0] || '')
        : (f.type === 'select' ? (f.options?.[0] || '') : '');
      return [f.key, item[f.key] ?? fallback];
    })));
    setShowModal(true);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (editingItem && onUpdate) {
      await onUpdate(editingItem.id, form);
      showToast(`${title} record updated!`, 'success');
    } else {
      await onAdd(form);
      showToast(`${title} entry saved!`, 'success');
    }
    setShowModal(false);
    setEditingItem(null);
    setForm(buildInitialForm());
  }

  return (
    <div>
      {embedded ? (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
          <div style={{ fontSize: '0.84rem', color: 'var(--text-on-dark-muted)' }}>
            {description} ({visibleItems.length} {visibleItems.length === 1 ? 'facility' : 'facilities'})
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {locationFieldKey && (
              <UnifiedLocationFilter
                value={safeLocationFilter}
                onChange={setLocationFilter}
                ariaLabel={`Filter ${title} by branch or active project`}
                style={{ width: 225 }}
              />
            )}
            <button type="button" className="btn btn-primary" onClick={openAdd}><Plus size={15} /> {addLabel}</button>
          </div>
        </div>
      ) : (
        <div className="page-header">
          <div>
            <div className="page-title">
              <BrandMark name={title} icon={Icon} variant="blue" size={32} />
              <span>{title}</span>
            </div>
            <div className="page-subtitle">{description}</div>
          </div>
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            {locationFieldKey && (
              <UnifiedLocationFilter
                value={safeLocationFilter}
                onChange={setLocationFilter}
                ariaLabel={`Filter ${title} by branch or active project`}
                style={{ width: 225 }}
              />
            )}
            <button type="button" className="btn btn-primary" onClick={openAdd}><Plus size={15} /> {addLabel}</button>
          </div>
        </div>
      )}

      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>{columns.map(c => <th key={c.key}>{c.label}</th>)}<th>Actions</th></tr>
          </thead>
          <tbody>
            {visibleItems.map((item, i) => (
              <tr key={item.id || i}>
                {columns.map(c => (
                  <td key={c.key} style={c.mono ? { fontFamily: 'var(--font-mono)' } : undefined}>
                    {c.badge ? (
                      <span className={`badge ${item[c.key] === 'Paid' || item[c.key] === 'Approved' || item[c.key] === 'Operational' || item[c.key] === 'Active' ? 'badge-green' : item[c.key] === 'Pending' ? 'badge-yellow' : item[c.key] === 'Overdue' ? 'badge-red' : 'badge-grey'}`}>
                        {item[c.key]}
                      </span>
                    ) : (
                      c.format ? c.format(item[c.key]) : (item[c.key] ?? '-')
                    )}
                  </td>
                ))}
                <td>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {onUpdate && (
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(item)}>
                        <Pencil size={13} /> Edit
                      </button>
                    )}
                    {renderExtraAction?.(item)}
                    <button
                      type="button"
                      className="btn btn-sm btn-danger"
                      onClick={() => {
                        onDelete(item.id);
                        showToast('Entry deleted', 'warning');
                      }}
                    >
                      <Trash2 size={13} /> Delete
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {visibleItems.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1}>
                  <div className="empty-state">
                    <div className="empty-state-text">No records found</div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">{editingItem ? `Edit ${title}` : `Add ${title}`}</div>
              <button className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {fields.map(f => (
                  <div key={f.key} className="form-group">
                    <label className="form-label">{f.label}{f.required && ' *'}</label>
                    {f.type === 'unifiedLocation' ? (
                      <UnifiedLocationFilter
                        includeAllOption={false}
                        value={form[f.key]}
                        onChange={val => setForm(p => ({ ...p, [f.key]: val }))}
                        ariaLabel={f.label}
                        style={{ width: '100%' }}
                      />
                    ) : f.type === 'select' ? (
                      <select
                        className="form-control"
                        value={form[f.key]}
                        onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))}
                        required={f.required}
                      >
                        {f.options.length === 0 ? (
                          <option value="">No options available</option>
                        ) : (
                          <>
                            {!f.options.includes(form[f.key]) && (
                              <option value="">Select {f.label}...</option>
                            )}
                            {f.options.map(o => <option key={o} value={o}>{o}</option>)}
                          </>
                        )}
                      </select>
                    ) : f.type === 'textarea' ? (
                      <textarea className="form-control" value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} required={f.required} />
                    ) : f.type === 'date' ? (
                      <InfraDatePicker
                        value={form[f.key]}
                        onChange={(iso) => setForm(p => ({ ...p, [f.key]: iso }))}
                        ariaLabel={f.label}
                        required={f.required}
                      />
                    ) : (
                      <input className="form-control" type={f.type || 'text'} value={form[f.key]} onChange={e => setForm(p => ({ ...p, [f.key]: e.target.value }))} required={f.required} />
                    )}
                  </div>
                ))}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingItem ? 'Save Changes' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function ManageSlots() {
  const { slots, addSlot, deleteSlot } = useApp();
  return (
    <CloudModule
      title="Manage Slots"
      icon={Clock}
      description="Manage available appointment time slots"
      items={slots}
      onAdd={addSlot}
      onDelete={deleteSlot}
      fields={[
        { key: 'date', label: 'Date', type: 'date', required: true },
        { key: 'timeFrom', label: 'Time From', required: true },
        { key: 'timeTo', label: 'Time To', required: true },
        { key: 'capacity', label: 'Capacity', type: 'number', required: true },
        { key: 'type', label: 'Type', type: 'select', options: ['Site Visit', 'Consultation', 'Meeting'] },
      ]}
      columns={[
        { key: 'date', label: 'Date' },
        { key: 'timeFrom', label: 'From' },
        { key: 'timeTo', label: 'To' },
        { key: 'capacity', label: 'Capacity', mono: true },
        { key: 'type', label: 'Type' },
      ]}
    />
  );
}

export function ManageAmenities({ embedded = false }) {
  const { amenities, addAmenity, updateAmenity, deleteAmenity } = useApp();
  return (
    <CloudModule
      title="Manage Amenities"
      icon={Hotel}
      description="Site amenities and facilities management"
      items={amenities}
      locationFieldKey="location"
      embedded={embedded}
      addLabel="Add Amenity"
      onAdd={addAmenity}
      onUpdate={updateAmenity}
      onDelete={deleteAmenity}
      fields={[
        { key: 'name', label: 'Amenity Name', required: true },
        { key: 'location', label: 'Location / Project', type: 'unifiedLocation', required: true },
        { key: 'type', label: 'Type', type: 'select', options: ['Canteen', 'Restroom', 'Medical', 'Security', 'Parking', 'Storage'] },
        { key: 'capacity', label: 'Capacity', type: 'number', required: true },
        { key: 'status', label: 'Status', type: 'select', options: ['Operational', 'Under Maintenance', 'Planned'] },
      ]}
      columns={[
        { key: 'name', label: 'Amenity' },
        { key: 'location', label: 'Site' },
        { key: 'type', label: 'Type' },
        { key: 'capacity', label: 'Capacity', mono: true },
        { key: 'status', label: 'Status', badge: true },
      ]}
    />
  );
}

export { default as ManageInfrastructure } from './ManageInfrastructure';

export { default as ApprovalProducts } from './ApprovalProducts';

export function PaymentDetails() {
  const isMobile = useIsMobile();
  const { payments, branches, projects, addPayment, updatePayment, deletePayment } = useApp();
  const { showToast } = useAuth();

  const { allOptions: unifiedLocations } = getUnifiedLocationHierarchy(branches, projects);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [inlineEditId, setInlineEditId] = useState(null);
  const [inlineDraft, setInlineDraft] = useState({});
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState({
    invoice: '', party: '', location: '', amount: '', date: new Date().toISOString().split('T')[0], mode: 'NEFT', status: 'Pending',
  });

  const safeLocationFilter = locationFilter === 'all' || unifiedLocations.includes(locationFilter)
    ? locationFilter
    : 'all';

  const q = search.trim().toLowerCase();
  const filtered = payments.filter(p =>
    (statusFilter === 'all' || p.status === statusFilter) &&
    matchesUnifiedLocation(p.location, safeLocationFilter, branches, projects) &&
    (!q ||
      (p.invoice || '').toLowerCase().includes(q) ||
      (p.party || '').toLowerCase().includes(q) ||
      (p.location || '').toLowerCase().includes(q))
  );

  const totalAmount = filtered.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const paidAmount = filtered.filter(p => p.status === 'Paid').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const pendingAmount = filtered.filter(p => p.status === 'Pending').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
  const overdueAmount = filtered.filter(p => p.status === 'Overdue').reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

  function startInlineEdit(p) {
    const matchedOption = unifiedLocations.find(opt => matchesUnifiedLocation(p.location, opt, branches, projects))
      || unifiedLocations[0]
      || '';
    setInlineEditId(p.id);
    setInlineDraft({
      invoice: p.invoice || '',
      party: p.party || '',
      location: unifiedLocations.includes(p.location) ? p.location : matchedOption,
      amount: Number(p.amount) || 0,
      date: p.date || new Date().toISOString().split('T')[0],
      mode: p.mode || 'NEFT',
      status: p.status || 'Pending',
    });
  }

  async function saveInlineEdit(id) {
    if (!inlineDraft.invoice?.trim() || !inlineDraft.party?.trim()) {
      showToast('Invoice number and party name are required.', 'error');
      return;
    }
    if (!inlineDraft.location?.trim()) {
      showToast('Please select a branch or active project location.', 'error');
      return;
    }
    await updatePayment(id, {
      ...inlineDraft,
      invoice: inlineDraft.invoice.trim(),
      party: inlineDraft.party.trim(),
      amount: Math.max(0, Number(inlineDraft.amount) || 0),
    });
    showToast(`Reconciled payment ${inlineDraft.invoice.trim()}!`, 'success');
    setInlineEditId(null);
  }

  function openAddPaymentModal() {
    setForm({
      invoice: '',
      party: '',
      location: unifiedLocations[0] || '',
      amount: '',
      date: new Date().toISOString().split('T')[0],
      mode: 'NEFT',
      status: 'Pending',
    });
    setShowAddModal(true);
  }

  async function handleAdd(e) {
    e.preventDefault();
    if (!form.invoice.trim() || !form.party.trim()) {
      showToast('Invoice number and party name are required.', 'error');
      return;
    }
    if (!unifiedLocations.includes(String(form.location || '').trim())) {
      showToast('Please select a branch or active project location.', 'error');
      return;
    }
    await addPayment({
      ...form,
      invoice: form.invoice.trim(),
      party: form.party.trim(),
      amount: Math.max(0, Number(form.amount) || 0),
    });
    showToast(`Payment ${form.invoice.trim()} added!`, 'success');
    setShowAddModal(false);
    setForm({ invoice: '', party: '', location: unifiedLocations[0] || '', amount: '', date: new Date().toISOString().split('T')[0], mode: 'NEFT', status: 'Pending' });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Payment Details" icon={CreditCard} variant="blue" size={32} />
            <span>Payment Details</span>
          </div>
          <div className="page-subtitle">
            Financial reconciliation ledger — every payment record supports inline editing and status updates
          </div>
        </div>
        <button type="button" className="btn btn-primary" onClick={openAddPaymentModal}>
          <Plus size={15} /> Add Payment
        </button>
      </div>

      {/* Reconciliation KPI Cards */}
      <div className="card-grid card-grid-4" style={{ marginBottom: 18 }}>
        <div className="stat-card blue">
          <div className="stat-label">Total Ledger</div>
          <div className="stat-value" style={{ fontSize: '1.35rem' }}>₹{(totalAmount / 100000).toFixed(2)}L</div>
          <div className="stat-meta">{payments.length} transaction records</div>
        </div>
        <div className="stat-card green">
          <div className="stat-label">Paid &amp; Settled</div>
          <div className="stat-value" style={{ fontSize: '1.35rem' }}>₹{(paidAmount / 100000).toFixed(2)}L</div>
          <div className="stat-meta">{payments.filter(p => p.status === 'Paid').length} paid invoices</div>
        </div>
        <div className="stat-card yellow">
          <div className="stat-label">Pending Clearance</div>
          <div className="stat-value" style={{ fontSize: '1.35rem' }}>₹{(pendingAmount / 100000).toFixed(2)}L</div>
          <div className="stat-meta">{payments.filter(p => p.status === 'Pending').length} pending</div>
        </div>
        <div className="stat-card red">
          <div className="stat-label">Overdue Balance</div>
          <div className="stat-value" style={{ fontSize: '1.35rem' }}>₹{(overdueAmount / 100000).toFixed(2)}L</div>
          <div className="stat-meta">{payments.filter(p => p.status === 'Overdue').length} overdue</div>
        </div>
      </div>

      {/* Search, Location & Status Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 210 }}>
          <Search size={15} color="var(--text-on-dark-muted)" />
          <input placeholder="Search invoice, party, or site..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <UnifiedLocationFilter
          value={safeLocationFilter}
          onChange={setLocationFilter}
          ariaLabel="Filter payments by branch or active project"
          style={{ width: 220 }}
        />
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['all', 'Paid', 'Pending', 'Overdue'].map(st => (
            <button
              key={st}
              type="button"
              className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => setStatusFilter(st)}
            >
              {st === 'all' ? `All (${payments.length})` : st}
            </button>
          ))}
        </div>
      </div>

      {isMobile ? (
        <div className="mobile-card-list">
          {filtered.map(p => {
            const isEditing = inlineEditId === p.id;
            return (
              <div key={p.id} className="mobile-record-card">
                <div className="mobile-record-head">
                  <div>
                    <div className="text-mono" style={{ fontWeight: 800, fontSize: '0.94rem' }}>{p.invoice}</div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>{p.party} • {p.location || 'Central Office'}</div>
                  </div>
                  <span className={`badge ${p.status === 'Paid' ? 'badge-green' : p.status === 'Pending' ? 'badge-yellow' : 'badge-red'}`}>{p.status}</span>
                </div>

                {isEditing ? (
                  <div className="form-row form-row-2">
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Invoice</label>
                      <input className="form-control" value={inlineDraft.invoice} onChange={e => setInlineDraft(d => ({ ...d, invoice: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Party</label>
                      <input className="form-control" value={inlineDraft.party} onChange={e => setInlineDraft(d => ({ ...d, party: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Location / Project</label>
                      <UnifiedLocationFilter
                        includeAllOption={false}
                        value={inlineDraft.location}
                        onChange={val => setInlineDraft(d => ({ ...d, location: val }))}
                        ariaLabel="Edit payment location"
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Amount (₹)</label>
                      <input type="number" min={0} className="form-control" value={inlineDraft.amount} onChange={e => setInlineDraft(d => ({ ...d, amount: e.target.value }))} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Date</label>
                      <InfraDatePicker
                        value={inlineDraft.date}
                        onChange={(iso) => setInlineDraft(d => ({ ...d, date: iso }))}
                        ariaLabel="Edit payment date"
                      />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                      <label className="form-label">Mode / Status</label>
                      <div style={{ display: 'flex', gap: 6 }}>
                        <select className="form-control" value={inlineDraft.mode} onChange={e => setInlineDraft(d => ({ ...d, mode: e.target.value }))}>
                          {['NEFT', 'RTGS', 'Cheque', 'Cash', 'UPI'].map(m => <option key={m}>{m}</option>)}
                        </select>
                        <select className="form-control" value={inlineDraft.status} onChange={e => setInlineDraft(d => ({ ...d, status: e.target.value }))}>
                          {['Paid', 'Pending', 'Overdue'].map(s => <option key={s}>{s}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mobile-record-meta">
                    <div><div style={{ fontSize: '0.68rem', color: 'var(--text-on-dark-muted)' }}>Amount</div><strong className="text-mono">₹{Number(p.amount || 0).toLocaleString('en-IN')}</strong></div>
                    <div><div style={{ fontSize: '0.68rem', color: 'var(--text-on-dark-muted)' }}>Date / Mode</div><strong className="text-mono">{p.date} ({p.mode})</strong></div>
                  </div>
                )}

                <div className="mobile-record-actions">
                  {isEditing ? (
                    <>
                      <button type="button" className="btn btn-sm btn-success" onClick={() => saveInlineEdit(p.id)}>
                        <Check size={14} /> Save
                      </button>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => setInlineEditId(null)}>
                        <X size={14} /> Cancel
                      </button>
                    </>
                  ) : (
                    <button type="button" className="btn btn-sm btn-secondary" onClick={() => startInlineEdit(p)}>
                      <Pencil size={14} /> Edit
                    </button>
                  )}
                  {p.status !== 'Paid' && !isEditing && (
                    <button type="button" className="btn btn-sm btn-success" onClick={() => { updatePayment(p.id, { status: 'Paid' }); showToast(`Marked ${p.invoice} Paid`, 'success'); }}>
                      Mark Paid
                    </button>
                  )}
                  <button type="button" className="btn btn-sm btn-danger" onClick={() => { deletePayment(p.id); showToast(`Deleted payment ${p.invoice}`, 'warning'); }}>
                    <Trash2 size={14} /> Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Invoice</th>
              <th>Party</th>
              <th>Site</th>
              <th>Amount (₹)</th>
              <th>Date</th>
              <th>Mode</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map(p => {
              const isEditing = inlineEditId === p.id;
              return (
                <tr key={p.id}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                    {isEditing ? (
                      <input
                        className="form-control"
                        aria-label="Edit invoice number"
                        value={inlineDraft.invoice}
                        onChange={e => setInlineDraft(d => ({ ...d, invoice: e.target.value }))}
                        style={{ padding: '4px 8px', fontSize: '0.78rem', width: 118, fontFamily: 'var(--font-mono)' }}
                      />
                    ) : (
                      p.invoice
                    )}
                  </td>
                  <td>
                    {isEditing ? (
                      <input
                        className="form-control"
                        aria-label="Edit party name"
                        value={inlineDraft.party}
                        onChange={e => setInlineDraft(d => ({ ...d, party: e.target.value }))}
                        style={{ padding: '4px 8px', fontSize: '0.8rem', minWidth: 120 }}
                      />
                    ) : (
                      p.party
                    )}
                  </td>
                  <td>
                    {isEditing ? (
                      <UnifiedLocationFilter
                        includeAllOption={false}
                        value={inlineDraft.location}
                        onChange={val => setInlineDraft(d => ({ ...d, location: val }))}
                        ariaLabel="Edit site location"
                        style={{ padding: '4px 8px', fontSize: '0.8rem', minWidth: 145 }}
                      />
                    ) : (
                      p.location || '-'
                    )}
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                    {isEditing ? (
                      <input
                        type="number"
                        min={0}
                        className="form-control"
                        aria-label="Edit amount"
                        value={inlineDraft.amount}
                        onChange={e => setInlineDraft(d => ({ ...d, amount: e.target.value }))}
                        style={{ padding: '4px 8px', fontSize: '0.8rem', width: 112, fontFamily: 'var(--font-mono)' }}
                      />
                    ) : (
                      `₹${Number(p.amount || 0).toLocaleString('en-IN')}`
                    )}
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)' }}>
                    {isEditing ? (
                      <InfraDatePicker
                        compact
                        value={inlineDraft.date}
                        onChange={(iso) => setInlineDraft(d => ({ ...d, date: iso }))}
                        ariaLabel="Edit date"
                        style={{ width: 132 }}
                      />
                    ) : (
                      p.date
                    )}
                  </td>
                  <td>
                    {isEditing ? (
                      <select
                        className="form-control"
                        aria-label="Edit payment mode"
                        value={inlineDraft.mode}
                        onChange={e => setInlineDraft(d => ({ ...d, mode: e.target.value }))}
                        style={{ padding: '4px 6px', fontSize: '0.78rem', width: 92 }}
                      >
                        {['NEFT', 'RTGS', 'Cheque', 'Cash', 'UPI'].map(m => <option key={m}>{m}</option>)}
                      </select>
                    ) : (
                      p.mode
                    )}
                  </td>
                  <td>
                    {isEditing ? (
                      <select
                        className="form-control"
                        aria-label="Edit payment status"
                        value={inlineDraft.status}
                        onChange={e => setInlineDraft(d => ({ ...d, status: e.target.value }))}
                        style={{ padding: '4px 6px', fontSize: '0.78rem', width: 100 }}
                      >
                        {['Paid', 'Pending', 'Overdue'].map(s => <option key={s}>{s}</option>)}
                      </select>
                    ) : (
                      <span className={`badge ${p.status === 'Paid' ? 'badge-green' : p.status === 'Pending' ? 'badge-yellow' : 'badge-red'}`}>
                        {p.status}
                      </span>
                    )}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'nowrap' }}>
                      {isEditing ? (
                        <>
                          <button type="button" className="btn btn-sm btn-success" onClick={() => saveInlineEdit(p.id)}>
                            <Check size={13} /> Save
                          </button>
                          <button type="button" className="btn btn-sm btn-secondary" onClick={() => setInlineEditId(null)}>
                            <X size={13} /> Cancel
                          </button>
                        </>
                      ) : (
                        <button type="button" className="btn btn-sm btn-secondary" onClick={() => startInlineEdit(p)}>
                          <Pencil size={13} /> Edit
                        </button>
                      )}
                      {p.status !== 'Paid' && !isEditing && (
                        <button
                          type="button"
                          className="btn btn-sm btn-success"
                          onClick={() => {
                            updatePayment(p.id, { status: 'Paid' });
                            showToast(`Marked ${p.invoice} Paid`, 'success');
                          }}
                        >
                          Mark Paid
                        </button>
                      )}
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        onClick={() => {
                          deletePayment(p.id);
                          showToast(`Deleted payment ${p.invoice}`, 'warning');
                        }}
                      >
                        <Trash2 size={13} /> Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={8}>
                  <div className="empty-state">
                    <div className="empty-state-text">No payment records matching filter.</div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      )}

      {showAddModal && (
        <div className="modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Add Payment Record</div>
              <button type="button" className="btn-icon" onClick={() => setShowAddModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="modal-body">
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Invoice No. *</label>
                    <input className="form-control" value={form.invoice} onChange={e => setForm(f => ({ ...f, invoice: e.target.value }))} placeholder="INV-2026-004" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Party Name *</label>
                    <input className="form-control" value={form.party} onChange={e => setForm(f => ({ ...f, party: e.target.value }))} placeholder="Supplier / Vendor" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Location / Project *</label>
                    <UnifiedLocationFilter
                      includeAllOption={false}
                      value={form.location}
                      onChange={val => setForm(f => ({ ...f, location: val }))}
                      ariaLabel="Payment Location"
                      style={{ width: '100%' }}
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Amount (₹) *</label>
                    <input className="form-control" type="number" min={0} value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Date *</label>
                    <InfraDatePicker
                      value={form.date}
                      onChange={(iso) => setForm(f => ({ ...f, date: iso }))}
                      ariaLabel="Payment Date"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Mode</label>
                    <select className="form-control" value={form.mode} onChange={e => setForm(f => ({ ...f, mode: e.target.value }))}>
                      {['NEFT', 'RTGS', 'Cheque', 'Cash', 'UPI'].map(m => <option key={m}>{m}</option>)}
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select className="form-control" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                    {['Paid', 'Pending', 'Overdue'].map(s => <option key={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowAddModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
