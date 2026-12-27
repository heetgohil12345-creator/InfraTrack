import { useState, useRef } from 'react';
import { Image, X, Upload, Maximize2, Tag, MapPin } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';

const EMPTY_FORM = {
  title: '',
  project: 'Skyline Tower Phase-1',
  tag: 'Exterior',
  price: '',
  area: '',
  amenities: '',
  description: '',
  imageUrl: '',
};

export default function ManageGalleries() {
  const { galleries: photos, addGalleryItem, deleteGalleryItem, projects } = useApp();
  const { showToast } = useAuth();
  const [filter, setFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [previewItem, setPreviewItem] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const fileInputRef = useRef(null);

  const tags = ['all', ...new Set(photos.map(p => p.tag))];
  const filtered = filter === 'all' ? photos : photos.filter(p => p.tag === filter);

  function handleFileRead(file) {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, WEBP)', 'error');
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      showToast('Image size should be under 4 MB', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setForm(f => ({
        ...f,
        imageUrl: reader.result,
        title: f.title || file.name.replace(/\.[^.]+$/, '').replace(/[-_]/g, ' '),
      }));
    };
    reader.readAsDataURL(file);
  }

  function handleDelete(id) {
    deleteGalleryItem(id);
    if (previewItem?.id === id) setPreviewItem(null);
    showToast('Item removed from gallery', 'warning');
  }

  function handleAdd(e) {
    e.preventDefault();
    if (!form.title.trim()) { showToast('Title is required', 'error'); return; }
    if (!form.imageUrl.trim()) { showToast('Please upload an image or enter an Image URL', 'error'); return; }

    const newItem = {
      id: Date.now(),
      title: form.title.trim(),
      project: form.project.trim() || 'Skyline Tower Phase-1',
      tag: form.tag,
      price: form.price.trim() || 'On Request',
      area: form.area.trim() || '-',
      amenities: form.amenities.trim() || '-',
      description: form.description.trim() || 'Uploaded via INFRATRACK Gallery Manager.',
      imageUrl: form.imageUrl.trim(),
      date: new Date().toISOString().split('T')[0],
    };

    addGalleryItem(newItem);
    showToast(`Added "${newItem.title}" to gallery!`, 'success');
    setShowModal(false);
    setForm(EMPTY_FORM);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Manage Galleries" icon={Image} variant="blue" size={32} />
            <span>Manage Galleries</span>
          </div>
          <div className="page-subtitle">Property brochures, floor plans, elevations &amp; site photos</div>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Upload size={15} /> Upload Image
        </button>
      </div>

      <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
        {tags.map(t => (
          <button key={t} className={`btn btn-sm ${filter === t ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(t)}>
            {t === 'all' ? `All (${photos.length})` : t}
          </button>
        ))}
      </div>

      <div className="card-grid card-grid-2">
        {filtered.map(p => (
          <div key={p.id} className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
            <div
              onClick={() => setPreviewItem(p)}
              style={{
                height: 210,
                background: 'rgba(24, 26, 47, 0.7)',
                position: 'relative',
                cursor: 'pointer',
                overflow: 'hidden',
              }}
            >
              {p.imageUrl ? (
                <img
                  src={p.imageUrl}
                  alt={p.title}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                />
              ) : (
                <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <BrandMark name={p.title} variant="blue" size={44} />
                </div>
              )}
              <span className="badge badge-brick" style={{ position: 'absolute', top: 10, left: 10 }}>{p.tag}</span>
              {p.price && (
                <span className="badge badge-green" style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(24, 26, 47, 0.86)' }}>
                  {p.price}
                </span>
              )}
              <button
                type="button"
                aria-label="Preview image"
                onClick={(e) => { e.stopPropagation(); setPreviewItem(p); }}
                style={{
                  position: 'absolute', bottom: 10, right: 10,
                  background: 'rgba(24, 26, 47, 0.8)', color: '#fff',
                  border: '1px solid rgba(253, 164, 129, 0.35)', borderRadius: 6,
                  padding: '5px 8px', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.72rem',
                }}
              >
                <Maximize2 size={12} /> View
              </button>
            </div>

            <div style={{ padding: '14px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ fontWeight: 700, fontSize: '0.96rem', color: '#fff' }}>{p.title}</div>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', fontSize: '0.76rem', color: 'var(--col-mortar)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><MapPin size={12} /> {p.project}</span>
                {p.area && <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}><Tag size={12} /> {p.area}</span>}
              </div>
              {p.description && (
                <p style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.5, marginTop: 2 }}>
                  {p.description}
                </p>
              )}
              {p.amenities && p.amenities !== '-' && (
                <div style={{ fontSize: '0.74rem', color: '#FDA481', marginTop: 2 }}>
                  <strong>Amenities:</strong> {p.amenities}
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <span style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>{p.date}</span>
                <button type="button" className="btn btn-sm btn-danger" onClick={() => handleDelete(p.id)}>Delete</button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Upload / Add Media Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-box modal-compact" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">Upload Property / Site Image</div>
              <button className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close"><X size={16} /></button>
            </div>
            <form onSubmit={handleAdd}>
              <div className="modal-body">
                {/* Drag & Drop / File Picker */}
                <div
                  onDragOver={e => { e.preventDefault(); setDragActive(true); }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={e => {
                    e.preventDefault();
                    setDragActive(false);
                    handleFileRead(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  style={{
                    border: `1.5px dashed ${dragActive ? '#FDA481' : 'rgba(253,164,129,0.4)'}`,
                    borderRadius: 10,
                    padding: 12,
                    textAlign: 'center',
                    cursor: 'pointer',
                    background: dragActive ? 'rgba(180,24,45,0.16)' : 'rgba(24,26,47,0.45)',
                    marginBottom: 10,
                  }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    style={{ display: 'none' }}
                    onChange={e => handleFileRead(e.target.files?.[0])}
                  />
                  {form.imageUrl ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, textAlign: 'left' }}>
                      <img src={form.imageUrl} alt="Preview" style={{ width: 72, height: 54, objectFit: 'cover', borderRadius: 6, border: '1px solid rgba(255,255,255,0.2)' }} />
                      <div>
                        <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FDA481' }}>Image Ready</div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>Click or drop another image to replace</div>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, padding: '6px 0' }}>
                      <Upload size={20} color="#FDA481" />
                      <div style={{ fontSize: '0.8rem', fontWeight: 600 }}>Click or drag &amp; drop image here</div>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-on-dark-muted)' }}>Supports JPG, PNG, WEBP (max 4 MB)</div>
                    </div>
                  )}
                </div>

                <div className="form-row modal-grid-2">
                  <div className="form-group">
                    <label className="form-label">Title *</label>
                    <input className="form-control" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. 3 BHK Floor Plan" required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Category / Tag</label>
                    <select className="form-control" value={form.tag} onChange={e => setForm(f => ({ ...f, tag: e.target.value }))}>
                      {['Brochure', 'Floor Plan', 'Exterior', 'Interior', 'Amenities', 'Site Progress'].map(t => <option key={t}>{t}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-row modal-grid-3">
                  <div className="form-group">
                    <label className="form-label">Price</label>
                    <input className="form-control" value={form.price} onChange={e => setForm(f => ({ ...f, price: e.target.value }))} placeholder="₹85 Lakhs" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Area / Size</label>
                    <input className="form-control" value={form.area} onChange={e => setForm(f => ({ ...f, area: e.target.value }))} placeholder="1,250 Sq.Ft." />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Project</label>
                    <select className="form-control" value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))}>
                      {projects.map(pr => <option key={pr.id} value={pr.name}>{pr.name}</option>)}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Amenities / Highlights</label>
                  <input className="form-control" value={form.amenities} onChange={e => setForm(f => ({ ...f, amenities: e.target.value }))} placeholder="Gym, Rooftop Lounge, Covered Parking, 24/7 Security" />
                </div>

                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea className="form-control" style={{ minHeight: 54 }} value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Enter full property or site details..." />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save to Gallery</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full Image & Details Lightbox Modal */}
      {previewItem && (
        <div className="modal-overlay" onClick={() => setPreviewItem(null)} style={{ padding: 14 }}>
          <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 820, width: '95vw' }}>
            <div className="modal-header">
              <div className="modal-title">{previewItem.title}</div>
              <button className="btn-icon" onClick={() => setPreviewItem(null)} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body">
              <img
                src={previewItem.imageUrl}
                alt={previewItem.title}
                style={{ width: '100%', maxHeight: '55vh', objectFit: 'contain', borderRadius: 10, background: '#181A2F', marginBottom: 14 }}
              />
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 10 }}>
                <span className="badge badge-brick">{previewItem.tag}</span>
                {previewItem.price && <span className="badge badge-green">Price: {previewItem.price}</span>}
                {previewItem.area && <span className="badge badge-blue">Area: {previewItem.area}</span>}
                <span className="badge badge-grey">{previewItem.project}</span>
              </div>
              {previewItem.description && (
                <p style={{ fontSize: '0.86rem', color: 'var(--text-on-dark-muted)', lineHeight: 1.6, marginBottom: 8 }}>
                  {previewItem.description}
                </p>
              )}
              {previewItem.amenities && previewItem.amenities !== '-' && (
                <div style={{ fontSize: '0.82rem', color: '#FDA481' }}>
                  <strong>Amenities:</strong> {previewItem.amenities}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
