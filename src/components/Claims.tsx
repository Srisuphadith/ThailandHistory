import type { ClaimView, NoteView } from '../schema/site.ts';
import { CONFIDENCE } from '../lib/labels.ts';
import { formatDate } from '../lib/date.ts';
import { Citation } from './Citation.tsx';
import s from './Claims.module.css';

/** ข้อเท็จจริงเท่านั้น ส่งข้อความวิเคราะห์เข้ามาจะ error เพื่อไม่ให้หลุดป้าย */
export function Fact({ claim }: { claim: ClaimView }) {
  if (claim.kind !== 'fact') throw new Error('ข้อความวิเคราะห์ต้องแสดงผ่าน AnalysisBlock');
  return <p className={s.fact}>{claim.body} <Citation refs={claim.refs} /></p>;
}

/** ที่เดียวที่แสดงข้อความชนิด analysis ป้ายจึงติดมาด้วยเสมอ */
export function AnalysisBlock({ claims }: { claims: ClaimView[] }) {
  return claims.filter((c) => c.kind === 'analysis').map((c, i) => (
    <aside key={i} className={s.analysis} aria-label="Claude วิเคราะห์">
      <p className={s.label}>
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M8 1v14M1 8h14M3 3l10 10M13 3 3 13" stroke="currentColor" strokeWidth="1.6" /></svg>
        <strong>Claude วิเคราะห์</strong>
        <span>ความมั่นใจ{CONFIDENCE[c.confidence!]}</span>
      </p>
      <p>{c.body} <Citation refs={c.refs} /></p>
      <p className={s.by}>{c.model} · {formatDate(c.analyzed_at!, 'short')} · เป็นการตีความ ไม่ใช่ข้อเท็จจริง</p>
    </aside>
  ));
}

/** ข้อความสั้นพร้อมแหล่ง ของหน้าสรุป ตารางเทียบ และศัพท์ */
export function Cited({ note }: { note: NoteView }) {
  return <p className={s.fact}>{note.body} <Citation refs={note.refs} /></p>;
}
