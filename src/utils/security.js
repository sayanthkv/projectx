/**
 * Security helpers: input sanitization, finite number validation, and SHA-256 PIN hashing.
 */

export function sanitizeText(input, maxLen = 160) {
  if (typeof input !== 'string') return '';
  // Strip ASCII control chars except basic space
  return input.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen);
}

export function sanitizeAmount(input) {
  const num = Number(input);
  if (!Number.isFinite(num)) return 0;
  // Cap absurd overflow values
  return Math.max(-1000000000, Math.min(1000000000, Math.round(num * 100) / 100));
}

export async function hashPin(pin, salt = 'project-x-pin-v1') {
  const data = new TextEncoder().encode(`${salt}:${pin}`);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic hash on insecure HTTP preview
  let h = 2166136261;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}
