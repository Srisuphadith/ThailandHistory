import { Suspense, use } from 'react';
import { Link, useParams } from 'react-router';
import { Citation } from '../components/Citation.tsx';
import { GdpTable } from '../components/GdpTable.tsx';
import { Analysis, Back, Loading, PageSources, PrevNext, Sections } from '../components/PageParts.tsx';
import { PersonFigure } from '../components/PersonPhoto.tsx';
import { core, findCard, loadDetail } from '../data.ts';
import { formatRange, yearCE } from '../lib/date.ts';
import { FIRST_YEAR } from '../lib/gdp.ts';
import { useHashTarget, useTitle } from '../lib/hooks.ts';
import { OUTCOME, ROLE } from '../lib/labels.ts';
import type { CoupCardData } from '../schema/site.ts';
import { NotFound } from './NotFound.tsx';
import s from './Detail.module.css';

export function CoupPage() {
  const { id } = useParams();
  const coup = findCard('coup', id);
  useTitle(coup?.title);
  if (!coup) return <NotFound />;
  const red = coup.outcome === 'success';
  const during = coup.duringTerm && findCard('term', coup.duringTerm);
  return (
    <div className="page" key={coup.id}>
      <Back />
      <header className={s.coupHead}>
        <p><span className={red ? s.red : s.yellow}>{OUTCOME[coup.outcome]}</span> {red ? 'ครั้งที่' : 'ครั้งที่ไม่สำเร็จ ลำดับที่'} {coup.no}</p>
        <h1>{coup.title}</h1>
        <p>{formatRange(coup.date, coup.end)}</p>
        <p className="muted">{coup.government}{during && <> · <Link to={`/term/${during.id}`}>ดูสมัย{core.people[during.person]!.name}</Link></>}</p>
        <div className={s.people}>
          {coup.leaderLabel && <p className={s.group}><span className="muted">ผู้นำ</span>{coup.leaderLabel}</p>}
          {coup.people.map((x) => <PersonFigure key={x.id + x.role} id={x.id} label={ROLE[x.role]} />)}
        </div>
      </header>
      <Suspense fallback={<Loading />}><Body coup={coup} /></Suspense>
      <PrevNext card={coup} />
    </div>
  );
}

function Body({ coup }: { coup: CoupCardData }) {
  const claims = use(loadDetail()).claims[coup.id]!;
  useHashTarget();
  const year = yearCE(coup.date);
  const hasGdp = year >= FIRST_YEAR;
  return (
    <>
      <Sections claims={claims} order={['what', 'cause', 'fate', 'result', 'impact', 'constitution', 'counting']} />
      <section>
        <h2>GDP โตต่อปีก่อนและหลัง {hasGdp && <Citation refs={[{ n: core.gdpRef, locator: '' }]} />}</h2>
        {hasGdp ? (
          <>
            <GdpTable years={[year - 1, year, year + 1]} note={(y) => (y < year ? 'ปีก่อนหน้า' : y > year ? 'ปีถัดไป' : 'ปีที่เกิด')} />
            <p className="muted">ตัวเลขก่อนและหลังไม่ได้บอกว่าเหตุการณ์นี้ทำให้เศรษฐกิจดีขึ้นหรือแย่ลง ควรดูโลกและเพื่อนบ้านในปีเดียวกันด้วย</p>
          </>
        ) : <p>ไม่มีข้อมูล GDP ที่น่าเชื่อถือพอ ชุดข้อมูลที่เว็บนี้ใช้เริ่มปี 2514 <Link to="/method">ดูเหตุผล</Link></p>}
      </section>
      <Analysis claims={claims} />
      <PageSources claims={claims} extra={hasGdp ? [core.gdpRef] : []} />
    </>
  );
}
