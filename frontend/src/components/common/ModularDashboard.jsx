import { useState } from 'react';
import { Search, MapPin, Plus, X, RotateCcw } from 'lucide-react';
import BrandMark from './BrandMark';

export function ExecutiveHeader({ icon, variant = 'blue', title, subtitle, actions = null }) {
  return (
    <header className="reports-sticky-header">
      <div>
        <div className="page-title">
          <BrandMark name={title} icon={icon} variant={variant} size={34} />
          <span>{title}</span>
        </div>
        {subtitle && <div className="page-subtitle">{subtitle}</div>}
      </div>
      {actions && <div className="reports-sticky-actions">{actions}</div>}
    </header>
  );
}

export function ExecutiveFilterBar({
  search,
  onSearchChange,
  searchPlaceholder = 'Search records...',
  locationValue,
  onLocationChange,
  locations = [],
  locationGroups = null,
  locationLabel = 'Location Filter',
  canAddLocation = false,
  onAddLocation,
  scopePills = null,
  chips = null,
  chipsClassName = 'reports-chips-centered',
  extraControls = null,
  onReset = null,
}) {
  const [addingLocation, setAddingLocation] = useState(false);
  const [newLocation, setNewLocation] = useState('');
  const hasGroupedLocations = Array.isArray(locationGroups) && locationGroups.some(g => g.options?.length > 0);
  const hasLocations = locations.length > 0 || hasGroupedLocations;

  function handleSaveLocation() {
    if (!onAddLocation) return;
    const ok = onAddLocation(newLocation);
    if (ok !== false) {
      setNewLocation('');
      setAddingLocation(false);
    }
  }

  return (
    <section className="card" style={{ padding: '22px 26px' }}>
      {(scopePills || onReset) && (
        <div className="reports-scope-bar" style={{ marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center' }}>
            {scopePills}
          </div>
          {onReset && (
            <button type="button" className="btn btn-sm btn-secondary" onClick={onReset}>
              <RotateCcw size={13} /> Reset Filters
            </button>
          )}
        </div>
      )}

      {chips && (
        <div className={chipsClassName} style={{ marginBottom: 18 }}>
          {chips}
        </div>
      )}

      <div className="reports-controls-row">
        {hasLocations && onLocationChange && (
          <div className="form-group" style={{ marginBottom: 0, minWidth: 220, flex: '0 1 260px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6, gap: 8 }}>
              <label className="form-label" style={{ marginBottom: 0, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={12} /> {locationLabel}
              </label>
              {canAddLocation && onAddLocation && (
                <button
                  type="button"
                  className={`btn btn-sm ${addingLocation ? 'btn-secondary' : 'btn-primary'}`}
                  onClick={() => setAddingLocation(v => !v)}
                  title="Add a new site location"
                  style={{ padding: '3px 10px', fontSize: '0.72rem', borderRadius: 6 }}
                >
                  {addingLocation ? <X size={12} /> : <Plus size={12} />}
                  <span>{addingLocation ? 'Cancel' : 'Add'}</span>
                </button>
              )}
            </div>
            <select
              className="form-control"
              aria-label={locationLabel}
              value={locationValue}
              onChange={e => onLocationChange(e.target.value)}
              style={{ height: 40 }}
            >
              <option value="all">All Locations</option>
              {hasGroupedLocations
                ? locationGroups.map(grp => (
                    grp.options?.length > 0 && (
                      <optgroup key={grp.label} label={grp.label}>
                        {grp.options.map(loc => (
                          <option key={`${grp.label}-${loc}`} value={loc}>{loc}</option>
                        ))}
                      </optgroup>
                    )
                  ))
                : locations.map(loc => (
                    <option key={loc} value={loc}>{loc}</option>
                  ))}
            </select>
          </div>
        )}

        {extraControls}

        <div className="form-group" style={{ marginBottom: 0, flex: '1 1 260px', minWidth: 220 }}>
          <label className="form-label" style={{ marginBottom: 6, display: 'inline-flex', alignItems: 'center', gap: 5 }}>
            <Search size={12} /> Live Search
          </label>
          <div className="search-bar" style={{ height: 40, margin: 0 }}>
            <Search size={15} color="var(--text-on-dark-muted)" />
            <input
              placeholder={searchPlaceholder}
              value={search}
              onChange={e => onSearchChange(e.target.value)}
              aria-label={searchPlaceholder}
            />
            {search && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label="Clear search"
                style={{ background: 'none', border: 'none', color: 'var(--text-on-dark-muted)', display: 'inline-flex', padding: 2, cursor: 'pointer' }}
              >
                <X size={13} />
              </button>
            )}
          </div>
        </div>
      </div>

      {canAddLocation && addingLocation && onAddLocation && (
        <div
          style={{
            marginTop: 14,
            padding: '12px 14px',
            borderRadius: 10,
            background: 'rgba(55, 65, 92, 0.24)',
            border: '1px solid var(--border-dark)',
            display: 'flex',
            gap: 10,
            flexWrap: 'wrap',
            alignItems: 'center',
          }}
        >
          <MapPin size={15} color="var(--col-mortar)" />
          <input
            className="form-control"
            value={newLocation}
            onChange={e => setNewLocation(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveLocation();
              }
            }}
            placeholder="Enter new site or physical location name..."
            maxLength={120}
            style={{ flex: 1, minWidth: 220 }}
          />
          <button type="button" className="btn btn-sm btn-primary" onClick={handleSaveLocation}>
            <Plus size={14} /> Save Location
          </button>
        </div>
      )}
    </section>
  );
}

export function ModularItemCard({
  title,
  subtitle,
  badgeText,
  badgeClass = 'badge-blue',
  onBadgeClick = null,
  extraBadges = null,
  extra = null,
  meta = [],
  actions = null,
  editBody = null,
  highlight = false,
}) {
  return (
    <div
      className="reports-item-card"
      style={highlight ? { borderColor: 'rgba(253, 164, 129, 0.45)', background: 'rgba(55, 65, 92, 0.28)' } : undefined}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: '0.96rem', lineHeight: 1.32, wordBreak: 'break-word' }}>{title}</div>
          {subtitle && (
            <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)', marginTop: 3, wordBreak: 'break-word' }}>
              {subtitle}
            </div>
          )}
        </div>
        {badgeText && (
          onBadgeClick ? (
            <button
              type="button"
              className={`badge ${badgeClass}`}
              onClick={onBadgeClick}
              style={{ flexShrink: 0, cursor: 'pointer' }}
            >
              {badgeText}
            </button>
          ) : (
            <span className={`badge ${badgeClass}`} style={{ flexShrink: 0 }}>{badgeText}</span>
          )
        )}
      </div>

      {extraBadges && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {extraBadges}
        </div>
      )}

      {editBody ? (
        editBody
      ) : (
        <>
          {extra}
          {meta.length > 0 && (
            <div className="reports-item-meta-grid">
              {meta.map(([label, val, accent]) => (
                <div key={label} style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '0.67rem', textTransform: 'uppercase', letterSpacing: '0.04em', color: 'var(--text-on-dark-muted)' }}>
                    {label}
                  </div>
                  <div
                    className="text-mono"
                    style={{
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      marginTop: 2,
                      color: accent || 'var(--text-on-dark)',
                      wordBreak: 'break-word',
                    }}
                  >
                    {val}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {actions && (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 'auto', paddingTop: 10, borderTop: '1px solid rgba(148,163,184,0.14)' }}>
          {actions}
        </div>
      )}
    </div>
  );
}

export function ModularSection({
  icon,
  variant = 'blue',
  title,
  subtitle,
  countText,
  headerActions = null,
  children,
  isEmpty = false,
  emptyText = 'No matching records found.',
}) {
  return (
    <section className="card" style={{ padding: '22px 24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginBottom: 18 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <BrandMark name={title} icon={icon} variant={variant} size={34} radius={10} />
          <div>
            <div className="card-title" style={{ marginBottom: 2 }}>{title}</div>
            {subtitle && (
              <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>{subtitle}</div>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          {countText && (
            <span className="badge badge-blue text-mono" style={{ padding: '5px 11px' }}>
              {countText}
            </span>
          )}
          {headerActions}
        </div>
      </div>

      {isEmpty ? (
        <div className="empty-state" style={{ padding: '28px 16px' }}>
          <div className="empty-state-text">{emptyText}</div>
        </div>
      ) : (
        <div className="reports-module-card-grid">
          {children}
        </div>
      )}
    </section>
  );
}
