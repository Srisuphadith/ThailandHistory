import { readFileSync, writeFileSync } from 'node:fs';
import { parse } from 'yaml';
import { z } from 'zod';
import { Indicator, IndicatorData } from '../src/schema/content.ts';

type Series = z.input<typeof IndicatorData>['series'][string];
type Config = z.output<typeof Indicator>;
const AREAS = ['THA', 'WLD', 'MYS', 'IDN'] as const;
const empty = (): Series['values'] => ({ THA: {}, WLD: {}, MYS: {}, IDN: {} });
const keep = (v: number, digits: number) => Number(v.toFixed(Math.max(digits + 1, 2)));

async function get(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(40_000), headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return r;
}
const Wb = z.tuple([z.object({ pages: z.literal(1), lastupdated: z.string() }),
  z.array(z.object({ countryiso3code: z.enum(AREAS), date: z.string(), value: z.number().nullable() }))]);
async function wb(i: Config): Promise<Series> {
  const [meta, rows] = Wb.parse(await (await get(`https://api.worldbank.org/v2/country/THA;WLD;MYS;IDN/indicator/${i.code}?format=json&per_page=1000`)).json());
  const values = empty();
  for (const r of rows.sort((a, b) => Number(a.date) - Number(b.date)))
    if (r.value !== null && Number(r.date) >= i.start) values[r.countryiso3code][r.date] = keep(r.value, i.digits);
  return { updated: meta.lastupdated, values };
}
/** อันดับ = 1 + จำนวนประเทศที่ได้ค่ามากกว่า ประเทศที่เท่ากันได้อันดับเดียวกัน */
async function owid(i: Config): Promise<Series> {
  const base = `https://ourworldindata.org/grapher/${i.code}`;
  const [csv, meta] = await Promise.all([get(`${base}.csv?csvType=full&useColumnShortNames=true`).then((r) => r.text()), get(`${base}.metadata.json`).then((r) => r.json())]);
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  if (!head!.startsWith('entity,code,year,')) throw new Error(`${i.id}: รูปแบบ CSV เปลี่ยน`);
  const values = empty();
  const byYear: Record<string, { code: string; v: number }[]> = {};
  for (const line of lines) {
    const m = /^(?:"[^"]*"|[^,]*),([^,]*),(\d{4}),([^,]*)/.exec(line);
    if (!m || m[3] === '' || Number(m[2]) < i.start) continue;
    const [, code, year, raw] = m as unknown as [string, string, string, string];
    const v = Number(raw);
    const area = code === 'OWID_WRL' ? 'WLD' : AREAS.find((a) => a === code);
    if (area) values[area][year] = keep(v, i.digits);
    // รหัส OWID_ เป็นภูมิภาค ยกเว้นโคโซโว
    if (code && (!code.startsWith('OWID_') || code === 'OWID_KOS')) (byYear[year] ??= []).push({ code, v });
  }
  const ranks: NonNullable<Series['ranks']> = {};
  for (const [year, list] of Object.entries(byYear)) {
    const tha = list.find((x) => x.code === 'THA');
    if (tha) ranks[year] = [1 + list.filter((x) => x.v > tha.v).length, list.length];
  }
  const updated = Object.values((meta as { columns: Record<string, { lastUpdated: string }> }).columns)[0]!.lastUpdated;
  return { updated, values, ...(i.rank ? { ranks } : {}) };
}
const Ti = z.array(z.object({ iso3: z.string(), year: z.number(), score: z.number(), rank: z.number() }));
async function ti(i: Config): Promise<Series> {
  const rows = Ti.parse(await (await get('https://www.transparency.org/api/latest/cpi')).json()).sort((a, b) => a.year - b.year);
  const values = empty();
  const ranks: NonNullable<Series['ranks']> = {};
  for (const r of rows.filter((x) => x.year >= i.start)) {
    const area = AREAS.find((a) => a === r.iso3);
    if (area) values[area][r.year] = r.score;
    if (area === 'THA') ranks[r.year] = [r.rank, rows.filter((x) => x.year === r.year).length];
  }
  return { values, ranks };
}

const list = z.array(Indicator).parse(parse(readFileSync('content/indicators.yaml', 'utf8')));
const from = { wb, owid, ti };
const entries = await Promise.all(list.map(async (i) => {
  const s = await from[i.from](i);
  if (i.thailand_only) for (const a of AREAS) if (a !== 'THA') s.values[a] = {};
  const years = Object.keys(s.values.THA);
  if (years.length < 5) throw new Error(`${i.id}: ข้อมูลไทยน้อยผิดปกติ ไม่เขียนทับไฟล์เดิม`);
  const last = years.at(-1)!;
  console.log(`${i.id}: ${years[0]}–${last} ไทย ${s.values.THA[last]}${s.ranks ? ` อันดับ ${s.ranks[last]?.join('/')}` : ''} · ${AREAS.slice(1).map((a) => `${a} ${Object.keys(s.values[a]).length}`).join(' ')}`);
  return [i.id, s] as const;
}));
const fetched_at = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bangkok' }).format(new Date());
writeFileSync('data/indicators.json', `${JSON.stringify(IndicatorData.parse({ fetched_at, series: Object.fromEntries(entries) }), null, 1)}\n`);
