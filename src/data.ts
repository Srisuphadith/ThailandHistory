import coreJson from './generated/core.json';
import type { Core, CoupCardData, Detail, Guide, TermCardData } from './schema/site.ts';
import { formatRange } from './lib/date.ts';

export const core = coreJson as unknown as Core;

export type Card = TermCardData | CoupCardData;
export const cards = core.items.filter((i): i is Card => i.type === 'term' || i.type === 'coup');
export const findCard = <T extends Card['type']>(type: T, id: string | undefined) =>
  cards.find((c): c is Extract<Card, { type: T }> => c.type === type && c.id === id);
export const coupsDuring = (termId: string) =>
  cards.filter((c): c is CoupCardData => c.type === 'coup' && c.duringTerm === termId);
export const sourceByNo = new Map(core.sources.map((s) => [s.n, s]));

export const cardHref = (c: Card) => `/${c.type}/${c.id}`;
export const cardTitle = (c: Card) => (c.type === 'term' ? core.people[c.person]!.name : c.title);
export const cardDates = (c: Card) =>
  c.type === 'term' ? formatRange(c.start, c.end, 'short') : formatRange(c.date, c.end, 'short');
export const neighbours = (c: Card) => {
  const i = cards.indexOf(c);
  return { prev: cards[i - 1], next: cards[i + 1] };
};

let detail: Promise<Detail> | undefined;
/** เนื้อหาเต็มโหลดเมื่อเข้าหน้ารายละเอียด */
export const loadDetail = () => (detail ??= import('./generated/detail.json').then((m) => m.default as unknown as Detail));

let guide: Promise<Guide> | undefined;
/** หน้าเริ่มต้น รัฐธรรมนูญ การเลือกตั้ง และศัพท์ */
export const loadGuide = () => (guide ??= import('./generated/guide.json').then((m) => m.default as unknown as Guide));
