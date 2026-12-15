// File name of the recording for a line of text (FNV-1a hash), so a changed line never plays an old recording.
export function clipName(text) {
  let h = 0x811c9dc5;
  for (const c of new TextEncoder().encode(text)) h = Math.imul(h ^ c, 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}
