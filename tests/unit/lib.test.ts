import { describe, expect, it } from 'vitest';
import { duration, formatDate, formatRange, toBE, yearRange } from '../../src/lib/date.ts';
import { diff, endpoints, pct, windowYears } from '../../src/lib/gdp.ts';
import { initials } from '../../src/lib/labels.ts';
import type { GdpSeries } from '../../src/schema/site.ts';

describe('วันที่ พ.ศ.', () => {
  it('ก่อนปี 2484 ปีใหม่เริ่มเดือนเมษายน', () => {
    expect(toBE(1939, 1)).toBe(2481);
    expect(toBE(1939, 4)).toBe(2482);
    expect(toBE(1941, 1)).toBe(2484);
    expect(formatDate('1939-01-29')).toBe('29 มกราคม 2481');
  });
  it('แสดงเท่าที่รู้', () => {
    expect(formatDate('1984')).toBe('2527');
    expect(formatDate('1984-11')).toBe('พฤศจิกายน 2527');
    expect(formatRange('2025-09-07', null, 'short')).toBe('7 ก.ย. 2568 – ปัจจุบัน');
    expect(yearRange('1976-04-20', '1976-10-06')).toBe('2519');
  });
  it('ระยะเวลา', () => {
    expect(duration('1992-04-07', '1992-05-24')).toBe('1 เดือน');
    expect(duration('1980-03-03', '1988-08-04')).toBe('8 ปี 5 เดือน');
    expect(duration('2008-12-02', '2008-12-15')).toBe('13 วัน');
  });
});
describe('GDP', () => {
  const g = { THA: { 1971: 4.9, 1972: 4.3, 1973: 10.2 }, WLD: {}, MYS: {}, IDN: {} } as unknown as GdpSeries;
  it('ใช้เฉพาะปีที่มีข้อมูล', () => {
    expect(endpoints(g, 1963, 1971)).toEqual([{ year: 1971, value: 4.9 }]);
    expect(endpoints(g, 1972, 2026).map((x) => x.year)).toEqual([1972, 1973]);
    expect(windowYears(g, 1971, 1972, 2)).toEqual([1971, 1972, 1973]);
  });
  it('ค่าติดลบมีเครื่องหมายลบ', () => {
    expect(pct(-7.63)).toBe('−7.6%');
    expect(diff(-2.75, 3.4)).toBe(6.15);
  });
});
it('ตัวอักษรย่อข้ามสระหน้าและยศ', () => {
  expect(initials('เปรม ติณสูลานนท์')).toBe('ปต');
  expect(initials('จอมพล ป. พิบูลสงคราม')).toBe('พ');
});
