import Database from 'better-sqlite3';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { assertAllCited, build, check, EXPECTED } from '../../scripts/build.ts';
import { loadContent } from '../../scripts/load.ts';
import { compareTimeline } from '../../src/lib/order.ts';
import { Claim } from '../../src/schema/content.ts';
import type { CoupCardData, TimelineItem } from '../../src/schema/site.ts';

const root = process.cwd();
const dir = mkdtempSync(join(tmpdir(), 'thai-'));
const content = loadContent(root);
let out: ReturnType<typeof build>;
let items: TimelineItem[];
beforeAll(() => { out = build(content, root, join(dir, 'a.db'), []); items = out.core.items; });
afterAll(() => rmSync(dir, { recursive: true }));

const claim = { section: 'what', kind: 'fact', body: 'ทดสอบ', sources: ['x'] };
describe('กติกาแหล่งอ้างอิง', () => {
  it('ข้อความที่ไม่มีแหล่งไม่ผ่าน', () => {
    expect(Claim.safeParse(claim).success).toBe(true);
    expect(Claim.safeParse({ ...claim, sources: [] }).success).toBe(false);
    expect(Claim.safeParse({ ...claim, sources: undefined }).success).toBe(false);
  });
  it('ข้อความวิเคราะห์ต้องมีความมั่นใจ โมเดล และวันที่', () => {
    expect(Claim.safeParse({ ...claim, kind: 'analysis' }).success).toBe(false);
    expect(Claim.safeParse({ ...claim, confidence: 'high' }).success).toBe(false);
  });
  it('อ้างแหล่งที่ไม่มีอยู่ทำให้ build ล้ม', () => {
    const bad = structuredClone(content);
    bad.terms[0]!.claims[0]!.sources = [{ id: 'no-such-source', locator: '' }];
    expect(() => build(bad, root, join(dir, 'b.db'), [])).toThrow(/no-such-source/);
  });
  it('ตรวจซ้ำในฐานข้อมูล: ข้อความที่แหล่งหายไปทำให้ล้ม', () => {
    const db = new Database(join(dir, 'a.db'));
    assertAllCited(db);
    db.exec("DELETE FROM claim_source WHERE claim_id = 'prem#1'");
    expect(() => assertAllCited(db)).toThrow(/prem#1/);
    db.close();
  });
});
describe('ลำดับเวลา', () => {
  it('จำนวนตรงตามแผน', () => {
    const terms = items.filter((i) => i.type === 'term');
    const coups = items.filter((i): i is CoupCardData => i.type === 'coup');
    expect(terms).toHaveLength(EXPECTED.terms);
    expect(new Set(terms.map((t) => t.person)).size).toBe(EXPECTED.people);
    expect(coups.filter((c) => c.outcome === 'success').map((c) => c.no)).toEqual([...Array(13)].map((_, i) => i + 1));
    expect(coups.filter((c) => c.outcome !== 'success').map((c) => c.no)).toEqual([...Array(9)].map((_, i) => i + 1));
  });
  it('วันชนกัน: รัฐประหาร → ช่วงว่าง → สมัย', () => {
    const at = (type: 'term' | 'coup' | 'gap') => ({ type, start: '2000-01-01' });
    expect([at('term'), at('gap'), at('coup')].sort(compareTimeline).map((x) => x.type)).toEqual(['coup', 'gap', 'term']);
  });
  it('ครั้งที่ไม่สำเร็จอยู่หลังสมัยที่เกิด', () => {
    const ids = items.map((i) => i.id);
    const at = ids.indexOf('prem');
    expect(ids.slice(at, at + 4)).toEqual(['prem', 'rebellion-1981', 'rebellion-1985', 'chatichai']);
  });
  it('card เหตุการณ์อยู่หลังสมัยที่เกิดและก่อนสมัยถัดไป', () => {
    const list = items.filter((i) => i.type === 'event');
    expect(list.map((e) => e.id)).toEqual(expect.arrayContaining(['october-1973', 'black-may-1992', 'financial-crisis-1997']));
    for (const e of list.filter((x) => x.id !== 'revolution-1932')) {
      const before = items.slice(0, items.indexOf(e)).filter((i) => i.type === 'term').at(-1);
      expect(before?.id, e.id).toBe(e.term);
    }
  });
  it('เริ่มที่การเปลี่ยนแปลงการปกครอง แล้วเป็นนายกรัฐมนตรีคนแรก', () => {
    expect(items.slice(0, 2).map((i) => i.id)).toEqual(['revolution-1932', 'mano']);
  });
  it('ก่อนช่วงข้อมูล GDP มีแดง 7 เหลือง 6', () => {
    const early = items.slice(0, items.findIndex((i) => i.id === 'thanom-1')).filter((i): i is CoupCardData => i.type === 'coup');
    expect(early.filter((c) => c.outcome === 'success')).toHaveLength(7);
    expect(early.filter((c) => c.outcome !== 'success')).toHaveLength(6);
  });
  it('สมัยไม่ซ้อนกัน', () => {
    const terms = items.filter((i) => i.type === 'term');
    terms.slice(1).forEach((t, i) => expect(t.start >= terms[i]!.end!, t.id).toBe(true));
  });
});
describe('เนื้อหาครบโครง', () => {
  const has = (id: string, s: string) => out.detail.claims[id]!.some((c) => c.section === s);
  it('ทุก card มีข้อเท็จจริงและการวิเคราะห์', () => {
    for (const [id, list] of Object.entries(out.detail.claims)) {
      expect(list.some((c) => c.kind === 'fact'), id).toBe(true);
      expect(list.some((c) => c.kind === 'analysis'), id).toBe(true);
    }
  });
  it('หัวข้อบังคับ', () => {
    for (const i of items) {
      if (i.type === 'term') { expect(has(i.id, 'entry'), i.id).toBe(true); expect(has(i.id, 'exit'), i.id).toBe(i.end !== null); }
      if (i.type === 'coup') for (const s of ['what', 'cause', i.outcome === 'success' ? 'constitution' : 'fate']) expect(has(i.id, s), `${i.id} ${s}`).toBe(true);
    }
  });
  it('เลขอ้างอิงทุกตัวมีในหน้ารวม และแหล่งแรกคือ GDP', () => {
    const ns = new Set(out.core.sources.map((s) => s.n));
    for (const c of [...Object.values(out.detail.claims).flat(), ...out.detail.events.flatMap((e) => e.claims)])
      for (const r of c.refs) expect(ns.has(r.n)).toBe(true);
    expect(out.core.gdpRef).toBe(1);
  });
});
describe('รูปบุคคล', () => {
  const credit = { person: 'prem', credit: 'ผู้ถ่าย', source_url: 'https://example.org/a', license: 'CC BY 4.0' };
  it('มีรูปแต่ไม่มีเครดิต: เตือนและยังใช้รูป', () => {
    const r = build({ ...content, images: [] }, root, join(dir, 'c.db'), ['prem']);
    expect(r.warnings.join()).toMatch(/prem\.jpg: ขาดเครดิต/);
    expect(r.core.people.prem!.image).toEqual({ file: '/people/prem.jpg' });
  });
  it('มีรูปและเครดิต', () => {
    const r = build({ ...content, images: [credit] } as typeof content, root, join(dir, 'd.db'), ['prem']);
    expect(r.core.people.prem!.image).toMatchObject({ file: '/people/prem.jpg', credit: 'ผู้ถ่าย' });
  });
  it('มีเครดิตแต่ไม่มีไฟล์: เตือน ไม่ล้ม', () => {
    const r = check({ ...content, images: [credit] } as typeof content, []);
    expect(r.errors).toEqual([]);
    expect(r.warnings.join()).toMatch(/ไม่มีไฟล์ people\/prem\.jpg/);
  });
});
