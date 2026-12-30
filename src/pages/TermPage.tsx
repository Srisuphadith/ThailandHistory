import { lazy, Suspense, use } from 'react';
import { Link, useParams } from 'react-router';
import { Citation } from '../components/Citation.tsx';
import { AnalysisBlock } from '../components/Claims.tsx';
import { Analysis, Back, Loading, PageSources, PrevNext, Sections } from '../components/PageParts.tsx';
import { PersonPhoto } from '../components/PersonPhoto.tsx';
import { core, coupsDuring, findCard, loadDetail } from '../data.ts';
import { duration, formatRange, yearCE } from '../lib/date.ts';
import { diff, endpoints, pct } from '../lib/gdp.ts';
import { useHashTarget, useTitle } from '../lib/hooks.ts';
import { CATEGORY, OUTCOME } from '../lib/labels.ts';
import type { CoupCardData, EventView, TermCardData } from '../schema/site.ts';
import { NotFound } from './NotFound.tsx';
import s from './Detail.module.css';

const GdpChart = lazy(() => import('../components/GdpChart.tsx'));

export function TermPage() {
  const { id } = useParams();
  const term = findCard('term', id);
  useTitle(term && core.people[term.person]!.name);
  if (!term) return <NotFound />;
  const p = core.people[term.person]!;
  const end = term.end ?? core.updatedAt;
  const [from, to] = [yearCE(term.start), yearCE(end)];
  return (
    <div className="page" key={term.id}>
      <Back />
      <header className={s.head}>
        <PersonPhoto person={p} size="l" />
        <div>
          <h1>{p.name}</h1>
          <p>{formatRange(term.start, term.end)}</p>
          <p className="muted">อยู่ในตำแหน่ง {duration(term.start, end)}{term.nth && ` · card ที่ ${term.nth.n} จาก ${term.nth.of} ของคนนี้`}</p>
        </div>
      </header>
      <Suspense fallback={<Loading />}><Body term={term} from={from} to={to} name={p.name} /></Suspense>
      <PrevNext card={term} />
    </div>
  );
}

function Body({ term, from, to, name }: { term: TermCardData; from: number; to: number; name: string }) {
  const detail = use(loadDetail());
  const claims = detail.claims[term.id]!;
  const events = detail.events.filter((e) => e.terms.includes(term.id));
  const target = useHashTarget();
  const points = endpoints(core.gdp, from, to);
  type Entry = { at: string; event: EventView } | { at: string; coup: CoupCardData };
  const entries: Entry[] = [
    ...events.map((event) => ({ at: event.start, event })),
    ...coupsDuring(term.id).map((coup) => ({ at: coup.date, coup })),
  ].sort((x, y) => x.at.localeCompare(y.at));

  return (
    <>
      <Sections claims={claims} order={['entry', 'summary', 'exit']} />
      <section>
        <h2>GDP โตต่อปี {points.length > 0 && <Citation refs={[{ n: core.gdpRef, locator: '' }]} />}</h2>
        {points.length > 0 ? <Gdp points={points} from={from} to={to} name={name} current={!term.end} />
          : <p>ไม่มีข้อมูล ชุดข้อมูล GDP ที่เว็บนี้ใช้เริ่มปี 2514 <Link to="/method">ดูเหตุผล</Link></p>}
      </section>
      <section>
        <h2>เหตุการณ์ในสมัยนี้</h2>
        {entries.length === 0 && <p className="muted">ยังไม่มีเหตุการณ์ที่มีแหล่งอ้างอิงเพียงพอ</p>}
        <ol className={s.events}>
          {entries.map((x) => 'coup' in x ? (
            <li key={x.coup.id}>
              <Link className={s.coup} to={`/coup/${x.coup.id}`}>
                <span className={x.coup.outcome === 'success' ? s.red : s.yellow}>{OUTCOME[x.coup.outcome]}</span>
                <span><strong>{x.coup.title}</strong><span className="muted">{formatRange(x.coup.date, x.coup.end, 'short')}</span></span>
              </Link>
            </li>
          ) : (
            <li key={x.event.id}>
              <details id={x.event.id} tabIndex={-1} open={target === x.event.id || undefined}>
                <summary>
                  <h3>{x.event.title}</h3>
                  <span className="muted">{formatRange(x.event.start, x.event.end, 'short')} · {CATEGORY[x.event.category]}</span>
                </summary>
                <Sections claims={x.event.claims} order={['what', 'cause', 'result', 'impact']} level={4} />
                <AnalysisBlock claims={x.event.claims} />
              </details>
            </li>
          ))}
        </ol>
      </section>
      <Analysis claims={claims} />
      <PageSources claims={[...claims, ...events.flatMap((e) => e.claims)]} extra={points.length > 0 ? [core.gdpRef] : []} />
    </>
  );
}

function Gdp({ points, from, to, name, current }: {
  points: ReturnType<typeof endpoints>; from: number; to: number; name: string; current: boolean;
}) {
  const [a, b] = [points[0]!, points.at(-1)!];
  return (
    <>
      <dl className={s.stats}>
        <div><dt>{a === b ? 'ปีเข้าและออก' : 'ปีเข้า'} {a.year + 543}</dt><dd>{pct(a.value)}</dd><dd>โลก {pct(core.gdp.WLD[a.year]!)}</dd></div>
        {a !== b && <div><dt>{current ? 'ปีล่าสุด' : 'ปีออก'} {b.year + 543}</dt><dd>{pct(b.value)}</dd><dd>โลก {pct(core.gdp.WLD[b.year]!)}</dd></div>}
        {a !== b && <div><dt>ผลต่าง</dt><dd>{diff(a.value, b.value) > 0 && '+'}{pct(diff(a.value, b.value)).replace('%', '')}</dd><dd>จุดร้อยละ คิดก่อนปัดเศษ</dd></div>}
      </dl>
      <Suspense fallback={<div style={{ height: 380 }}><Loading /></div>}><GdpChart from={from} to={to} name={name} /></Suspense>
      <p className="muted">ตัวเลขเป็นค่าทั้งปี ปีที่เปลี่ยนรัฐบาลจึงเป็นของมากกว่าหนึ่งรัฐบาล การเกิดขึ้นก่อนหรือหลังกันไม่ได้แปลว่าเป็นเหตุและผลกัน</p>
    </>
  );
}
