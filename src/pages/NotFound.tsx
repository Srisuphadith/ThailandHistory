import { Link } from 'react-router';
import { useTitle } from '../lib/hooks.ts';

export function NotFound() {
  useTitle('ไม่พบหน้านี้');
  return <div className="page"><h1>ไม่พบหน้านี้</h1><p>ลิงก์อาจพิมพ์ผิด <Link to="/">กลับไปที่ลำดับเวลา</Link> หรือ <Link to="/search">ค้นหา</Link></p></div>;
}
