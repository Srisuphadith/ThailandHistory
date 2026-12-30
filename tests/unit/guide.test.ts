import { describe, expect, it } from 'vitest';
import { check } from '../../scripts/build.ts';
import { loadContent, photoIds } from '../../scripts/load.ts';

const load = () => loadContent(process.cwd());
const errors = (edit: (c: ReturnType<typeof load>) => void) => { const c = load(); edit(c); return check(c, photoIds(process.cwd())).errors; };

describe('หน้าสรุปและตารางเทียบ', () => {
  it('นับครบตามที่หน้าวิธีการเขียนไว้', () => {
    const c = load();
    expect(c.constitutions).toHaveLength(20);
    expect(c.constitutions.filter((k) => k.ended_by === 'coup')).toHaveLength(9);
    expect(c.elections.list).toHaveLength(28);
    expect(c.elections.list.filter((e) => e.first === 'void')).toHaveLength(2);
    expect(c.elections.list.filter((e) => e.first === 'no' || e.first === 'changed')).toHaveLength(8);
    expect(c.elections.list.map((e) => e.date)).toEqual(c.elections.list.map((e) => e.date).sort());
  });
  it('รัฐธรรมนูญที่สิ้นสุดเพราะรัฐประหาร จบในวันที่มีรัฐประหารจริง', () => {
    const c = load();
    const dates = new Set(c.coups.filter((k) => k.outcome === 'success').map((k) => k.date));
    for (const k of c.constitutions) if (k.ended_by === 'coup') expect(dates, k.id).toContain(k.end);
  });
  it('แหล่ง ลิงก์ และสมัยที่ไม่มีจริงทำให้สร้างไม่ผ่าน', () => {
    expect(errors((c) => { c.glossary[0]!.sources[0]!.id = 'nope'; }).join()).toContain('nope');
    expect(errors((c) => { c.eras[0]!.links = [{ label: 'x', href: '/term/nope' }]; }).join()).toContain('/term/nope');
    expect(errors((c) => { c.elections.list[0]!.terms = ['nope']; }).join()).toContain('nope');
  });
});
