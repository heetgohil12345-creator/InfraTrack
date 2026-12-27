/**
 * Automated technical schematic generator for Construction Equipment.
 * Produces crisp, resolution-independent vector schematics stamped with
 * Equipment Name, Type, Physical Location, and Operational Status.
 */

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function getStatusColors(status) {
  const s = String(status || '').toLowerCase();
  if (s.includes('maintenance')) return { bg: '#7f1d1d', stroke: '#fca5a5', label: 'UNDER MAINTENANCE' };
  if (s.includes('idle')) return { bg: '#334155', stroke: '#cbd5e1', label: 'IDLE / STANDBY' };
  if (s.includes('use')) return { bg: '#1e3a8a', stroke: '#93c5fd', label: 'IN USE' };
  return { bg: '#14532d', stroke: '#86efac', label: 'OPERATIONAL' };
}

function getEquipmentSilhouette(type) {
  const t = String(type || '').toLowerCase();
  if (t.includes('crane')) {
    return `
      <line x1="205" y1="185" x2="205" y2="55" stroke="#FDA481" stroke-width="6" />
      <line x1="220" y1="185" x2="220" y2="55" stroke="#FDA481" stroke-width="6" />
      <line x1="205" y1="160" x2="220" y2="140" stroke="#94a3b8" stroke-width="2" />
      <line x1="205" y1="130" x2="220" y2="110" stroke="#94a3b8" stroke-width="2" />
      <line x1="205" y1="100" x2="220" y2="80" stroke="#94a3b8" stroke-width="2" />
      <line x1="150" y1="62" x2="365" y2="62" stroke="#FDA481" stroke-width="5" />
      <polygon points="212,38 355,62 155,62" fill="none" stroke="#cbd5e1" stroke-width="2" />
      <rect x="148" y="64" width="24" height="16" rx="2" fill="#B4182D" />
      <line x1="335" y1="64" x2="335" y2="122" stroke="#e2e8f0" stroke-width="2.5" stroke-dasharray="4 2" />
      <rect x="326" y="122" width="18" height="12" rx="2" fill="#FDA481" />
      <rect x="182" y="182" width="60" height="10" rx="2" fill="#64748b" />
    `;
  }
  if (t.includes('excavator')) {
    return `
      <rect x="165" y="158" width="115" height="24" rx="12" fill="#475569" stroke="#94a3b8" stroke-width="3" />
      <circle cx="182" cy="170" r="6" fill="#cbd5e1" />
      <circle cx="222" cy="170" r="6" fill="#cbd5e1" />
      <circle cx="262" cy="170" r="6" fill="#cbd5e1" />
      <rect x="180" y="116" width="84" height="40" rx="6" fill="#B4182D" stroke="#FDA481" stroke-width="2.5" />
      <rect x="192" y="96" width="42" height="24" rx="4" fill="#37415C" stroke="#e2e8f0" stroke-width="2" />
      <polyline points="260,132 308,76 346,118 332,148" fill="none" stroke="#FDA481" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
      <polygon points="328,144 356,144 344,168 320,162" fill="#e2e8f0" />
    `;
  }
  if (t.includes('mixer')) {
    return `
      <ellipse cx="255" cy="115" rx="62" ry="38" transform="rotate(-14 255 115)" fill="#B4182D" stroke="#FDA481" stroke-width="3" />
      <line x1="210" y1="125" x2="295" y2="100" stroke="#FDA481" stroke-width="3" stroke-dasharray="8 6" />
      <rect x="172" y="148" width="166" height="16" rx="4" fill="#37415C" />
      <rect x="168" y="112" width="38" height="38" rx="5" fill="#475569" stroke="#e2e8f0" stroke-width="2" />
      <circle cx="195" cy="172" r="14" fill="#1e293b" stroke="#cbd5e1" stroke-width="4" />
      <circle cx="305" cy="172" r="14" fill="#1e293b" stroke="#cbd5e1" stroke-width="4" />
    `;
  }
  if (t.includes('transport') || t.includes('truck')) {
    return `
      <polygon points="158,92 268,92 276,146 158,146" fill="#B4182D" stroke="#FDA481" stroke-width="2.5" />
      <rect x="278" y="106" width="52" height="40" rx="5" fill="#37415C" stroke="#e2e8f0" stroke-width="2" />
      <rect x="290" y="114" width="28" height="16" rx="2" fill="#93c5fd" />
      <rect x="155" y="146" width="180" height="14" rx="3" fill="#475569" />
      <circle cx="192" cy="170" r="14" fill="#0f172a" stroke="#cbd5e1" stroke-width="4" />
      <circle cx="242" cy="170" r="14" fill="#0f172a" stroke="#cbd5e1" stroke-width="4" />
      <circle cx="308" cy="170" r="14" fill="#0f172a" stroke="#cbd5e1" stroke-width="4" />
    `;
  }
  if (t.includes('bulldozer') || t.includes('loader')) {
    return `
      <rect x="172" y="156" width="112" height="24" rx="12" fill="#475569" stroke="#94a3b8" stroke-width="3" />
      <rect x="184" y="114" width="84" height="40" rx="5" fill="#B4182D" stroke="#FDA481" stroke-width="2.5" />
      <rect x="196" y="92" width="38" height="24" rx="3" fill="#37415C" stroke="#e2e8f0" stroke-width="2" />
      <line x1="268" y1="142" x2="320" y2="152" stroke="#FDA481" stroke-width="6" />
      <path d="M322,120 Q342,148 320,178 L312,178 L312,120 Z" fill="#e2e8f0" />
    `;
  }
  return `
    <rect x="168" y="100" width="164" height="62" rx="8" fill="#37415C" stroke="#FDA481" stroke-width="2.5" />
    <circle cx="215" cy="131" r="18" fill="none" stroke="#FDA481" stroke-width="4" />
    <circle cx="285" cy="131" r="18" fill="none" stroke="#B4182D" stroke-width="4" />
    <rect x="155" y="164" width="190" height="14" rx="4" fill="#64748b" />
  `;
}

export function generateEquipmentImage(name, type = 'Machinery', physicalLocation = 'Site Store', status = 'Operational') {
  const safeName = escapeXml((name || 'Site Equipment').slice(0, 34));
  const safeType = escapeXml((type || 'Machinery').toUpperCase().slice(0, 24));
  const safeLoc = escapeXml((physicalLocation || 'Assigned Site').slice(0, 42));
  const badge = getStatusColors(status);
  const drawing = getEquipmentSilhouette(type);

  const svg = `
<svg xmlns="http://www.w3.org/2000/svg" width="520" height="260" viewBox="0 0 520 260">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#181A2F" />
      <stop offset="100%" stop-color="#242E49" />
    </linearGradient>
    <pattern id="grid" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M 24 0 L 0 0 0 24" fill="none" stroke="rgba(253,164,129,0.08)" stroke-width="1" />
    </pattern>
  </defs>
  <rect width="520" height="260" fill="url(#bg)" />
  <rect width="520" height="260" fill="url(#grid)" />
  <rect x="12" y="12" width="496" height="236" rx="10" fill="none" stroke="rgba(253,164,129,0.22)" stroke-width="1.2" />

  <text x="26" y="34" fill="#FDA481" font-family="Arial, sans-serif" font-size="11" font-weight="700" letter-spacing="1.4">${safeType} // SPEC</text>
  <rect x="336" y="20" width="156" height="22" rx="11" fill="${badge.bg}" stroke="${badge.stroke}" stroke-width="1" />
  <text x="414" y="35" text-anchor="middle" fill="#ffffff" font-family="Arial, sans-serif" font-size="10" font-weight="700">${badge.label}</text>

  <g>${drawing}</g>

  <line x1="26" y1="202" x2="494" y2="202" stroke="rgba(255,255,255,0.12)" stroke-width="1" />
  <text x="26" y="222" fill="#ffffff" font-family="Arial, sans-serif" font-size="14" font-weight="700">${safeName}</text>
  <text x="26" y="239" fill="#a9b3cc" font-family="Arial, sans-serif" font-size="11">LOC: ${safeLoc}</text>
  <text x="494" y="239" text-anchor="end" fill="#64748b" font-family="Arial, sans-serif" font-size="10">INFRATRACK</text>
</svg>`.trim();

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
