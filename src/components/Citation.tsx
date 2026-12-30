import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router';
import { sourceByNo } from '../data.ts';
import type { Ref } from '../schema/site.ts';
import s from './Citation.module.css';

const WIDTH = 288;
type Pos = { left: number; top?: number; bottom?: number };

function place(button: HTMLElement): Pos | null {
  const b = button.getBoundingClientRect();
  const w = document.documentElement.clientWidth;
  if (b.bottom < 0 || b.top > window.innerHeight || b.right < 0 || b.left > w) return null;
  const left = Math.max(8, Math.min(b.left, w - WIDTH - 8));
  return b.bottom + 220 > window.innerHeight && b.top > 220
    ? { left, bottom: window.innerHeight - b.top + 4 } : { left, top: b.bottom + 4 };
}

export function Citation({ refs }: { refs: Ref[] }) {
  return <span className={s.group}>{refs.map((r) => <One key={r.n} r={r} />)}</span>;
}

function One({ r }: { r: Ref }) {
  const [pos, setPos] = useState<Pos | null>(null);
  const box = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const src = sourceByNo.get(r.n);
  const open = pos !== null;

  useEffect(() => {
    if (!open) return;
    const away = (e: Event) => { if (!box.current?.contains(e.target as Node)) setPos(null); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { setPos(null); button.current?.focus(); } };
    // หน้าอาจขยับเองเมื่อกราฟโหลดเสร็จ กล่องจึงตามปุ่มไป และปิดเมื่อปุ่มพ้นจอเท่านั้น
    const follow = () => setPos(place(button.current!));
    document.addEventListener('pointerdown', away);
    document.addEventListener('focusin', away);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', follow, true);
    window.addEventListener('resize', follow);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('focusin', away);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', follow, true);
      window.removeEventListener('resize', follow);
    };
  }, [open]);

  if (!src) return null;
  return (
    <span ref={box} className={s.wrap}>
      <button ref={button} type="button" className={s.ref} aria-expanded={open} aria-controls={pos ? id : undefined}
        aria-label={`แหล่งอ้างอิง ${r.n}`} onClick={() => setPos(open ? null : place(button.current!))}>[{r.n}]</button>
      {pos && (
        <span id={id} className={s.pop} style={{ ...pos, width: WIDTH }} role="group" aria-label={`รายละเอียดแหล่งอ้างอิง ${r.n}`}>
          <span className={s.title}>{src.title}</span>
          <span className={s.meta}>{src.publisher}{r.locator && ` · ${r.locator}`}</span>
          <span className={s.links}>
            <a href={src.url} target="_blank" rel="noreferrer">เปิดต้นทาง</a>
            <Link to={`/references#ref-${r.n}`}>ดูในหน้ารวม</Link>
          </span>
        </span>
      )}
    </span>
  );
}
