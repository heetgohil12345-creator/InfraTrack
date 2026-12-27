import { useState, useRef } from 'react';
import { Truck, MapPin, Upload, Sparkles, Search, X, Maximize2, Pencil, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';
import { generateEquipmentImage } from '../../utils/equipmentImage';

const STATUS_OPTIONS = ['Operational', 'In Use', 'Under Maintenance', 'Idle'];
const EQUIPMENT_TYPES = ['Crane', 'Excavator', 'Mixer', 'Transport', 'Bulldozer', 'Workshop', 'Generator', 'Loader'];

const EMPTY_FORM = {
  name: '',
  type: 'Crane',
  physicalLocation: '',
  status: 'Operational',
  project: 'Skyline Tower Phase-1',
  operator: '',
  lastService: '',
  imageUrl: '',
};

export default function EquipmentStatus({ readOnly = false }) {
  const { equipment, projects, addEquipment, updateEquipment, deleteEquipment } = useApp();
  const { showToast } = useAuth();

  const [showModal, setShowModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [previewItem, setPreviewItem] = useState(null);
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [form, setForm] = useState(EMPTY_FORM);
  const fileInputRef = useRef(null);

  const locations = ['all', ...new Set(equipment.map(e => e.physicalLocation).filter(Boolean))];
  const filtered = equipment.filter(e => {
    const matchLoc = locationFilter === 'all' || e.physicalLocation === locationFilter;
    const matchStatus = statusFilter === 'all' || e.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (e.name || '').toLowerCase().includes(q) ||
      (e.type || '').toLowerCase().includes(q) ||
      (e.physicalLocation || '').toLowerCase().includes(q) ||
      (e.operator || '').toLowerCase().includes(q);
    return matchLoc && matchStatus && matchSearch;
  });

  function openAdd() {
    setSelected(null);
    const defaultProj = projects[0];
    setForm({
      ...EMPTY_FORM,
      project: defaultProj?.name || 'Skyline Tower Phase-1',
      physicalLocation: defaultProj?.site ? `Main Yard - ${defaultProj.site}` : 'Central Yard, Ahmedabad',
      lastService: new Date().toISOString().split('T')[0],
      imageUrl: generateEquipmentImage('New Machinery', 'Crane', defaultProj?.site || 'Central Yard', 'Operational'),
    });
    setShowModal(true);
  }

  function openEdit(item) {
    setSelected(item);
    setForm({
      name: item.name || '',
      type: item.type || 'Crane',
      physicalLocation: item.physicalLocation || '',
      status: item.status || 'Operational',
      project: item.project || '-',
      operator: item.operator || '',
      lastService: item.lastService || '',
      imageUrl: item.imageUrl || generateEquipmentImage(item.name, item.type, item.physicalLocation, item.status),
    });
    setShowModal(true);
  }

  function handleAutoGenerate() {
    const img = generateEquipmentImage(
      form.name || 'Construction Unit',
      form.type || 'Machinery',
      form.physicalLocation || 'Assigned Site',
      form.status || 'Operational'
    );
    setForm(f => ({ ...f, imageUrl: img }));
    showToast('Automated equipment schematic generated!', 'success');
  }

  function handleImageUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a JPG, PNG, SVG, or WEBP image.', 'error');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      showToast('Image file should be under 2 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => setForm(f => ({ ...f, imageUrl: reader.result }));
    reader.readAsDataURL(file);
  }

  async function handleStatusChange(id, status) {
    await updateEquipment(id, { status });
    showToast(`Status updated to ${status}!`, 'success');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.physicalLocation.trim()) {
      showToast('Equipment name and exact physical location are required.', 'error');
      return;
    }
    const finalPayload = {
      ...form,
      name: form.name.trim(),
      physicalLocation: form.physicalLocation.trim(),
      imageUrl:
        form.imageUrl?.trim() ||
        generateEquipmentImage(form.name.trim(), form.type, form.physicalLocation.trim(), form.status),
    };
    if (selected) {
      await updateEquipment(selected.id, finalPayload);
      showToast(`Equipment "${finalPayload.name}" updated in database!`, 'success');
    } else {
      await addEquipment(finalPayload);
      showToast(`Equipment "${finalPayload.name}" added to database!`, 'success');
    }
    setShowModal(false);
    setForm(EMPTY_FORM);
  }

  const statusBadge = {
    Operational: 'badge-green',
    'In Use': 'badge-blue',
    'Under Maintenance': 'badge-red',
    Idle: 'badge-grey',
  };

  const stats = [
    { label: 'Operational / In Use', val: equipment.filter(e => e.status === 'Operational' || e.status === 'In Use').length, color: 'green' },
    { label: 'Under Maintenance', val: equipment.filter(e => e.status === 'Under Maintenance').length, color: 'red' },
    { label: 'Idle / Standby', val: equipment.filter(e => e.status === 'Idle').length, color: 'yellow' },
    { label: 'Total Units', val: equipment.length, color: 'blue' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Equipment Status" icon={Truck} variant="blue" size={32} />
            <span>Equipment Status</span>
          </div>
          <div className="page-subtitle">
            Fleet tracking by exact physical location, operational status, and automated equipment imagery
          </div>
        </div>
        {!readOnly && (
          <button className="btn btn-primary" onClick={openAdd}>Add Equipment</button>
        )}
      </div>

      <div className="card-grid card-grid-4" style={{ marginBottom: 20 }}>
        {stats.map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-label">{s.label}</div>
            <div className="stat-value">{s.val}</div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap', alignItems: 'center' }}>
        <div className="search-bar" style={{ flex: 1, minWidth: 210 }}>
          <Search size={15} color="var(--text-on-dark-muted)" />
          <input
            placeholder="Search equipment, location, operator..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          className="form-control"
          style={{ width: 220 }}
          aria-label="Filter by physical location"
          value={locationFilter}
          onChange={e => setLocationFilter(e.target.value)}
        >
          {locations.map(loc => (
            <option key={loc} value={loc}>{loc === 'all' ? 'All Physical Locations' : loc}</option>
          ))}
        </select>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['all', ...STATUS_OPTIONS].map(st => (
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

      <div className="card-grid card-grid-2">
        {filtered.map(e => {
          const imgSrc = e.imageUrl || generateEquipmentImage(e.name, e.type, e.physicalLocation, e.status);
          return (
            <div key={e.id} className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div
                onClick={() => setPreviewItem({ ...e, imageUrl: imgSrc })}
                style={{
                  position: 'relative',
                  height: 168,
                  background: '#181A2F',
                  cursor: 'pointer',
                  overflow: 'hidden',
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <img src={imgSrc} alt={e.name} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                <span className={`badge ${statusBadge[e.status] || 'badge-grey'}`} style={{ position: 'absolute', top: 10, right: 10 }}>
                  {e.status}
                </span>
                <button
                  type="button"
                  aria-label="Inspect image"
                  onClick={(ev) => { ev.stopPropagation(); setPreviewItem({ ...e, imageUrl: imgSrc }); }}
                  style={{
                    position: 'absolute', bottom: 10, right: 10,
                    background: 'rgba(24,26,47,0.85)', color: '#fff',
                    border: '1px solid rgba(253,164,129,0.35)', borderRadius: 6,
                    padding: '4px 8px', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: 4,
                  }}
                >
                  <Maximize2 size={12} /> Inspect
                </button>
              </div>

              <div style={{ padding: 16, flex: 1, display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10, marginBottom: 8 }}>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.98rem' }}>{e.name}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)' }}>{e.type}</div>
                  </div>
                  {!readOnly && (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => openEdit(e)} aria-label="Edit equipment">
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        className="btn btn-sm btn-danger"
                        aria-label="Delete equipment"
                        onClick={() => {
                          deleteEquipment(e.id);
                          showToast(`Removed "${e.name}"`, 'warning');
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  )}
                </div>

                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 6,
                  padding: '6px 10px', borderRadius: 8, marginBottom: 10,
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                  fontSize: '0.8rem', fontWeight: 600,
                }}>
                  <MapPin size={14} color="var(--col-mortar)" />
                  <span>{e.physicalLocation || 'Location not set'}</span>
                </div>

                <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginBottom: 12, lineHeight: 1.65 }}>
                  <div>Project: <strong>{e.project || '-'}</strong></div>
                  <div>Operator: {e.operator || '-'}</div>
                  <div>Last service: <span style={{ fontFamily: 'var(--font-mono)' }}>{e.lastService || '-'}</span></div>
                </div>

                {!readOnly && (
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 'auto' }}>
                    {STATUS_OPTIONS.map(s => (
                      <button
                        key={s}
                        type="button"
                        className={`btn btn-sm ${e.status === s ? 'btn-primary' : 'btn-secondary'}`}
                        onClick={() => handleStatusChange(e.id, s)}
                        style={{ fontSize: '0.73rem' }}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Add / Edit Equipment Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 620 }}>
            <div className="modal-header">
              <div className="modal-title">{selected ? 'Edit Equipment' : 'Add Equipment'}</div>
              <button className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Equipment Visual Preview & Controls */}
                <div style={{ marginBottom: 14 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8, flexWrap: 'wrap' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>Equipment Image (Auto-Generated or Attached)</label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={handleAutoGenerate}>
                        <Sparkles size={13} /> Auto-Generate Image
                      </button>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => fileInputRef.current?.click()}>
                        <Upload size={13} /> Attach Photo
                      </button>
                      <input ref={fileInputRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleImageUpload} />
                    </div>
                  </div>
                  <div style={{ height: 150, borderRadius: 10, overflow: 'hidden', background: '#181A2F', border: '1px solid rgba(255,255,255,0.12)' }}>
                    <img
                      src={form.imageUrl || generateEquipmentImage(form.name, form.type, form.physicalLocation, form.status)}
                      alt="Equipment preview"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Equipment Name *</label>
                    <input
                      className="form-control"
                      value={form.name}
                      onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="e.g. Tower Crane TC-300"
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Equipment Type *</label>
                    <input
                      className="form-control"
                      list="equipment-type-list"
                      value={form.type}
                      onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                      placeholder="Crane / Excavator / Mixer"
                      required
                    />
                    <datalist id="equipment-type-list">
                      {EQUIPMENT_TYPES.map(t => <option key={t} value={t} />)}
                    </datalist>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Exact Physical Location *</label>
                  <input
                    className="form-control"
                    value={form.physicalLocation}
                    onChange={e => setForm(f => ({ ...f, physicalLocation: e.target.value }))}
                    placeholder="e.g. Zone A - North Crane Pad, SG Highway, Ahmedabad"
                    required
                  />
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Assigned Project</label>
                    <select className="form-control" value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))}>
                      <option value="-">Unassigned / Yard</option>
                      {projects.map(p => <option key={p.id} value={p.name}>{p.name} ({p.site})</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Operational Status</label>
                    <select className="form-control" value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                      {STATUS_OPTIONS.map(s => <option key={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Operator Name</label>
                    <input
                      className="form-control"
                      value={form.operator}
                      onChange={e => setForm(f => ({ ...f, operator: e.target.value }))}
                      placeholder="Operator name"
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Service Date</label>
                    <InfraDatePicker
                      value={form.lastService}
                      onChange={(iso) => setForm(f => ({ ...f, lastService: iso }))}
                      ariaLabel="Last Service Date"
                    />
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{selected ? 'Save Changes' : 'Add Equipment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {previewItem && (
        <div className="modal-overlay" onClick={() => setPreviewItem(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 680 }}>
            <div className="modal-header">
              <div className="modal-title">{previewItem.name} — {previewItem.physicalLocation}</div>
              <button className="btn-icon" onClick={() => setPreviewItem(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              <img src={previewItem.imageUrl} alt={previewItem.name} style={{ width: '100%', borderRadius: 10, display: 'block' }} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
