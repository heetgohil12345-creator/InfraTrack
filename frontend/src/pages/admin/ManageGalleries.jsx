import { useState, useRef, useMemo } from 'react';
import {
  Plus, Trash2, Upload, Eye, X, Tag, IndianRupee, MapPin,
  BedDouble, Maximize2, Image, Building2, ChevronLeft, ChevronRight,
  Pencil, Search, Layers, Check
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';
import { ManageAmenities } from './AdminModules';

const DEFAULT_VIEW_SUBCATEGORIES = [
  'Floor Plans',
  'Interior Views',
  'Infrastructure',
  'Rooftop Views',
  'Road Views',
  'Exterior',
  'Brochure',
  'Site Progress',
];

const CUSTOM_TAGS_STORAGE_KEY = 'infratrack_custom_gallery_tags_v1';

function loadCustomGalleryTags() {
  try {
    const raw = localStorage.getItem(CUSTOM_TAGS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [];
  } catch {
    return [];
  }
}

function getGalleryImages(item) {
  if (!item) return [];
  const list = Array.isArray(item.imageUrls) && item.imageUrls.length > 0
    ? item.imageUrls
    : (item.imageUrl ? [item.imageUrl] : []);
  return list.filter(Boolean);
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => resolve(ev.target.result);
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

function GalleryCard({ item, onPreview, onEdit, onDelete }) {
  const images = getGalleryImages(item);
  const [slideIdx, setSlideIdx] = useState(0);
  const safeIdx = slideIdx < images.length ? slideIdx : 0;
  const activeSrc = images[safeIdx] || '';

  const prevSlide = (e) => {
    e.stopPropagation();
    if (images.length < 2) return;
    setSlideIdx((prev) => (prev - 1 + images.length) % images.length);
  };

  const nextSlide = (e) => {
    e.stopPropagation();
    if (images.length < 2) return;
    setSlideIdx((prev) => (prev + 1) % images.length);
  };

  return (
    <div className="card" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div
        onClick={() => onPreview(item, safeIdx)}
        style={{
          height: 205,
          background: '#111528',
          position: 'relative',
          cursor: 'pointer',
          overflow: 'hidden',
        }}
      >
        {activeSrc ? (
          <img
            src={activeSrc}
            alt={item.title}
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform 0.25s' }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-on-dark-muted)', fontSize: '0.8rem' }}>
            No Image
          </div>
        )}

        <div style={{
          position: 'absolute',
          inset: 0,
          background: 'linear-gradient(180deg, rgba(10,12,24,0.55) 0%, rgba(10,12,24,0) 45%, rgba(10,12,24,0.65) 100%)',
          pointerEvents: 'none',
        }} />

        <div style={{ position: 'absolute', top: 10, left: 10, right: 98, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span className="badge badge-brick" style={{ fontSize: '0.68rem', boxShadow: '0 2px 6px rgba(0,0,0,0.45)' }}>
            {item.tag || 'Gallery'}
          </span>
          {images.length > 1 && (
            <span
              className="badge"
              style={{
                fontSize: '0.68rem',
                background: 'rgba(13,16,32,0.82)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.22)',
              }}
            >
              {safeIdx + 1} / {images.length} Photos
            </span>
          )}
        </div>

        <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', gap: 5 }}>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onPreview(item, safeIdx); }}
            title="Preview All Photos"
            style={{
              width: 28, height: 28, borderRadius: 7, border: 'none', cursor: 'pointer',
              background: 'rgba(13,16,32,0.82)', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Eye size={13} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onEdit(item); }}
            title="Edit Media & Images"
            style={{
              width: 28, height: 28, borderRadius: 7, border: 'none', cursor: 'pointer',
              background: 'rgba(37,99,235,0.88)', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Pencil size={12} />
          </button>
          <button
            type="button"
            onClick={(e) => { e.stopPropagation(); onDelete(item); }}
            title="Remove Media Set"
            style={{
              width: 28, height: 28, borderRadius: 7, border: 'none', cursor: 'pointer',
              background: 'rgba(220,38,38,0.88)', color: '#fff',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Trash2 size={12} />
          </button>
        </div>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={prevSlide}
              aria-label="Previous photo"
              style={{
                position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)',
                width: 28, height: 28, borderRadius: '50%', border: 'none', cursor: 'pointer',
                background: 'rgba(13,16,32,0.75)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              onClick={nextSlide}
              aria-label="Next photo"
              style={{
                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                width: 28, height: 28, borderRadius: '50%', border: 'none', cursor: 'pointer',
                background: 'rgba(13,16,32,0.75)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <ChevronRight size={15} />
            </button>
          </>
        )}

        {item.price && (
          <div style={{
            position: 'absolute', bottom: 10, left: 10,
            background: 'rgba(13,16,32,0.88)', border: '1px solid rgba(255,193,7,0.35)',
            borderRadius: 6, padding: '3px 9px', fontSize: '0.73rem', fontWeight: 700, color: '#fbbf24',
            display: 'flex', alignItems: 'center', gap: 4,
          }}>
            <IndianRupee size={11} /> {item.price}
          </div>
        )}
      </div>

      {images.length > 1 && (
        <div style={{
          display: 'flex',
          gap: 6,
          padding: '8px 12px',
          background: 'rgba(15, 20, 40, 0.45)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          overflowX: 'auto',
        }}>
          {images.map((src, idx) => (
            <button
              key={`${item.id}-thumb-${idx}`}
              type="button"
              onClick={() => setSlideIdx(idx)}
              style={{
                width: 44,
                height: 32,
                padding: 0,
                borderRadius: 5,
                overflow: 'hidden',
                cursor: 'pointer',
                flexShrink: 0,
                border: idx === safeIdx ? '2px solid var(--col-gold, #fbbf24)' : '1px solid rgba(255,255,255,0.16)',
                opacity: idx === safeIdx ? 1 : 0.72,
              }}
            >
              <img src={src} alt={`${item.title} ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
            </button>
          ))}
        </div>
      )}

      <div style={{ padding: '14px 16px', flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
          <div style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--text-on-dark)', lineHeight: 1.3 }}>
            {item.title}
          </div>
          {item.createdAt && (
            <span style={{ fontSize: '0.7rem', color: 'var(--text-on-dark-muted)', whiteSpace: 'nowrap', flexShrink: 0 }}>
              {item.createdAt}
            </span>
          )}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--col-gold, #fbbf24)', fontWeight: 600 }}>
            <MapPin size={12} /> {item.project}
          </span>
          {item.area && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Maximize2 size={11} /> {item.area}
            </span>
          )}
          {item.rooms && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <BedDouble size={11} /> {item.rooms}
            </span>
          )}
        </div>

        {item.description && (
          <div style={{
            fontSize: '0.79rem',
            color: 'var(--text-on-dark-muted)',
            lineHeight: 1.5,
            display: '-webkit-box',
            WebkitLineClamp: 3,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}>
            {item.description}
          </div>
        )}

        {item.highlights && item.highlights.length > 0 && (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 'auto', paddingTop: 4 }}>
            {item.highlights.slice(0, 4).map((h, i) => (
              <span
                key={i}
                style={{
                  fontSize: '0.67rem',
                  padding: '2px 7px',
                  borderRadius: 4,
                  background: 'rgba(255,255,255,0.06)',
                  color: 'var(--text-on-dark)',
                  border: '1px solid rgba(255,255,255,0.1)',
                }}
              >
                {h}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default function ManageGalleries({ initialTab = 'galleries' }) {
  const {
    galleries: photos,
    amenities,
    addGalleryItem,
    updateGalleryItem,
    deleteGalleryItem,
    projects,
  } = useApp();
  const { showToast } = useAuth();

  const [activeTab, setActiveTab] = useState(initialTab); // 'galleries' | 'amenities'
  const [projectFilter, setProjectFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [customTags, setCustomTags] = useState(loadCustomGalleryTags);
  const [addingCustomTag, setAddingCustomTag] = useState(false);
  const [newCustomTag, setNewCustomTag] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const [previewModal, setPreviewModal] = useState({ item: null, slideIdx: 0 });
  const [dragActive, setDragActive] = useState(false);
  const [urlInput, setUrlInput] = useState('');
  const fileRef = useRef(null);

  const defaultProjectName = projects[0]?.name || 'Skyline Tower Phase-1';
  const [form, setForm] = useState({
    title: '',
    project: defaultProjectName,
    tag: DEFAULT_VIEW_SUBCATEGORIES[0],
    price: '',
    area: '',
    rooms: '',
    description: '',
    highlights: '',
    imageUrls: [],
  });

  const allSubcategories = useMemo(() => {
    const existingTags = photos.map(p => p.tag).filter(Boolean);
    return Array.from(new Set([
      ...DEFAULT_VIEW_SUBCATEGORIES,
      ...customTags,
      ...existingTags,
    ]));
  }, [photos, customTags]);

  const projectNames = useMemo(() => {
    const managed = projects.map(p => p.name).filter(Boolean);
    const fromMedia = photos.map(p => p.project).filter(Boolean);
    return Array.from(new Set([...managed, ...fromMedia]));
  }, [projects, photos]);

  const projectMetaByName = useMemo(() => {
    const map = {};
    projects.forEach(p => {
      if (p.name) map[p.name] = p;
    });
    return map;
  }, [projects]);

  const totalPhotoCount = useMemo(
    () => photos.reduce((sum, item) => sum + getGalleryImages(item).length, 0),
    [photos]
  );

  const filteredPhotos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter(item => {
      if (projectFilter !== 'all' && item.project !== projectFilter) return false;
      if (tagFilter !== 'all' && item.tag !== tagFilter) return false;
      if (q) {
        const hay = `${item.title || ''} ${item.project || ''} ${item.tag || ''} ${item.description || ''} ${item.rooms || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [photos, projectFilter, tagFilter, searchQuery]);

  const groupedByProject = useMemo(() => {
    const keys = projectFilter === 'all' ? projectNames : [projectFilter];
    return keys
      .map(name => ({
        projectName: name,
        meta: projectMetaByName[name] || null,
        items: filteredPhotos.filter(p => p.project === name),
      }))
      .filter(group => {
        if (projectFilter !== 'all') return true;
        if (searchQuery.trim() || tagFilter !== 'all') return group.items.length > 0;
        return true;
      });
  }, [projectFilter, projectNames, projectMetaByName, filteredPhotos, searchQuery, tagFilter]);

  const openCreateModal = (prefillProject = null) => {
    const chosenProject = prefillProject || (projectFilter !== 'all' ? projectFilter : defaultProjectName);
    setEditingItem(null);
    setAddingCustomTag(false);
    setNewCustomTag('');
    setUrlInput('');
    setForm({
      title: '',
      project: chosenProject,
      tag: tagFilter !== 'all' ? tagFilter : DEFAULT_VIEW_SUBCATEGORIES[0],
      price: '',
      area: '',
      rooms: '',
      description: '',
      highlights: '',
      imageUrls: [],
    });
    setShowModal(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setAddingCustomTag(false);
    setNewCustomTag('');
    setUrlInput('');
    setForm({
      title: item.title || '',
      project: item.project || defaultProjectName,
      tag: item.tag || DEFAULT_VIEW_SUBCATEGORIES[0],
      price: item.price || '',
      area: item.area || '',
      rooms: item.rooms || '',
      description: item.description || '',
      highlights: Array.isArray(item.highlights) ? item.highlights.join(', ') : '',
      imageUrls: getGalleryImages(item),
    });
    setShowModal(true);
  };

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []).filter(f => f && f.type && f.type.startsWith('image/'));
    if (files.length === 0) {
      showToast('Please select valid image files (JPG, PNG, WEBP)', 'error');
      return;
    }
    try {
      const dataUrls = await Promise.all(files.map(readFileAsDataUrl));
      setForm(prev => ({
        ...prev,
        imageUrls: [...prev.imageUrls, ...dataUrls],
      }));
      showToast(`${dataUrls.length} photo${dataUrls.length > 1 ? 's' : ''} added to gallery set`);
    } catch {
      showToast('Could not read one or more selected images', 'error');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragActive(false);
    if (e.dataTransfer?.files?.length) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const handleAddImageUrl = () => {
    const cleaned = urlInput.trim();
    if (!cleaned) return;
    setForm(prev => ({
      ...prev,
      imageUrls: [...prev.imageUrls, cleaned],
    }));
    setUrlInput('');
  };

  const handleMakePrimary = (idx) => {
    if (idx === 0) return;
    setForm(prev => {
      const next = [...prev.imageUrls];
      const [chosen] = next.splice(idx, 1);
      next.unshift(chosen);
      return { ...prev, imageUrls: next };
    });
  };

  const handleRemoveFormImage = (idx) => {
    setForm(prev => ({
      ...prev,
      imageUrls: prev.imageUrls.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveCustomTag = () => {
    const clean = newCustomTag.trim();
    if (!clean) {
      showToast('Enter a subcategory name first', 'error');
      return;
    }
    if (!customTags.includes(clean) && !DEFAULT_VIEW_SUBCATEGORIES.includes(clean)) {
      const updated = [...customTags, clean];
      setCustomTags(updated);
      try {
        localStorage.setItem(CUSTOM_TAGS_STORAGE_KEY, JSON.stringify(updated));
      } catch {}
    }
    setForm(prev => ({ ...prev, tag: clean }));
    setNewCustomTag('');
    setAddingCustomTag(false);
    showToast(`View subcategory "${clean}" added`);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      showToast('Please enter a media title', 'error');
      return;
    }
    if (!form.project) {
      showToast('Please select a target project', 'error');
      return;
    }
    if (form.imageUrls.length === 0) {
      showToast('Please upload or attach at least one image', 'error');
      return;
    }

    const parsedHighlights = form.highlights
      ? form.highlights.split(',').map(s => s.trim()).filter(Boolean)
      : [];

    const payload = {
      title: form.title.trim(),
      project: form.project,
      tag: form.tag || DEFAULT_VIEW_SUBCATEGORIES[0],
      price: form.price.trim(),
      area: form.area.trim(),
      rooms: form.rooms.trim(),
      description: form.description.trim(),
      highlights: parsedHighlights,
      imageUrls: form.imageUrls,
      imageUrl: form.imageUrls[0],
    };

    if (editingItem) {
      await updateGalleryItem(editingItem.id, payload);
      showToast(`"${payload.title}" updated (${payload.imageUrls.length} photos)`);
    } else {
      await addGalleryItem(payload);
      showToast(`"${payload.title}" added to ${payload.project} (${payload.imageUrls.length} photos)`);
    }

    setShowModal(false);
    setEditingItem(null);
  };

  const handleDelete = (item) => {
    deleteGalleryItem(item.id);
    if (previewModal.item?.id === item.id) {
      setPreviewModal({ item: null, slideIdx: 0 });
    }
    showToast(`"${item.title}" removed from gallery`);
  };

  const previewImages = getGalleryImages(previewModal.item);
  const previewSafeIdx = previewModal.slideIdx < previewImages.length ? previewModal.slideIdx : 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="Galleries & Amenities" icon={Image} variant="red" size={32} />
            <span>Galleries &amp; Amenities</span>
          </div>
          <div className="page-subtitle">
            Project-wise multi-image media galleries, view subcategories &amp; site amenities catalog
          </div>
        </div>
        {activeTab === 'galleries' && (
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '7px 12px', borderRadius: 8,
              background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.1)',
              fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', fontWeight: 600,
            }}>
              <Layers size={14} style={{ color: 'var(--col-gold, #fbbf24)' }} />
              {photos.length} Sets &middot; {totalPhotoCount} Photos across {projectNames.length} Projects
            </div>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openCreateModal()}
              style={{ display: 'flex', alignItems: 'center', gap: 7 }}
            >
              <Plus size={15} /> Upload Multi-Photo Media
            </button>
          </div>
        )}
      </div>

      {/* Consolidated Navigation Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'galleries' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('galleries')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Image size={14} /> Project Media Galleries
          <span className="badge badge-blue" style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
            {photos.length}
          </span>
        </button>
        <button
          type="button"
          className={`btn btn-sm ${activeTab === 'amenities' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setActiveTab('amenities')}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <Building2 size={14} /> Site Amenities
          <span className="badge badge-blue" style={{ fontSize: '0.68rem', padding: '1px 6px' }}>
            {amenities?.length || 0}
          </span>
        </button>
      </div>

      {activeTab === 'amenities' ? (
        <ManageAmenities embedded />
      ) : (
        <>
          {/* Project Selector & Subcategory Filter Card */}
          <div className="card" style={{ padding: '14px 16px', marginBottom: 18 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 10 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-on-dark-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Building2 size={13} /> Filter by Project Site
              </div>
              <div style={{ position: 'relative', minWidth: 230, flex: '0 1 300px' }}>
                <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-on-dark-muted)' }} />
                <input
                  className="form-control"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search media, view type, project..."
                  style={{ paddingLeft: 32, paddingTop: 7, paddingBottom: 7, fontSize: '0.82rem' }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${projectFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setProjectFilter('all')}
              >
                All Sites ({photos.length})
              </button>
              {projectNames.map(pName => {
                const count = photos.filter(item => item.project === pName).length;
                const city = projectMetaByName[pName]?.location;
                return (
                  <button
                    key={pName}
                    type="button"
                    className={`btn btn-sm ${projectFilter === pName ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setProjectFilter(pName)}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <span>{pName}</span>
                    {city && <span style={{ opacity: 0.72, fontSize: '0.7rem' }}>&middot; {city}</span>}
                    <span className="badge badge-grey" style={{ fontSize: '0.67rem', padding: '1px 6px' }}>
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* View Subcategory Filter Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap', marginTop: 12, paddingTop: 12, borderTop: '1px solid rgba(255,255,255,0.08)' }}>
              <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-on-dark-muted)', display: 'inline-flex', alignItems: 'center', gap: 5, marginRight: 4 }}>
                <Tag size={12} /> View Subcategory:
              </span>
              <button
                type="button"
                className={`btn btn-sm ${tagFilter === 'all' ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setTagFilter('all')}
                style={{ fontSize: '0.74rem', padding: '4px 10px' }}
              >
                All Views
              </button>
              {allSubcategories.map(tag => {
                const count = photos.filter(p => (projectFilter === 'all' || p.project === projectFilter) && p.tag === tag).length;
                return (
                  <button
                    key={tag}
                    type="button"
                    className={`btn btn-sm ${tagFilter === tag ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setTagFilter(tag)}
                    style={{ fontSize: '0.74rem', padding: '4px 10px', opacity: count === 0 && tagFilter !== tag ? 0.65 : 1 }}
                  >
                    {tag} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Project-Categorized Gallery Grid */}
          {groupedByProject.length === 0 || filteredPhotos.length === 0 ? (
            <div className="card" style={{ padding: 48, textAlign: 'center' }}>
              <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
                <BrandMark name="Galleries" icon={Image} variant="red" size={42} />
              </div>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-on-dark)' }}>
                No matching gallery media found
              </div>
              <p style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem', marginTop: 4 }}>
                Upload floor plans, interior views, infrastructure progress, rooftop views, or road corridor photos for your selected project.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                style={{ marginTop: 10 }}
                onClick={() => openCreateModal()}
              >
                <Plus size={14} /> Upload Media Set
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
              {groupedByProject.map(group => {
                const groupPhotoTotal = group.items.reduce((acc, it) => acc + getGalleryImages(it).length, 0);
                return (
                  <section key={group.projectName} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 10,
                        padding: '10px 14px',
                        borderRadius: 10,
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(255,255,255,0.08)',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                        <Building2 size={17} style={{ color: 'var(--col-gold, #fbbf24)' }} />
                        <h2 style={{ fontSize: '0.98rem', fontWeight: 800, margin: 0, color: 'var(--text-on-dark)' }}>
                          {group.projectName}
                        </h2>
                        {group.meta?.location && (
                          <span className="badge badge-blue" style={{ fontSize: '0.7rem' }}>
                            <MapPin size={10} style={{ marginRight: 4 }} /> {group.meta.location}
                          </span>
                        )}
                        {group.meta?.status && (
                          <span
                            className={`badge ${group.meta.status === 'Active' ? 'badge-green' : group.meta.status === 'Completed' ? 'badge-blue' : 'badge-yellow'}`}
                            style={{ fontSize: '0.7rem' }}
                          >
                            {group.meta.status}
                          </span>
                        )}
                        <span style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', fontWeight: 600 }}>
                          {group.items.length} media set{group.items.length !== 1 ? 's' : ''} &middot; {groupPhotoTotal} photo{groupPhotoTotal !== 1 ? 's' : ''}
                        </span>
                      </div>

                      <button
                        type="button"
                        className="btn btn-sm btn-secondary"
                        onClick={() => openCreateModal(group.projectName)}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
                      >
                        <Plus size={13} /> Upload to Site
                      </button>
                    </div>

                    {group.items.length === 0 ? (
                      <div className="card" style={{ padding: 24, textAlign: 'center', color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>
                        No media sets uploaded for {group.projectName} yet. Click <strong>Upload to Site</strong> above to add photos.
                      </div>
                    ) : (
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: 16 }}>
                        {group.items.map(item => (
                          <GalleryCard
                            key={item.id}
                            item={item}
                            onPreview={(it, idx) => setPreviewModal({ item: it, slideIdx: idx || 0 })}
                            onEdit={openEditModal}
                            onDelete={handleDelete}
                          />
                        ))}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}

          {/* Add / Edit Multi-Image Gallery Modal */}
          {showModal && (
            <div className="modal-overlay" onClick={() => setShowModal(false)}>
              <div className="modal-box" style={{ maxWidth: 660 }} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                  <div className="modal-title">
                    {editingItem ? 'Edit Media Set & Photos' : 'Upload Project Media Set'}
                  </div>
                  <button type="button" className="btn-icon" onClick={() => setShowModal(false)} aria-label="Close">
                    <X size={16} />
                  </button>
                </div>

                <form onSubmit={handleSubmit}>
                  <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14, maxHeight: '72vh', overflowY: 'auto' }}>
                    {/* Multi-Image Drop Zone */}
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <label className="form-label" style={{ margin: 0 }}>
                          Project Photos * ({form.imageUrls.length} attached)
                        </label>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)' }}>
                          Supports multiple files (JPG, PNG, WEBP)
                        </span>
                      </div>

                      <div
                        onDragOver={e => { e.preventDefault(); setDragActive(true); }}
                        onDragLeave={() => setDragActive(false)}
                        onDrop={handleDrop}
                        onClick={() => fileRef.current?.click()}
                        style={{
                          border: `2px dashed ${dragActive ? 'var(--col-gold, #fbbf24)' : 'rgba(255,255,255,0.22)'}`,
                          borderRadius: 10,
                          padding: 18,
                          textAlign: 'center',
                          cursor: 'pointer',
                          background: dragActive ? 'rgba(251,191,36,0.08)' : 'rgba(255,255,255,0.03)',
                          transition: 'all 0.2s',
                        }}
                      >
                        <Upload size={26} style={{ color: 'var(--col-gold, #fbbf24)', marginBottom: 6 }} />
                        <div style={{ fontWeight: 700, fontSize: '0.86rem', color: 'var(--text-on-dark)' }}>
                          Click or drag &amp; drop multiple photos here
                        </div>
                        <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                          You can select several images at once or append more batches later
                        </div>
                        <input
                          ref={fileRef}
                          type="file"
                          accept="image/*"
                          multiple
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            handleFilesSelected(e.target.files);
                            e.target.value = '';
                          }}
                        />
                      </div>

                      {/* Optional Image URL Input */}
                      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                        <input
                          className="form-control"
                          value={urlInput}
                          onChange={(e) => setUrlInput(e.target.value)}
                          placeholder="Or paste an image URL / asset path (e.g. /gallery/interior-living.jpg)..."
                          style={{ flex: 1, fontSize: '0.8rem' }}
                        />
                        <button type="button" className="btn btn-sm btn-secondary" onClick={handleAddImageUrl}>
                          Add URL
                        </button>
                      </div>

                      {/* Attached Image Thumbnails */}
                      {form.imageUrls.length > 0 && (
                        <div style={{
                          display: 'grid',
                          gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))',
                          gap: 8,
                          marginTop: 10,
                          padding: 10,
                          borderRadius: 8,
                          background: 'rgba(13,16,32,0.45)',
                          border: '1px solid rgba(255,255,255,0.1)',
                        }}>
                          {form.imageUrls.map((src, idx) => (
                            <div
                              key={`form-img-${idx}`}
                              style={{
                                position: 'relative',
                                borderRadius: 6,
                                overflow: 'hidden',
                                border: idx === 0 ? '2px solid var(--col-gold, #fbbf24)' : '1px solid rgba(255,255,255,0.16)',
                                background: '#0e1120',
                              }}
                            >
                              <img src={src} alt={`Upload ${idx + 1}`} style={{ width: '100%', height: 74, objectFit: 'cover', display: 'block' }} />
                              <div style={{
                                position: 'absolute', bottom: 4, left: 4, right: 4,
                                display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4,
                              }}>
                                {idx === 0 ? (
                                  <span style={{
                                    fontSize: '0.62rem', fontWeight: 700, padding: '1px 5px',
                                    borderRadius: 4, background: '#f59e0b', color: '#111',
                                    display: 'inline-flex', alignItems: 'center', gap: 3,
                                  }}>
                                    <Check size={9} /> Cover
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleMakePrimary(idx)}
                                    style={{
                                      fontSize: '0.62rem', fontWeight: 600, padding: '1px 5px',
                                      borderRadius: 4, border: 'none', cursor: 'pointer',
                                      background: 'rgba(13,16,32,0.84)', color: '#fff',
                                    }}
                                  >
                                    Set Cover
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveFormImage(idx)}
                                  title="Remove photo"
                                  style={{
                                    width: 18, height: 18, borderRadius: 4, border: 'none', cursor: 'pointer',
                                    background: 'rgba(220,38,38,0.9)', color: '#fff',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  }}
                                >
                                  <X size={10} />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Title + Project */}
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Media Title *</label>
                        <input
                          className="form-control"
                          value={form.title}
                          onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
                          placeholder="e.g., Executive Interior Lounge & Terrace"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Project Site *</label>
                        <select
                          className="form-control"
                          value={form.project}
                          onChange={e => setForm(prev => ({ ...prev, project: e.target.value }))}
                          required
                        >
                          {projectNames.map(pName => (
                            <option key={pName} value={pName}>
                              {pName}{projectMetaByName[pName]?.location ? ` (${projectMetaByName[pName].location})` : ''}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* View Subcategory with Inline Add + Price / Valuation */}
                    <div className="form-row">
                      <div className="form-group">
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                          <label className="form-label" style={{ margin: 0 }}>View Subcategory *</label>
                          <button
                            type="button"
                            onClick={() => setAddingCustomTag(prev => !prev)}
                            style={{
                              background: 'none', border: 'none', padding: 0, cursor: 'pointer',
                              fontSize: '0.72rem', fontWeight: 700, color: 'var(--col-gold, #fbbf24)',
                            }}
                          >
                            {addingCustomTag ? 'Cancel' : '+ Add View Category'}
                          </button>
                        </div>

                        {addingCustomTag ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <input
                              className="form-control"
                              value={newCustomTag}
                              onChange={e => setNewCustomTag(e.target.value)}
                              placeholder="e.g., Landscape Garden"
                              style={{ flex: 1 }}
                            />
                            <button type="button" className="btn btn-sm btn-primary" onClick={handleSaveCustomTag}>
                              Save
                            </button>
                          </div>
                        ) : (
                          <select
                            className="form-control"
                            value={form.tag}
                            onChange={e => setForm(prev => ({ ...prev, tag: e.target.value }))}
                          >
                            {allSubcategories.map(tag => (
                              <option key={tag} value={tag}>{tag}</option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div className="form-group">
                        <label className="form-label">Price / Budget Scope</label>
                        <input
                          className="form-control"
                          value={form.price}
                          onChange={e => setForm(prev => ({ ...prev, price: e.target.value }))}
                          placeholder="e.g., Rs. 88L Onwards / Infra Phase-2"
                        />
                      </div>
                    </div>

                    {/* Dimensions / Spec */}
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Area / Corridor Span</label>
                        <input
                          className="form-control"
                          value={form.area}
                          onChange={e => setForm(prev => ({ ...prev, area: e.target.value }))}
                          placeholder="e.g., 1,680 Sq.Ft / 1.4 KM Span"
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Zone / Configuration</label>
                        <input
                          className="form-control"
                          value={form.rooms}
                          onChange={e => setForm(prev => ({ ...prev, rooms: e.target.value }))}
                          placeholder="e.g., 3 BHK + Deck / Pier P14-P22"
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label className="form-label">Key Highlights (comma-separated)</label>
                      <input
                        className="form-control"
                        value={form.highlights}
                        onChange={e => setForm(prev => ({ ...prev, highlights: e.target.value }))}
                        placeholder="e.g., Italian Marble, Double Height Lobby, LED Floodlights"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">Description &amp; Engineering Notes</label>
                      <textarea
                        className="form-control"
                        rows={3}
                        value={form.description}
                        onChange={e => setForm(prev => ({ ...prev, description: e.target.value }))}
                        placeholder="Describe materials, structural stage, views, amenities, and site progress..."
                      />
                    </div>
                  </div>

                  <div className="modal-footer">
                    <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                      Cancel
                    </button>
                    <button type="submit" className="btn btn-primary">
                      {editingItem ? 'Save Changes' : `Upload Media Set (${form.imageUrls.length})`}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Multi-Image Lightbox Preview Modal */}
          {previewModal.item && (
            <div className="modal-overlay" onClick={() => setPreviewModal({ item: null, slideIdx: 0 })}>
              <div className="modal-box" style={{ maxWidth: 840 }} onClick={e => e.stopPropagation()}>
                <div className="modal-header">
                  <div>
                    <div className="modal-title">{previewModal.item.title}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 2 }}>
                      <span style={{ color: 'var(--col-gold, #fbbf24)', fontWeight: 700 }}>{previewModal.item.project}</span>
                      <span>&middot;</span>
                      <span>{previewModal.item.tag}</span>
                      {previewImages.length > 0 && (
                        <>
                          <span>&middot;</span>
                          <span>Photo {previewSafeIdx + 1} of {previewImages.length}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button
                      type="button"
                      className="btn btn-sm btn-secondary"
                      onClick={() => {
                        const target = previewModal.item;
                        setPreviewModal({ item: null, slideIdx: 0 });
                        openEditModal(target);
                      }}
                    >
                      <Pencil size={12} /> Edit Set
                    </button>
                    <button type="button" className="btn-icon" onClick={() => setPreviewModal({ item: null, slideIdx: 0 })} aria-label="Close">
                      <X size={16} />
                    </button>
                  </div>
                </div>

                <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                  <div style={{
                    position: 'relative',
                    background: '#0b0e1c',
                    borderRadius: 10,
                    overflow: 'hidden',
                    minHeight: 280,
                    maxHeight: '55vh',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                    {previewImages[previewSafeIdx] && (
                      <img
                        src={previewImages[previewSafeIdx]}
                        alt={previewModal.item.title}
                        style={{ maxWidth: '100%', maxHeight: '55vh', objectFit: 'contain' }}
                      />
                    )}

                    {previewImages.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewModal(prev => ({
                            ...prev,
                            slideIdx: (previewSafeIdx - 1 + previewImages.length) % previewImages.length,
                          }))}
                          aria-label="Previous photo"
                          style={{
                            position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
                            width: 36, height: 36, borderRadius: '50%', border: 'none', cursor: 'pointer',
                            background: 'rgba(13,16,32,0.82)', color: '#fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}
                        >
                          <ChevronLeft size={18} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewModal(prev => ({
                            ...prev,
                            slideIdx: (previewSafeIdx + 1) % previewImages.length,
                          }))}
                          aria-label="Next photo"
                          style={{
                            position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)',
                            width: 36, height: 36, borderRadius: '50%', border: 'none', cursor: 'pointer',
                            background: 'rgba(13,16,32,0.82)', color: '#fff',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}
                        >
                          <ChevronRight size={18} />
                        </button>
                      </>
                    )}
                  </div>

                  {previewImages.length > 1 && (
                    <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                      {previewImages.map((src, idx) => (
                        <button
                          key={`lb-${idx}`}
                          type="button"
                          onClick={() => setPreviewModal(prev => ({ ...prev, slideIdx: idx }))}
                          style={{
                            width: 78,
                            height: 54,
                            padding: 0,
                            borderRadius: 6,
                            overflow: 'hidden',
                            cursor: 'pointer',
                            flexShrink: 0,
                            border: idx === previewSafeIdx ? '2px solid var(--col-gold, #fbbf24)' : '1px solid rgba(255,255,255,0.18)',
                            opacity: idx === previewSafeIdx ? 1 : 0.65,
                          }}
                        >
                          <img src={src} alt={`Slide ${idx + 1}`} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                        </button>
                      ))}
                    </div>
                  )}

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
                    <span className="badge badge-brick">{previewModal.item.tag}</span>
                    {previewModal.item.price && <span className="badge badge-green">{previewModal.item.price}</span>}
                    {previewModal.item.area && <span className="badge badge-blue">{previewModal.item.area}</span>}
                    {previewModal.item.rooms && <span className="badge badge-grey">{previewModal.item.rooms}</span>}
                  </div>

                  {previewModal.item.description && (
                    <p style={{ fontSize: '0.88rem', color: 'var(--text-on-dark)', lineHeight: 1.6, margin: 0 }}>
                      {previewModal.item.description}
                    </p>
                  )}

                  {previewModal.item.highlights?.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      {previewModal.item.highlights.map((h, i) => (
                        <span key={i} className="badge badge-blue" style={{ fontSize: '0.72rem' }}>{h}</span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
