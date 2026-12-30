import { Suspense, use, useState } from 'react';
import { Link } from 'react-router';
import { Cited } from '../components/Claims.tsx';
import { Bar, CompareTable, TermLinks } from '../components/Guide.tsx';
import { Loading } from '../components/PageParts.tsx';
import { cards, core, loadGuide } from '../data.ts';
import { days, duration, formatRange } from '../lib/date.ts';
import { useHashTarget, useTitle } from '../lib/hooks.ts';
import type { ConstitutionView } from '../schema/site.ts';
import s from './Guide.module.css';

const FILTERS: Record<string, { label: string; test: (k: ConstitutionView) => boolean }> = {
  all: { label: 'ทุกฉบับ', test: () => true },
  permanent: { label: 'ฉบับถาวร', test: (k) => !k.temporary },
  temporary: { label: 'ฉบับชั่วคราว', test: (k) => k.temporary },
  coup: { label: 'สิ้นสุดเพราะรัฐประหาร', test: (k) => k.ended_by === 'coup' },
};
const until = (k: ConstitutionView) => k.end ?? core.updatedAt;
const premiers = (k: ConstitutionView) => cards.flatMap((c) =>
  (c.type === 'term' && c.start < until(k) && (c.end ?? '9999') > k.start ? [c.id] : []));

export function ConstitutionsPage() {
  useTitle('รัฐธรรมนูญ');
  return (
    <div className={`page ${s.wide}`}>
      <h1>รัฐธรรมนูญไทยทั้ง 20 ฉบับ</h1>
      <Suspense fallback={<Loading />}><Body /></Suspense>
    </div>
  );
}

function Body() {
  const all = use(loadGuide()).constitutions;
  const [filter, setFilter] = useState('all');
  const target = useHashTarget();
  const list = all.filter(FILTERS[filter]!.test);
  const longest = Math.max(...all.map((k) => days(k.start, until(k))));
  const coups = all.filter((k) => k.ended_by === 'coup').length;
  return (
    <>
      <p>{coups} ฉบับสิ้นสุดเพราะการยึดอำนาจ กดชื่อฉบับเพื่อดูที่มา สภา นายกรัฐมนตรี และเหตุที่สิ้นสุด</p>
      <div className={s.filters}>
        <label>แสดง <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {Object.entries(FILTERS).map(([k, f]) => <option key={k} value={k}>{f.label} ({all.filter(f.test).length})</option>)}
        </select></label>
      </div>
      <CompareTable label="ตารางเทียบรัฐธรรมนูญ เลื่อนซ้ายขวาได้">
        <thead><tr><th scope="col">ฉบับ</th><th scope="col">ใช้ระหว่าง</th><th scope="col">นาน</th><th scope="col" className={s.num}>มาตรา</th><th scope="col">ชนิด</th><th scope="col">สิ้นสุดเพราะ</th></tr></thead>
        <tbody>
          {list.map((k) => (
            <tr key={k.id}>
              <th scope="row"><Link to={`#${k.id}`} replace>ฉบับที่ {k.no}</Link></th>
              <td>{formatRange(k.start, k.end, 'short')}</td>
              <td className={s.cell}>{duration(k.start, until(k))}<Bar value={(days(k.start, until(k)) / longest) * 100} /></td>
              <td className={s.num}>{k.articles}</td>
              <td>{k.temporary ? 'ชั่วคราว' : 'ถาวร'}</td>
              <td>{k.ended_by === 'coup' ? <span className={`${s.mark} ${s.red}`}>รัฐประหาร</span> : k.ended_by === 'replaced' ? 'มีฉบับใหม่แทน' : 'ยังใช้อยู่'}</td>
            </tr>
          ))}
        </tbody>
      </CompareTable>
      <h2>รายละเอียดแต่ละฉบับ</h2>
      <ol className={s.folds}>
        {list.map((k) => (
          <li key={k.id}>
            <details id={k.id} tabIndex={-1} open={target === k.id}>
              <summary><h3>{k.no}. {k.name}</h3></summary>
              <dl className={s.facts}>
                <dt>ใช้ระหว่าง</dt><dd>{formatRange(k.start, k.end)} ({duration(k.start, until(k))})</dd>
                <dt>ใครร่าง</dt><dd><Cited note={k.origin} /></dd>
                <dt>สภา</dt><dd><Cited note={k.parliament} /></dd>
                <dt>ที่มาของนายกฯ</dt><dd>{k.pm ? <Cited note={k.pm} /> : <span className="muted">ยังไม่พบแหล่งที่ระบุเงื่อนไขนี้ชัดเจน</span>}</dd>
                <dt>นายกฯ ในช่วงนี้</dt><dd>{premiers(k).length ? <TermLinks ids={premiers(k)} /> : 'ไม่มี'}</dd>
                <dt>สิ้นสุด</dt><dd><Cited note={k.ended} /></dd>
                {k.note && <><dt>หมายเหตุ</dt><dd><Cited note={k.note} /></dd></>}
              </dl>
              <p><Link to={k.href}>เหตุการณ์ที่เกี่ยวข้อง</Link></p>
            </details>
          </li>
        ))}
      </ol>
      <p className="muted">ชนิดแบ่งตามชื่อและหน้าที่ของแต่ละฉบับ จำนวนมาตรานับตามพิพิธภัณฑ์รัฐสภา ระยะเวลาคำนวณจากวันที่ในตาราง ปัดลงเป็นเดือนเต็ม</p>
    </>
  );
}
