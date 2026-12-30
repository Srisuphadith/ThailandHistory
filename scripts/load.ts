import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import * as S from '../src/schema/content.ts';

const nfc = (v: unknown): unknown =>
  typeof v === 'string' ? v.normalize('NFC')
    : Array.isArray(v) ? v.map(nfc)
      : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, nfc(x)])) : v;

function read<T extends z.ZodType>(file: string, schema: T): z.output<T> {
  const r = schema.safeParse(nfc(parse(readFileSync(file, 'utf8'))));
  if (!r.success) throw new Error(`${file}\n${z.prettifyError(r.error)}`);
  return r.data;
}
function dir<T extends z.ZodType<{ id: string }>>(path: string, schema: T): z.output<T>[] {
  const errors: string[] = [];
  const out: z.output<T>[] = [];
  for (const f of readdirSync(path).filter((n) => n.endsWith('.yaml')).sort()) {
    try {
      const doc = read(join(path, f), schema);
      if (`${doc.id}.yaml` !== f) errors.push(`${path}/${f}: ชื่อไฟล์ต้องตรงกับ id "${doc.id}"`);
      out.push(doc);
    } catch (e) { errors.push((e as Error).message); }
  }
  if (errors.length) throw new Error(errors.join('\n\n'));
  return out;
}

export function loadContent(root: string) {
  const c = join(root, 'content');
  const imagesFile = join(c, 'images.yaml');
  return {
    site: read(join(c, 'site.yaml'), S.Site),
    people: read(join(c, 'people.yaml'), z.array(S.Person)),
    terms: dir(join(c, 'terms'), S.Term),
    gaps: read(join(c, 'gaps.yaml'), z.array(S.Gap)),
    events: dir(join(c, 'events'), S.Event),
    coups: dir(join(c, 'coups'), S.Coup),
    sources: read(join(c, 'sources.yaml'), z.array(S.Source)),
    images: existsSync(imagesFile) ? read(imagesFile, z.array(S.Image).nullable().transform((v) => v ?? [])) : [],
    gdp: read(join(root, 'data/gdp.json'), S.Gdp),
    constitutions: read(join(c, 'constitutions.yaml'), z.array(S.Constitution)),
    elections: read(join(c, 'elections.yaml'), S.Elections),
    glossary: read(join(c, 'glossary.yaml'), z.array(S.Word)),
    eras: read(join(c, 'eras.yaml'), z.array(S.Era)),
    background: read(join(c, 'background.yaml'), z.array(S.Era)),
    indicators: read(join(c, 'indicators.yaml'), z.array(S.Indicator)),
    indicatorData: read(join(root, 'data/indicators.json'), S.IndicatorData),
  };
}
export type Content = ReturnType<typeof loadContent>;

const PHOTO = /^([a-z0-9-]+)\.jpg$/;
/** person-id ที่มีไฟล์รูปอยู่จริง */
export function photoIds(root: string): string[] {
  const p = join(root, 'public/people');
  return existsSync(p) ? readdirSync(p).flatMap((f) => PHOTO.exec(f)?.[1] ?? []) : [];
}
