import { Suspense, use, useState } from 'react';
import { Link } from 'react-router';
import { Loading } from '../components/PageParts.tsx';
import { core, loadDetail } from '../data.ts';
import { formatDate } from '../lib/date.ts';
import { useHashTarget, useTitle } from '../lib/hooks.ts';
import { TIER } from '../lib/labels.ts';
import s from './ReferencesPage.module.css';

const photos = Object.values(core.people).filter((p) => p.image);

export function ReferencesPage() {
  useTitle('แหล่งอ้างอิง');
  return (
    <div className="page">
      <h1>แหล่งอ้างอิงทั้งหมด</h1>
      <p>เลขของแต่ละแหล่งเป็นเลขเดียวกันทุกหน้า</p>
      <Suspense fallback={<Loading />}><List /></Suspense>
      <h2>เครดิตรูป</h2>
      {photos.length === 0 ? <p>ยังไม่มีรูปในเว็บ จึงแสดงตัวอักษรย่อแทน</p> : (
        <ul>{photos.map((p) => (
          <li key={p.id}>{p.name}: {p.image!.credit
            ? <><a href={p.image!.source_url} target="_blank" rel="noreferrer">{p.image!.credit}</a> ({p.image!.license})</>
            : <strong>ยังไม่ได้ใส่เครดิต เพิ่มใน content/images.yaml</strong>}</li>
        ))}</ul>
      )}
    </div>
  );
}

function List() {
  const { usage } = use(loadDetail());
  const target = useHashTarget();
  const [tier, setTier] = useState(0);
  const list = core.sources.filter((x) => tier === 0 || x.tier === tier || `ref-${x.n}` === target);
  return (
    <>
      <p><label>ระดับแหล่ง{' '}
        <select value={tier} onChange={(e) => setTier(Number(e.target.value))}>
          <option value={0}>ทั้งหมด ({core.sources.length})</option>
          {Object.entries(TIER).map(([k, v]) => <option key={k} value={k}>{v} ({core.sources.filter((x) => x.tier === Number(k)).length})</option>)}
        </select>
      </label></p>
      <ol className={s.list}>
        {list.map((x) => {
          const used = usage[x.n] ?? [];
          return (
            <li key={x.n} id={`ref-${x.n}`} tabIndex={-1}>
              <span className={s.no}>[{x.n}]</span>
              <div>
                <a href={x.url} target="_blank" rel="noreferrer">{x.title}</a>
                <p className="muted">
                  {[x.author, x.publisher, x.published_at && formatDate(x.published_at, 'short'), TIER[x.tier]].filter(Boolean).join(' · ')}
                  {' · '}เข้าถึง {formatDate(x.accessed_at, 'short')}
                  {x.archive_url && <> · <a href={x.archive_url} target="_blank" rel="noreferrer">สำเนา</a></>}
                </p>
                {used.length > 0 ? (
                  <details><summary>ใช้ที่ไหนบ้าง ({used.length})</summary>
                    <ul>{used.map((u) => <li key={u.href}><Link to={u.href}>{u.label}</Link></li>)}</ul>
                  </details>
                ) : <p className="muted">{x.n === core.gdpRef ? 'ใช้กับตัวเลข GDP ทุกหน้า' : 'อ่านประกอบ ยังไม่ได้อ้างในข้อความใด'}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </>
  );
}
