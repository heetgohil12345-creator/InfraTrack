export const CUSTOM_SITES_STORAGE_KEY = 'infratrack_custom_project_sites_v1';

export const DEFAULT_SITE_LOCATIONS = [
  'Ahmedabad',
  'Gandhinagar',
  'Surat',
  'Vadodara',
  'Rajkot',
];

export function loadCustomLocations() {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = JSON.parse(localStorage.getItem(CUSTOM_SITES_STORAGE_KEY) || '[]');
    return Array.isArray(raw) ? raw.filter(v => typeof v === 'string' && v.trim()) : [];
  } catch {
    return [];
  }
}

export function saveCustomLocations(list) {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(CUSTOM_SITES_STORAGE_KEY, JSON.stringify(list));
  } catch {
    // Ignore storage quota errors
  }
}

export function addCustomLocationValue(rawValue, currentCustomList = loadCustomLocations()) {
  const clean = String(rawValue || '').trim().replace(/\s+/g, ' ');
  if (!clean) {
    return { ok: false, error: 'Please enter a location name.' };
  }
  const exists = currentCustomList.some(item => item.toLowerCase() === clean.toLowerCase());
  const next = exists ? currentCustomList : [...currentCustomList, clean];
  if (!exists) {
    saveCustomLocations(next);
  }
  return { ok: true, value: clean, list: next };
}

export function removeCustomLocationValue(value, currentCustomList = loadCustomLocations()) {
  const next = currentCustomList.filter(item => item !== value);
  saveCustomLocations(next);
  return next;
}

export function mergeLocationOptions(...lists) {
  const seen = new Set();
  const out = [];
  for (const list of lists) {
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      const val = String(raw || '').trim();
      if (!val || val.toLowerCase() === 'all') continue;
      const lower = val.toLowerCase();
      if (seen.has(lower)) continue;
      seen.add(lower);
      out.push(val);
    }
  }
  return out;
}
