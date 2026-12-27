/**
 * Input sanitization helpers to strip HTML tags, script protocols,
 * and control characters from user-supplied form values.
 */

export function sanitizeText(value, maxLength = 500) {
  if (typeof value !== 'string') return value;
  const cleaned = value
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .trim();
  return Number.isFinite(maxLength) && maxLength > 0 ? cleaned.slice(0, maxLength) : cleaned;
}

export const INDIAN_PHONE_PATTERN = '[6-9][0-9]{9}';
export const GMAIL_PATTERN = '[a-zA-Z0-9._%+\\-]+@[gG][mM][aA][iI][lL]\\.[cC][oO][mM]';
export const ALPHA_NAME_PATTERN = '[A-Za-z\\s]+';
export const STRICT_NUMERIC_PATTERN = '[0-9]+(\\.[0-9]+)?';

export const GMAIL_ONLY_ERROR = 'Only @gmail.com email addresses are permitted.';
export const PHONE_FORMAT_ERROR = 'Phone number must be exactly 10 digits starting with 6, 7, 8, or 9.';
export const ALPHA_NAME_ERROR = 'Must contain alphabetical characters only (A-Z and spaces).';
export const NUMERIC_ONLY_ERROR = 'Enter a valid non-negative numeric value (digits only).';

export function isAlphabeticalName(value) {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  return trimmed.length > 0 && /^[a-zA-Z\s]+$/.test(trimmed);
}

export function normalizeDecimalInput(value) {
  const cleaned = String(value ?? '').replace(/[^0-9.]/g, '');
  const dotIdx = cleaned.indexOf('.');
  if (dotIdx === -1) return cleaned;
  return cleaned.slice(0, dotIdx + 1) + cleaned.slice(dotIdx + 1).replace(/\./g, '');
}

export function isValidNonNegativeNumber(value) {
  const str = String(value ?? '').trim();
  if (!str || !/^\d+(\.\d+)?$/.test(str)) return false;
  const num = Number(str);
  return Number.isFinite(num) && num >= 0;
}

export function isValidIndianPhone(value) {
  if (typeof value !== 'string') return false;
  return /^[6-9]\d{9}$/.test(value.trim());
}

export function sanitizeEmail(value) {
  if (typeof value !== 'string') return '';
  return sanitizeText(value, 254).toLowerCase();
}

export function isGmailAddress(email) {
  const clean = sanitizeEmail(email);
  return /^[a-z0-9._%+-]+@gmail\.com$/.test(clean);
}

export function normalizeIndianPhoneInput(value) {
  return String(value || '').replace(/\D/g, '').slice(0, 10);
}

export function normalizeAlphaInput(value) {
  return String(value || '').replace(/[^a-zA-Z\s]/g, '');
}

export function getIndianPhoneHint(value) {
  const clean = String(value || '').trim();
  if (!clean) return '';
  if (!/^[6-9]/.test(clean)) return 'Phone must start with 6, 7, 8, or 9.';
  if (!/^[6-9]\d{9}$/.test(clean)) return `Enter 10 digits starting with 6–9 (${clean.length}/10).`;
  return '';
}

export function getGmailHint(value) {
  const clean = String(value || '').trim();
  if (!clean) return '';
  return isGmailAddress(clean) ? '' : GMAIL_ONLY_ERROR;
}

export function getAlphaNameHint(value) {
  const clean = String(value || '').trim();
  if (!clean) return '';
  return isAlphabeticalName(clean) ? '' : ALPHA_NAME_ERROR;
}

export function sanitizePhone(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/[^0-9+\-\s()]/g, '').trim().slice(0, 20);
}

export function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  const cleaned = {};
  for (const [key, val] of Object.entries(obj)) {
    if (key === 'password' || key === 'confirmPassword') {
      cleaned[key] = val;
    } else if (key === 'email') {
      cleaned[key] = sanitizeEmail(val);
    } else if (key === 'phone') {
      cleaned[key] = sanitizePhone(val);
    } else if (key === 'name' && typeof val === 'string') {
      cleaned[key] = sanitizeText(val, Infinity);
    } else if (typeof val === 'string') {
      cleaned[key] = sanitizeText(val);
    } else {
      cleaned[key] = val;
    }
  }
  return cleaned;
}
