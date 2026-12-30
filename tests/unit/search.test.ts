import Database from 'better-sqlite3';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { highlight, search, snippet, terms, type Exec, type Filters } from '../../src/search/query.ts';

let db: Database.Database;
let exec: Exec;
beforeAll(() => { db = new Database('public/app.db', { readonly: true }); exec = (sql, p) => db.prepare(sql).all(...p) as never; });
afterAll(() => db.close());
const ids = (q: string, f?: Filters) => search(exec, q, f).map((h) => h.ref_id);

describe('ค้นหา', () => {
  it('หาคำที่แผนกำหนด', () => {
    expect(ids('ต้มยำกุ้ง')[0]).toBe('financial-crisis-1997');
    expect(ids('บาท')).toContain('baht-devaluation-1984');
  });
  it('ชื่อคนขึ้นก่อนเนื้อหา', () => expect(ids('ทักษิณ')[0]).toBe('thaksin'));
  it('คำสั้นกว่า 3 ตัวอักษร', () => expect(ids('ป.').length).toBeGreaterThan(0));
  it('ทุกคำต้องพบ', () => {
    const both = ids('รัฐประหาร สฤษดิ์');
    expect(both.length).toBeGreaterThan(0);
    expect(both.length).toBeLessThan(ids('รัฐประหาร').length);
  });
  it('พิมพ์สระอำแบบแยกหรือช่องว่างเกินก็ไม่พัง', () => expect(ids('  ต้มยำกุ้ง  ')).toEqual(ids('ต้มยำกุ้ง')));
  it('กรองหมวดและปี', () => {
    expect(search(exec, 'รัฐประหาร', { category: 'failed' }).every((h) => h.category === 'failed')).toBe(true);
    expect(search(exec, 'รัฐประหาร', { from: 1990, to: 1992 }).every((h) => h.year_from! <= 1992 && h.year_to! >= 1990)).toBe(true);
    expect(search(exec, 'World Bank', { category: 'source' }).length).toBeGreaterThan(0);
  });
  it('อักขระพิเศษไม่ทำให้ error', () => {
    for (const q of ['"', '%', '_', "'", 'AND OR', '*(', '\\', 'a"b"c', '%%%', '']) expect(() => ids(q), q).not.toThrow();
    expect(ids('%')).not.toEqual(ids('รัฐ'));
  });
});
it('ตัดและเน้นข้อความ', () => {
  expect(highlight('ค่าเงินบาทลด', ['บาท'])).toEqual([{ text: 'ค่าเงิน', hit: false }, { text: 'บาท', hit: true }, { text: 'ลด', hit: false }]);
  expect(highlight('a(b', ['(b'])[1]).toEqual({ text: '(b', hit: true });
  expect(snippet('ก'.repeat(200) + 'บาท', ['บาท'])).toMatch(/^…ก+บาท$/);
  expect(terms('A a')).toEqual(['a']);
});
