import { Suspense, use, useState } from 'react';
import { Cited } from '../components/Claims.tsx';
import { Links } from '../components/Guide.tsx';
import { Loading } from '../components/PageParts.tsx';
import { loadGuide } from '../data.ts';
import { useHashTarget, useTitle } from '../lib/hooks.ts';
import { GLOSSARY } from '../lib/labels.ts';
import type { WordView } from '../schema/site.ts';
import s from './Guide.module.css';

export function GlossaryPage() {
  useTitle('ศัพท์');
  return (
    <div className="page">
      <h1>ศัพท์การเมืองการปกครอง</h1>
      <p>อธิบายสั้นๆ เฉพาะคำที่ใช้ในเว็บนี้</p>
      <Suspense fallback={<Loading />}><Body /></Suspense>
    </div>
  );
}

function Body() {
  const words = use(loadGuide()).glossary;
  const [q, setQ] = useState('');
  useHashTarget();
  const key = q.normalize('NFC').trim().toLowerCase();
  const list = words.filter((w) => [w.term, ...w.aliases, w.body].some((t) => t.toLowerCase().includes(key)));
  return (
    <>
      <div className={s.filters}>
        <label>หาคำ <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="เช่น รสช." autoComplete="off" /></label>
        <p role="status" className="muted">{list.length ? `${list.length} คำ` : 'ไม่พบคำนี้ ลองใช้คำที่สั้นลง'}</p>
      </div>
      {(Object.keys(GLOSSARY) as WordView['group'][]).map((g) => {
        const part = list.filter((w) => w.group === g);
        return part.length > 0 && (
          <section key={g}>
            <h2>{GLOSSARY[g]}</h2>
            <dl className={s.words}>
              {part.map((w) => (
                <div key={w.id} id={w.id} tabIndex={-1}>
                  <dt>{w.term}{w.aliases.length > 0 && <span className="muted" style={{ fontWeight: 400, fontSize: '.9rem' }}> {w.aliases.join(', ')}</span>}</dt>
                  <dd><Cited note={w} /><Links items={w.links} /></dd>
                </div>
              ))}
            </dl>
          </section>
        );
      })}
    </>
  );
}
