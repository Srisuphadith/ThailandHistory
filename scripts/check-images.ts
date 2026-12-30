import { loadContent, photoIds } from './load.ts';

const c = loadContent(process.cwd());
const photos = photoIds(process.cwd());
const credit = new Set(c.images.map((i) => i.person));
const used = new Set([...c.terms.map((t) => t.person), ...c.coups.flatMap((k) => k.people.map((p) => p.id))]);
const need = c.people.filter((p) => used.has(p.id));
for (const p of need) {
  const has = photos.includes(p.id);
  const state = has ? (credit.has(p.id) ? 'ครบ       ' : 'ขาดเครดิต ') : 'ยังไม่มีรูป';
  console.log(`${state}  public/people/${p.id}.jpg  ${p.name}`);
}
console.log(`\nมีรูป ${need.filter((p) => photos.includes(p.id)).length}/${need.length}  ขาดเครดิต ${need.filter((p) => photos.includes(p.id) && !credit.has(p.id)).length}`);
