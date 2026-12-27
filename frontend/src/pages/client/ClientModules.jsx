import { useState, useRef, useEffect } from 'react';
import { Image, Maximize2, MapPin, Tag, X, Calendar, Clock, CheckCircle2, Compass, Download, Send, Bot, Mail, ChevronLeft, ChevronRight, Building2, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import BrandMark from '../../components/common/BrandMark';
import InfraDatePicker from '../../components/common/InfraDatePicker';
import ValidationHint from '../../components/common/ValidationHint';
import {
  isGmailAddress,
  isValidIndianPhone,
  GMAIL_ONLY_ERROR,
  PHONE_FORMAT_ERROR,
  GMAIL_PATTERN,
  INDIAN_PHONE_PATTERN,
  getGmailHint,
  getIndianPhoneHint,
  normalizeIndianPhoneInput,
} from '../../utils/sanitize';
import { answerClientQuestion, QUICK_CATEGORIES } from '../../data/chatbotKnowledge';

// ======== CLIENT DASHBOARD ========
export function ClientDashboard() {
  const { projects } = useApp();
  const { user } = useAuth();
  const myProject = projects[0];

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Client Portal</div>          <div className="page-subtitle">Welcome, {user?.name} — track your project progress</div>        </div>      </div>
      {myProject && (
        <>          <div className="card" style={{ marginBottom: 24, borderLeft: '4px solid var(--col-brick)' }}>            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>              <div>                <div style={{ fontSize: '1.1rem', fontWeight: 800 }}>{myProject.name}</div>                <div style={{ fontSize: '0.82rem', color: 'var(--text-on-dark-muted)', marginTop: 3 }}>{myProject.site} |  {myProject.type}</div>              </div>              <span className="badge badge-green">{myProject.status}</span>            </div>            <div style={{ marginBottom: 10 }}>              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 6 }}>                <span>Overall Progress</span>                <strong>{myProject.progress}%</strong>              </div>              <div className="progress-bar" style={{ height: 14 }}>                <div className="progress-fill" style={{ width: `${myProject.progress}%` }} />              </div>            </div>            <div style={{ display: 'flex', gap: 20, fontSize: '0.82rem', color: 'var(--text-on-dark-muted)', flexWrap: 'wrap', marginTop: 12 }}>              <span>Start: <strong>{myProject.startDate}</strong></span>              <span>Est. End: <strong>{myProject.endDate}</strong></span>              <span>Budget: <strong>₹{(myProject.budget / 100000).toFixed(0)}L</strong></span>              <span>‍ PM: <strong>{myProject.pm}</strong></span>            </div>          </div>
          <div className="card-grid card-grid-4" style={{ marginBottom: 24 }}>            {[
            { label: 'Days Active', val: '340', color: '' },
            { label: 'Progress', val: `${myProject.progress}%`, color: 'green' },
            { label: 'Budget Used', val: `${Math.round((myProject.spent / myProject.budget) * 100)}%`, color: 'yellow' },
            { label: 'Est. Days Left', val: '175', color: '' },
          ].map(s => (
            <div key={s.label} className={`stat-card ${s.color}`}>                <div className="stat-label">{s.label}</div>                <div className="stat-value" style={{ fontSize: '1.5rem' }}>{s.val}</div>              </div>))}
          </div>        </>)}
    </div>);
}

// ======== PROJECT DETAILS ========
export function ClientProjectDetails() {
  const { projects } = useApp();
  const project = projects[0];

  const MILESTONES = [
    { name: 'Site Preparation', date: '2024-01-20', status: 'done' },
    { name: 'Foundation Complete', date: '2024-03-15', status: 'done' },
    { name: 'Ground Floor Columns', date: '2024-05-10', status: 'done' },
    { name: 'First Floor Slab', date: '2024-07-01', status: 'done' },
    { name: 'Third Floor Slab', date: '2024-09-15', status: 'done' },
    { name: 'Roof Slab', date: '2025-01-10', status: 'active' },
    { name: 'Finishing Work', date: '2025-03-01', status: 'pending' },
    { name: 'Handover', date: '2025-06-30', status: 'pending' },
  ];

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">Project Details</div>          <div className="page-subtitle">{project?.name}</div>        </div>      </div>
      <div className="card-grid card-grid-2">        <div className="card">          <div className="card-title" style={{ marginBottom: 14 }}>Project Milestones</div>          <div style={{ position: 'relative' }}>            <div style={{ position: 'absolute', left: 10, top: 0, bottom: 0, width: 2, background: 'rgba(255,255,255,0.08)' }} />            {MILESTONES.map((m, i) => (
        <div key={i} style={{ display: 'flex', gap: 14, marginBottom: 14, paddingLeft: 28, position: 'relative' }}>                <div style={{
          position: 'absolute', left: 4, top: 2,
          width: 14, height: 14, borderRadius: '50%',
          background: m.status === 'done' ? 'var(--col-green)' : m.status === 'active' ? 'var(--col-brick)' : 'rgba(255,255,255,0.15)',
          border: `2px solid ${m.status === 'active' ? 'var(--col-safety)' : 'transparent'}`,
          boxShadow: m.status === 'active' ? '0 0 8px var(--col-safety)' : 'none',
        }} />                <div>                  <div style={{ fontWeight: m.status === 'active' ? 700 : 500, fontSize: '0.86rem', color: m.status === 'pending' ? 'var(--text-on-dark-muted)' : 'var(--text-on-dark)' }}>                    {m.status === 'done' ? ' ' : m.status === 'active' ? '▶ ' : '○ '}{m.name}
        </div>                  <div style={{ fontSize: '0.74rem', color: 'var(--text-on-dark-muted)' }}>{m.date}</div>                </div>              </div>))}
      </div>        </div>
        <div className="card">          <div className="card-title" style={{ marginBottom: 14 }}>ℹ Project Information</div>          {project && [
          ['Project', project.name],
          ['Type', project.type],
          ['Location', project.site],
          ['Project Manager', project.pm],
          ['Start Date', project.startDate],
          ['Expected Handover', project.endDate],
          ['Total Budget', `₹${(project.budget / 100000).toFixed(0)} Lakhs`],
          ['Amount Spent', `₹${(project.spent / 100000).toFixed(0)} Lakhs`],
        ].map(([k, v]) => (
          <div key={k} style={{ display: 'flex', gap: 12, padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.04)', fontSize: '0.84rem' }}>              <span style={{ color: 'var(--text-on-dark-muted)', width: 140, flexShrink: 0 }}>{k}</span>              <span style={{ fontWeight: 600 }}>{v}</span>            </div>))}
        </div>      </div>    </div>);
}

// ======== COMBINED GALLERY & DRAWINGS ========
function getClientGalleryImages(item) {
  if (!item) return [];
  const list = Array.isArray(item.imageUrls) && item.imageUrls.length > 0
    ? item.imageUrls
    : (item.imageUrl ? [item.imageUrl] : []);
  return list.filter(Boolean);
}

function ClientGalleryCard({ item, onOpen }) {
  const images = getClientGalleryImages(item);
  const [slideIdx, setSlideIdx] = useState(0);
  const safeIdx = slideIdx < images.length ? slideIdx : 0;
  const activeSrc = images[safeIdx] || '';

  return (
    <div
      className="card"
      style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
    >
      <div
        onClick={() => onOpen(item, safeIdx)}
        style={{
          height: 190,
          background: '#111528',
          position: 'relative',
          cursor: 'pointer',
          overflow: 'hidden',
        }}
      >
        <img
          src={activeSrc}
          alt={item.title}
          style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
        />
        <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <span
            className="badge badge-brick"
            style={{ fontSize: '0.68rem' }}
          >
            {item.tag}
          </span>
          {images.length > 1 && (
            <span
              className="badge"
              style={{
                fontSize: '0.68rem',
                background: 'rgba(13,16,32,0.82)',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              {safeIdx + 1} / {images.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); onOpen(item, safeIdx); }}
          aria-label="Preview full image"
          style={{
            position: 'absolute', top: 10, right: 10,
            width: 28, height: 28, borderRadius: 7,
            background: 'rgba(17,21,40,0.78)', color: '#fff',
            border: '1px solid rgba(255,255,255,0.2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            cursor: 'pointer',
          }}
        >
          <Maximize2 size={14} />
        </button>

        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIdx((prev) => (prev - 1 + images.length) % images.length);
              }}
              aria-label="Previous photo"
              style={{
                position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)',
                width: 28, height: 28, borderRadius: '50%', border: 'none', cursor: 'pointer',
                background: 'rgba(13,16,32,0.75)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSlideIdx((prev) => (prev + 1) % images.length);
              }}
              aria-label="Next photo"
              style={{
                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                width: 28, height: 28, borderRadius: '50%', border: 'none', cursor: 'pointer',
                background: 'rgba(13,16,32,0.75)', color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}
            >
              <ChevronRight size={14} />
            </button>
          </>
        )}
      </div>

      {images.length > 1 && (
        <div style={{
          display: 'flex',
          gap: 6,
          padding: '7px 12px',
          background: 'rgba(15,20,40,0.45)',
          borderBottom: '1px solid rgba(255,255,255,0.06)',
          overflowX: 'auto',
        }}>
          {images.map((src, idx) => (
            <button
              key={`${item.id}-cthumb-${idx}`}
              type="button"
              onClick={() => setSlideIdx(idx)}
              style={{
                width: 40,
                height: 28,
                padding: 0,
                borderRadius: 4,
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

      <div style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
        <div style={{ fontWeight: 800, fontSize: '0.94rem', color: 'var(--text-on-dark)', lineHeight: 1.3 }}>
          {item.title}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {item.price && <span className="badge badge-green">{item.price}</span>}
          {item.area && <span className="badge badge-blue">{item.area}</span>}
        </div>

        {item.description && (
          <p style={{ fontSize: '0.79rem', color: 'var(--text-on-dark-muted)', margin: 0, lineHeight: 1.45 }}>
            {item.description}
          </p>
        )}

        {item.amenities && item.amenities !== '-' && (
          <div style={{ fontSize: '0.75rem', color: 'var(--col-mortar-light)' }}>
            <strong>Amenities:</strong> {item.amenities}
          </div>
        )}

        <div style={{
          marginTop: 'auto', paddingTop: 8, borderTop: '1px solid rgba(255,255,255,0.06)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.74rem',
          color: 'var(--text-on-dark-muted)',
        }}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <MapPin size={12} /> {item.project}
          </span>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            style={{ padding: '4px 10px', fontSize: '0.72rem' }}
            onClick={() => onOpen(item, safeIdx)}
          >
            View {images.length > 1 ? `(${images.length})` : ''}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ClientGalleryAndDrawings() {
  const { galleries, projects } = useApp();
  const { showToast } = useAuth();
  const [sectionTab, setSectionTab] = useState('all'); // 'all' | 'gallery' | 'drawings'
  const [projectFilter, setProjectFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [selectedDrawing, setSelectedDrawing] = useState(null);
  const [previewState, setPreviewState] = useState({ item: null, slideIdx: 0 });

  const DRAWINGS = [
    { id: 1, name: 'Architectural Floor Plan — Ground Floor', type: 'Architectural', version: 'Rev-3', date: '2024-08-10', code: 'ARC-01' },
    { id: 2, name: 'RCC Structural Drawing — Foundation', type: 'Structural', version: 'Rev-2', date: '2024-03-05', code: 'STR-02' },
    { id: 3, name: 'Electrical Layout — Main Building', type: 'Electrical', version: 'Rev-1', date: '2024-06-20', code: 'ELC-03' },
    { id: 4, name: 'Plumbing Schematic — All Floors', type: 'Plumbing', version: 'Rev-2', date: '2024-07-15', code: 'PLM-04' },
    { id: 5, name: 'Site Plan — Full Layout', type: 'Site Plan', version: 'Rev-1', date: '2024-01-08', code: 'SIT-05' },
    { id: 6, name: 'Elevation — North & South Façade', type: 'Architectural', version: 'Rev-3', date: '2024-09-01', code: 'ELV-06' },
  ];

  const projectNames = ['all', ...new Set([...projects.map(pr => pr.name).filter(Boolean), ...galleries.map(p => p.project).filter(Boolean)])];
  const projectFiltered = projectFilter === 'all' ? galleries : galleries.filter(p => p.project === projectFilter);
  const tags = ['all', ...new Set(projectFiltered.map(p => p.tag).filter(Boolean))];
  const activeTag = tags.includes(tagFilter) ? tagFilter : 'all';
  const filteredGallery = activeTag === 'all' ? projectFiltered : projectFiltered.filter(p => p.tag === activeTag);
  const previewImages = getClientGalleryImages(previewState.item);
  const previewSafeIdx = previewState.slideIdx < previewImages.length ? previewState.slideIdx : 0;

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMark name="Gallery & Drawings" icon={Image} variant="blue" size={30} radius={9} />
            <span>Gallery &amp; Drawings</span>
          </div>
          <div className="page-subtitle">Admin-uploaded property visuals, floor plans, brochures, and technical CAD drawings</div>
        </div>
      </div>

      {/* Main View Switcher */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        {[
          { key: 'all', label: `All (${galleries.length + DRAWINGS.length})` },
          { key: 'gallery', label: `Project Gallery (${galleries.length})` },
          { key: 'drawings', label: `CAD Drawings (${DRAWINGS.length})` },
        ].map(tab => (
          <button
            key={tab.key}
            type="button"
            className={`btn btn-sm ${sectionTab === tab.key ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => setSectionTab(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Project Gallery Section */}
      {(sectionTab === 'all' || sectionTab === 'gallery') && (
        <div style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ fontWeight: 800, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <Image size={16} /> Project Gallery
              </div>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <Building2 size={14} style={{ color: 'var(--text-on-dark-muted)' }} />
                {projectNames.map(pName => (
                  <button
                    key={pName}
                    type="button"
                    className={`btn btn-sm ${projectFilter === pName ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => { setProjectFilter(pName); setTagFilter('all'); }}
                  >
                    {pName === 'all' ? `All Sites (${galleries.length})` : pName}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {tags.map(t => (
                <button
                  key={t}
                  type="button"
                  className={`btn btn-sm ${activeTag === t ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setTagFilter(t)}
                >
                  {t === 'all' ? `All Views (${projectFiltered.length})` : t}
                </button>
              ))}
            </div>
          </div>

          {filteredGallery.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 32, color: 'var(--text-on-dark-muted)' }}>
              No images available in this project / view category yet.
            </div>
          ) : (
            <div className="card-grid card-grid-3">
              {filteredGallery.map(p => (
                <ClientGalleryCard
                  key={p.id}
                  item={p}
                  onOpen={(item, idx) => setPreviewState({ item, slideIdx: idx || 0 })}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* CAD Drawings Section */}
      {(sectionTab === 'all' || sectionTab === 'drawings') && (
        <div>
          <div style={{ fontWeight: 800, fontSize: '0.96rem', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
            <Compass size={16} /> Technical CAD Drawings
          </div>
          <div className="card-grid card-grid-3">
            {DRAWINGS.map(d => (
              <div
                key={d.id}
                className="card"
                style={{
                  cursor: 'pointer',
                  border: selectedDrawing?.id === d.id ? '1px solid var(--col-brick)' : '1px solid rgba(255,255,255,0.07)',
                }}
                onClick={() => setSelectedDrawing(d)}
              >
                <div style={{
                  height: 92,
                  background: 'linear-gradient(135deg, #1a2030, #2a3040)',
                  borderRadius: 8,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  marginBottom: 12,
                  position: 'relative',
                  color: 'var(--col-mortar-light)',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 800,
                }}>
                  <Compass size={22} />
                  <span>{d.code}</span>
                  <span className="badge badge-brick" style={{ position: 'absolute', bottom: 6, right: 6, fontSize: '0.65rem' }}>{d.version}</span>
                </div>
                <div style={{ fontWeight: 700, fontSize: '0.84rem', marginBottom: 6 }}>{d.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-on-dark-muted)' }}>
                  <span className="badge badge-grey">{d.type}</span>
                  <span>{d.date}</span>
                </div>
                <button
                  type="button"
                  className="btn btn-sm btn-secondary"
                  style={{ width: '100%', marginTop: 10, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                  onClick={(e) => { e.stopPropagation(); showToast(`${d.name} (${d.version}) — PDF download started`, 'success'); }}
                >
                  <Download size={13} /> Download PDF
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {previewState.item && (
        <div className="modal-overlay" onClick={() => setPreviewState({ item: null, slideIdx: 0 })}>
          <div className="modal-box" style={{ maxWidth: 820 }} onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Tag size={16} />
                <span>{previewState.item.title}</span>
                {previewImages.length > 1 && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-on-dark-muted)', fontWeight: 500 }}>
                    ({previewSafeIdx + 1} / {previewImages.length})
                  </span>
                )}
              </div>
              <button className="btn-icon" onClick={() => setPreviewState({ item: null, slideIdx: 0 })} aria-label="Close"><X size={16} /></button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ position: 'relative', background: '#0e1120', borderRadius: 10, overflow: 'hidden', maxHeight: '55vh', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                {previewImages[previewSafeIdx] && (
                  <img
                    src={previewImages[previewSafeIdx]}
                    alt={previewState.item.title}
                    style={{ maxWidth: '100%', maxHeight: '55vh', objectFit: 'contain' }}
                  />
                )}
                {previewImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPreviewState(prev => ({
                        ...prev,
                        slideIdx: (previewSafeIdx - 1 + previewImages.length) % previewImages.length,
                      }))}
                      aria-label="Previous photo"
                      style={{
                        position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)',
                        width: 34, height: 34, borderRadius: '50%', border: 'none', cursor: 'pointer',
                        background: 'rgba(13,16,32,0.82)', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <ChevronLeft size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewState(prev => ({
                        ...prev,
                        slideIdx: (previewSafeIdx + 1) % previewImages.length,
                      }))}
                      aria-label="Next photo"
                      style={{
                        position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                        width: 34, height: 34, borderRadius: '50%', border: 'none', cursor: 'pointer',
                        background: 'rgba(13,16,32,0.82)', color: '#fff',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      <ChevronRight size={16} />
                    </button>
                  </>
                )}
              </div>
              {previewImages.length > 1 && (
                <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 4 }}>
                  {previewImages.map((src, idx) => (
                    <button
                      key={`clb-${idx}`}
                      type="button"
                      onClick={() => setPreviewState(prev => ({ ...prev, slideIdx: idx }))}
                      style={{
                        width: 72,
                        height: 50,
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
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                <span className="badge badge-brick">{previewState.item.tag}</span>
                {previewState.item.price && <span className="badge badge-green">Price: {previewState.item.price}</span>}
                {previewState.item.area && <span className="badge badge-blue">Area: {previewState.item.area}</span>}
                <span className="badge badge-grey">{previewState.item.project}</span>
              </div>
              {previewState.item.description && (
                <div style={{ fontSize: '0.86rem', color: 'var(--text-on-dark)', lineHeight: 1.55 }}>
                  {previewState.item.description}
                </div>
              )}
              {previewState.item.amenities && previewState.item.amenities !== '-' && (
                <div style={{ fontSize: '0.82rem', color: 'var(--text-on-dark-muted)' }}>
                  <strong style={{ color: 'var(--col-mortar-light)' }}>Amenities &amp; Highlights:</strong> {previewState.item.amenities}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function ViewDrawings() {
  return <ClientGalleryAndDrawings />;
}

export function ClientGallery() {
  return <ClientGalleryAndDrawings />;
}

// ======== AI CHATBOT (500+ QUESTIONS) ========
export function ClientChatbot() {
  const { projects, galleries, appointments } = useApp();
  const [selectedCat, setSelectedCat] = useState(0);
  const [messages, setMessages] = useState([
    {
      role: 'ai',
      text: 'Hello! I am your INFRATRACK AI Project Assistant trained on 500+ construction, pricing, floor plan, material, RERA, payment, and site-visit questions. Ask me anything below!',
    },
  ]);
  const [input, setInput] = useState('');
  const msgEndRef = useRef(null);

  function askQuestion(text) {
    const q = (text || input).trim();
    if (!q) return;
    setMessages(prev => [...prev, { role: 'user', text: q }]);
    if (!text) setInput('');
    const response = answerClientQuestion(q, { projects, galleries, appointments });
    setTimeout(() => {
      setMessages(prev => [...prev, { role: 'ai', text: response }]);
    }, 250);
  }

  useEffect(() => { msgEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMark name="AI Assistant" icon={Bot} variant="blue" size={30} radius={9} />
            <span>AI Project Assistant</span>
          </div>
          <div className="page-subtitle">500+ construction, pricing, floor plan, quality, RERA &amp; live project Q&amp;A</div>
        </div>
      </div>

      <div className="card-grid card-grid-2" style={{ alignItems: 'start' }}>
        <div className="card">
          <div className="card-title" style={{ marginBottom: 10 }}>Question Categories (500+ Topics)</div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
            {QUICK_CATEGORIES.map((cat, idx) => (
              <button
                key={cat.label}
                type="button"
                className={`btn btn-sm ${selectedCat === idx ? 'btn-primary' : 'btn-secondary'}`}
                onClick={() => setSelectedCat(idx)}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {QUICK_CATEGORIES[selectedCat].questions.map(q => (
              <button
                key={q}
                type="button"
                className="btn btn-secondary btn-sm"
                style={{ justifyContent: 'flex-start', textAlign: 'left', padding: '9px 12px' }}
                onClick={() => askQuestion(q)}
              >
                {q}
              </button>
            ))}
          </div>
        </div>

        <div className="card">
          <div style={{ height: 360, overflowY: 'auto', marginBottom: 14, display: 'flex', flexDirection: 'column', gap: 10, padding: 4 }}>
            {messages.map((m, i) => (
              <div key={i} className={`chat-msg ${m.role}`}>
                {m.role === 'ai' && (
                  <span style={{ fontWeight: 700, color: 'var(--col-safety)', display: 'block', marginBottom: 3, fontSize: '0.72rem' }}>
                    INFRATRACK AI
                  </span>
                )}
                {m.text}
              </div>
            ))}
            <div ref={msgEndRef} />
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <input
              className="form-control"
              value={input}
              onChange={e => setInput(e.target.value)}
              placeholder="Ask any of 500+ questions (e.g. 2 BHK price, cement grade, RERA, handover)..."
              onKeyDown={e => e.key === 'Enter' && askQuestion()}
            />
            <button type="button" className="btn btn-primary" onClick={() => askQuestion()} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Send size={14} /> Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ======== ENQUIRE PROJECT ========
export function ClientEnquiry() {
  const { addEnquiry, enquiries, projectTypes } = useApp();
  const { user, showToast } = useAuth();
  const activeTypeNames = (projectTypes || []).filter(t => t.isActive !== false).map(t => t.name).filter(Boolean);
  const enquiryTypeOptions = (projectTypes && projectTypes.length > 0)
    ? activeTypeNames
    : ['Residential', 'Commercial', 'Industrial', 'Infrastructure'];
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: '',
    type: enquiryTypeOptions[0] || '',
    budget: '',
    msg: '',
  });
  const [submitted, setSubmitted] = useState(false);

  const myEnquiries = enquiries.filter(
    e => !user?.name || e.name === user.name || e.email === user.email
  );

  function handleSubmit(e) {
    e.preventDefault();
    const targetEmail = form.email.trim() || user?.email || '';
    if (!isGmailAddress(targetEmail)) {
      showToast(GMAIL_ONLY_ERROR, 'error');
      return;
    }
    if (!isValidIndianPhone(form.phone)) {
      showToast(PHONE_FORMAT_ERROR, 'error');
      return;
    }
    addEnquiry({
      ...form,
      name: form.name.trim() || user?.name || 'Client',
      email: targetEmail,
    });
    setSubmitted(true);
    showToast('Enquiry sent to Admin & Project Manager!', 'success');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMark name="Enquire for Project" icon={Mail} variant="blue" size={30} radius={9} />
            <span>Enquire for Project</span>
          </div>
          <div className="page-subtitle">Submit a new project enquiry — sent directly to Admin &amp; Project Manager</div>
        </div>
      </div>

      <div className="card-grid card-grid-2" style={{ alignItems: 'start' }}>
        {!submitted ? (
          <div className="card">
            <form onSubmit={handleSubmit}>
              <div className="form-row form-row-2">
                <div className="form-group">
                  <label className="form-label">Full Name *</label>
                  <input className="form-control" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
                </div>
                <div className="form-group">
                  <label className="form-label">Email * (@gmail.com)</label>
                  <input
                    className="form-control"
                    type="email"
                    value={form.email}
                    onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                    pattern={GMAIL_PATTERN}
                    title={GMAIL_ONLY_ERROR}
                    placeholder="client@gmail.com"
                    required
                  />
                  <ValidationHint message={getGmailHint(form.email)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone * (10 digits, 6–9)</label>
                  <input
                    className="form-control"
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={form.phone}
                    onChange={e => setForm(f => ({ ...f, phone: normalizeIndianPhoneInput(e.target.value) }))}
                    pattern={INDIAN_PHONE_PATTERN}
                    title={PHONE_FORMAT_ERROR}
                    placeholder="9876543210"
                    required
                  />
                  <ValidationHint message={getIndianPhoneHint(form.phone)} />
                </div>
                <div className="form-group">
                  <label className="form-label">Project Type</label>
                  <select className="form-control" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                    {enquiryTypeOptions.map(t => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Estimated Budget (₹)</label>
                  <input className="form-control" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} placeholder="e.g. 50,00,000" />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Project Description *</label>
                <textarea className="form-control" value={form.msg} onChange={e => setForm(f => ({ ...f, msg: e.target.value }))} placeholder="Describe your project requirements..." required style={{ minHeight: 100 }} />
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>Submit Enquiry</button>
            </form>
          </div>
        ) : (
          <div className="card" style={{ textAlign: 'center', padding: 36 }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14, color: 'var(--col-green)' }}>
              <CheckCircle2 size={42} />
            </div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: 8 }}>Enquiry Submitted!</div>
            <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.85rem', lineHeight: 1.6 }}>
              Your enquiry is now visible in both the Admin and Project Manager portals. Our team will respond within 24 business hours.
            </div>
            <button
              className="btn btn-secondary"
              style={{ marginTop: 20 }}
              onClick={() => {
                setSubmitted(false);
                setForm(f => ({ ...f, budget: '', msg: '' }));
              }}
            >
              Submit Another Enquiry
            </button>
          </div>
        )}

        <div className="card">
          <div className="card-title" style={{ marginBottom: 14 }}>My Submitted Enquiries ({myEnquiries.length})</div>
          {myEnquiries.length === 0 ? (
            <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>No enquiries submitted yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {myEnquiries.map(enq => (
                <div key={enq.id} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <strong style={{ fontSize: '0.86rem' }}>{enq.type}</strong>
                    <span className={`badge ${
                      enq.status === 'Contacted'
                        ? 'badge-green'
                        : enq.status === 'Seen'
                          ? 'badge-yellow'
                          : enq.status === 'Resent'
                            ? 'badge-brick'
                            : enq.status === 'Closed'
                              ? 'badge-grey'
                              : 'badge-blue'
                    }`}>{enq.status}</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginBottom: 4 }}>{enq.date}{enq.budget ? ` • Budget: ₹${enq.budget}` : ''}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark)' }}>{enq.msg}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ======== BOOK APPOINTMENT & SLOTS (MIRRORS ADMIN SYSTEM) ========
export function BookAppointment() {
  const {
    addAppointment,
    deleteAppointment,
    appointments,
    slots,
    addSlot,
    deleteSlot,
    projects,
  } = useApp();
  const { user, showToast } = useAuth();
  const { settings } = useSettings();
  const requireApproval = settings?.workflows?.requireAppointmentApproval !== false;
  const allowCustomSlots = settings?.workflows?.allowClientCustomSlotRequests !== false;
  const AVAILABLE_TIMES = ['09:00 AM', '10:00 AM', '11:00 AM', '02:00 PM', '03:00 PM', '04:00 PM'];
  const defaultProject = projects[0]?.name || 'Skyline Tower Phase-1';
  const [bookingMode, setBookingMode] = useState('appointment'); // 'appointment' | 'slot'
  const effectiveBookingMode = allowCustomSlots ? bookingMode : 'appointment';
  const [form, setForm] = useState({ date: '', time: '10:00 AM', slotId: '', type: 'Site Visit', project: defaultProject, notes: '' });
  const [slotForm, setSlotForm] = useState({ date: '', timeFrom: '10:00', timeTo: '11:00', capacity: 2, type: 'Site Visit', project: defaultProject, notes: '' });
  const [bookedInfo, setBookedInfo] = useState(null);

  const clientEmailLower = String(user?.email || '').trim().toLowerCase();
  const isMine = (nameVal, emailVal) => {
    if (clientEmailLower && emailVal && String(emailVal).trim().toLowerCase() === clientEmailLower) return true;
    if (user?.name && nameVal && nameVal === user.name) return true;
    return !user?.name && nameVal === 'Client';
  };

  const myAppointments = appointments.filter(a => isMine(a.name, a.email));
  const mySlotRequests = slots.filter(s => isMine(s.requestedBy, s.requestedEmail));

  // Count non-rejected bookings against each approved open slot
  const slotBookedCounts = {};
  appointments.forEach(a => {
    if (!a.slotId || a.status === 'Rejected' || a.status === 'Cancelled') return;
    slotBookedCounts[a.slotId] = (slotBookedCounts[a.slotId] || 0) + 1;
  });

  const openApprovedSlots = slots.filter(s => (s.status === 'Approved' || s.status === 'Confirmed' || !s.status));

  function handlePickOpenSlot(slot) {
    const windowStr = `${slot.timeFrom} - ${slot.timeTo}`;
    setForm(f => ({
      ...f,
      slotId: String(slot.id),
      date: slot.date || f.date,
      time: windowStr,
      type: slot.type || f.type,
      project: slot.project && slot.project !== 'General' ? slot.project : f.project,
    }));
  }

  async function handleSubmitAppointment(e) {
    e.preventDefault();
    if (!form.date || !form.time) {
      showToast('Please select a preferred date and time slot', 'error');
      return;
    }
    const bookingStatus = requireApproval ? 'Pending' : 'Approved';
    await addAppointment({
      name: user?.name || 'Client',
      email: user?.email || '',
      slotId: form.slotId ? Number(form.slotId) : null,
      date: form.date,
      time: form.time,
      type: form.type,
      project: form.project || defaultProject,
      notes: form.notes,
      status: bookingStatus,
    });
    setBookedInfo({
      kind: 'Appointment',
      title: `${form.type} for ${form.project || defaultProject}`,
      when: `${form.date} at ${form.time}`,
      status: bookingStatus,
    });
    showToast(
      `Appointment ${requireApproval ? 'submitted (Pending Admin Approval)' : 'confirmed'} for ${form.date} at ${form.time}`,
      'success'
    );
  }

  async function handleSubmitSlotRequest(e) {
    e.preventDefault();
    if (!slotForm.date || !slotForm.timeFrom || !slotForm.timeTo) {
      showToast('Please select a date, start time, and end time', 'error');
      return;
    }
    if (slotForm.timeTo <= slotForm.timeFrom) {
      showToast('End time must be after start time', 'error');
      return;
    }
    await addSlot({
      date: slotForm.date,
      timeFrom: slotForm.timeFrom,
      timeTo: slotForm.timeTo,
      capacity: Math.max(1, Number(slotForm.capacity) || 1),
      type: slotForm.type,
      project: slotForm.project || defaultProject,
      requestedBy: user?.name || 'Client',
      requestedEmail: user?.email || '',
      notes: slotForm.notes,
      status: 'Pending',
    });
    setBookedInfo({
      kind: 'Slot Request',
      title: `${slotForm.type} Slot (${slotForm.project})`,
      when: `${slotForm.date} • ${slotForm.timeFrom} - ${slotForm.timeTo}`,
    });
    showToast('Slot booking request submitted in Pending state for Admin approval!', 'success');
  }

  function statusBadge(status) {
    if (status === 'Approved' || status === 'Confirmed') return 'badge-green';
    if (status === 'Completed') return 'badge-blue';
    if (status === 'Rejected') return 'badge-brick';
    if (status === 'Cancelled') return 'badge-grey';
    return 'badge-yellow';
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BrandMark name="Appointments & Slots" icon={Calendar} variant="peach" size={30} radius={9} />
            <span>Appointments &amp; Slot Booking</span>
          </div>
          <div className="page-subtitle">
            Book open admin-approved time slots, request custom slots or appointments (submitted in Pending state for Admin approval), and track approvals
          </div>
        </div>
      </div>

      {/* Mode Switcher */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 16 }}>
        <button
          type="button"
          className={`btn btn-sm ${bookingMode === 'appointment' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => { setBookingMode('appointment'); setBookedInfo(null); }}
        >
          <Calendar size={14} /> Book Appointment / Open Slot
        </button>
        {allowCustomSlots && (
          <button
            type="button"
            className={`btn btn-sm ${effectiveBookingMode === 'slot' ? 'btn-primary' : 'btn-secondary'}`}
            onClick={() => { setBookingMode('slot'); setBookedInfo(null); }}
          >
            <Clock size={14} /> Request Custom Time Slot
          </button>
        )}
      </div>

      <div className="card-grid card-grid-2" style={{ alignItems: 'start' }}>
        {bookedInfo ? (
          <div className="card" style={{ textAlign: 'center', padding: 36 }}>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14, color: 'var(--col-green)' }}>
              <CheckCircle2 size={42} />
            </div>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', marginBottom: 8 }}>{bookedInfo.kind} Submitted!</div>
            <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.85rem', lineHeight: 1.6, marginBottom: 16 }}>
              <strong>{bookedInfo.title}</strong><br />
              Scheduled for <strong>{bookedInfo.when}</strong>.<br />
              <span className={`badge ${bookedInfo.status === 'Approved' ? 'badge-green' : 'badge-yellow'}`} style={{ marginTop: 8, display: 'inline-block' }}>
                {bookedInfo.status === 'Approved' ? 'Approved' : 'Pending Admin Approval'}
              </span>
            </div>
            <button type="button" className="btn btn-secondary" onClick={() => setBookedInfo(null)}>Book Another</button>
          </div>
        ) : effectiveBookingMode === 'appointment' ? (
          <div className="card">
            {openApprovedSlots.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-on-dark-muted)', marginBottom: 8 }}>
                  Available Admin-Approved Slots (Click to Select)
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 175, overflowY: 'auto' }}>
                  {openApprovedSlots.map(s => {
                    const bookedCount = slotBookedCounts[s.id] || 0;
                    const cap = Math.max(1, Number(s.capacity) || 1);
                    const seatsLeft = Math.max(0, cap - bookedCount);
                    const isPicked = String(form.slotId) === String(s.id);
                    return (
                      <button
                        key={s.id}
                        type="button"
                        disabled={seatsLeft === 0}
                        onClick={() => handlePickOpenSlot(s)}
                        style={{
                          textAlign: 'left',
                          padding: '8px 12px',
                          borderRadius: 8,
                          cursor: seatsLeft === 0 ? 'not-allowed' : 'pointer',
                          background: isPicked ? 'rgba(37,116,169,0.22)' : 'rgba(255,255,255,0.03)',
                          border: `1px solid ${isPicked ? 'rgba(93,173,226,0.6)' : 'rgba(255,255,255,0.08)'}`,
                          color: 'var(--text-on-dark)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 8,
                          opacity: seatsLeft === 0 ? 0.55 : 1,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.82rem' }}>
                            {s.date} &middot; {s.timeFrom} – {s.timeTo}
                          </div>
                          <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>
                            {s.type} &middot; {s.project || 'General'}
                          </div>
                        </div>
                        <span className={`badge ${seatsLeft > 0 ? 'badge-green' : 'badge-grey'}`} style={{ fontSize: '0.68rem' }}>
                          {seatsLeft > 0 ? `${seatsLeft} / ${cap} Left` : 'Full'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <form onSubmit={handleSubmitAppointment}>
              <div className="form-row form-row-2">
                <div className="form-group">
                  <label className="form-label">Appointment Type</label>
                  <select className="form-control" value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))}>
                    {['Site Visit', 'Consultation', 'Project Review', 'Contract Signing', 'Meeting'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Project</label>
                  <select className="form-control" value={form.project} onChange={e => setForm(f => ({ ...f, project: e.target.value }))}>
                    {projects.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Preferred Date *</label>
                <InfraDatePicker
                  value={form.date}
                  minDate={new Date().toISOString().split('T')[0]}
                  onChange={(iso) => setForm(f => ({ ...f, date: iso }))}
                  ariaLabel="Preferred Date"
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Preferred Time *</label>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 6 }}>
                  {AVAILABLE_TIMES.map(slot => (
                    <button
                      key={slot}
                      type="button"
                      className={`btn btn-sm ${form.time === slot ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => setForm(f => ({ ...f, time: slot, slotId: '' }))}
                    >
                      {slot}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Notes (optional)</label>
                <textarea className="form-control" rows={2} value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} placeholder="Any specific questions or requirements..." />
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                Submit Appointment (Pending Approval)
              </button>
            </form>
          </div>
        ) : (
          <div className="card">
            <div className="card-title" style={{ marginBottom: 10 }}>Request Custom Time Slot</div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginTop: 0, marginBottom: 14 }}>
              Propose a custom site visit or consultation window. Your request will remain in <strong>Pending</strong> state until accepted by Admin.
            </p>
            <form onSubmit={handleSubmitSlotRequest}>
              <div className="form-row form-row-2">
                <div className="form-group">
                  <label className="form-label">Slot Type *</label>
                  <select className="form-control" value={slotForm.type} onChange={e => setSlotForm(f => ({ ...f, type: e.target.value }))}>
                    {['Site Visit', 'Consultation', 'Meeting', 'Project Review', 'Contract Signing'].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Project *</label>
                  <select className="form-control" value={slotForm.project} onChange={e => setSlotForm(f => ({ ...f, project: e.target.value }))}>
                    {projects.map(p => <option key={p.id} value={p.name}>{p.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Preferred Date *</label>
                  <InfraDatePicker
                    value={slotForm.date}
                    minDate={new Date().toISOString().split('T')[0]}
                    onChange={(iso) => setSlotForm(f => ({ ...f, date: iso }))}
                    ariaLabel="Slot Request Date"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Visitors / Seats *</label>
                  <input
                    className="form-control"
                    type="number"
                    min={1}
                    max={20}
                    value={slotForm.capacity}
                    onChange={e => setSlotForm(f => ({ ...f, capacity: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Start Time *</label>
                  <input
                    className="form-control"
                    type="time"
                    value={slotForm.timeFrom}
                    onChange={e => setSlotForm(f => ({ ...f, timeFrom: e.target.value }))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">End Time *</label>
                  <input
                    className="form-control"
                    type="time"
                    value={slotForm.timeTo}
                    onChange={e => setSlotForm(f => ({ ...f, timeTo: e.target.value }))}
                    required
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Agenda / Notes (optional)</label>
                <textarea
                  className="form-control"
                  rows={2}
                  value={slotForm.notes}
                  onChange={e => setSlotForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Purpose of custom time slot..."
                />
              </div>
              <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }}>
                Submit Slot Request (Pending Approval)
              </button>
            </form>
          </div>
        )}

        {/* Right Side: Live Mirrored Approval Status for Appointments & Slot Requests */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card">
            <div className="card-title" style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Calendar size={16} />
              <span>My Appointment Bookings ({myAppointments.length})</span>
            </div>
            {myAppointments.length === 0 ? (
              <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>No appointments booked yet.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {myAppointments.map(a => (
                  <div key={a.id} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <strong style={{ fontSize: '0.86rem' }}>{a.type}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className={`badge ${statusBadge(a.status)}`}>
                          {a.status === 'Confirmed' ? 'Approved' : a.status}
                        </span>
                        {a.status === 'Pending' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            style={{ padding: '2px 7px', fontSize: '0.68rem' }}
                            onClick={() => {
                              deleteAppointment(a.id);
                              showToast('Cancelled pending appointment request', 'info');
                            }}
                            title="Cancel Pending Request"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--col-mortar-light)', fontWeight: 600 }}>
                      {a.date} at {a.time}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                      {a.project}
                    </div>
                    {a.decisionNote && (
                      <div style={{ fontSize: '0.74rem', color: '#fbbf24', marginTop: 4 }}>
                        Admin Note: {a.decisionNote}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title" style={{ marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Clock size={16} />
              <span>My Slot Requests ({mySlotRequests.length})</span>
            </div>
            {mySlotRequests.length === 0 ? (
              <div style={{ color: 'var(--text-on-dark-muted)', fontSize: '0.84rem' }}>
                No custom slot requests submitted yet. Use &ldquo;Request Custom Time Slot&rdquo; if none of the open slots match your schedule.
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {mySlotRequests.map(s => (
                  <div key={s.id} style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.07)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <strong style={{ fontSize: '0.86rem' }}>{s.type} Slot</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className={`badge ${statusBadge(s.status)}`}>{s.status}</span>
                        {s.status === 'Pending' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            style={{ padding: '2px 7px', fontSize: '0.68rem' }}
                            onClick={() => {
                              deleteSlot(s.id);
                              showToast('Cancelled pending slot request', 'info');
                            }}
                            title="Cancel Pending Slot"
                          >
                            <Trash2 size={11} />
                          </button>
                        )}
                      </div>
                    </div>
                    <div style={{ fontSize: '0.78rem', color: 'var(--col-mortar-light)', fontWeight: 600 }}>
                      {s.date} &middot; {s.timeFrom} – {s.timeTo} (Seats: {s.capacity})
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                      {s.project || 'General'}{s.notes ? ` • ${s.notes}` : ''}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ======== CLIENT AI PROJECTS ========
export function AIProjects() {
  const { projects } = useApp();
  const project = projects[0];

  const remainingPct = project ? (100 - project.progress) / 100 : 0;
  const estCompletionDays = Math.round(remainingPct * 520);
  const estCostRemaining = project ? Math.round(project.budget - project.spent) : 0;
  const riskLevel = project?.progress < 50 ? 'Medium' : project?.progress < 80 ? 'Low' : 'Very Low';

  return (
    <div>      <div className="page-header">        <div>          <div className="page-title">AI Project Insights</div>          <div className="page-subtitle">AI-powered analysis of your project</div>        </div>      </div>
      <div className="card-grid card-grid-2" style={{ marginBottom: 20 }}>        <div className="card" style={{ background: 'linear-gradient(135deg, rgba(139,69,19,0.15), rgba(70,35,10,0.3))', border: '1px solid rgba(139,69,19,0.3)' }}>          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--col-mortar)', marginBottom: 8 }}>AI Completion Forecast</div>          <div style={{ fontSize: '1.8rem', fontWeight: 900, fontFamily: 'var(--font-mono)', color: 'var(--col-mortar-light)' }}>~{estCompletionDays} days</div>          <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginTop: 6 }}>to complete remaining {Math.round(remainingPct * 100)}% work</div>        </div>
        <div className="card" style={{ background: 'linear-gradient(135deg, rgba(74,124,89,0.15), rgba(37,62,45,0.3))', border: '1px solid rgba(74,124,89,0.3)' }}>          <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--col-mortar)', marginBottom: 8 }}>Remaining Cost Estimate</div>          <div style={{ fontSize: '1.8rem', fontWeight: 900, fontFamily: 'var(--font-mono)', color: '#8bc49c' }}>₹{(estCostRemaining / 100000).toFixed(1)}L</div>          <div style={{ fontSize: '0.8rem', color: 'var(--text-on-dark-muted)', marginTop: 6 }}>AI-predicted remaining project cost</div>        </div>      </div>
      <div className="card">        <div className="card-title" style={{ marginBottom: 16 }}>AI Risk Assessment</div>        <div style={{ display: 'flex', gap: 12, marginBottom: 16 }}>          {[
        { label: 'Delay Risk', level: riskLevel, score: 15 },
        { label: 'Cost Overrun Risk', level: 'Low', score: 20 },
        { label: 'Quality Risk', level: 'Very Low', score: 8 },
        { label: 'Safety Risk', level: 'Low', score: 12 },
      ].map(r => (
        <div key={r.label} style={{ flex: 1, minWidth: 120, padding: '12px', background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)', borderRadius: 8, textAlign: 'center' }}>              <div style={{ fontSize: '0.72rem', color: 'var(--text-on-dark-muted)', marginBottom: 8 }}>{r.label}</div>              <span className={`badge ${r.level === 'Very Low' ? 'badge-green' : r.level === 'Low' ? 'badge-blue' : r.level === 'Medium' ? 'badge-yellow' : 'badge-red'}`}>{r.level}</span>              <div style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'var(--font-mono)', color: 'var(--text-on-dark)', marginTop: 8 }}>{r.score}%</div>            </div>))}
      </div>        <div style={{ padding: '12px 14px', background: 'rgba(212,160,23,0.08)', border: '1px solid rgba(212,160,23,0.2)', borderRadius: 8, fontSize: '0.82rem', color: 'var(--col-safety)', lineHeight: 1.6 }}>           AI Assessment: Your project is performing well. No critical risks identified. Quality and safety metrics are within acceptable thresholds. Recommend maintaining current pace for on-time delivery.
        </div>      </div>    </div>);
}
