import { Suspense, use } from 'react';
import { Eras, Links } from '../components/Guide.tsx';
import { Loading } from '../components/PageParts.tsx';
import { cards, loadGuide } from '../data.ts';
import { useHashTarget, useTitle } from '../lib/hooks.ts';
import { QUICK } from '../lib/labels.ts';
import s from './Guide.module.css';

const count = (test: (c: (typeof cards)[number]) => boolean) => cards.filter(test).length;

export function StartPage() {
  useTitle('เริ่มต้น');
  return (
    <div className="page">
      <h1>การเมืองการปกครองไทยใน 5 นาที</h1>
      <p>อ่านไล่จากบนลงล่างจะเห็นภาพรวมทั้งหมด แต่ละช่วงมีลิงก์ไปหน้าละเอียด เจอคำที่ไม่รู้จักเปิดดูได้ในหน้าศัพท์</p>
      <Suspense fallback={<Loading />}><Body /></Suspense>
    </div>
  );
}

function Body() {
  const g = use(loadGuide());
  useHashTarget();
  return (
    <>
      <dl className={s.numbers}>
        <div><dt>สมัยนายกรัฐมนตรี</dt><dd>{count((c) => c.type === 'term')}</dd></div>
        <div><dt>รัฐประหารที่สำเร็จ</dt><dd>{count((c) => c.type === 'coup' && c.outcome === 'success')}</dd></div>
        <div><dt>รัฐธรรมนูญ</dt><dd>{g.constitutions.length}</dd></div>
        <div><dt>การเลือกตั้งทั่วไป</dt><dd>{g.elections.length}</dd></div>
      </dl>
      <Eras items={g.eras} />
      <h2>อ่านอะไรต่อ</h2>
      <p>เลือกดูทีละเรื่องในลำดับเวลา หรือเทียบทุกครั้งในตาราง</p>
      <Links items={QUICK} />
    </>
  );
}
