/**
 * A short name for this tablet ("POS 4F2A"), printed as "User" on the slip like a till number,
 * so a slip can be traced back to the tablet that printed it.
 */
const KEY = 'pos_device_code_v1';

export function deviceName(): string {
  try {
    let code = localStorage.getItem(KEY);
    if (!code) {
      const bytes = new Uint8Array(2);
      crypto.getRandomValues(bytes);
      code = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('').toUpperCase();
      localStorage.setItem(KEY, code);
    }
    return `POS ${code}`;
  } catch {
    return 'POS';
  }
}
