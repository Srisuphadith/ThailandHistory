import type { GdpSeries } from '../schema/site.ts';
import type { Area } from '../schema/content.ts';

export const AREAS: { id: Area; label: string }[] = [
  { id: 'THA', label: 'ไทย' }, { id: 'WLD', label: 'โลก' },
  { id: 'MYS', label: 'มาเลเซีย' }, { id: 'IDN', label: 'อินโดนีเซีย' },
];
/** เครื่องหมายลบจริง (U+2212) ใช้แยก GDP ติดลบแทนการใช้สี */
export const pct = (v: number) => `${v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}%`;

export const lastYear = (g: GdpSeries) => Math.max(...Object.keys(g.THA).map(Number));
export const FIRST_YEAR = 1971;

/** ปีเข้ากับปีออก เฉพาะปีที่มีข้อมูล */
export function endpoints(g: GdpSeries, start: number, end: number): { year: number; value: number }[] {
  const from = Math.max(start, FIRST_YEAR);
  const to = Math.min(end, lastYear(g));
  return [...new Set([from, to])].filter((y) => y >= from && y <= to && g.THA[y] !== undefined)
    .map((y) => ({ year: y, value: g.THA[y]! }));
}
export function windowYears(g: GdpSeries, start: number, end: number, pad: number): number[] {
  const from = Math.max(start - pad, FIRST_YEAR);
  const to = Math.min(end + pad, lastYear(g));
  return Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i);
}
/** ผลต่างเป็นจุดร้อยละ (percentage point) */
export const diff = (a: number, b: number) => Math.round((b - a) * 100) / 100;
