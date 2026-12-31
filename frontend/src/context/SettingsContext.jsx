import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { supabase } from '@backend/supabaseClient';
import { sanitizeObject } from '../utils/sanitize';

const SETTINGS_STORAGE_KEY = 'infratrack_system_settings_v1';
const THEME_STORAGE_KEY = 'infratrack_theme_v1';

export const THEME_PRESETS = {
  navy: {
    label: 'Midnight Navy & Crimson',
    description: 'High-contrast dark navy glass interface with crimson and peach accents',
    primaryColor: '#B4182D',
    accentColor: '#FDA481',
    canvasColor: '#181A2F',
  },
  'white-yellow': {
    label: 'White & Safety Yellow',
    description: 'Crisp construction daylight theme with bold black typography',
    primaryColor: '#EAB308',
    accentColor: '#CA8A04',
    canvasColor: '#FFFFFF',
  },
  'glass-light': {
    label: 'Crystal Glass Light',
    description: 'Frosted translucent light mode with indigo and violet glass surfaces',
    primaryColor: '#2563EB',
    accentColor: '#7C3AED',
    canvasColor: '#F3F6FF',
  },
};

export const FONT_OPTIONS = {
  heading: ['Space Grotesk', 'Outfit', 'Poppins', 'Inter', 'Montserrat'],
  body: ['Plus Jakarta Sans', 'Inter', 'Poppins', 'DM Sans'],
  mono: ['JetBrains Mono', 'Fira Code', 'Roboto Mono', 'Source Code Pro'],
};

export const DEFAULT_FEATURES = {
  multiImageGalleries: true,
  unifiedAmenities: true,
  unifiedAppointmentsSlots: true,
  enquiryClientAutofill: true,
  enquiryResendDispatch: true,
  equipmentLiveCamera: true,
  safetyTemporalArchive: true,
  clientSupportChatbot: true,
};

export const DEFAULT_WORKFLOWS = {
  enforceGmailAuth: true,
  requireAppointmentApproval: true,
  allowClientCustomSlotRequests: true,
  syncActiveProjectTypesOnly: true,
  autoPayrollEnabled: true,
  autoPayrollDay: 7,
  attendanceDefaultCheckIn: '09:00 AM',
  enforceAttendanceTimeWindow: true,
  attendanceCheckInStart: '07:00',
  attendanceCheckInEnd: '11:00',
  attendanceLateAfter: '09:30',
  attendanceCheckOutStart: '16:00',
  attendanceCheckOutEnd: '21:00',
  strictAlphaSafetyGuidelines: true,
  defaultReportDateMode: 'single',
};

export const DEFAULT_SETTINGS = {
  brandName: 'INFRATRACK',
  brandSubtitle: 'Construction Site Management',
  logoText: 'IT',
  logoUrl: '',
  themeMode: 'navy',
  primaryColor: '#B4182D',
  accentColor: '#FDA481',
  canvasColor: '#181A2F',
  customColorsActive: false,
  headingFont: 'Space Grotesk',
  bodyFont: 'Plus Jakarta Sans',
  monoFont: 'JetBrains Mono',
  features: { ...DEFAULT_FEATURES },
  rbacOverrides: {},
  workflows: { ...DEFAULT_WORKFLOWS },
};

function mergeNormalizedSettings(raw) {
  if (!raw || typeof raw !== 'object') return DEFAULT_SETTINGS;
  return {
    ...DEFAULT_SETTINGS,
    ...raw,
    features: { ...DEFAULT_FEATURES, ...(raw.features && typeof raw.features === 'object' ? raw.features : {}) },
    rbacOverrides: (raw.rbacOverrides && typeof raw.rbacOverrides === 'object') ? raw.rbacOverrides : {},
    workflows: { ...DEFAULT_WORKFLOWS, ...(raw.workflows && typeof raw.workflows === 'object' ? raw.workflows : {}) },
  };
}

function loadStoredSettings() {
  try {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    const raw = JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      return mergeNormalizedSettings({
        ...raw,
        themeMode: raw.themeMode || savedTheme || DEFAULT_SETTINGS.themeMode,
      });
    }
    return {
      ...DEFAULT_SETTINGS,
      themeMode: savedTheme || DEFAULT_SETTINGS.themeMode,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadDynamicGoogleFonts(headingFont, bodyFont, monoFont) {
  if (typeof document === 'undefined') return;
  const defaults = new Set(['Space Grotesk', 'Plus Jakarta Sans', 'JetBrains Mono']);
  const requested = [headingFont, bodyFont, monoFont].filter(f => f && !defaults.has(f));
  if (requested.length === 0) return;

  const families = [...new Set(requested)]
    .map(f => `family=${encodeURIComponent(f).replace(/%20/g, '+')}:wght@400;500;600;700;800`)
    .join('&');
  const href = `https://fonts.googleapis.com/css2?${families}&display=swap`;

  let link = document.getElementById('infratrack-dynamic-fonts');
  if (!link) {
    link = document.createElement('link');
    link.id = 'infratrack-dynamic-fonts';
    link.rel = 'stylesheet';
    document.head.appendChild(link);
  }
  if (link.href !== href) {
    link.href = href;
  }
}

function isDarkHexColor(hex) {
  const clean = String(hex || '').replace('#', '').trim();
  if (!/^[0-9a-f]{6}$/i.test(clean)) return true;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.55;
}

const DATEPICKER_THEME_DEFAULTS = {
  navy: {
    colorScheme: 'dark',
    inputBg: '#14182b',
    inputHoverBg: '#1a213b',
    calendarBg: 'linear-gradient(160deg, #121528 0%, #1d2542 100%)',
    headerBg: 'rgba(16, 20, 38, 0.96)',
    text: '#f4f5f8',
    headingText: '#FDA481',
    textMuted: '#a9b3cc',
    outsideText: 'rgba(169, 179, 204, 0.35)',
    disabledText: 'rgba(169, 179, 204, 0.25)',
    border: 'rgba(253, 164, 129, 0.32)',
    accent: '#FDA481',
    accentStrong: 'linear-gradient(135deg, #B4182D 0%, #FDA481 100%)',
    selectedText: '#ffffff',
    hoverBg: 'rgba(253, 164, 129, 0.18)',
    todayBg: 'rgba(180, 24, 45, 0.2)',
    todayRing: 'rgba(253, 164, 129, 0.8)',
    focusRing: 'rgba(253, 164, 129, 0.24)',
    shadow: '0 18px 44px rgba(6, 8, 20, 0.78)',
  },
  'white-yellow': {
    colorScheme: 'light',
    inputBg: '#FFFFFF',
    inputHoverBg: '#FEFCE8',
    calendarBg: 'linear-gradient(160deg, #FFFFFF 0%, #FEFCE8 100%)',
    headerBg: '#FEF9C3',
    text: '#000000',
    headingText: '#000000',
    textMuted: '#1F2937',
    outsideText: 'rgba(0, 0, 0, 0.3)',
    disabledText: 'rgba(0, 0, 0, 0.25)',
    border: '#EAB308',
    accent: '#CA8A04',
    accentStrong: 'linear-gradient(135deg, #FACC15 0%, #EAB308 100%)',
    selectedText: '#000000',
    hoverBg: '#FEF08A',
    todayBg: '#FEF9C3',
    todayRing: '#CA8A04',
    focusRing: 'rgba(234, 179, 8, 0.28)',
    shadow: '0 14px 32px rgba(234, 179, 8, 0.22)',
  },
  'glass-light': {
    colorScheme: 'light',
    inputBg: 'rgba(255, 255, 255, 0.92)',
    inputHoverBg: '#FFFFFF',
    calendarBg: 'linear-gradient(160deg, rgba(255, 255, 255, 0.98) 0%, rgba(238, 242, 255, 0.98) 100%)',
    headerBg: '#EEF2FF',
    text: '#0f172a',
    headingText: '#3730a3',
    textMuted: '#475569',
    outsideText: 'rgba(71, 85, 105, 0.38)',
    disabledText: 'rgba(100, 116, 139, 0.3)',
    border: 'rgba(99, 102, 241, 0.32)',
    accent: '#4f46e5',
    accentStrong: 'linear-gradient(135deg, #2563eb 0%, #7c3aed 100%)',
    selectedText: '#FFFFFF',
    hoverBg: 'rgba(79, 70, 229, 0.12)',
    todayBg: 'rgba(37, 99, 235, 0.1)',
    todayRing: '#6366f1',
    focusRing: 'rgba(79, 70, 229, 0.22)',
    shadow: '0 18px 40px rgba(79, 70, 229, 0.18)',
  },
};

function applyDatePickerThemeVars(root, settings, mode) {
  const base = DATEPICKER_THEME_DEFAULTS[mode] || DATEPICKER_THEME_DEFAULTS.navy;
  const custom = Boolean(settings.customColorsActive);
  const canvasHex = custom && settings.canvasColor ? settings.canvasColor : null;
  const darkSurface = canvasHex ? isDarkHexColor(canvasHex) : base.colorScheme === 'dark';
  const primary = custom && settings.primaryColor ? settings.primaryColor : null;
  const accent = custom && settings.accentColor ? settings.accentColor : null;

  const vars = {
    '--dp-color-scheme': darkSurface ? 'dark' : 'light',
    '--dp-input-bg': canvasHex || base.inputBg,
    '--dp-input-hover-bg': canvasHex || base.inputHoverBg,
    '--dp-calendar-bg': canvasHex
      ? `linear-gradient(160deg, ${canvasHex} 0%, ${canvasHex} 100%)`
      : base.calendarBg,
    '--dp-header-bg': canvasHex || base.headerBg,
    '--dp-text': custom ? (darkSurface ? '#f4f5f8' : '#0f172a') : base.text,
    '--dp-heading-text': accent || base.headingText,
    '--dp-text-muted': custom ? (darkSurface ? '#a9b3cc' : '#475569') : base.textMuted,
    '--dp-outside-text': base.outsideText,
    '--dp-disabled-text': base.disabledText,
    '--dp-border': accent || base.border,
    '--dp-accent': accent || base.accent,
    '--dp-accent-strong': (primary && accent)
      ? `linear-gradient(135deg, ${primary} 0%, ${accent} 100%)`
      : (primary || base.accentStrong),
    '--dp-selected-text': custom ? (darkSurface ? '#ffffff' : '#0f172a') : base.selectedText,
    '--dp-hover-bg': base.hoverBg,
    '--dp-today-bg': base.todayBg,
    '--dp-today-ring': accent || base.todayRing,
    '--dp-focus-ring': base.focusRing,
    '--dp-shadow': base.shadow,
  };

  for (const [k, v] of Object.entries(vars)) {
    root.style.setProperty(k, v);
  }
}

function applySettingsToDom(settings) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const mode = THEME_PRESETS[settings.themeMode] ? settings.themeMode : 'navy';
  root.setAttribute('data-theme', mode);

  // Typography CSS variables (always active cleanly across all themes)
  root.style.setProperty('--font-heading', `'${settings.headingFont || 'Space Grotesk'}', system-ui, sans-serif`);
  root.style.setProperty('--font', `'${settings.bodyFont || 'Plus Jakarta Sans'}', system-ui, sans-serif`);
  root.style.setProperty('--font-mono', `'${settings.monoFont || 'JetBrains Mono'}', monospace`);
  loadDynamicGoogleFonts(settings.headingFont, settings.bodyFont, settings.monoFont);

  // Custom color overrides (only set inline overrides when customized so theme presets remain crisp)
  if (settings.customColorsActive) {
    root.style.setProperty('--col-brick', settings.primaryColor || THEME_PRESETS[mode].primaryColor);
    root.style.setProperty('--col-brick-light', settings.primaryColor || THEME_PRESETS[mode].primaryColor);
    root.style.setProperty('--col-green', settings.primaryColor || THEME_PRESETS[mode].primaryColor);
    root.style.setProperty('--col-mortar', settings.accentColor || THEME_PRESETS[mode].accentColor);
    root.style.setProperty('--col-safety', settings.accentColor || THEME_PRESETS[mode].accentColor);
    root.style.setProperty('--col-blue-light', settings.accentColor || THEME_PRESETS[mode].accentColor);
    root.style.setProperty('--chart-c1', settings.accentColor || THEME_PRESETS[mode].accentColor);
    root.style.setProperty('--chart-c2', settings.primaryColor || THEME_PRESETS[mode].primaryColor);
    if (settings.canvasColor) {
      root.style.setProperty('--col-canvas', settings.canvasColor);
    }
  } else {
    [
      '--col-brick', '--col-brick-light', '--col-green', '--col-mortar',
      '--col-safety', '--col-blue-light', '--chart-c1', '--chart-c2', '--col-canvas',
    ].forEach(prop => root.style.removeProperty(prop));
  }

  applyDatePickerThemeVars(root, settings, mode);

  document.title = `${settings.brandName || 'INFRATRACK'} | ${settings.brandSubtitle || 'Construction Site Management'}`;
}

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettingsState] = useState(loadStoredSettings);
  const [savingSettings, setSavingSettings] = useState(false);

  const persistLocal = useCallback((next) => {
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      localStorage.setItem(THEME_STORAGE_KEY, next.themeMode || 'navy');
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    applySettingsToDom(settings);
    persistLocal(settings);
  }, [settings, persistLocal]);

  // Fetch singleton system_settings from Supabase and listen for realtime updates
  useEffect(() => {
    if (!supabase) return;
    let active = true;

    const mapFromDb = (row) => {
      if (!row) return null;
      const mode = THEME_PRESETS[row.theme_mode] ? row.theme_mode : 'navy';
      const preset = THEME_PRESETS[mode];
      const customColorsActive =
        (row.primary_color && row.primary_color.toUpperCase() !== preset.primaryColor.toUpperCase()) ||
        (row.accent_color && row.accent_color.toUpperCase() !== preset.accentColor.toUpperCase()) ||
        (row.canvas_color && row.canvas_color.toUpperCase() !== preset.canvasColor.toUpperCase());

      return mergeNormalizedSettings({
        brandName: row.brand_name || DEFAULT_SETTINGS.brandName,
        brandSubtitle: row.brand_subtitle || DEFAULT_SETTINGS.brandSubtitle,
        logoText: row.logo_text || DEFAULT_SETTINGS.logoText,
        logoUrl: row.logo_url || '',
        themeMode: mode,
        primaryColor: row.primary_color || preset.primaryColor,
        accentColor: row.accent_color || preset.accentColor,
        canvasColor: row.canvas_color || preset.canvasColor,
        customColorsActive,
        headingFont: row.heading_font || DEFAULT_SETTINGS.headingFont,
        bodyFont: row.body_font || DEFAULT_SETTINGS.bodyFont,
        monoFont: row.mono_font || DEFAULT_SETTINGS.monoFont,
        features: row.features_config || DEFAULT_FEATURES,
        rbacOverrides: row.rbac_config || {},
        workflows: row.workflow_config || DEFAULT_WORKFLOWS,
      });
    };

    supabase
      .from('system_settings')
      .select('*')
      .eq('setting_id', 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!active || error || !data) return;
        const mapped = mapFromDb(data);
        if (mapped) setSettingsState(mapped);
      });

    const channel = supabase
      .channel('system-settings-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'system_settings' },
        (payload) => {
          if (!active || !payload?.new) return;
          const mapped = mapFromDb(payload.new);
          if (mapped) setSettingsState(mapped);
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, []);

  const updateSettings = useCallback((patch) => {
    setSettingsState(prev => {
      const nextPatch = { ...patch };
      if (patch.features) nextPatch.features = { ...prev.features, ...patch.features };
      if (patch.workflows) nextPatch.workflows = { ...prev.workflows, ...patch.workflows };
      if (patch.rbacOverrides) nextPatch.rbacOverrides = patch.rbacOverrides;
      return mergeNormalizedSettings({ ...prev, ...sanitizeObject(nextPatch) });
    });
  }, []);

  const setFeatureFlag = useCallback((key, enabled) => {
    setSettingsState(prev => ({
      ...prev,
      features: { ...DEFAULT_FEATURES, ...prev.features, [key]: Boolean(enabled) },
    }));
  }, []);

  const updateWorkflowConfig = useCallback((patch) => {
    setSettingsState(prev => ({
      ...prev,
      workflows: { ...DEFAULT_WORKFLOWS, ...prev.workflows, ...sanitizeObject(patch) },
    }));
  }, []);

  const toggleRolePageAccess = useCallback((role, pageKey, enabled) => {
    if (role === 'admin' && (pageKey === 'dashboard' || pageKey === 'settings')) return;
    if (pageKey === 'dashboard') return;
    setSettingsState(prev => {
      const existing = prev.rbacOverrides?.[role] || {};
      const disabled = new Set(Array.isArray(existing.disabledPages) ? existing.disabledPages : []);
      if (enabled) disabled.delete(pageKey);
      else disabled.add(pageKey);
      return {
        ...prev,
        rbacOverrides: {
          ...prev.rbacOverrides,
          [role]: { ...existing, disabledPages: Array.from(disabled) },
        },
      };
    });
  }, []);

  const resetRbacOverrides = useCallback(() => {
    setSettingsState(prev => ({ ...prev, rbacOverrides: {} }));
  }, []);

  const setThemeMode = useCallback((mode) => {
    const validMode = THEME_PRESETS[mode] ? mode : 'navy';
    const preset = THEME_PRESETS[validMode];
    setSettingsState(prev => ({
      ...prev,
      themeMode: validMode,
      primaryColor: preset.primaryColor,
      accentColor: preset.accentColor,
      canvasColor: preset.canvasColor,
      customColorsActive: false,
    }));
  }, []);

  const saveSettingsToCloud = useCallback(async (overrideSettings) => {
    const current = overrideSettings ? { ...settings, ...sanitizeObject(overrideSettings) } : settings;
    setSettingsState(current);
    persistLocal(current);

    if (!supabase) {
      return { ok: true, localOnly: true };
    }

    setSavingSettings(true);
    try {
      const baseRow = {
        setting_id: 1,
        brand_name: (current.brandName || 'INFRATRACK').slice(0, 60),
        brand_subtitle: (current.brandSubtitle || 'Construction Site Management').slice(0, 100),
        logo_text: (current.logoText || 'IT').slice(0, 6),
        logo_url: current.logoUrl || '',
        theme_mode: THEME_PRESETS[current.themeMode] ? current.themeMode : 'navy',
        primary_color: current.primaryColor || '#B4182D',
        accent_color: current.accentColor || '#FDA481',
        canvas_color: current.canvasColor || '#181A2F',
        heading_font: current.headingFont || 'Space Grotesk',
        body_font: current.bodyFont || 'Plus Jakarta Sans',
        mono_font: current.monoFont || 'JetBrains Mono',
        updated_at: new Date().toISOString(),
      };
      let { error } = await supabase.from('system_settings').upsert({
        ...baseRow,
        features_config: current.features || DEFAULT_FEATURES,
        rbac_config: current.rbacOverrides || {},
        workflow_config: current.workflows || DEFAULT_WORKFLOWS,
      }, { onConflict: 'setting_id' });

      if (error && /features_config|rbac_config|workflow_config/i.test(String(error.message || ''))) {
        ({ error } = await supabase.from('system_settings').upsert(baseRow, { onConflict: 'setting_id' }));
      }

      if (error) return { ok: false, error: error.message };
      return { ok: true };
    } finally {
      setSavingSettings(false);
    }
  }, [settings, persistLocal]);

  const resetSettings = useCallback(async () => {
    setSettingsState(DEFAULT_SETTINGS);
    persistLocal(DEFAULT_SETTINGS);
    if (supabase) {
      const baseRow = {
        setting_id: 1,
        brand_name: DEFAULT_SETTINGS.brandName,
        brand_subtitle: DEFAULT_SETTINGS.brandSubtitle,
        logo_text: DEFAULT_SETTINGS.logoText,
        logo_url: '',
        theme_mode: DEFAULT_SETTINGS.themeMode,
        primary_color: DEFAULT_SETTINGS.primaryColor,
        accent_color: DEFAULT_SETTINGS.accentColor,
        canvas_color: DEFAULT_SETTINGS.canvasColor,
        heading_font: DEFAULT_SETTINGS.headingFont,
        body_font: DEFAULT_SETTINGS.bodyFont,
        mono_font: DEFAULT_SETTINGS.monoFont,
        updated_at: new Date().toISOString(),
      };
      const { error } = await supabase.from('system_settings').upsert({
        ...baseRow,
        features_config: DEFAULT_FEATURES,
        rbac_config: {},
        workflow_config: DEFAULT_WORKFLOWS,
      }, { onConflict: 'setting_id' });
      if (error && /features_config|rbac_config|workflow_config/i.test(String(error.message || ''))) {
        await supabase.from('system_settings').upsert(baseRow, { onConflict: 'setting_id' });
      }
    }
  }, [persistLocal]);

  return (
    <SettingsContext.Provider
      value={{
        settings,
        savingSettings,
        updateSettings,
        setThemeMode,
        setFeatureFlag,
        updateWorkflowConfig,
        toggleRolePageAccess,
        resetRbacOverrides,
        saveSettingsToCloud,
        resetSettings,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
}

export const useSettings = () => useContext(SettingsContext);
