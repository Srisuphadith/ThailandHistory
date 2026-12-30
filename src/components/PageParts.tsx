import { Link } from 'react-router';
import { cardDates, cardHref, cardTitle, neighbours, sourceByNo, type Card } from '../data.ts';
import { SECTION, TIER } from '../lib/labels.ts';
import type { Section } from '../schema/content.ts';
import type { ClaimView } from '../schema/site.ts';
import { AnalysisBlock, Fact } from './Claims.tsx';
import s from './PageParts.module.css';

/** แสดงข้อเท็จจริงตามหัวข้อที่ระบุ แล้วตามด้วยการวิเคราะห์ */
export function Sections({ claims, order, level = 2 }: { claims: ClaimView[]; order: Section[]; level?: 2 | 4 }) {
  const H = `h${level}` as 'h2' | 'h4';
  return order.map((sec) => {
    const facts = claims.filter((c) => c.section === sec && c.kind === 'fact');
    return facts.length > 0 && (
      <section key={sec} className={level === 4 ? s.minor : undefined}>
        <H>{SECTION[sec]}</H>
        {facts.map((c, i) => <Fact key={i} claim={c} />)}
      </section>
    );
  });
}

export function Analysis({ claims }: { claims: ClaimView[] }) {
  return claims.some((c) => c.kind === 'analysis') && <section><h2>การวิเคราะห์</h2><AnalysisBlock claims={claims} /></section>;
}

export function PageSources({ claims, extra = [] }: { claims: ClaimView[]; extra?: number[] }) {
  const ns = [...new Set([...extra, ...claims.flatMap((c) => c.refs.map((r) => r.n))])].sort((a, b) => a - b);
  return (
    <section>
      <h2>แหล่งอ้างอิงในหน้านี้</h2>
      <ul className={s.sources}>
        {ns.map((n) => {
          const x = sourceByNo.get(n)!;
          return (
            <li key={n}>
              <Link to={`/references#ref-${n}`} aria-label={`แหล่ง ${n} ในหน้ารวม`}>[{n}]</Link>
              <span><a href={x.url} target="_blank" rel="noreferrer">{x.title}</a> <span className="muted">{x.publisher} · {TIER[x.tier]}</span></span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

export function PrevNext({ card }: { card: Card }) {
  const { prev, next } = neighbours(card);
  const one = (c: Card, label: string) => (
    <Link to={cardHref(c)}><span className="muted">{label}</span><strong>{cardTitle(c)}</strong><span className="muted">{cardDates(c)}</span></Link>
  );
  return (
    <nav className={s.pager} aria-label="card ก่อนหน้าและถัดไป">
      {prev ? one(prev, '← ก่อนหน้า') : <span />}
      {next ? one(next, 'ถัดไป →') : <span />}
    </nav>
  );
}
export const Back = () => <Link className={s.back} to="/">← กลับไปที่ลำดับเวลา</Link>;
export const Loading = () => <p className="muted" role="status">กำลังโหลดเนื้อหา</p>;
