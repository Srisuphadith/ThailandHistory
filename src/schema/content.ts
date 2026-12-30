import { z } from 'zod';

const id = z.string().regex(/^[a-z0-9][a-z0-9-]*$/, 'id ใช้ a-z 0-9 และ - เท่านั้น');
const real = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  if (m === undefined) return true;
  if (m < 1 || m > 12) return false;
  return d === undefined || (d >= 1 && d <= new Date(Date.UTC(y!, m, 0)).getUTCDate());
};
/** ค.ศ. แบบ ISO รู้แค่ปีหรือเดือนก็เก็บเท่าที่รู้ */
export const PartialDate = z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?$/).refine(real, 'วันที่ไม่มีจริง');
export const FullDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(real, 'วันที่ไม่มีจริง');

export const SECTIONS = [
  'entry', 'exit', 'summary', 'what', 'cause', 'result', 'impact', 'constitution', 'fate', 'counting',
] as const;
export const OUTCOMES = ['success', 'failed', 'plot'] as const;
export const CATEGORIES = ['policy', 'crisis', 'external', 'politics', 'disaster'] as const;
export const ROLES = ['leader', 'accused', 'target', 'ousted', 'installed'] as const;

export const SourceRef = z.union([
  id.transform((v) => ({ id: v, locator: '' })),
  z.strictObject({ id, locator: z.string().default('') }),
]);

const base = {
  section: z.enum(SECTIONS),
  body: z.string().trim().min(1),
  sources: z.array(SourceRef).min(1, 'ข้อความทุกชิ้นต้องมีแหล่งอ้างอิง'),
};
export const Claim = z.discriminatedUnion('kind', [
  z.strictObject({ ...base, kind: z.literal('fact') }),
  z.strictObject({
    ...base,
    kind: z.literal('analysis'),
    confidence: z.enum(['high', 'medium', 'low']),
    model: z.string().min(1),
    analyzed_at: FullDate,
  }),
]);

export const Person = z.strictObject({
  id, name: z.string().min(1), aliases: z.array(z.string()).default([]),
});
export const Term = z.strictObject({
  id, person: id, start_date: FullDate, end_date: FullDate.nullable(),
  aliases: z.array(z.string()).default([]), claims: z.array(Claim).min(1),
});
export const Gap = z.strictObject({
  id, label: z.string().min(1), start_date: FullDate, end_date: FullDate, claims: z.array(Claim).min(1),
});
export const Event = z.strictObject({
  id, title: z.string().min(1), start_date: PartialDate, end_date: PartialDate.optional(),
  category: z.enum(CATEGORIES), terms: z.array(id).min(1), /** แสดงเป็น card บนลำดับเวลา */
  featured: z.boolean().default(false),
  importance_note: z.string().optional(),
  aliases: z.array(z.string()).default([]), claims: z.array(Claim).min(1),
});
export const Coup = z.strictObject({
  id, title: z.string().min(1), date: FullDate, end_date: FullDate.optional(),
  outcome: z.enum(OUTCOMES), during_term: id.optional(), during_gap: id.optional(),
  /** คำอธิบายกลุ่ม ใช้เมื่อไม่มีผู้นำคนเดียวหรือแหล่งไม่ระบุ */
  leader_label: z.string().optional(),
  /** รัฐบาลขณะนั้น หรือรัฐบาลที่ถูกยึด */
  government: z.string().min(1),
  people: z.array(z.strictObject({ id, role: z.enum(ROLES) })),
  aliases: z.array(z.string()).default([]), claims: z.array(Claim).min(1),
});
export const Source = z.strictObject({
  id, title: z.string().min(1), author: z.string().optional(), publisher: z.string().min(1),
  published_at: PartialDate.optional(), accessed_at: FullDate, url: z.url({ protocol: /^https?$/ }),
  archive_url: z.url({ protocol: /^https?$/ }).optional(), tier: z.number().int().min(1).max(4),
});
export const Image = z.strictObject({
  person: id, credit: z.string().min(1), source_url: z.url({ protocol: /^https?$/ }), license: z.string().min(1),
});
export const Site = z.strictObject({ updated_at: FullDate });
export const Gdp = z.strictObject({
  indicator: z.literal('gdp_growth'), source: id, lastupdated: FullDate, fetched_at: FullDate,
  values: z.record(z.enum(['THA', 'WLD', 'MYS', 'IDN']), z.record(z.string().regex(/^\d{4}$/), z.number())),
});

export const GROUPS = ['economy', 'education', 'life', 'governance'] as const;
export const Indicator = z.strictObject({
  id, group: z.enum(GROUPS), title: z.string().min(1), unit: z.string().min(1), digits: z.number().int().min(0).max(3),
  from: z.enum(['wb', 'owid', 'ti']), code: z.string().min(1), start: z.number().int(),
  /** high = ค่ามากได้อันดับต้น ไม่ใส่ = ไม่จัดอันดับ */
  rank: z.literal('high').optional(), thailand_only: z.boolean().default(false),
  source: id, note: z.string().min(1),
});
const Year = z.string().regex(/^\d{4}$/);
export const IndicatorData = z.strictObject({
  fetched_at: FullDate,
  series: z.record(id, z.strictObject({
    updated: FullDate.optional(),
    values: z.record(z.enum(['THA', 'WLD', 'MYS', 'IDN']), z.record(Year, z.number())),
    /** อันดับของไทย [อันดับ, จำนวนประเทศในชุดข้อมูล] */
    ranks: z.record(Year, z.tuple([z.number().int().min(1), z.number().int().min(1)])).optional(),
  })),
});

/** ข้อความสั้นพร้อมแหล่ง ใช้ในหน้าสรุปและตารางเทียบ */
export const Note = z.strictObject({ body: z.string().trim().min(1), sources: z.array(SourceRef).min(1, 'ข้อความทุกชิ้นต้องมีแหล่งอ้างอิง') });
const PageLink = z.strictObject({ label: z.string().min(1), href: z.string().startsWith('/') });
export const Constitution = z.strictObject({
  id, no: z.number().int().min(1), name: z.string().min(1), start: FullDate, end: FullDate.nullable(),
  articles: z.number().int().min(1), temporary: z.boolean(), ended_by: z.enum(['coup', 'replaced', 'current']),
  origin: Note, parliament: Note, /** ใส่เมื่อมีแหล่งระบุเงื่อนไขชัดเจนเท่านั้น */ pm: Note.optional(),
  ended: Note, note: Note.optional(), href: z.string().startsWith('/'),
});
export const Elections = z.strictObject({
  list: z.array(z.strictObject({
    id, date: FullDate, seats: z.number().int().optional(), turnout: z.number().min(0).max(100).optional(),
    /** นายกรัฐมนตรีมาจากพรรคที่ได้ที่นั่งมากสุดหรือไม่ */
    first: z.enum(['yes', 'no', 'changed', 'none', 'void']),
    party: z.string().optional(), party_seats: z.number().int().optional(),
    terms: z.array(id), sources: z.array(SourceRef).min(1), note: Note.optional(),
  }).refine((e) => (e.first === 'void') === (e.seats === undefined || e.turnout === undefined), 'ครั้งที่ไม่เป็นโมฆะต้องมีที่นั่งและผู้ใช้สิทธิ')
    .refine((e) => ['yes', 'no', 'changed'].includes(e.first) === (e.party !== undefined && e.party_seats !== undefined), 'ต้องระบุพรรคอันดับหนึ่งและที่นั่ง')),
  systems: z.array(Note.extend({ when: z.string().min(1) })),
});
export const GLOSSARY_GROUPS = ['regime', 'parliament', 'power', 'body'] as const;
export const Word = Note.extend({
  id, group: z.enum(GLOSSARY_GROUPS), term: z.string().min(1), aliases: z.array(z.string()).default([]), links: z.array(PageLink).default([]),
});
/** ช่วงเวลาในหน้าเริ่มต้นและหน้าก่อน 2475 */
export const Era = z.strictObject({
  id, title: z.string().min(1), when: z.string().min(1), notes: z.array(Note).min(1), links: z.array(PageLink).default([]),
});

export type Note = z.output<typeof Note>;
export type Group = (typeof GROUPS)[number];
export type Claim = z.output<typeof Claim>;
export type Section = (typeof SECTIONS)[number];
export type Outcome = (typeof OUTCOMES)[number];
export type Category = (typeof CATEGORIES)[number];
export type Role = (typeof ROLES)[number];
export type Area = 'THA' | 'WLD' | 'MYS' | 'IDN';
