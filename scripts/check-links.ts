import { loadContent } from './load.ts';

const { sources } = loadContent(process.cwd());
const blocked: string[] = [];
const broken: string[] = [];
let ok = 0;
async function status(url: string): Promise<number | string> {
  try {
    const r = await fetch(url, { signal: AbortSignal.timeout(20_000), redirect: 'follow', headers: { 'user-agent': 'curl/8.7.1', accept: '*/*' } });
    await r.body?.cancel();
    return r.status;
  } catch (e) { return (e as Error).name; }
}
const queue = [...sources];
await Promise.all(Array.from({ length: 8 }, async () => {
  for (let s = queue.shift(); s; s = queue.shift()) {
    let r = await status(s.url);
    if (typeof r === 'string' || r >= 500) r = await status(s.url);
    const line = `${r}  ${s.id}  ${s.url}`;
    if (typeof r === 'number' && r < 400) ok++;
    else if ([401, 403, 406, 429].includes(r as number)) blocked.push(line);
    else broken.push(line);
  }
}));
console.log(`เปิดได้ ${ok}/${sources.length}`);
if (blocked.length) console.log(`\nเว็บปฏิเสธการตรวจอัตโนมัติ ให้เปิดดูเอง:\n${blocked.join('\n')}`);
if (broken.length) { console.error(`\nลิงก์เสีย:\n${broken.join('\n')}`); process.exitCode = 1; }
