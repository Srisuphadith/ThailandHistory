import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { core } from '../data.ts';
import type { EraView } from '../schema/site.ts';
import { Cited } from './Claims.tsx';
import s from '../pages/Guide.module.css';

export const Links = ({ items }: { items: { label: string; href: string }[] }) => items.length > 0 && (
  <ul className={s.links}>{items.map((l) => <li key={l.href}><Link to={l.href}>{l.label}</Link></li>)}</ul>
);

/** ลำดับช่วงเวลา ใช้ทั้งหน้าเริ่มต้นและหน้าก่อน 2475 */
export function Eras({ items }: { items: EraView[] }) {
  return (
    <ol className={s.eras}>
      {items.map((e) => (
        <li key={e.id} id={e.id} tabIndex={-1}>
          <div className={s.when}>{e.when}</div>
          <div>
            <h2>{e.title}</h2>
            {e.notes.map((n, i) => <Cited key={i} note={n} />)}
            <Links items={e.links} />
          </div>
        </li>
      ))}
    </ol>
  );
}

export const TermLinks = ({ ids }: { ids: string[] }) => ids.map((id, i) => {
  const t = core.items.find((x) => x.type === 'term' && x.id === id);
  return t?.type === 'term' && <span key={id}>{i > 0 && ', '}<Link to={`/term/${id}`}>{core.people[t.person]!.name}</Link></span>;
});

export const Bar = ({ value }: { value: number }) => <span className={s.bar} style={{ width: `${value}%` }} aria-hidden="true" />;

export function CompareTable({ label, children }: { label: string; children: ReactNode }) {
  return <div className={s.scroll} role="region" aria-label={label} tabIndex={0}><table className={s.compare}>{children}</table></div>;
}
