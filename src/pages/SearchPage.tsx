import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { cards, core } from '../data.ts';
import { yearRange } from '../lib/date.ts';
import { useTitle } from '../lib/hooks.ts';
import { CATEGORY } from '../lib/labels.ts';
import { runSearch } from '../search/client.ts';
import { highlight, snippet, terms, type Hit } from '../search/query.ts';
import s from './SearchPage.module.css';

const KIND: Record<string, string> = {
  term: 'นายกรัฐมนตรี', coup: 'รัฐประหารที่สำเร็จ', failed: 'ครั้งที่ไม่สำเร็จ', ...CATEGORY, gap: 'ช่วงว่าง',
  constitution: 'รัฐธรรมนูญ', election: 'การเลือกตั้ง', glossary: 'ศัพท์', background: 'ก่อน 2475', source: 'แหล่งอ้างอิง',
};
const years = Array.from({ length: 2570 - 2475 }, (_, i) => 2475 + i);
const be = (v: string | null) => (v && /^\d{4}$/.test(v) ? Number(v) - 543 : undefined);

export function SearchPage() {
  const [params, setParams] = useSearchParams();
  const q = params.get('q') ?? '';
  const category = params.get('type') ?? '';
  const [from, to] = [params.get('from'), params.get('to')];
  const [text, setText] = useState(q);
  const [state, setState] = useState<{ hits?: Hit[]; error?: string }>({});
  const words = terms(q);
  useTitle(q ? `ค้นหา ${q}` : 'ค้นหา');

  useEffect(() => { setText(q); }, [q]);
  useEffect(() => {
    if (!q.trim()) return setState({});
    let live = true;
    runSearch(q, { ...(category ? { category } : {}), from: be(from), to: be(to) })
      .then((hits) => live && setState({ hits }), (e: Error) => live && setState({ error: e.message }));
    return () => { live = false; };
  }, [q, category, from, to]);

  const set = (k: string, v: string) => setParams((p) => { if (v) p.set(k, v); else p.delete(k); return p; }, { replace: true });
  const mark = (t: string) => highlight(t, words).map((x, i) => (x.hit ? <mark key={i}>{x.text}</mark> : x.text));
  return (
    <div className="page">
      <h1>ค้นหา</h1>
      <form role="search" className={s.form} onSubmit={(e) => { e.preventDefault(); set('q', text.trim()); }}>
        <input type="search" aria-label="คำค้น" value={text} onChange={(e) => setText(e.target.value)} placeholder="เช่น ต้มยำกุ้ง หรือ บาท" autoComplete="off" />
        <button type="submit">ค้นหา</button>
      </form>
      <div className={s.filters}>
        <label>หมวด <select value={category} onChange={(e) => set('type', e.target.value)}>
          <option value="">ทั้งหมด</option>{Object.entries(KIND).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select></label>
        <label>ตั้งแต่ปี <select value={from ?? ''} onChange={(e) => set('from', e.target.value)}>
          <option value="">ไม่จำกัด</option>{years.map((y) => <option key={y}>{y}</option>)}
        </select></label>
        <label>ถึงปี <select value={to ?? ''} onChange={(e) => set('to', e.target.value)}>
          <option value="">ไม่จำกัด</option>{years.map((y) => <option key={y}>{y}</option>)}
        </select></label>
      </div>
      <p role="status" className="muted">
        {state.error ? `ค้นหาไม่ได้: ${state.error} ลองโหลดหน้านี้ใหม่`
          : !q.trim() ? 'พิมพ์คำที่ต้องการค้น ค้นได้ทั้งชื่อคน เหตุการณ์ และแหล่งอ้างอิง'
            : !state.hits ? 'กำลังค้นหา'
              : state.hits.length === 0 ? `ไม่พบ "${q}" ลองใช้คำที่สั้นลง หรือยกเลิกตัวกรองหมวดและปี` : `พบ ${state.hits.length} รายการ`}
      </p>
      <ol className={s.hits}>
        {state.hits?.map((h) => {
          const card = cards.find((c) => c.type === 'term' && c.id === h.ref_id);
          const when = card?.type === 'term' ? yearRange(card.start, card.end)
            : h.year_from ? (h.year_from === h.year_to ? h.year_from + 543 : `${h.year_from + 543}–${h.year_to! + 543}`) : '';
          return (
            <li key={h.ref_type + h.ref_id}>
              <Link to={h.href}>{mark(h.title)}</Link>
              <span className="muted">{h.ref_type === 'source' ? `แหล่ง [${core.sources.find((x) => x.id === h.ref_id)?.n}]` : KIND[h.category ?? '']} {when && `· ${when}`}</span>
              <p>{mark(snippet(h.body, words))}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
