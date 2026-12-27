import { useState, useMemo, useRef, useEffect } from 'react';
import { ChevronDown, Plus } from 'lucide-react';

export default function SearchableDropdown({
  label,
  value,
  onChange,
  onSelectOption,
  onBlurInput = null,
  options,
  placeholder,
  required = false,
  headerAction = null,
  emptyCreateLabel = null,
  onEmptyCreate = null,
  ariaLabel,
  footerHint = null,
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
          onBlur={onBlurInput || undefined}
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
        <div role="listbox" className="combo-listbox">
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

      {footerHint}
    </div>
  );
}
