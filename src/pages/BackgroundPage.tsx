import { Suspense, use } from 'react';
import { Link } from 'react-router';
import { Eras } from '../components/Guide.tsx';
import { Loading } from '../components/PageParts.tsx';
import { loadGuide } from '../data.ts';
import { useHashTarget, useTitle } from '../lib/hooks.ts';

export function BackgroundPage() {
  useTitle('ก่อน 2475');
  return (
    <div className="page">
      <h1>ก่อน 2475 ทำไมจึงเปลี่ยนแปลงการปกครอง</h1>
      <p>เล่าเฉพาะเรื่องที่ช่วยให้เข้าใจเหตุการณ์ 24 มิถุนายน 2475 เนื้อหาหลักของเว็บเริ่มหลังจากวันนั้น</p>
      <Suspense fallback={<Loading />}><Body /></Suspense>
      <p><Link to="/term/mano#revolution-1932">อ่านต่อ: เปลี่ยนแปลงการปกครอง 2475 →</Link></p>
    </div>
  );
}
function Body() {
  const g = use(loadGuide());
  useHashTarget();
  return <Eras items={g.background} />;
}
