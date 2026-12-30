import { Link } from 'react-router';
import { Citation } from './Citation.tsx';
import { PersonFigure, PersonPhoto } from './PersonPhoto.tsx';
import { Sparkline } from './Sparkline.tsx';
import { cards, core, findCard } from '../data.ts';
import { days, duration, formatRange, yearCE, yearRange } from '../lib/date.ts';
import { endpoints, pct } from '../lib/gdp.ts';
import { CATEGORY, OUTCOME, ROLE } from '../lib/labels.ts';
import type { CoupCardData, EventCardData, GapData, TermCardData } from '../schema/site.ts';
import s from './Cards.module.css';

const until = (t: TermCardData) => t.end ?? core.updatedAt;
const FIRST_START = cards.find((c) => c.type === 'term')!.start;
const LONGEST = Math.max(...cards.map((c) => (c.type === 'term' ? days(c.start, until(c)) : 0)));

export function TermCard({ term }: { term: TermCardData }) {
  const p = core.people[term.person]!;
  const [from, to] = [yearCE(term.start), yearCE(until(term))];
  const points = endpoints(core.gdp, from, to);
  return (
    <article className={`${s.card} ${s.term}`}>
      <p className={s.duration}>
        <span className={s.bar} aria-hidden="true"><span style={{ width: `${Math.max(1.5, (days(term.start, until(term)) / LONGEST) * 100)}%` }} /></span>
        {duration(term.start, until(term))}
      </p>
      <PersonPhoto person={p} />
      <h3><Link className={s.link} to={`/term/${term.id}`}>{p.name}</Link></h3>
      <p className={s.dates}>{yearRange(term.start, term.end)}</p>
      {term.nth && <p className={s.small}>card ที่ {term.nth.n} จาก {term.nth.of} ของคนนี้</p>}
      <div className={s.gdp}>
        {points.length > 0 ? (
          <>
            <Sparkline from={from} to={to} />
            <p className={s.small}>GDP โตต่อปี <Citation refs={[{ n: core.gdpRef, locator: '' }]} /></p>
            <dl>{points.map((x) => <div key={x.year}><dt>{x.year + 543}</dt><dd>{pct(x.value)}</dd></div>)}</dl>
          </>
        ) : <><p className={s.small}>GDP โตต่อปี</p><p className={s.none}>ไม่มีข้อมูล</p></>}
      </div>
    </article>
  );
}

export function CoupCard({ coup }: { coup: CoupCardData }) {
  const red = coup.outcome === 'success';
  const during = coup.duringTerm && cards.find((c) => c.id === coup.duringTerm);
  const pick = red ? ['leader', 'ousted'] as const : ['leader', 'accused', 'target'] as const;
  const shown = pick.flatMap((r) => coup.people.filter((x) => x.role === r).slice(0, 1))
    .filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i);
  return (
    <article className={`${s.card} ${red ? s.red : s.yellow}`} data-during={during ? '' : undefined}>
      <p className={s.tag}><strong>{OUTCOME[coup.outcome]}</strong> <span>ครั้งที่ {coup.no}</span></p>
      <h3><Link className={s.link} to={`/coup/${coup.id}`}>{coup.title}</Link></h3>
      <p className={s.dates}>{formatRange(coup.date, coup.end, 'short')}</p>
      <div className={s.people}>
        {coup.leaderLabel && <p className={s.group}><span>ผู้นำ</span>{coup.leaderLabel}</p>}
        {shown.map((x) => <PersonFigure key={x.id} id={x.id} label={ROLE[x.role]} />)}
      </div>
      {!red && <p className={`${s.small} ${s.foot}`}>{during && during.type === 'term'
        ? `เกิดในสมัย${core.people[during.person]!.name}` : `เกิดในสมัย${coup.government}`} รัฐบาลไม่เปลี่ยน</p>}
    </article>
  );
}

/** สีกลางเสมอ เพราะแดงและเหลืองสงวนไว้ให้การยึดอำนาจ */
export function EventCard({ event }: { event: EventCardData }) {
  const term = findCard('term', event.term)!;
  return (
    <article className={`${s.card} ${s.event}`}>
      <p className={s.tag}><strong>เหตุการณ์</strong> <span>{CATEGORY[event.category]}</span></p>
      <h3><Link className={s.link} to={`/term/${event.term}#${event.id}`}>{event.title}</Link></h3>
      <p className={s.dates}>{formatRange(event.start, event.end, 'short')}</p>
      <p className={s.lead}>{event.lead.body} <Citation refs={event.lead.refs} /></p>
      <p className={`${s.small} ${s.foot}`}>{event.start < FIRST_START ? 'นำไปสู่รัฐบาล' : 'เกิดในสมัย'}{core.people[term.person]!.name}</p>
    </article>
  );
}

export function GapMark({ gap }: { gap: GapData }) {
  return (
    <div className={s.gap}>
      <p className={s.gapTitle}>{gap.label}</p>
      <p className={s.small}>{formatRange(gap.start, gap.end, 'short')}</p>
      {gap.claims.map((c, i) => <p key={i} className={s.small}>{c.body} <Citation refs={c.refs} /></p>)}
    </div>
  );
}
