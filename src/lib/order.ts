export interface Orderable { type: 'term' | 'coup' | 'gap' | 'event'; start: string }
const RANK = { coup: 0, gap: 1, term: 2, event: 3 };

/**
 * เรียงตามวันเริ่ม ถ้าวันชนกัน: รัฐประหาร → ช่วงว่าง → สมัยถัดไป
 * สมัยที่จบในวันนั้นเริ่มก่อนหน้าอยู่แล้ว จึงมาก่อนเสมอ
 */
export function compareTimeline(a: Orderable, b: Orderable): number {
  return a.start < b.start ? -1 : a.start > b.start ? 1 : RANK[a.type] - RANK[b.type];
}
