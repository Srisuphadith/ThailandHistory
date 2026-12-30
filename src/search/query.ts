/** ตรรกะค้นหา แยกจาก worker เพื่อให้ทดสอบกับฐานข้อมูลจริงได้ */
export interface Filters { category?: string; from?: number; to?: number }
export interface Hit {
  title: string; body: string; ref_type: string; ref_id: string; category: string | null;
  year_from: number | null; year_to: number | null; href: string;
}
export type Exec = (sql: string, params: (string | number)[]) => Hit[];

export const terms = (q: string) => [...new Set(q.normalize('NFC').trim().toLowerCase().split(/\s+/).filter(Boolean))].slice(0, 8);
const length = (s: string) => [...s].length;
const like = (s: string) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;
const LIMIT = 200;

/**
 * trigram ต้องมีอย่างน้อย 3 ตัวอักษร คำที่สั้นกว่านั้นจึงใช้ LIKE
 * ทุกคำต้องพบ เรียงตามน้ำหนัก ชื่อ > คำเรียกอื่น > เนื้อหา
 */
export function search(exec: Exec, q: string, f: Filters = {}): Hit[] {
  const words = terms(q);
  if (!words.length) return [];
  const long = words.filter((w) => length(w) >= 3);
  const where: string[] = [];
  const params: (string | number)[] = [];
  if (long.length) { where.push('search MATCH ?'); params.push(long.map((w) => `"${w.replaceAll('"', '""')}"`).join(' AND ')); }
  for (const w of words.filter((x) => length(x) < 3)) {
    where.push("(title LIKE ? ESCAPE '\\' OR aliases LIKE ? ESCAPE '\\' OR body LIKE ? ESCAPE '\\')");
    params.push(like(w), like(w), like(w));
  }
  if (f.category) { where.push(f.category === 'source' ? "ref_type = 'source'" : 'category = ?'); if (f.category !== 'source') params.push(f.category); }
  if (f.from !== undefined) { where.push('year_to >= ?'); params.push(f.from); }
  if (f.to !== undefined) { where.push('year_from <= ?'); params.push(f.to); }
  const first = words[0]!;
  const order = long.length ? 'bm25(search, 10.0, 1.0, 4.0)'
    : "CASE WHEN title LIKE ? ESCAPE '\\' THEN 0 WHEN aliases LIKE ? ESCAPE '\\' THEN 1 ELSE 2 END";
  if (!long.length) params.push(like(first), like(first));
  return exec(`SELECT title, body, ref_type, ref_id, category, year_from, year_to, href FROM search
    WHERE ${where.join(' AND ')} ORDER BY (ref_type = 'source'), ${order}, year_from LIMIT ${LIMIT}`, params);
}

/** ตัดช่วงข้อความรอบคำที่พบ ไม่ตัดกลางสระหรือวรรณยุกต์ */
export function snippet(body: string, words: string[], size = 140): string {
  const flat = body.replace(/\s+/g, ' ');
  const at = Math.max(0, ...words.map((w) => flat.toLowerCase().indexOf(w)).filter((i) => i >= 0).slice(0, 1));
  const cut = (i: number) => { let j = Math.max(0, i); while (j > 0 && /\p{M}/u.test(flat[j] ?? '')) j--; return j; };
  const from = cut(at - 40);
  const to = from + size >= flat.length ? flat.length : cut(from + size);
  return `${from ? '…' : ''}${flat.slice(from, to)}${to < flat.length ? '…' : ''}`;
}
/** แบ่งข้อความเป็นส่วนที่ตรงและไม่ตรง เพื่อเน้นคำโดยไม่ใช้ HTML ดิบ */
export function highlight(text: string, words: string[]): { text: string; hit: boolean }[] {
  if (!words.length) return [{ text, hit: false }];
  const re = new RegExp(`(${words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'gi');
  return text.split(re).map((t, i) => ({ text: t, hit: i % 2 === 1 })).filter((x) => x.text);
}
