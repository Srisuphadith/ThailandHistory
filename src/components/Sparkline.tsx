import { core } from '../data.ts';
import { windowYears } from '../lib/gdp.ts';

const W = 200; const H = 44; const MAX = 14; const MIN = -8;
const y = (v: number) => 3 + ((MAX - v) / (MAX - MIN)) * (H - 6);

/** สเกลเดียวกันทุก card จึงเทียบกันได้ ตัวเลขอยู่ในข้อความข้างล่างแล้ว จึงซ่อนจากโปรแกรมอ่านจอ */
export function Sparkline({ from, to }: { from: number; to: number }) {
  const pts = windowYears(core.gdp, from, to, 0).map((yr) => core.gdp.THA[yr]!);
  const x = (i: number) => (pts.length < 2 ? W / 2 : 5 + (i / (pts.length - 1)) * (W - 10));
  return (
    <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} aria-hidden="true">
      <line x1="0" x2={W} y1={y(0)} y2={y(0)} stroke="var(--rule-strong)" strokeDasharray="2 3" />
      <polyline points={pts.map((v, i) => `${x(i)},${y(v)}`).join(' ')} fill="none" stroke="var(--ink)" strokeWidth="2" strokeLinejoin="round" />
      {pts.map((v, i) => (i === 0 || i === pts.length - 1 || v < 0) && (
        <circle key={i} cx={x(i)} cy={y(v)} r="3" fill={v < 0 ? 'var(--surface)' : 'var(--ink)'} stroke="var(--ink)" strokeWidth="1.5" />
      ))}
    </svg>
  );
}
