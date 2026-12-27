import { useState, useRef, useEffect, useCallback } from 'react';
import {
  Truck, MapPin, Upload, Camera, Search, X, Maximize2,
  Pencil, Trash2, Tags, Plus, ChevronLeft, ChevronRight, Image as ImageIcon
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { ROLES, normalizeRole, isPrimaryAdminEmail } from '../../utils/rbac';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';
import { getActiveBranchNames, getUnifiedLocationHierarchy, matchesBranchLocation, matchesUnifiedLocation } from '../../utils/locations';
import UnifiedLocationFilter from '../../components/common/UnifiedLocationFilter';

const STATUS_OPTIONS = ['Operational', 'In Use', 'Under Maintenance', 'Idle'];

const EMPTY_FORM = {
  name: '',
  type: '',
  physicalLocation: '',
  status: 'Operational',
  project: '-',
  operator: '',
  lastService: '',
  imageUrls: [],
};

function getItemImages(item) {
  if (!item) return [];
  const list = Array.isArray(item.imageUrls) && item.imageUrls.length > 0
    ? item.imageUrls
    : (item.imageUrl ? [item.imageUrl] : []);
  return list.filter(Boolean);
}

export default function EquipmentStatus({ readOnly = false }) {
  const {
    equipment, projects, branches, equipmentTypes,
    addEquipment, updateEquipment, deleteEquipment,
    addEquipmentType, updateEquipmentType, deleteEquipmentType,
  } = useApp();
  const { user, showToast } = useAuth();
  const isAdmin = normalizeRole(user?.role) === ROLES.ADMIN || isPrimaryAdminEmail(user?.email);

  const [showModal, setShowModal] = useState(false);
  const [showTypesModal, setShowTypesModal] = useState(false);
  const [selected, setSelected] = useState(null);
  const [previewState, setPreviewState] = useState(null); // { item, index }
  const [cardImageIdx, setCardImageIdx] = useState({});
  const [search, setSearch] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [selectedBranch, setSelectedBranch] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);

  // Inline / Modal Equipment Type management state
  const [inlineTypeAdd, setInlineTypeAdd] = useState(false);
  const [inlineTypeName, setInlineTypeName] = useState('');
  const [editingTypeId, setEditingTypeId] = useState(null);
  const [typeForm, setTypeForm] = useState({ name: '', description: '', isActive: true });

  // Live Camera Capture state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [cameraStream, setCameraStream] = useState(null);
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const cameraCaptureInputRef = useRef(null);

  const activeBranchLocations = getActiveBranchNames(branches);
  const activeProjects = projects.filter(p => String(p.status || '').toLowerCase() === 'active');
  const activeEquipmentTypes = equipmentTypes.filter(t => t.isActive !== false).map(t => t.name);
  const { allOptions: unifiedLocations } = getUnifiedLocationHierarchy(branches, projects);
  const safeLocationFilter = locationFilter === 'all' || unifiedLocations.includes(locationFilter)
    ? locationFilter
    : 'all';

  const stopCamera = useCallback(() => {
    setCameraStream(prev => {
      if (prev) {
        prev.getTracks().forEach(track => track.stop());
      }
      return null;
    });
    setCameraOpen(false);
    setCameraError('');
  }, []);

  useEffect(() => {
    if (videoRef.current && cameraStream) {
      videoRef.current.srcObject = cameraStream;
    }
  }, [cameraStream]);

  useEffect(() => () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
    }
  }, [cameraStream]);

  const filtered = equipment.filter(e => {
    const matchLoc = matchesUnifiedLocation(
      e.physicalLocation,
      safeLocationFilter,
      branches,
      projects,
      e.project
    );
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

  function closeEquipmentModal() {
    stopCamera();
    setShowModal(false);
  }

  function openAdd() {
    stopCamera();
    setSelected(null);
    setInlineTypeAdd(false);
    setInlineTypeName('');
    const defaultProj = activeProjects[0];
    const defaultBranch = activeBranchLocations.find(b => matchesBranchLocation(defaultProj?.site, b, branches))
      || activeBranchLocations[0]
      || '';
    setSelectedBranch(defaultBranch);
    setForm({
      ...EMPTY_FORM,
      type: activeEquipmentTypes[0] || '',
      project: defaultProj?.name || '-',
      physicalLocation: defaultBranch || '',
      lastService: new Date().toISOString().split('T')[0],
      imageUrls: [],
    });
    setShowModal(true);
  }

  function openEdit(item) {
    stopCamera();
    setSelected(item);
    setInlineTypeAdd(false);
    setInlineTypeName('');
    const matchedBranch = activeBranchLocations.find(b => matchesBranchLocation(item.physicalLocation, b, branches)) || '';
    const isProjActive = activeProjects.some(p => p.name === item.project);
    setSelectedBranch(matchedBranch);
    setForm({
      name: item.name || '',
      type: item.type || activeEquipmentTypes[0] || '',
      physicalLocation: item.physicalLocation || matchedBranch || '',
      status: item.status || 'Operational',
      project: isProjActive ? item.project : '-',
      operator: item.operator || '',
      lastService: item.lastService || '',
      imageUrls: getItemImages(item),
    });
    setShowModal(true);
  }

  async function handleStartCamera() {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      showToast('Live camera API unavailable in this browser. Opening device photo capture...', 'info');
      cameraCaptureInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      setCameraStream(stream);
      setCameraOpen(true);
    } catch (err) {
      setCameraError(err?.message || 'Camera permission denied or no camera device detected.');
      showToast('Unable to open live camera. You can also capture via file upload.', 'warning');
    }
  }

  function handleCaptureSnapshot() {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      showToast('Camera stream is still initializing. Wait a moment and try again.', 'info');
      return;
    }
    const canvas = document.createElement('canvas');
    const maxW = 1280;
    const scale = video.videoWidth > maxW ? maxW / video.videoWidth : 1;
    canvas.width = Math.round(video.videoWidth * scale);
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    setForm(f => ({ ...f, imageUrls: [...f.imageUrls, dataUrl] }));
    showToast('Photo captured from camera!', 'success');
  }

  function readFilesAsImages(fileList) {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    files.forEach(file => {
      if (!file.type.startsWith('image/')) {
        showToast(`Skipped "${file.name}": please select JPG, PNG, SVG, or WEBP images.`, 'error');
        return;
      }
      if (file.size > 3 * 1024 * 1024) {
        showToast(`Skipped "${file.name}": image file should be under 3 MB.`, 'error');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setForm(f => ({
            ...f,
            imageUrls: f.imageUrls.includes(reader.result) ? f.imageUrls : [...f.imageUrls, reader.result],
          }));
        }
      };
      reader.readAsDataURL(file);
    });
  }

  function handleImageUpload(e) {
    readFilesAsImages(e.target.files);
    e.target.value = '';
  }

  function handleRemoveImage(idx) {
    setForm(f => ({
      ...f,
      imageUrls: f.imageUrls.filter((_, i) => i !== idx),
    }));
  }

  async function handleAddInlineEquipmentType() {
    if (!isAdmin) return;
    const clean = inlineTypeName.trim();
    if (!clean) {
      showToast('Enter an equipment type name.', 'error');
      return;
    }
    const existing = equipmentTypes.find(t => t.name.toLowerCase() === clean.toLowerCase());
    if (existing) {
      setForm(f => ({ ...f, type: existing.name }));
      setInlineTypeName('');
      setInlineTypeAdd(false);
      showToast(`Selected existing type "${existing.name}".`, 'info');
      return;
    }
    const res = await addEquipmentType({ name: clean, isActive: true });
    if (res?.ok) {
      setForm(f => ({ ...f, type: clean }));
      setInlineTypeName('');
      setInlineTypeAdd(false);
      showToast(`Added equipment type "${clean}"!`, 'success');
    }
  }

  async function handleSaveEquipmentTypeModal(e) {
    e.preventDefault();
    if (!isAdmin) return;
    const trimmed = typeForm.name.trim();
    if (!trimmed) {
      showToast('Please enter an equipment type name.', 'error');
      return;
    }
    if (editingTypeId) {
      const res = await updateEquipmentType(editingTypeId, typeForm);
      if (res?.ok) {
        showToast(`Updated equipment type "${trimmed}".`, 'success');
        setEditingTypeId(null);
        setTypeForm({ name: '', description: '', isActive: true });
      }
    } else {
      const res = await addEquipmentType(typeForm);
      if (res?.ok) {
        showToast(`Added new equipment type "${trimmed}"!`, 'success');
        setTypeForm({ name: '', description: '', isActive: true });
      }
    }
  }

  async function handleStatusChange(id, status) {
    await updateEquipment(id, { status });
    showToast(`Status updated to ${status}!`, 'success');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim()) {
      showToast('Equipment name is required.', 'error');
      return;
    }
    if (!form.type.trim()) {
      showToast('Please select an Equipment Type.', 'error');
      return;
    }
    if (activeBranchLocations.length > 0 && !selectedBranch) {
      showToast('Please select an active Site Location from Company Management.', 'error');
      return;
    }
    if (!form.physicalLocation.trim()) {
      showToast('Exact physical location is required.', 'error');
      return;
    }

    const cleanImages = form.imageUrls.filter(Boolean);
    const finalPayload = {
      ...form,
      name: form.name.trim(),
      type: form.type.trim(),
      physicalLocation: form.physicalLocation.trim(),
      project: form.project || '-',
      imageUrls: cleanImages,
      imageUrl: cleanImages[0] || '',
    };
    if (selected) {
      await updateEquipment(selected.id, finalPayload);
      showToast(`Equipment "${finalPayload.name}" updated in database!`, 'success');
    } else {
      await addEquipment(finalPayload);
      showToast(`Equipment "${finalPayload.name}" added to database!`, 'success');
    }
    closeEquipmentModal();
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

  const previewImages = previewState ? getItemImages(previewState.item) : [];
  const activePreviewIdx = previewState
    ? Math.max(0, Math.min(previewState.index, Math.max(0, previewImages.length - 1)))
    : 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Equipment Status" icon={Truck} variant="blue" size={32} />
            <span>Equipment Status</span>
          </div>
          <div className="page-subtitle">
            Fleet tracking by synced Company Management branches, active projects, and multi-photo documentation
          </div>
        </div>
        {!readOnly && (
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {isAdmin && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setEditingTypeId(null);
                  setTypeForm({ name: '', description: '', isActive: true });
                  setShowTypesModal(true);
                }}
              >
                <Tags size={15} /> Manage Equipment Types
              </button>
            )}
            <button type="button" className="btn btn-primary" onClick={openAdd}>
              <Plus size={15} /> Add Equipment
            </button>
          </div>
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
        <UnifiedLocationFilter
          value={safeLocationFilter}
          onChange={setLocationFilter}
          ariaLabel="Filter equipment by branch or active project"
          style={{ width: 230 }}
        />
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
          const images = getItemImages(e);
          const idx = Math.max(0, Math.min(cardImageIdx[e.id] || 0, Math.max(0, images.length - 1)));
          const activeSrc = images[idx] || '';

          return (
            <div key={e.id} className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
              <div
                onClick={() => activeSrc && setPreviewState({ item: e, index: idx })}
                style={{
                  position: 'relative',
                  height: 184,
                  background: '#181A2F',
                  cursor: activeSrc ? 'pointer' : 'default',
                  overflow: 'hidden',
                  borderBottom: '1px solid rgba(255,255,255,0.08)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {activeSrc ? (
                  <img src={activeSrc} alt={`${e.name} view ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, color: 'var(--text-on-dark-muted)' }}>
                    <ImageIcon size={28} />
                    <span style={{ fontSize: '0.78rem' }}>No photos attached yet</span>
                  </div>
                )}

                <span className={`badge ${statusBadge[e.status] || 'badge-grey'}`} style={{ position: 'absolute', top: 10, right: 10 }}>
                  {e.status}
                </span>

                {images.length > 0 && (
                  <span
                    className="text-mono"
                    style={{
                      position: 'absolute', top: 10, left: 10,
                      background: 'rgba(15,23,42,0.78)', color: '#fff',
                      border: '1px solid rgba(255,255,255,0.2)', borderRadius: 999,
                      padding: '2px 8px', fontSize: '0.7rem', fontWeight: 700,
                    }}
                  >
                    {idx + 1} / {images.length} photos
                  </span>
                )}

                {images.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label={`Previous photo for ${e.name}`}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setCardImageIdx(prev => ({ ...prev, [e.id]: (idx - 1 + images.length) % images.length }));
                      }}
                      style={{
                        position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)',
                        background: 'rgba(15,23,42,0.72)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)',
                        borderRadius: '50%', width: 28, height: 28, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                      }}
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label={`Next photo for ${e.name}`}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        setCardImageIdx(prev => ({ ...prev, [e.id]: (idx + 1) % images.length }));
                      }}
                      style={{
                        position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                        background: 'rgba(15,23,42,0.72)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)',
                        borderRadius: '50%', width: 28, height: 28, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                      }}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </>
                )}

                {activeSrc && (
                  <button
                    type="button"
                    aria-label="Inspect image"
                    onClick={(ev) => { ev.stopPropagation(); setPreviewState({ item: e, index: idx }); }}
                    style={{
                      position: 'absolute', bottom: 10, right: 10,
                      background: 'rgba(24,26,47,0.85)', color: '#fff',
                      border: '1px solid rgba(253,164,129,0.35)', borderRadius: 6,
                      padding: '4px 8px', fontSize: '0.72rem', display: 'inline-flex', alignItems: 'center', gap: 4,
                    }}
                  >
                    <Maximize2 size={12} /> Inspect
                  </button>
                )}
              </div>

              {images.length > 1 && (
                <div style={{ display: 'flex', gap: 6, padding: '8px 16px 0', overflowX: 'auto' }}>
                  {images.map((src, thumbIdx) => (
                    <button
                      key={`${e.id}-thumb-${thumbIdx}`}
                      type="button"
                      onClick={() => setCardImageIdx(prev => ({ ...prev, [e.id]: thumbIdx }))}
                      style={{
                        padding: 0,
                        width: 46,
                        height: 32,
                        borderRadius: 6,
                        overflow: 'hidden',
                        flexShrink: 0,
                        cursor: 'pointer',
                        border: thumbIdx === idx ? '2px solid var(--col-mortar)' : '1px solid rgba(148,163,184,0.3)',
                        background: '#0f172a',
                      }}
                    >
                      <img src={src} alt={`${e.name} thumbnail ${thumbIdx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </button>
                  ))}
                </div>
              )}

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
        <div className="modal-overlay" onClick={closeEquipmentModal}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 660 }}>
            <div className="modal-header">
              <div className="modal-title">{selected ? 'Edit Equipment' : 'Add Equipment'}</div>
              <button className="btn-icon" onClick={closeEquipmentModal} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {/* Equipment Photo Capture & Multi-Image Gallery */}
                <div style={{ marginBottom: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8, flexWrap: 'wrap' }}>
                    <label className="form-label" style={{ marginBottom: 0 }}>
                      Equipment Photos ({form.imageUrls.length} attached)
                    </label>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className={`btn btn-sm ${cameraOpen ? 'btn-danger' : 'btn-primary'}`}
                        onClick={cameraOpen ? stopCamera : handleStartCamera}
                      >
                        <Camera size={13} /> {cameraOpen ? 'Close Camera' : 'Take Photo'}
                      </button>
                      <button type="button" className="btn btn-sm btn-secondary" onClick={() => fileInputRef.current?.click()}>
                        <Upload size={13} /> Attach Photo
                      </button>
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        style={{ display: 'none' }}
                        onChange={handleImageUpload}
                      />
                      <input
                        ref={cameraCaptureInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        style={{ display: 'none' }}
                        onChange={handleImageUpload}
                      />
                    </div>
                  </div>

                  {cameraOpen && (
                    <div style={{
                      marginBottom: 10, padding: 10, borderRadius: 10,
                      background: '#0f172a', border: '1px solid rgba(253,164,129,0.35)',
                    }}>
                      <video
                        ref={videoRef}
                        autoPlay
                        playsInline
                        muted
                        style={{ width: '100%', maxHeight: 220, borderRadius: 8, display: 'block', objectFit: 'cover', background: '#000' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 8, gap: 8 }}>
                        <span style={{ fontSize: '0.74rem', color: '#cbd5e1' }}>
                          Position equipment in frame and capture one or more photos
                        </span>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button type="button" className="btn btn-sm btn-success" onClick={handleCaptureSnapshot}>
                            <Camera size={13} /> Capture Photo
                          </button>
                          <button type="button" className="btn btn-sm btn-secondary" onClick={stopCamera}>
                            Done
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {cameraError && (
                    <div style={{ fontSize: '0.76rem', color: '#fca5a5', marginBottom: 8 }}>
                      {cameraError}{' '}
                      <button
                        type="button"
                        onClick={() => cameraCaptureInputRef.current?.click()}
                        style={{ background: 'none', border: 'none', color: '#f5c451', textDecoration: 'underline', cursor: 'pointer', padding: 0, fontSize: '0.76rem' }}
                      >
                        Use device camera file capture instead
                      </button>
                    </div>
                  )}

                  {form.imageUrls.length > 0 ? (
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 8 }}>
                      {form.imageUrls.map((src, idx) => (
                        <div
                          key={`eq-form-img-${idx}`}
                          style={{
                            position: 'relative', height: 84, borderRadius: 8,
                            overflow: 'hidden', border: '1px solid rgba(255,255,255,0.16)', background: '#181A2F',
                          }}
                        >
                          <img src={src} alt={`Equipment upload ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                          <button
                            type="button"
                            aria-label={`Remove photo ${idx + 1}`}
                            onClick={() => handleRemoveImage(idx)}
                            style={{
                              position: 'absolute', top: 4, right: 4,
                              width: 22, height: 22, borderRadius: '50%',
                              background: 'rgba(180,24,45,0.9)', color: '#fff',
                              border: 'none', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                            }}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{
                      height: 88, borderRadius: 10, border: '1px dashed rgba(148,163,184,0.3)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
                      color: 'var(--text-on-dark-muted)', fontSize: '0.8rem',
                    }}>
                      <ImageIcon size={18} />
                      <span>Use &ldquo;Take Photo&rdquo; or &ldquo;Attach Photo&rdquo; to add equipment photos</span>
                    </div>
                  )}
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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 5 }}>
                      <label className="form-label" style={{ marginBottom: 0 }}>Equipment Type *</label>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => {
                            setInlineTypeAdd(v => !v);
                            setInlineTypeName('');
                          }}
                          style={{
                            background: 'none', border: 'none', color: 'var(--col-mortar)',
                            fontSize: '0.73rem', fontWeight: 700, cursor: 'pointer',
                            display: 'inline-flex', alignItems: 'center', gap: 3, padding: 0,
                          }}
                        >
                          {inlineTypeAdd ? 'Cancel' : <><Plus size={12} /> Add Type</>}
                        </button>
                      )}
                    </div>
                    <select
                      className="form-control"
                      value={form.type}
                      onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                      required
                    >
                      <option value="">Select Equipment Type...</option>
                      {[...new Set([form.type, ...activeEquipmentTypes].filter(Boolean))].map(t => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                    {isAdmin && inlineTypeAdd && (
                      <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                        <input
                          className="form-control"
                          value={inlineTypeName}
                          onChange={e => setInlineTypeName(e.target.value)}
                          onKeyDown={e => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              e.stopPropagation();
                              handleAddInlineEquipmentType();
                            }
                          }}
                          placeholder="New equipment category..."
                          maxLength={60}
                          style={{ padding: '5px 8px', fontSize: '0.8rem' }}
                          autoFocus
                        />
                        <button type="button" className="btn btn-sm btn-primary" onClick={handleAddInlineEquipmentType}>
                          Add
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Site Location * (Active Branches)</label>
                    <select
                      className="form-control"
                      value={selectedBranch}
                      onChange={e => {
                        const branchName = e.target.value;
                        setSelectedBranch(branchName);
                        if (branchName) {
                          setForm(f => ({ ...f, physicalLocation: branchName }));
                        }
                      }}
                      required={activeBranchLocations.length > 0}
                    >
                      {activeBranchLocations.length === 0 ? (
                        <option value="">No active sub-branches in Company Management</option>
                      ) : (
                        <>
                          <option value="">Select Site Location...</option>
                          {activeBranchLocations.map(branch => (
                            <option key={branch} value={branch}>{branch}</option>
                          ))}
                        </>
                      )}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Exact Physical Location *</label>
                    <input
                      className="form-control"
                      value={form.physicalLocation}
                      onChange={e => setForm(f => ({ ...f, physicalLocation: e.target.value }))}
                      placeholder={selectedBranch ? `e.g. Zone A - North Pad, ${selectedBranch}` : 'e.g. Zone A - North Pad'}
                      required
                    />
                  </div>
                </div>

                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Assigned Project (Active Only)</label>
                    <select className="form-control" value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))}>
                      <option value="-">Unassigned / Yard</option>
                      {activeProjects.map(p => (
                        <option key={p.id} value={p.name}>{p.name} ({p.site})</option>
                      ))}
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
                <button type="button" className="btn btn-secondary" onClick={closeEquipmentModal}>Cancel</button>
                <button type="submit" className="btn btn-primary">{selected ? 'Save Changes' : 'Add Equipment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manage Equipment Types Modal (Authorized Admins Only) */}
      {showTypesModal && isAdmin && (
        <div className="modal-overlay" onClick={() => setShowTypesModal(false)}>
          <div className="modal-box" style={{ maxWidth: 680 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Tags size={18} color="var(--col-mortar)" />
                <span>Manage Equipment Types</span>
              </div>
              <button className="btn-icon" onClick={() => setShowTypesModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              <form onSubmit={handleSaveEquipmentTypeModal} style={{ marginBottom: 18 }}>
                <div className="form-row form-row-2">
                  <div className="form-group">
                    <label className="form-label">Equipment Category Name *</label>
                    <input
                      className="form-control"
                      value={typeForm.name}
                      onChange={e => setTypeForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="e.g. Tower Crane, Batching Plant"
                      maxLength={60}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Status</label>
                    <select
                      className="form-control"
                      value={typeForm.isActive ? 'active' : 'inactive'}
                      onChange={e => setTypeForm(f => ({ ...f, isActive: e.target.value === 'active' }))}
                    >
                      <option value="active">Active (Visible in Dropdown)</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <input
                    className="form-control"
                    value={typeForm.description}
                    onChange={e => setTypeForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Short operational description..."
                    maxLength={255}
                  />
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button type="submit" className="btn btn-primary btn-sm">
                    <Plus size={14} /> {editingTypeId ? 'Update Type' : 'Add Equipment Type'}
                  </button>
                  {editingTypeId && (
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => {
                        setEditingTypeId(null);
                        setTypeForm({ name: '', description: '', isActive: true });
                      }}
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
              </form>

              <div className="table-wrap">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Description</th>
                      <th>Units</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {equipmentTypes.map(et => {
                      const count = equipment.filter(e => e.type === et.name).length;
                      return (
                        <tr key={et.id || et.name}>
                          <td><strong>{et.name}</strong></td>
                          <td style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)' }}>{et.description || '-'}</td>
                          <td className="text-mono">{count}</td>
                          <td>
                            <button
                              type="button"
                              className={`badge ${et.isActive !== false ? 'badge-green' : 'badge-grey'}`}
                              style={{ cursor: 'pointer' }}
                              onClick={() => updateEquipmentType(et.id, { isActive: et.isActive === false })}
                            >
                              {et.isActive !== false ? 'Active' : 'Inactive'}
                            </button>
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: 6 }}>
                              <button
                                type="button"
                                className="btn btn-sm btn-secondary"
                                aria-label={`Edit equipment type ${et.name}`}
                                onClick={() => {
                                  setEditingTypeId(et.id);
                                  setTypeForm({ name: et.name, description: et.description || '', isActive: et.isActive !== false });
                                }}
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                className="btn btn-sm btn-danger"
                                aria-label={`Delete equipment type ${et.name}`}
                                onClick={() => {
                                  deleteEquipmentType(et.id);
                                  showToast(`Removed equipment type "${et.name}"`, 'warning');
                                }}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    {equipmentTypes.length === 0 && (
                      <tr>
                        <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-on-dark-muted)' }}>
                          No equipment types yet. Add one above.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
            <div className="modal-footer">
              <button type="button" className="btn btn-secondary" onClick={() => setShowTypesModal(false)}>Done</button>
            </div>
          </div>
        </div>
      )}

      {/* Multi-Image Lightbox Inspection Modal */}
      {previewState && previewImages.length > 0 && (
        <div className="modal-overlay" onClick={() => setPreviewState(null)}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 740 }}>
            <div className="modal-header">
              <div className="modal-title">
                {previewState.item.name} — {previewState.item.physicalLocation} ({activePreviewIdx + 1}/{previewImages.length})
              </div>
              <button className="btn-icon" onClick={() => setPreviewState(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              <div style={{ position: 'relative', borderRadius: 10, overflow: 'hidden', background: '#0f172a' }}>
                <img
                  src={previewImages[activePreviewIdx]}
                  alt={`${previewState.item.name} preview ${activePreviewIdx + 1}`}
                  style={{ width: '100%', maxHeight: 420, objectFit: 'contain', display: 'block' }}
                />
                {previewImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous image"
                      onClick={() => setPreviewState(prev => ({
                        ...prev,
                        index: (activePreviewIdx - 1 + previewImages.length) % previewImages.length,
                      }))}
                      style={{
                        position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
                        background: 'rgba(15,23,42,0.8)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)',
                        borderRadius: '50%', width: 34, height: 34, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                      }}
                    >
                      <ChevronLeft size={18} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next image"
                      onClick={() => setPreviewState(prev => ({
                        ...prev,
                        index: (activePreviewIdx + 1) % previewImages.length,
                      }))}
                      style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        background: 'rgba(15,23,42,0.8)', color: '#fff', border: '1px solid rgba(255,255,255,0.25)',
                        borderRadius: '50%', width: 34, height: 34, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer',
                      }}
                    >
                      <ChevronRight size={18} />
                    </button>
                  </>
                )}
              </div>

              {previewImages.length > 1 && (
                <div style={{ display: 'flex', gap: 8, marginTop: 12, overflowX: 'auto' }}>
                  {previewImages.map((src, idx) => (
                    <button
                      key={`lightbox-thumb-${idx}`}
                      type="button"
                      onClick={() => setPreviewState(prev => ({ ...prev, index: idx }))}
                      style={{
                        padding: 0, width: 72, height: 50, borderRadius: 8, overflow: 'hidden', flexShrink: 0, cursor: 'pointer',
                        border: idx === activePreviewIdx ? '2px solid var(--col-mortar)' : '1px solid rgba(148,163,184,0.3)',
                        background: '#0f172a',
                      }}
                    >
                      <img src={src} alt={`Thumbnail ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
