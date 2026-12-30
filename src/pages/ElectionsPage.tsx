import { Suspense, use, useState } from 'react';
import { Link } from 'react-router';
import { Citation } from '../components/Citation.tsx';
import { Cited } from '../components/Claims.tsx';
import { Bar, CompareTable, TermLinks } from '../components/Guide.tsx';
import { Loading } from '../components/PageParts.tsx';
import { loadGuide } from '../data.ts';
import { formatDate } from '../lib/date.ts';
import { useHashTarget, useTitle } from '../lib/hooks.ts';
import type { ElectionView } from '../schema/site.ts';
import s from './Guide.module.css';

const FIRST: Record<ElectionView['first'], string> = {
  yes: 'ใช่', no: 'ไม่ใช่', changed: 'ตั้งแล้วไม่ผ่านสภา', none: 'ไม่มีผลแยกตามพรรค', void: 'เป็นโมฆะ',
};
const FILTERS: Record<string, { label: string; test: (e: ElectionView) => boolean }> = {
  all: { label: 'ทุกครั้ง', test: () => true },
  notFirst: { label: 'นายกฯ ไม่ได้มาจากพรรคอันดับหนึ่ง', test: (e) => e.first === 'no' || e.first === 'changed' },
  void: { label: 'เป็นโมฆะ', test: (e) => e.first === 'void' },
};

export function ElectionsPage() {
  useTitle('การเลือกตั้ง');
  return (
    <div className={`page ${s.wide}`}>
      <h1>การเลือกตั้งทั่วไปทุกครั้ง</h1>
      <Suspense fallback={<Loading />}><Body /></Suspense>
    </div>
  );
}

function Body() {
  const { elections: all, systems } = use(loadGuide());
  const [filter, setFilter] = useState('all');
  const target = useHashTarget();
  const list = all.filter(FILTERS[filter]!.test);
  return (
    <>
      <p>ตั้งแต่ปี 2476 มี {all.length} ครั้ง ในจำนวนนี้ {all.filter(FILTERS.void!.test).length} ครั้งเป็นโมฆะ และ {all.filter(FILTERS.notFirst!.test).length} ครั้งที่ได้นายกรัฐมนตรีจากนอกพรรคอันดับหนึ่ง นับรวมปี 2518 ที่พรรคอันดับหนึ่งตั้งรัฐบาลแล้วไม่ผ่านความไว้วางใจ</p>
      <div className={s.filters}>
        <label>แสดง <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {Object.entries(FILTERS).map(([k, f]) => <option key={k} value={k}>{f.label} ({all.filter(f.test).length})</option>)}
        </select></label>
      </div>
      <CompareTable label="ตารางการเลือกตั้ง เลื่อนซ้ายขวาได้">
        <thead><tr><th scope="col">วันเลือกตั้ง</th><th scope="col">พรรคที่ได้ที่นั่งมากสุด</th><th scope="col">นายกฯ หลังเลือกตั้ง</th><th scope="col">มาจากพรรคนี้</th><th scope="col">ใช้สิทธิ</th><th scope="col">แหล่ง</th></tr></thead>
        <tbody>
          {list.map((e) => (
            <tr key={e.id}>
              <th scope="row"><Link to={`#${e.id}`} replace>{formatDate(e.date, 'short')}</Link></th>
              <td>{e.party ? <>{e.party} <span className="muted">{e.party_seats}/{e.seats}</span></> : <span className="muted">{e.seats ? `– (${e.seats} ที่นั่ง)` : '–'}</span>}</td>
              <td className={s.wrap}>{e.terms.length ? <TermLinks ids={e.terms} /> : '–'}</td>
              <td>{e.first === 'no' || e.first === 'changed' ? <span className={`${s.mark} ${s.strong}`}>{FIRST[e.first]}</span> : FIRST[e.first]}</td>
              <td className={s.cell}>{e.turnout === undefined ? '–' : <>{e.turnout}%<Bar value={e.turnout} /></>}</td>
              <td><Citation refs={e.refs} /></td>
            </tr>
          ))}
        </tbody>
      </CompareTable>
      <h2>รายละเอียดแต่ละครั้ง</h2>
      <ol className={s.folds}>
        {list.map((e) => (
          <li key={e.id}>
            <details id={e.id} tabIndex={-1} open={target === e.id}>
              <summary><h3>{formatDate(e.date)}</h3></summary>
              <p>{e.first === 'void' ? 'ผลการเลือกตั้งใช้ไม่ได้'
                : `เลือกผู้แทน ${e.seats} คน มีผู้ใช้สิทธิร้อยละ ${e.turnout}${e.party ? ` พรรค${e.party}ได้มากที่สุด ${e.party_seats} ที่นั่ง` : ''}`} <Citation refs={e.refs} /></p>
              {e.note && <Cited note={e.note} />}
            </details>
          </li>
        ))}
      </ol>
      <section id="systems" tabIndex={-1}>
        <h2>ระบบเลือกตั้งเปลี่ยนอย่างไร</h2>
        <dl className={s.facts}>
          {systems.flatMap((x) => [<dt key={`${x.when}-t`}>{x.when}</dt>, <dd key={x.when}><Cited note={x} /></dd>])}
        </dl>
      </section>
      <p className="muted">ไม่นับการเลือกตั้งเพิ่มเติมบางจังหวัดเมื่อ 5 สิงหาคม 2489 และ 5 มิถุนายน 2492 แหล่งอื่นอาจนับรวมหรือไม่นับครั้งที่เป็นโมฆะ จำนวนครั้งจึงต่างกันได้</p>
    </>
  );
}
