import { writeFileSync } from 'node:fs';
import { z } from 'zod';
import { Gdp } from '../src/schema/content.ts';

const URL = 'https://api.worldbank.org/v2/country/THA;WLD;MYS;IDN/indicator/NY.GDP.MKTP.KD.ZG?format=json&per_page=1000&date=1970:2100';
const Row = z.object({ countryiso3code: z.enum(['THA', 'WLD', 'MYS', 'IDN']), date: z.string(), value: z.number().nullable() });
const Reply = z.tuple([z.object({ pages: z.literal(1), lastupdated: z.string() }), z.array(Row)]);

const res = await fetch(URL);
if (!res.ok) throw new Error(`World Bank ตอบกลับ ${res.status}`);
const [meta, rows] = Reply.parse(await res.json());
const values: Record<string, Record<string, number>> = { THA: {}, WLD: {}, MYS: {}, IDN: {} };
for (const r of rows.sort((a, b) => Number(a.date) - Number(b.date)))
  if (r.value !== null && Number(r.date) >= 1971) values[r.countryiso3code]![r.date] = Math.round(r.value * 100) / 100;
if (Object.keys(values.THA!).length < 50) throw new Error('ข้อมูลไทยน้อยผิดปกติ ไม่เขียนทับไฟล์เดิม');
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());
writeFileSync('data/gdp.json', `${JSON.stringify(Gdp.parse({
  indicator: 'gdp_growth', source: 'wb-gdp-growth', lastupdated: meta.lastupdated, fetched_at: today, values }), null, 1)}\n`);
console.log(`บันทึก data/gdp.json (World Bank อัปเดต ${meta.lastupdated}) ปีล่าสุดของไทย ${Object.keys(values.THA!).at(-1)}`);
