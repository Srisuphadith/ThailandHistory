import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { scale, show, withUnit, yearTicks } from '../../src/lib/indicator.ts';
import { IndicatorData } from '../../src/schema/content.ts';

describe('กราฟตัวชี้วัด', () => {
  it('แกนครอบทุกค่าและเริ่มที่ศูนย์เมื่อข้อมูลอยู่ใกล้ศูนย์', () => {
    for (const v of [[0.026, 0.71], [-13.1, 13.3], [360, 441], [103, 14500], [5, 5], [0, 0]]) {
      const t = scale(v);
      expect(t[0]).toBeLessThanOrEqual(Math.min(...v));
      expect(t.at(-1)).toBeGreaterThanOrEqual(Math.max(...v));
      expect(t.length).toBeGreaterThan(1);
      expect(t.length).toBeLessThan(8);
    }
    expect(scale([103, 14500])[0]).toBe(0);
    expect(scale([360, 441])[0]).toBe(350);
  });
  it('ขีดปีเป็น พ.ศ. กลมและอยู่ในช่วง', () => {
    const t = yearTicks(1932, 2025);
    expect(t.map((y) => y + 543)).toEqual([2480, 2500, 2520, 2540, 2560]);
  });
  it('เขียนตัวเลขพร้อมหน่วย', () => {
    expect(show(-0.04, 1)).toBe('0.0');
    expect(withUnit(-0.13, { digits: 1, unit: '%' })).toBe('−0.1%');
    expect(withUnit(8055.7, { digits: 0, unit: 'ดอลลาร์สหรัฐ' })).toBe('8,056 ดอลลาร์สหรัฐ');
    expect(withUnit(0.796, { digits: 3, unit: 'คะแนน 0–1' })).toBe('0.796 คะแนน');
  });
  it('อันดับไม่เกินจำนวนประเทศ และตรงกับที่ต้นทางประกาศ', () => {
    const { series } = IndicatorData.parse(JSON.parse(readFileSync('data/indicators.json', 'utf8')));
    for (const s of Object.values(series)) for (const [r, n] of Object.values(s.ranks ?? {})) expect(r).toBeLessThanOrEqual(n);
    expect(series['hdi']!.ranks!['2025']).toEqual([86, 193]);
    expect(series['corruption-perceptions']!.ranks!['2025']).toEqual([116, 182]);
    expect(series['pisa-science']!.ranks!['2025']![0]).toBe(53);
  });
});
