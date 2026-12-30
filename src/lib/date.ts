const SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
const LONG = ['มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน', 'กรกฎาคม', 'สิงหาคม',
  'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];

/**
 * ค.ศ. → พ.ศ. ก่อนปี 2484 ปีใหม่ไทยเริ่ม 1 เมษายน เดือน ม.ค.–มี.ค. จึงยังเป็นปีเดิม (+542)
 * ถ้าไม่รู้เดือนจะใช้ +543
 */
export function toBE(year: number, month?: number): number {
  return year <= 1940 && month !== undefined && month <= 3 ? year + 542 : year + 543;
}
const parts = (iso: string) => iso.split('-').map(Number) as [number, number?, number?];

export function formatDate(iso: string, style: 'short' | 'long' = 'long'): string {
  const [y, m, d] = parts(iso);
  const be = String(toBE(y, m));
  if (m === undefined) return be;
  const month = (style === 'short' ? SHORT : LONG)[m - 1]!;
  return d === undefined ? `${month} ${be}` : `${d} ${month} ${be}`;
}
export function formatRange(start: string, end?: string | null, style: 'short' | 'long' = 'long'): string {
  if (end === null) return `${formatDate(start, style)} – ปัจจุบัน`;
  if (end === undefined || end === start) return formatDate(start, style);
  return `${formatDate(start, style)} – ${formatDate(end, style)}`;
}
export const yearBE = (iso: string) => { const [y, m] = parts(iso); return toBE(y, m); };
export const yearCE = (iso: string) => parts(iso)[0];

export function yearRange(start: string, end: string | null): string {
  const a = yearBE(start);
  if (end === null) return `${a}–ปัจจุบัน`;
  const b = yearBE(end);
  return a === b ? String(a) : `${a}–${b}`;
}
export const days = (start: string, end: string) => Math.round((Date.parse(end) - Date.parse(start)) / 864e5);

/** ระยะเวลาแบบอ่านง่าย ปัดลงเป็นเดือนเต็ม */
export function duration(start: string, end: string): string {
  const [y1, m1, d1] = parts(start) as [number, number, number];
  const [y2, m2, d2] = parts(end) as [number, number, number];
  const months = (y2 - y1) * 12 + (m2 - m1) - (d2 < d1 ? 1 : 0);
  if (months < 1) return `${days(start, end)} วัน`;
  const y = Math.floor(months / 12);
  const m = months % 12;
  return [y ? `${y} ปี` : '', m ? `${m} เดือน` : ''].filter(Boolean).join(' ');
}
