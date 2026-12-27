import { useRef } from 'react';
import {
  Settings, Palette, Type, Building2, RotateCcw, Save,
  Upload, Check, Sparkles, Monitor
} from 'lucide-react';
import { useSettings, THEME_PRESETS, FONT_OPTIONS } from '../../context/SettingsContext';
import { useAuth } from '../../context/AuthContext';
import BrandMark from '../../components/common/BrandMark';

export default function SystemSettings() {
  const {
    settings,
    savingSettings,
    updateSettings,
    setThemeMode,
    saveSettingsToCloud,
    resetSettings,
  } = useSettings();
  const { showToast } = useAuth();
  const logoInputRef = useRef(null);

  function handleLogoUpload(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a PNG, JPG, SVG, or WEBP logo image.', 'error');
      return;
    }
    if (file.size > 1024 * 1024) {
      showToast('Logo image must be under 1 MB.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      updateSettings({ logoUrl: reader.result });
      showToast('Brand logo updated in live preview.', 'success');
    };
    reader.readAsDataURL(file);
  }

  async function handleSaveCloud() {
    const res = await saveSettingsToCloud();
    if (!res.ok) {
      showToast(res.error || 'Saved locally (run schema.sql to sync cloud settings table).', 'warning');
    } else if (res.localOnly) {
      showToast('Settings applied and saved locally.', 'success');
    } else {
      showToast('Global System Settings saved to cloud database!', 'success');
    }
  }

  async function handleReset() {
    await resetSettings();
    showToast('Restored default INFRATRACK theme, colors, and typography.', 'success');
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <div className="page-title">
            <BrandMark name="System Settings" icon={Settings} variant="blue" size={32} />
            <span>System Settings &amp; Customization</span>
          </div>
          <div className="page-subtitle">
            Real-time customization of UI themes, brand colors, typography, and global portal branding
          </div>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-secondary" onClick={handleReset}>
            <RotateCcw size={15} /> Reset Defaults
          </button>
          <button type="button" className="btn btn-primary" onClick={handleSaveCloud} disabled={savingSettings}>
            <Save size={15} /> {savingSettings ? 'Saving...' : 'Save Global Settings'}
          </button>
        </div>
      </div>

      {/* Live Preview Strip */}
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'var(--col-brick)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '1.1rem',
                color: settings.themeMode === 'white-yellow' ? '#000' : '#fff',
                overflow: 'hidden',
                flexShrink: 0,
                border: '1px solid rgba(255,255,255,0.2)',
              }}
            >
              {settings.logoUrl ? (
                <img src={settings.logoUrl} alt="Brand logo" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              ) : (
                <span>{settings.logoText || 'IT'}</span>
              )}
            </div>
            <div>
              <div style={{ fontFamily: 'var(--font-heading)', fontWeight: 800, fontSize: '1.2rem', letterSpacing: '-0.02em' }}>
                {settings.brandName || 'INFRATRACK'}
              </div>
              <div style={{ fontSize: '0.78rem', color: 'var(--text-on-dark-muted)' }}>
                {settings.brandSubtitle || 'Construction Site Management'}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            <span className="badge badge-blue">
              Theme: {THEME_PRESETS[settings.themeMode]?.label || settings.themeMode}
            </span>
            <span className="badge badge-green" style={{ fontFamily: 'var(--font-mono)' }}>
              123,450.00
            </span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '5px 12px',
                borderRadius: 99,
                fontSize: '0.76rem',
                fontWeight: 700,
                background: 'var(--col-brick)',
                color: settings.themeMode === 'white-yellow' ? '#000' : '#fff',
              }}
            >
              <Sparkles size={13} /> Live Preview Active
            </span>
          </div>
        </div>
      </div>

      <div className="card-grid card-grid-2">
        {/* 1. UI Theme Presets */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 14 }}>
            <BrandMark name="UI Themes" icon={Monitor} variant="blue" size={26} />
            <span>UI Theme Mode</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {Object.entries(THEME_PRESETS).map(([key, preset]) => {
              const active = settings.themeMode === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setThemeMode(key);
                    showToast(`Switched theme to ${preset.label}`, 'success');
                  }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    padding: '12px 14px',
                    borderRadius: 10,
                    textAlign: 'left',
                    background: active ? 'rgba(180, 24, 45, 0.14)' : 'rgba(255,255,255,0.03)',
                    border: active ? '1.5px solid var(--col-brick)' : '1px solid rgba(255,255,255,0.09)',
                    color: 'inherit',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{preset.label}</div>
                    <div style={{ fontSize: '0.76rem', color: 'var(--text-on-dark-muted)', marginTop: 2 }}>
                      {preset.description}
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
                    <span style={{ width: 16, height: 16, borderRadius: '50%', background: preset.canvasColor, border: '1px solid rgba(255,255,255,0.3)' }} />
                    <span style={{ width: 16, height: 16, borderRadius: '50%', background: preset.primaryColor, border: '1px solid rgba(255,255,255,0.3)' }} />
                    <span style={{ width: 16, height: 16, borderRadius: '50%', background: preset.accentColor, border: '1px solid rgba(255,255,255,0.3)' }} />
                    {active && <Check size={16} color="var(--col-mortar)" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Brand Colors */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 14 }}>
            <BrandMark name="Brand Colors" icon={Palette} variant="green" size={26} />
            <span>Custom Brand Color Palette</span>
          </div>
          <div className="page-subtitle" style={{ marginBottom: 14 }}>
            Customize primary, accent, and canvas shades live across buttons, charts, and highlights
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {[
              { key: 'primaryColor', label: 'Primary Action Color', desc: 'Buttons, active nav highlights, KPI borders' },
              { key: 'accentColor', label: 'Secondary Accent Color', desc: 'Chart bars, brand spans, highlights' },
              { key: 'canvasColor', label: 'Canvas Base Tint', desc: 'Primary workspace surface base color' },
            ].map(item => (
              <div
                key={item.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 12,
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.03)',
                  border: '1px solid rgba(255,255,255,0.08)',
                }}
              >
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.label}</div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-on-dark-muted)' }}>{item.desc}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.76rem' }}>
                    {settings[item.key]}
                  </span>
                  <input
                    type="color"
                    aria-label={item.label}
                    value={settings[item.key] || '#B4182D'}
                    onChange={e => updateSettings({ [item.key]: e.target.value, customColorsActive: true })}
                    style={{ width: 38, height: 30, padding: 0, border: 'none', background: 'transparent', cursor: 'pointer' }}
                  />
                </div>
              </div>
            ))}
            {settings.customColorsActive && (
              <button
                type="button"
                className="btn btn-sm btn-secondary"
                onClick={() => setThemeMode(settings.themeMode)}
              >
                Revert to Preset Theme Colors
              </button>
            )}
          </div>
        </div>

        {/* 3. Typography & Fonts */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 14 }}>
            <BrandMark name="Typography" icon={Type} variant="blue" size={26} />
            <span>Typography &amp; Font Families</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Heading &amp; Brand Logo Font</label>
              <select
                className="form-control"
                value={settings.headingFont}
                onChange={e => updateSettings({ headingFont: e.target.value })}
              >
                {FONT_OPTIONS.heading.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Body, Sidebar &amp; Table Font</label>
              <select
                className="form-control"
                value={settings.bodyFont}
                onChange={e => updateSettings({ bodyFont: e.target.value })}
              >
                {FONT_OPTIONS.body.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Numeric &amp; Budget Monospace Font</label>
              <select
                className="form-control"
                value={settings.monoFont}
                onChange={e => updateSettings({ monoFont: e.target.value })}
              >
                {FONT_OPTIONS.mono.map(f => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>
          </div>
        </div>

        {/* 4. Global Branding */}
        <div className="card">
          <div className="card-title" style={{ marginBottom: 14 }}>
            <BrandMark name="Global Branding" icon={Building2} variant="green" size={26} />
            <span>Global Portal Branding</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-row form-row-2">
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Brand / System Title</label>
                <input
                  className="form-control"
                  maxLength={60}
                  value={settings.brandName}
                  onChange={e => updateSettings({ brandName: e.target.value })}
                  placeholder="INFRATRACK"
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Short Logo Monogram (2-4 chars)</label>
                <input
                  className="form-control"
                  maxLength={6}
                  value={settings.logoText}
                  onChange={e => updateSettings({ logoText: e.target.value.toUpperCase() })}
                  placeholder="IT"
                />
              </div>
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Portal Subtitle</label>
              <input
                className="form-control"
                maxLength={100}
                value={settings.brandSubtitle}
                onChange={e => updateSettings({ brandSubtitle: e.target.value })}
                placeholder="Construction Site Management"
              />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Custom Brand Logo (Upload or URL)</label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  className="form-control"
                  value={settings.logoUrl}
                  onChange={e => updateSettings({ logoUrl: e.target.value })}
                  placeholder="Paste image URL or upload"
                />
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={handleLogoUpload}
                />
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => logoInputRef.current?.click()}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  <Upload size={14} /> Upload
                </button>
                {settings.logoUrl && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => updateSettings({ logoUrl: '' })}
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
