/** รูปของ JSON ที่ build-db สร้างให้หน้าเว็บ */
import type { z } from 'zod';
import type { Area, Category, Constitution, Elections, Era, Group, Word, Outcome, Role, Section } from './content.ts';

export interface Ref { n: number; locator: string }
export interface ClaimView {
  section: Section; kind: 'fact' | 'analysis'; body: string; refs: Ref[];
  confidence?: 'high' | 'medium' | 'low'; model?: string; analyzed_at?: string;
}
export interface PersonView {
  id: string; name: string; image?: { file: string; credit?: string; license?: string; source_url?: string };
}
export interface TermCardData {
  type: 'term'; id: string; person: string; start: string; end: string | null;
  /** ลำดับสมัยของคนนี้ ใส่เมื่อมีมากกว่า 1 card */
  nth?: { n: number; of: number };
}
export interface CoupCardData {
  type: 'coup'; id: string; no: number; title: string; date: string; end?: string; outcome: Outcome;
  duringTerm?: string; duringGap?: string; leaderLabel?: string; government: string;
  people: { id: string; role: Role }[];
}
export interface GapData {
  type: 'gap'; id: string; label: string; start: string; end: string; claims: ClaimView[];
}
export interface EventCardData {
  type: 'event'; id: string; title: string; start: string; end?: string; category: Category; term: string;
  /** ข้อเท็จจริงแรกของเหตุการณ์ ใช้เป็นข้อความย่อบน card */
  lead: ClaimView;
}
export type TimelineItem = TermCardData | CoupCardData | GapData | EventCardData;
export type GdpSeries = Record<Area, Record<string, number>>;
export interface IndicatorView {
  id: string; group: Group; title: string; unit: string; digits: number; note: string; ref: number;
  values: GdpSeries; ranks?: Record<string, [number, number]>;
}
export interface SourceView {
  n: number; id: string; title: string; author?: string; publisher: string; published_at?: string;
  accessed_at: string; url: string; archive_url?: string; tier: number;
}
export interface Core {
  updatedAt: string; gdpRef: number; gdpUpdated: string; items: TimelineItem[];
  people: Record<string, PersonView>; gdp: GdpSeries; sources: SourceView[];
}
export interface EventView {
  id: string; title: string; start: string; end?: string; category: Category; terms: string[]; claims: ClaimView[];
}
export interface NoteView { body: string; refs: Ref[] }
type NoteKey = 'origin' | 'parliament' | 'pm' | 'ended' | 'note';
export type ConstitutionView = Omit<z.output<typeof Constitution>, NoteKey> & Record<'origin' | 'parliament' | 'ended', NoteView> & Partial<Record<'pm' | 'note', NoteView>>;
export type ElectionView = Omit<z.output<typeof Elections>['list'][number], 'sources' | 'note'> & { refs: Ref[]; note?: NoteView };
export type EraView = Omit<z.output<typeof Era>, 'notes'> & { notes: NoteView[] };
export type WordView = Omit<z.output<typeof Word>, 'sources'> & { refs: Ref[] };
export interface Guide {
  constitutions: ConstitutionView[]; elections: ElectionView[]; systems: (NoteView & { when: string })[];
  glossary: WordView[]; eras: EraView[]; background: EraView[];
}
export interface Detail {
  claims: Record<string, ClaimView[]>; events: EventView[];
  usage: Record<string, { label: string; href: string }[]>;
}
