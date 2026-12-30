import { mkdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { build, EXPECTED } from './build.ts';
import { loadContent, photoIds } from './load.ts';

const root = process.cwd();
const out = join(root, 'src/generated');
const tmp = join(out, 'app.db.tmp');
try {
  mkdirSync(out, { recursive: true });
  rmSync(tmp, { force: true });
  const content = loadContent(root);
  const { core, detail, indicators, guide, warnings } = build(content, root, tmp, photoIds(root));
  // เขียนทับของเดิมเมื่อทุกอย่างผ่านแล้วเท่านั้น
  renameSync(tmp, join(root, 'public/app.db'));
  writeFileSync(join(out, 'core.json'), JSON.stringify(core));
  writeFileSync(join(out, 'detail.json'), JSON.stringify(detail));
  writeFileSync(join(out, 'indicators.json'), JSON.stringify(indicators));
  writeFileSync(join(out, 'guide.json'), JSON.stringify(guide));
  const n = {
    terms: content.terms.length, people: new Set(content.terms.map((t) => t.person)).size,
    success: content.coups.filter((c) => c.outcome === 'success').length,
    failed: content.coups.filter((c) => c.outcome !== 'success').length,
  };
  for (const k of Object.keys(EXPECTED) as (keyof typeof EXPECTED)[])
    if (n[k] !== EXPECTED[k]) warnings.push(`จำนวน ${k} = ${n[k]} (แผนกำหนด ${EXPECTED[k]})`);
  warnings.forEach((w) => console.warn(`เตือน: ${w}`));
  const claims = [content.terms, content.coups, content.events, content.gaps].flat().flatMap((x) => x.claims);
  console.log(`สร้างข้อมูลแล้ว: นายกฯ ${n.terms} สมัย ${n.people} คน, รัฐประหาร ${n.success}, ไม่สำเร็จ ${n.failed}, `
    + `เหตุการณ์ ${content.events.length}, ข้อความ ${claims.length} (วิเคราะห์ ${claims.filter((c) => c.kind === 'analysis').length}), `
    + `รัฐธรรมนูญ ${content.constitutions.length}, เลือกตั้ง ${content.elections.list.length}, ศัพท์ ${content.glossary.length}, `
    + `แหล่ง ${content.sources.length}, app.db ${Math.round(statSync(join(root, 'public/app.db')).size / 1024)} KB`);
} catch (e) {
  rmSync(tmp, { force: true });
  console.error(`สร้างข้อมูลไม่สำเร็จ\n${(e as Error).message}`);
  process.exit(1);
}
