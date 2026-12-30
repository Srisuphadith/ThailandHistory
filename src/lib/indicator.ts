import type { Area, Group } from '../schema/content.ts';
import type { IndicatorView } from '../schema/site.ts';

export const GROUP: Record<Group, string> = {
  economy: 'เศรษฐกิจ', education: 'การศึกษา', life: 'คุณภาพชีวิต', governance: 'การเมืองและการทุจริต',
};
export const show = (v: number, digits: number) => {
  const text = Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${v < 0 && Number(text.replace(/,/g, '')) !== 0 ? '−' : ''}${text}`;
};
/** % ติดกับตัวเลข หน่วยอื่นเว้นวรรค */
export const withUnit = (v: number, i: Pick<IndicatorView, 'digits' | 'unit'>) =>
  `${show(v, i.digits)}${i.unit.startsWith('%') ? '' : ' '}${i.unit.replace(/ \d+–[\d]+$/, '')}`;
export const yearsOf = (i: IndicatorView, area: Area) => Object.keys(i.values[area]).map(Number);

/** ขอบแกนและขีดที่อ่านง่าย รวมศูนย์เมื่อข้อมูลเริ่มใกล้ศูนย์ */
export function scale(values: number[], count = 4): number[] {
  let lo = Math.min(...values);
  const hi = Math.max(...values);
  if (lo > 0 && lo < hi * 0.5) lo = 0;
  const raw = (hi - lo || Math.abs(hi) || 1) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * mag >= raw * 0.999)! * mag;
  const from = Math.floor(lo / step + 1e-9);
  const to = Math.ceil(hi / step - 1e-9);
  return Array.from({ length: Math.max(1, to - from) + 1 }, (_, k) => Number(((from + k) * step).toFixed(6)));
}
/** ขีดแกนปีเป็นเลข พ.ศ. กลม */
export function yearTicks(from: number, to: number): number[] {
  const span = to - from;
  const step = span > 60 ? 20 : span > 24 ? 10 : 5;
  const first = Math.ceil((from + 543) / step) * step - 543;
  return Array.from({ length: Math.max(0, Math.floor((to - first) / step) + 1) }, (_, k) => first + k * step);
}
