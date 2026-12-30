import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { CoupCard, EventCard, GapMark, TermCard } from '../components/Cards.tsx';
import { Links } from '../components/Guide.tsx';
import { Loading } from '../components/PageParts.tsx';
import { core } from '../data.ts';
import { useTitle } from '../lib/hooks.ts';
import { yearBE, yearCE } from '../lib/date.ts';
import { FIRST_YEAR } from '../lib/gdp.ts';
import { BEGIN, QUICK } from '../lib/labels.ts';
import type { TimelineItem } from '../schema/site.ts';
import g from './Guide.module.css';
import s from './TimelinePage.module.css';

const Indicators = lazy(() => import('../components/Indicators.tsx'));

type Kind = 'term' | 'event' | 'success' | 'failed';
const kindOf = (i: TimelineItem): Kind => (i.type === 'event' ? 'event' : i.type !== 'coup' ? 'term' : i.outcome === 'success' ? 'success' : 'failed');
const KINDS: { id: Kind; label: string }[] = [
  { id: 'term', label: 'นายกรัฐมนตรี' }, { id: 'success', label: 'รัฐประหารที่สำเร็จ' }, { id: 'failed', label: 'ครั้งที่ไม่สำเร็จ' },
  { id: 'event', label: 'เหตุการณ์สำคัญ' },
];
const POSITION = 'timeline:left';
const FILTER = 'timeline:hidden';
const start = (i: TimelineItem) => (i.type === 'coup' ? i.date : i.start);
const count = (k: Kind) => core.items.filter((i) => i.type !== 'gap' && kindOf(i) === k).length;
/** สมัยแรกที่คาบเกี่ยวปีที่มีข้อมูล GDP */
const firstGdp = core.items.findIndex((i) => i.type === 'term' && (!i.end || yearCE(i.end) >= FIRST_YEAR));
const ZONES = [
  { id: 'early', title: 'ตั้งแต่เปลี่ยนแปลงการปกครอง 2475', note: 'ช่วงนี้ไม่มีข้อมูล GDP ที่น่าเชื่อถือพอ', items: core.items.slice(0, firstGdp) },
  { id: 'gdp', title: 'ข้อมูล GDP เริ่มปี 2514', note: 'สมัยแรกในช่วงนี้เริ่มก่อนปี 2514 จึงมีข้อมูลเฉพาะปีสุดท้าย', items: core.items.slice(firstGdp) },
];

export function TimelinePage() {
  useTitle();
  const scroller = useRef<HTMLDivElement>(null);
  const { hash } = useLocation();
  const [hidden, setHidden] = useState<Kind[]>(() => JSON.parse(sessionStorage.getItem(FILTER) ?? '[]') as Kind[]);
  const [edge, setEdge] = useState({ start: true, end: false });
  const visible = (i: TimelineItem) => !hidden.includes(kindOf(i));

  const measure = () => {
    const el = scroller.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 1, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 });
  };
  useLayoutEffect(() => {
    const el = scroller.current!;
    const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
    if (target) { target.scrollIntoView({ inline: 'center', block: 'nearest' }); target.focus({ preventScroll: true }); }
    else el.scrollLeft = Number(sessionStorage.getItem(POSITION) ?? 0);
    measure();
  }, [hash]);
  useEffect(() => { sessionStorage.setItem(FILTER, JSON.stringify(hidden)); measure(); }, [hidden]);
  useEffect(() => { window.addEventListener('resize', measure); return () => window.removeEventListener('resize', measure); }, []);

  const go = (left: number) => scroller.current?.scrollTo({ left,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  const step = (dir: 1 | -1) => {
    const el = scroller.current!;
    const width = (el.querySelector('li')?.offsetWidth ?? 256) + 16;
    go(el.scrollLeft + dir * width * Math.max(1, Math.floor(el.clientWidth / width) - 1));
  };
  const shown = core.items.filter(visible);
  const decades = [...new Set(shown.map((i) => Math.floor(yearBE(start(i)) / 10) * 10))];
  const jump = (d: number) => {
    const el = scroller.current!;
    const li = document.getElementById(shown.find((i) => yearBE(start(i)) >= d)!.id);
    if (li) go(el.scrollLeft + li.getBoundingClientRect().left - el.getBoundingClientRect().left - 24);
  };

  return (
    <>
      <div className={s.intro}>
        <h1>นายกรัฐมนตรี รัฐประหาร และเศรษฐกิจไทย</h1>
        <p>ตั้งแต่เปลี่ยนแปลงการปกครองปี 2475 ถึงปัจจุบัน มีนายกรัฐมนตรี {count('term')} สมัย รัฐประหารที่สำเร็จ {count('success')} ครั้ง ครั้งที่ไม่สำเร็จ {count('failed')} ครั้ง และเหตุการณ์สำคัญ กดที่ card เพื่ออ่านรายละเอียด</p>
        <div className={g.paths}>
          <div><h2>เพิ่งเริ่มศึกษา</h2><Links items={BEGIN} /></div>
          <div><h2>รู้พื้นฐานแล้ว เทียบข้อมูลได้เลย</h2><Links items={QUICK.slice(1)} /></div>
        </div>
      </div>
      <div className={s.tools}>
        <fieldset className={s.toggles}>
          <legend className="sr">เลือกชนิด card ที่จะแสดง</legend>
          {KINDS.map((k) => (
            <label key={k.id}>
              <input type="checkbox" checked={!hidden.includes(k.id)}
                onChange={() => setHidden((h) => (h.includes(k.id) ? h.filter((x) => x !== k.id) : [...h, k.id]))} />
              <span className={`${s.swatch} ${s[k.id]}`} aria-hidden="true" />
              {k.label} <span className="muted">{count(k.id)}</span>
            </label>
          ))}
        </fieldset>
        <div className={s.nav}>
          <button type="button" className="btn" disabled={edge.start} onClick={() => step(-1)} aria-label="เลื่อนไปก่อนหน้า">←</button>
          <button type="button" className="btn" disabled={edge.end} onClick={() => step(1)} aria-label="เลื่อนไปถัดไป">→</button>
        </div>
      </div>
      <div className={s.decades} role="group" aria-label="ไปที่ทศวรรษ">
        <span className="muted">ไปที่</span>
        {decades.map((d) => <button key={d} type="button" onClick={() => jump(d)}>{d}</button>)}
      </div>
      {shown.length === 0 && <p className={s.empty}>ยังไม่ได้เลือกชนิด card เลือกอย่างน้อยหนึ่งชนิดด้านบน</p>}
      <div ref={scroller} className={s.scroller} tabIndex={0} role="region" aria-label="ลำดับเวลา เลื่อนซ้ายขวาได้"
        onScroll={() => { sessionStorage.setItem(POSITION, String(scroller.current!.scrollLeft)); measure(); }}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
          if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
          if (e.key === 'Home') { e.preventDefault(); go(0); }
          if (e.key === 'End') { e.preventDefault(); go(e.currentTarget.scrollWidth); }
        }}>
        {ZONES.map((z) => {
          const items = z.items.filter(visible);
          return items.length > 0 && (
            <section key={z.id} className={s.zone} aria-labelledby={`zone-${z.id}`}>
              <div className={s.head}><h2 id={`zone-${z.id}`}>{z.title}</h2><p>{z.note}</p></div>
              <ol>
                {items.map((i) => (
                  <li key={i.id} id={i.id} tabIndex={-1} className={i.type === 'gap' ? s.gap : undefined}>
                    {i.type === 'term' ? <TermCard term={i} /> : i.type === 'coup' ? <CoupCard coup={i} /> : i.type === 'event' ? <EventCard event={i} /> : <GapMark gap={i} />}
                  </li>
                ))}
              </ol>
            </section>
          );
        })}
      </div>
      <p className={s.caution}>GDP ปีเข้ากับปีออกบอกว่าเศรษฐกิจเป็นอย่างไรในช่วงนั้น ไม่ได้บอกว่าใครเป็นคนทำให้เกิด เศรษฐกิจโลกและนโยบายก่อนหน้ามีผลด้วย</p>
      <section id="indicators" tabIndex={-1} className={s.indicators} aria-labelledby="indicators-title">
        <h2 id="indicators-title">ตัวเลขของประเทศตามเวลา</h2>
        <p className="muted">เทียบไทยกับโลก มาเลเซีย และอินโดนีเซียเท่าที่มีข้อมูล ชี้ที่กราฟเพื่อดูค่าและนายกรัฐมนตรีในปีนั้น เส้นที่ขยับหลังรัฐประหารหรือเปลี่ยนรัฐบาลไม่ได้แปลว่าเหตุการณ์นั้นเป็นสาเหตุ</p>
        <Suspense fallback={<div style={{ height: 900 }}><Loading /></div>}><Indicators /></Suspense>
      </section>
    </>
  );
}
