import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import Database from 'better-sqlite3';
import { formatDate, formatRange, yearCE } from '../src/lib/date.ts';
import { compareTimeline } from '../src/lib/order.ts';
import type { Claim, Note } from '../src/schema/content.ts';
import type {
  ClaimView, Core, Detail, EventView, GdpSeries, Guide, IndicatorView, PersonView, SourceView, TimelineItem,
} from '../src/schema/site.ts';
import type { Content } from './load.ts';

/** ข้อความของหน้าสรุปทุกหน้า พร้อมชื่อและที่อยู่ ใช้ทั้งตรวจแหล่ง นับการใช้ และทำดัชนีค้นหา */
function guideNotes(c: Content): { owner: string; label: string; href: string; notes: Note[] }[] {
  const some = (...n: (Note | undefined)[]) => n.filter((x): x is Note => x !== undefined);
  return [
    ...c.eras.map((e) => ({ owner: e.id, label: `เริ่มต้น: ${e.title}`, href: `/start#${e.id}`, notes: e.notes })),
    ...c.background.map((e) => ({ owner: e.id, label: `ก่อน 2475: ${e.title}`, href: `/before-2475#${e.id}`, notes: e.notes })),
    ...c.constitutions.map((k) => ({ owner: k.id, label: `รัฐธรรมนูญฉบับที่ ${k.no}`, href: `/constitutions#${k.id}`,
      notes: some(k.origin, k.parliament, k.pm, k.ended, k.note) })),
    ...c.elections.list.map((e) => ({ owner: e.id, label: `การเลือกตั้ง ${formatDate(e.date, 'short')}`, href: `/elections#${e.id}`,
      notes: some({ body: 'ผลการเลือกตั้ง', sources: e.sources }, e.note) })),
    { owner: 'systems', label: 'ระบบเลือกตั้งแต่ละช่วง', href: '/elections#systems', notes: c.elections.systems },
    ...c.glossary.map((w) => ({ owner: w.id, label: `ศัพท์: ${w.term}`, href: `/glossary#${w.id}`, notes: [w] })),
  ];
}

export const EXPECTED = { terms: 41, people: 32, success: 13, failed: 9 };
const MAX_EVENTS = 10;

function unique(kind: string, ids: string[], errors: string[]) {
  const seen = new Set<string>();
  for (const i of ids) { if (seen.has(i)) errors.push(`${kind}: id ซ้ำ "${i}"`); seen.add(i); }
}

/** ตรวจความสัมพันธ์ข้ามไฟล์ที่ Zod มองไม่เห็น */
export function check(c: Content, photos: string[]): { errors: string[]; warnings: string[] } {
  const errors: string[] = [];
  const warnings: string[] = [];
  unique('people', c.people.map((x) => x.id), errors);
  unique('sources', c.sources.map((x) => x.id), errors);
  unique('sources url', c.sources.map((x) => x.url), errors);
  // ทุกหน้าใช้ id เดียวกันใน claims จึงห้ามชนกันข้ามชนิด
  unique('content', [...c.terms, ...c.gaps, ...c.coups, ...c.events].map((x) => x.id), errors);

  const people = new Set(c.people.map((x) => x.id));
  const sources = new Map(c.sources.map((x) => [x.id, x]));
  const terms = new Map(c.terms.map((x) => [x.id, x]));
  const gaps = new Map(c.gaps.map((x) => [x.id, x]));
  const used = new Set<string>([c.gdp.source]);
  if (!sources.has(c.gdp.source)) errors.push(`gdp: ไม่พบแหล่ง "${c.gdp.source}"`);

  unique('indicators', c.indicators.map((x) => x.id), errors);
  for (const i of c.indicators) {
    used.add(i.source);
    if (!sources.has(i.source)) errors.push(`${i.id}: ไม่พบแหล่ง "${i.source}"`);
    const d = c.indicatorData.series[i.id];
    if (!d || !Object.keys(d.values.THA).length) errors.push(`${i.id}: ไม่มีข้อมูลของไทยใน data/indicators.json รัน npm run fetch-indicators`);
  }

  const claims = (owner: string, list: Claim[]) => list.forEach((cl, i) => {
    for (const s of cl.sources) {
      used.add(s.id);
      if (!sources.has(s.id)) errors.push(`${owner} ข้อความที่ ${i + 1}: ไม่พบแหล่ง "${s.id}"`);
    }
    if (cl.kind === 'fact' && cl.sources.every((s) => sources.get(s.id)?.tier === 4))
      warnings.push(`${owner} ข้อความที่ ${i + 1} (${cl.section}): อ้างสารานุกรมอย่างเดียว`);
  });
  for (const t of c.terms) {
    if (!people.has(t.person)) errors.push(`${t.id}: ไม่พบบุคคล "${t.person}"`);
    if (t.end_date && t.end_date < t.start_date) errors.push(`${t.id}: วันสิ้นสุดก่อนวันเริ่ม`);
    claims(t.id, t.claims);
    const n = c.events.filter((e) => e.terms.includes(t.id));
    if (n.length > MAX_EVENTS && !n.some((e) => e.importance_note))
      warnings.push(`${t.id}: มี ${n.length} เหตุการณ์ เกิน ${MAX_EVENTS} แต่ไม่มี importance_note`);
  }
  for (const g of c.gaps) {
    if (g.end_date < g.start_date) errors.push(`${g.id}: วันสิ้นสุดก่อนวันเริ่ม`);
    claims(g.id, g.claims);
  }
  for (const e of c.events) {
    claims(e.id, e.claims);
    for (const t of e.terms) if (!terms.has(t)) errors.push(`${e.id}: ไม่พบสมัย "${t}"`);
    if (e.end_date && e.end_date < e.start_date) errors.push(`${e.id}: วันสิ้นสุดก่อนวันเริ่ม`);
    // เหตุการณ์ก่อนมีนายกรัฐมนตรีคนแรก (24 มิถุนายน 2475) ไม่มีสมัยให้อยู่ จึงผูกกับสมัยที่ตามมา
    const first = c.terms.map((t) => t.start_date).sort()[0]!;
    if ((e.end_date ?? e.start_date) >= first && e.terms.every((id) => {
      const t = terms.get(id);
      const [s, f] = [e.start_date, e.end_date ?? e.start_date];
      return t && (f < t.start_date.slice(0, f.length) || (t.end_date && s > t.end_date.slice(0, s.length)));
    })) errors.push(`${e.id}: วันที่อยู่นอกช่วงของทุกสมัยที่อ้าง`);
  }
  for (const k of c.coups) {
    claims(k.id, k.claims);
    for (const p of k.people) if (!people.has(p.id)) errors.push(`${k.id}: ไม่พบบุคคล "${p.id}"`);
    const during = k.during_term ? terms.get(k.during_term) : k.during_gap ? gaps.get(k.during_gap) : undefined;
    if ((k.during_term || k.during_gap) && !during) errors.push(`${k.id}: ไม่พบสมัยหรือช่วงที่เกิดเหตุ`);
    if (during && (k.date < during.start_date || (during.end_date && k.date > during.end_date)))
      errors.push(`${k.id}: วันที่อยู่นอกช่วงของ ${during.id}`);
  }
  const pages = guideNotes(c);
  for (const g of pages) for (const n of g.notes) for (const s of n.sources) {
    used.add(s.id);
    if (!sources.has(s.id)) errors.push(`${g.owner}: ไม่พบแหล่ง "${s.id}"`);
  }
  for (const [kind, list] of Object.entries({ constitutions: c.constitutions, elections: c.elections.list, glossary: c.glossary, eras: c.eras, background: c.background }))
    unique(kind, list.map((x) => x.id), errors);
  // ลิงก์ภายในต้องไปถึงหน้าและหัวข้อที่มีจริง
  const targets = new Set(['/', '/start', '/before-2475', '/constitutions', '/elections', '/glossary', '/references', '/method',
    ...pages.map((g) => g.href), ...c.terms.map((t) => `/term/${t.id}`), ...c.coups.map((k) => `/coup/${k.id}`),
    ...c.events.flatMap((e) => e.terms.map((t) => `/term/${t}#${e.id}`))]);
  for (const x of [...c.constitutions.map((k) => ({ id: k.id, links: [{ href: k.href }] })), ...c.eras, ...c.background, ...c.glossary])
    for (const l of x.links) if (!targets.has(l.href)) errors.push(`${x.id}: ลิงก์ ${l.href} ไม่มีอยู่`);
  c.constitutions.forEach((k, i) => {
    const prev = c.constitutions[i - 1];
    if (k.no !== i + 1) errors.push(`${k.id}: ลำดับฉบับไม่ต่อเนื่อง`);
    if (prev && (!prev.end || k.start < prev.end)) errors.push(`${k.id}: วันเริ่มอยู่ก่อนวันสิ้นสุดของฉบับก่อน`);
    if (k.end && k.end < k.start) errors.push(`${k.id}: วันสิ้นสุดก่อนวันเริ่ม`);
  });
  for (const e of c.elections.list) for (const t of e.terms) {
    const term = terms.get(t);
    if (!term) errors.push(`${e.id}: ไม่พบสมัย "${t}"`);
    else if (term.end_date && term.end_date < e.date) errors.push(`${e.id}: สมัย ${t} จบก่อนวันเลือกตั้ง`);
  }
  for (const s of c.sources) if (!used.has(s.id)) warnings.push(`sources: "${s.id}" ยังไม่ถูกอ้าง`);
  const credited = new Set(c.images.map((i) => i.person));
  for (const p of photos) {
    if (!people.has(p)) warnings.push(`รูป people/${p}.jpg: ไม่มีบุคคล id นี้`);
    else if (!credited.has(p)) warnings.push(`รูป people/${p}.jpg: ขาดเครดิตใน content/images.yaml`);
  }
  for (const i of c.images) {
    if (!people.has(i.person)) errors.push(`images.yaml: ไม่พบบุคคล "${i.person}"`);
    else if (!photos.includes(i.person)) warnings.push(`images.yaml: ไม่มีไฟล์ people/${i.person}.jpg`);
  }
  return { errors, warnings };
}

export const NO_SOURCE_SQL = `SELECT c.id FROM claim c
LEFT JOIN claim_source cs ON cs.claim_id = c.id
WHERE cs.claim_id IS NULL`;

export function assertAllCited(db: Database.Database) {
  const rows = db.prepare(NO_SOURCE_SQL).pluck().all();
  if (rows.length) throw new Error(`ข้อความไม่มีแหล่งอ้างอิง: ${rows.join(', ')}`);
}

export function build(c: Content, root: string, dbFile: string, photos: string[]) {
  const { errors, warnings } = check(c, photos);
  if (errors.length) throw new Error(errors.join('\n'));

  const timeline = [
    ...c.terms.map((d) => ({ type: 'term' as const, start: d.start_date, d })),
    ...c.coups.map((d) => ({ type: 'coup' as const, start: d.date, d })),
    ...c.gaps.map((d) => ({ type: 'gap' as const, start: d.start_date, d })),
  ].sort(compareTimeline);
  const events = [...c.events].sort((a, b) => (a.start_date < b.start_date ? -1 : a.start_date > b.start_date ? 1 : 0));

  // เลขอ้างอิง: GDP ก่อน แล้วไล่ตามลำดับที่ปรากฏบน timeline
  const refNo = new Map<string, number>();
  const number = (id: string) => { if (!refNo.has(id)) refNo.set(id, refNo.size + 1); };
  number(c.gdp.source);
  for (const t of timeline) {
    t.d.claims.forEach((cl) => cl.sources.forEach((s) => number(s.id)));
    if (t.type === 'term')
      events.filter((e) => e.terms.includes(t.d.id)).forEach((e) => e.claims.forEach((cl) => cl.sources.forEach((s) => number(s.id))));
  }
  c.sources.forEach((s) => number(s.id));

  const db = new Database(dbFile);
  db.exec(readFileSync(join(root, 'db/schema.sql'), 'utf8'));
  const run = (table: string, row: Record<string, unknown>) => {
    const k = Object.keys(row);
    db.prepare(`INSERT INTO ${table} (${k.join(',')}) VALUES (${k.map((x) => `@${x}`).join(',')})`)
      .run(Object.fromEntries(k.map((x) => [x, row[x] ?? null])));
  };
  const personName = new Map(c.people.map((p) => [p.id, p.name]));
  const personAlias = new Map(c.people.map((p) => [p.id, p.aliases.join(' ')]));
  const saveClaims = (owner: string, col: string, list: Claim[]) => list.forEach((cl, sort) => {
    const id = `${owner}#${sort + 1}`;
    run('claim', {
      id, [col]: owner, section: cl.section, kind: cl.kind, body: cl.body, sort,
      ...(cl.kind === 'analysis' ? { confidence: cl.confidence, model: cl.model, analyzed_at: cl.analyzed_at } : {}),
    });
    for (const s of cl.sources) run('claim_source', { claim_id: id, source_id: s.id, locator: s.locator });
  });
  const index = (row: { title: string; body: string; aliases: string; ref_type: string; ref_id: string;
    category?: string; year_from?: number; year_to?: number; href: string }) => run('search', row);
  const text = (list: Claim[]) => list.map((x) => x.body).join('\n');

  db.transaction(() => {
    for (const p of c.people) run('person', { id: p.id, name_th: p.name, aliases: p.aliases.join(' ') });
    for (const i of c.images.filter((x) => photos.includes(x.person)))
      run('person_image', { person_id: i.person, file: `people/${i.person}.jpg`, credit: i.credit, source_url: i.source_url, license: i.license });
    for (const s of c.sources) {
      run('source', { ...s, ref_no: refNo.get(s.id) });
      index({ title: s.title, body: [s.publisher, s.author].filter(Boolean).join(' '), aliases: s.url,
        ref_type: 'source', ref_id: s.id, href: `/references#ref-${refNo.get(s.id)}` });
    }
    let seq = 0; let coupSeq = 0;
    const no = { success: 0, failed: 0 };
    for (const t of timeline) {
      if (t.type === 'term') {
        const d = t.d;
        run('term', { id: d.id, person_id: d.person, seq: ++seq, start_date: d.start_date, end_date: d.end_date });
        saveClaims(d.id, 'term_id', d.claims);
        index({ title: personName.get(d.person)!, body: text(d.claims),
          aliases: [personAlias.get(d.person), ...d.aliases, 'นายกรัฐมนตรี', formatRange(d.start_date, d.end_date), formatRange(d.start_date, d.end_date, 'short')].join(' '),
          ref_type: 'term', ref_id: d.id, category: 'term', year_from: yearCE(d.start_date),
          year_to: d.end_date ? yearCE(d.end_date) : 9999, href: `/term/${d.id}` });
      } else if (t.type === 'gap') {
        run('term_gap', { id: t.d.id, start_date: t.d.start_date, end_date: t.d.end_date, label: t.d.label });
        saveClaims(t.d.id, 'gap_id', t.d.claims);
        index({ title: t.d.label, body: text(t.d.claims), aliases: formatRange(t.d.start_date, t.d.end_date),
          ref_type: 'gap', ref_id: t.d.id, category: 'gap', year_from: yearCE(t.d.start_date),
          year_to: yearCE(t.d.end_date), href: `/#${t.d.id}` });
      }
    }
    for (const t of timeline) if (t.type === 'coup') {
      const d = t.d;
      const group = d.outcome === 'success' ? 'success' : 'failed';
      run('coup', { id: d.id, seq: ++coupSeq, no: ++no[group], title: d.title, date: d.date, end_date: d.end_date,
        outcome: d.outcome, during_term_id: d.during_term, during_gap_id: d.during_gap });
      for (const p of d.people) run('coup_person', { coup_id: d.id, person_id: p.id, role: p.role });
      saveClaims(d.id, 'coup_id', d.claims);
      index({ title: d.title, body: text(d.claims),
        aliases: [...d.aliases, ...d.people.map((p) => `${personName.get(p.id)} ${personAlias.get(p.id)}`), d.leader_label, d.government,
          formatRange(d.date, d.end_date), formatDate(d.date, 'short')].filter(Boolean).join(' '),
        ref_type: 'coup', ref_id: d.id, category: d.outcome === 'success' ? 'coup' : 'failed',
        year_from: yearCE(d.date), year_to: yearCE(d.end_date ?? d.date), href: `/coup/${d.id}` });
    }
    for (const e of events) {
      run('event', { id: e.id, title: e.title, start_date: e.start_date, end_date: e.end_date, category: e.category, featured: Number(e.featured), importance_note: e.importance_note });
      for (const t of e.terms) run('event_term', { event_id: e.id, term_id: t });
      saveClaims(e.id, 'event_id', e.claims);
      index({ title: e.title, body: text(e.claims), aliases: [...e.aliases, formatRange(e.start_date, e.end_date)].join(' '),
        ref_type: 'event', ref_id: e.id, category: e.category, year_from: yearCE(e.start_date),
        year_to: yearCE(e.end_date ?? e.start_date), href: `/term/${e.terms[0]}#${e.id}` });
    }
    const page = (list: Note[]) => list.map((n) => n.body).join('\n');
    for (const e of c.background) index({ title: e.title, body: page(e.notes), aliases: `ก่อน 2475 ${e.when}`, ref_type: 'background', ref_id: e.id,
      category: 'background', href: `/before-2475#${e.id}` });
    for (const k of c.constitutions) index({ title: k.name, body: page([k.origin, k.parliament, k.pm, k.ended, k.note].filter((x) => x !== undefined)),
      aliases: `รัฐธรรมนูญฉบับที่ ${k.no} ${formatRange(k.start, k.end)}`, ref_type: 'constitution', ref_id: k.id, category: 'constitution',
      year_from: yearCE(k.start), year_to: k.end ? yearCE(k.end) : 9999, href: `/constitutions#${k.id}` });
    for (const e of c.elections.list) index({ title: `การเลือกตั้ง ${formatDate(e.date)}`,
      body: [e.party && `พรรค${e.party}ได้ที่นั่งมากที่สุด ${e.party_seats} จาก ${e.seats} ที่นั่ง`, e.note?.body].filter(Boolean).join('\n'),
      aliases: `เลือกตั้ง ${formatDate(e.date, 'short')}`, ref_type: 'election', ref_id: e.id, category: 'election',
      year_from: yearCE(e.date), year_to: yearCE(e.date), href: `/elections#${e.id}` });
    for (const w of c.glossary) index({ title: w.term, body: w.body, aliases: w.aliases.join(' '), ref_type: 'glossary', ref_id: w.id,
      category: 'glossary', href: `/glossary#${w.id}` });
    for (const [area, series] of Object.entries(c.gdp.values)) for (const [year, value] of Object.entries(series))
      run('observation', { indicator: c.gdp.indicator, area, year: Number(year), value, source_id: c.gdp.source });
    for (const i of c.indicators) {
      const d = c.indicatorData.series[i.id]!;
      for (const [area, series] of Object.entries(d.values)) for (const [year, value] of Object.entries(series))
        run('observation', { indicator: i.id, area, year: Number(year), value, source_id: i.source });
      for (const [year, [rank]] of Object.entries(d.ranks ?? {}))
        run('observation', { indicator: `${i.id}-rank`, area: 'THA', year: Number(year), value: rank, source_id: i.source });
    }
  })();
  assertAllCited(db);
  const fk = db.pragma('foreign_key_check') as unknown[];
  if (fk.length) throw new Error(`ความสัมพันธ์ในฐานข้อมูลไม่ครบ: ${JSON.stringify(fk)}`);
  db.exec("INSERT INTO search(search) VALUES('optimize'); VACUUM;");
  db.close();

  // ---- JSON ----
  const view = (list: Claim[]): ClaimView[] => list.map((cl) => ({
    section: cl.section, kind: cl.kind, body: cl.body,
    refs: cl.sources.map((s) => ({ n: refNo.get(s.id)!, locator: s.locator })).sort((a, b) => a.n - b.n),
    ...(cl.kind === 'analysis' ? { confidence: cl.confidence, model: cl.model, analyzed_at: cl.analyzed_at } : {}),
  }));
  const perPerson = new Map<string, string[]>();
  const count = { success: 0, failed: 0 };
  for (const t of timeline) if (t.type === 'term') perPerson.set(t.d.person, [...(perPerson.get(t.d.person) ?? []), t.d.id]);
  const cardItems: TimelineItem[] = timeline.map((t) => {
    if (t.type === 'gap') return { type: 'gap', id: t.d.id, label: t.d.label, start: t.d.start_date, end: t.d.end_date, claims: view(t.d.claims) };
    if (t.type === 'term') {
      const all = perPerson.get(t.d.person)!;
      return { type: 'term', id: t.d.id, person: t.d.person, start: t.d.start_date, end: t.d.end_date,
        ...(all.length > 1 ? { nth: { n: all.indexOf(t.d.id) + 1, of: all.length } } : {}) };
    }
    const d = t.d;
    return { type: 'coup', id: d.id, no: ++count[d.outcome === 'success' ? 'success' : 'failed'], title: d.title, date: d.date,
      ...(d.end_date ? { end: d.end_date } : {}), outcome: d.outcome, ...(d.during_term ? { duringTerm: d.during_term } : {}),
      ...(d.during_gap ? { duringGap: d.during_gap } : {}), ...(d.leader_label ? { leaderLabel: d.leader_label } : {}),
      government: d.government, people: d.people };
  });
  // วางไม่ก่อนวันเริ่มของสมัยที่เกิด ยกเว้นเหตุการณ์ก่อนมีนายกรัฐมนตรีคนแรก
  const termStart = new Map(c.terms.map((t) => [t.id, t.start_date]));
  const firstStart = [...termStart.values()].sort()[0]!;
  const eventItems = events.filter((e) => e.featured).map((e) => {
    const from = termStart.get(e.terms[0]!)!;
    const item: TimelineItem = { type: 'event', id: e.id, title: e.title, start: e.start_date,
      ...(e.end_date ? { end: e.end_date } : {}), category: e.category, term: e.terms[0]!,
      lead: view(e.claims.filter((x) => x.kind === 'fact'))[0]! };
    return { type: 'event' as const, start: e.start_date < from && e.start_date >= firstStart ? from : e.start_date, item };
  });
  const items = [...cardItems.map((item) => ({ type: item.type, start: item.type === 'coup' ? item.date : item.start, item })), ...eventItems]
    .sort(compareTimeline).map((x) => x.item);
  const credit = new Map(c.images.map((i) => [i.person, i]));
  const people: Record<string, PersonView> = Object.fromEntries(c.people.map((p) => {
    const i = credit.get(p.id);
    return [p.id, { id: p.id, name: p.name, ...(photos.includes(p.id)
      ? { image: { file: `/people/${p.id}.jpg`, ...(i ? { credit: i.credit, license: i.license, source_url: i.source_url } : {}) } } : {}) }];
  }));
  const sources: SourceView[] = c.sources.map(({ id, ...s }) => ({ n: refNo.get(id)!, id, ...s })).sort((a, b) => a.n - b.n);
  const core: Core = { updatedAt: c.site.updated_at, gdpRef: refNo.get(c.gdp.source)!, gdpUpdated: c.gdp.lastupdated,
    items, people, gdp: c.gdp.values as Core['gdp'], sources };

  const usage: Detail['usage'] = {};
  const claimsById: Detail['claims'] = {};
  const use = (list: Claim[], label: string, href: string) => {
    for (const id of new Set(list.flatMap((x) => x.sources.map((s) => s.id)))) (usage[refNo.get(id)!] ??= []).push({ label, href });
  };
  for (const t of timeline) {
    const label = t.type === 'term' ? `${personName.get(t.d.person)} (${formatRange(t.d.start_date, t.d.end_date, 'short')})`
      : t.type === 'coup' ? t.d.title : t.d.label;
    use(t.d.claims, label, t.type === 'gap' ? `/#${t.d.id}` : `/${t.type}/${t.d.id}`);
    if (t.type !== 'gap') claimsById[t.d.id] = view(t.d.claims);
  }
  for (const e of events) use(e.claims, e.title, `/term/${e.terms[0]}#${e.id}`);
  for (const i of c.indicators) (usage[refNo.get(i.source)!] ??= []).push({ label: `กราฟ${i.title}`, href: '/#indicators' });
  const indicators: IndicatorView[] = c.indicators.map((i) => {
    const d = c.indicatorData.series[i.id]!;
    return { id: i.id, group: i.group, title: i.title, unit: i.unit, digits: i.digits, note: i.note, ref: refNo.get(i.source)!,
      values: d.values as GdpSeries, ...(d.ranks ? { ranks: d.ranks } : {}) };
  });
  for (const g of guideNotes(c)) for (const id of new Set(g.notes.flatMap((n) => n.sources.map((s) => s.id))))
    (usage[refNo.get(id)!] ??= []).push({ label: g.label, href: g.href });
  const refs = (list: Note['sources']) => list.map((s) => ({ n: refNo.get(s.id)!, locator: s.locator })).sort((a, b) => a.n - b.n);
  const note = (n: Note) => ({ body: n.body, refs: refs(n.sources) });
  const guide: Guide = {
    constitutions: c.constitutions.map(({ origin, parliament, pm, ended, note: extra, ...k }) => ({ ...k, origin: note(origin), parliament: note(parliament),
      ended: note(ended), ...(pm ? { pm: note(pm) } : {}), ...(extra ? { note: note(extra) } : {}) })),
    elections: c.elections.list.map(({ sources: s, note: extra, ...e }) => ({ ...e, refs: refs(s), ...(extra ? { note: note(extra) } : {}) })),
    systems: c.elections.systems.map((x) => ({ when: x.when, ...note(x) })),
    glossary: c.glossary.map(({ sources: s, ...w }) => ({ ...w, refs: refs(s) })),
    eras: c.eras.map((e) => ({ ...e, notes: e.notes.map(note) })),
    background: c.background.map((e) => ({ ...e, notes: e.notes.map(note) })),
  };
  const eventViews: EventView[] = events.map((e) => ({ id: e.id, title: e.title, start: e.start_date,
    ...(e.end_date ? { end: e.end_date } : {}), category: e.category, terms: e.terms, claims: view(e.claims) }));
  const detail: Detail = { claims: claimsById, events: eventViews, usage };
  return { core, detail, indicators, guide, warnings };
}
