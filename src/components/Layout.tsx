import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from 'react-router';
import { core } from '../data.ts';
import { formatDate } from '../lib/date.ts';
import { BEGIN, QUICK } from '../lib/labels.ts';
import s from './Layout.module.css';

const MENU = [
  { title: 'เริ่มศึกษา', items: BEGIN },
  { title: 'ค้นข้อมูล', items: QUICK.map((x) => (x.href === '/#indicators' ? { ...x, label: 'กราฟ' } : x)) },
  { title: 'ที่มา', items: [{ label: 'แหล่งอ้างอิง', href: '/references' }, { label: 'วิธีการ', href: '/method' }] },
];

export function Layout() {
  const nav = useNavigate();
  const { pathname, key } = useLocation();
  const [menu, setMenu] = useState(false);
  useEffect(() => { setMenu(false); }, [key]);
  const first = useRef(true);
  const main = useRef<HTMLElement>(null);
  // เปลี่ยนหน้าแล้วย้าย focus ไปเนื้อหา เพื่อให้คีย์บอร์ดและโปรแกรมอ่านจอเริ่มถูกที่
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    main.current?.focus({ preventScroll: true });
  }, [pathname]);
  return (
    <>
      <a className={s.skip} href="#main">ข้ามไปเนื้อหา</a>
      <header className={s.header}>
        <Link className={s.brand} to="/"><strong lang="en">History of Thailand</strong> <span>ประวัติการปกครองไทย ตั้งแต่ 2475</span></Link>
        <button type="button" className={`btn ${s.toggle}`} aria-expanded={menu} aria-controls="menu" onClick={() => setMenu(!menu)}>เมนู</button>
        {pathname !== '/search' && (
          <form role="search" onSubmit={(e) => {
            e.preventDefault();
            const q = String(new FormData(e.currentTarget).get('q') ?? '').trim();
            nav(q ? `/search?q=${encodeURIComponent(q)}` : '/search');
          }}>
            <input name="q" type="search" aria-label="ค้นหา" placeholder="ค้นหา เช่น ต้มยำกุ้ง" autoComplete="off" />
            <button type="submit">ค้นหา</button>
          </form>
        )}
        <nav id="menu" className={menu ? s.open : undefined} aria-label="หน้าหลัก">
          {MENU.map((g) => (
            <div key={g.title} className={s.group} role="group" aria-label={g.title}>
              <span aria-hidden="true">{g.title}</span>
              {g.items.map((x) => (x.href.includes('#') ? <Link key={x.href} to={x.href}>{x.label}</Link>
                : <NavLink key={x.href} to={x.href} end>{x.label}</NavLink>))}
            </div>
          ))}
        </nav>
      </header>
      <main id="main" ref={main} tabIndex={-1}><Outlet /></main>
      <footer className={s.footer}>
        เนื้อหาตรวจล่าสุด {formatDate(core.updatedAt)} · ข้อมูล GDP จาก World Bank ฉบับ {formatDate(core.gdpUpdated)} ·
        เว็บส่วนตัว ใช้ในเครื่องเท่านั้น
      </footer>
      {/* หน้าแรกที่เปิดมี key เป็น default เหมือนกันทุกหน้า ถ้าไม่แยกจะไปใช้ตำแหน่งของหน้าอื่น */}
      <ScrollRestoration getKey={(l) => (l.key === 'default' ? l.pathname + l.search + l.hash : l.key)} />
    </>
  );
}
