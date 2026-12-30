import { useState } from 'react';
import { core } from '../data.ts';
import { initials } from '../lib/labels.ts';
import type { PersonView } from '../schema/site.ts';
import s from './PersonPhoto.module.css';

/** กรอบและขนาดเดียวกันทุกคน ไม่มีไฟล์หรือโหลดไม่ได้จะแสดงตัวอักษรย่อ */
export function PersonPhoto({ person, size = 'm' }: { person: PersonView; size?: 's' | 'm' | 'l' }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className={`${s.frame} ${s[size]}`}>
      {person.image && !broken
        ? <img src={person.image.file} alt={`รูป${person.name}`} loading="lazy" onError={() => setBroken(true)} />
        : <span aria-hidden="true">{initials(person.name)}</span>}
    </span>
  );
}
export function PersonFigure({ id, label, size }: { id: string; label: string; size?: 's' | 'm' | 'l' }) {
  const p = core.people[id]!;
  return (
    <figure className={s.figure}>
      <PersonPhoto person={p} size={size} />
      <figcaption><span className={s.role}>{label}</span><span>{p.name}</span></figcaption>
    </figure>
  );
}
