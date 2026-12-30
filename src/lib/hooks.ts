import { useEffect } from 'react';
import { useLocation } from 'react-router';

const SITE = 'History of Thailand';
export function useTitle(title?: string) {
  useEffect(() => { document.title = title ? `${title} · ${SITE}` : SITE; }, [title]);
}
/** เลื่อนไปยังส่วนที่ลิงก์ชี้ หลังเนื้อหาที่โหลดทีหลังแสดงแล้ว */
export function useHashTarget() {
  const { hash, key } = useLocation();
  const id = decodeURIComponent(hash.slice(1));
  useEffect(() => {
    const el = id && document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ block: 'start' });
    el.focus({ preventScroll: true });
  }, [id, key]);
  return id;
}
