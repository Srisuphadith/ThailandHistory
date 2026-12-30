import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { core } from '../data.ts';
import { AREAS, pct, windowYears } from '../lib/gdp.ts';
import type { Area } from '../schema/content.ts';
import { GdpTable } from './GdpTable.tsx';
import s from './GdpChart.module.css';

export const STYLE: Record<Area, { color: string; width: number; dash?: string }> = {
  THA: { color: 'var(--ink)', width: 3 }, WLD: { color: 'var(--world)', width: 2, dash: '5 4' },
  MYS: { color: 'var(--mys)', width: 2 }, IDN: { color: 'var(--idn)', width: 2 },
};
const HEIGHT = 320; const TOP = 12; const AXIS = 30;

export default function GdpChart({ from, to, name }: { from: number; to: number; name: string }) {
  const [off, setOff] = useState<Area[]>([]);
  const years = windowYears(core.gdp, from, to, 2);
  const areas = AREAS.filter((a) => !off.includes(a.id));
  const rows = years.map((year) => ({ year, ...Object.fromEntries(AREAS.map((a) => [a.id, core.gdp[a.id][year]])) }));
  const all = areas.flatMap((a) => years.map((y) => core.gdp[a.id][y] ?? 0));
  const min = Math.min(0, Math.floor(Math.min(...all) / 5) * 5);
  const max = Math.max(5, Math.ceil(Math.max(...all) / 5) * 5);
  const last = years.at(-1)!;

  // ป้ายชื่อปลายเส้นต้องห่างกันพอจะอ่านได้ จึงคำนวณตำแหน่งเองแล้วดันลงเมื่อชิดกัน
  const at = (v: number) => TOP + ((max - v) / (max - min)) * (HEIGHT - TOP - AXIS);
  const labels = areas.map((a) => ({ ...a, y: at(core.gdp[a.id][last]!) })).sort((a, b) => a.y - b.y);
  labels.forEach((l, i) => { if (i) l.y = Math.max(l.y, labels[i - 1]!.y + 17); });
  const over = (labels.at(-1)?.y ?? 0) - (HEIGHT - AXIS);
  if (over > 0) labels.forEach((l) => { l.y -= over; });
  const labelY = new Map(labels.map((l) => [l.id, l.y]));

  return (
    <div>
      <div className={s.legend} role="group" aria-label="เส้นในกราฟ">
        {AREAS.map((a) => {
          const key = <svg width="26" height="10" aria-hidden="true"><line x1="0" x2="26" y1="5" y2="5" stroke={STYLE[a.id].color} strokeWidth={STYLE[a.id].width} strokeDasharray={STYLE[a.id].dash} /></svg>;
          return a.id === 'THA' || a.id === 'WLD' ? <span key={a.id}>{key}{a.label}</span> : (
            <label key={a.id}><input type="checkbox" checked={!off.includes(a.id)}
              onChange={() => setOff((o) => (o.includes(a.id) ? o.filter((x) => x !== a.id) : [...o, a.id]))} />{key}{a.label}</label>
          );
        })}
        <span><i className={s.shade} aria-hidden="true" />ช่วงดำรงตำแหน่ง</span>
      </div>
      <div className={s.plot} role="img" aria-label={`กราฟเส้น GDP โตต่อปีช่วง${name} ปี ${years[0]! + 543} ถึง ${last + 543} ดูตัวเลขได้ในตารางด้านล่าง`}>
        <ResponsiveContainer width="100%" height={HEIGHT} initialDimension={{ width: 640, height: HEIGHT }}>
          <LineChart data={rows} margin={{ top: TOP, right: 84, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--rule)" />
            <ReferenceArea x1={Math.max(from, years[0]!)} x2={Math.min(to, last)} fill="var(--ink)" fillOpacity={0.06}
              stroke={from >= Math.min(to, last) ? 'var(--ink)' : undefined} strokeOpacity={0.3} />
            <XAxis dataKey="year" type="number" domain={[years[0]!, last]} ticks={years} tickFormatter={(y: number) => String(y + 543)}
              height={AXIS} tick={{ fill: 'var(--ink-2)', fontSize: 13 }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={12} padding={{ left: 12 }} />
            <YAxis domain={[min, max]} ticks={Array.from({ length: (max - min) / 5 + 1 }, (_, i) => min + i * 5)} tickFormatter={(v: number) => `${v < 0 ? '−' : ''}${Math.abs(v)}%`}
              width={46} tick={{ fill: 'var(--ink-2)', fontSize: 13 }} axisLine={false} tickLine={false} />
            <ReferenceLine y={0} stroke="var(--rule-strong)" />
            <Tooltip cursor={{ stroke: 'var(--rule-strong)' }} content={({ active, label }) => active && label !== undefined && (
              <div className={s.tip}>
                <strong>ปี {Number(label) + 543}</strong>
                {areas.map((a) => <span key={a.id}><i style={{ background: STYLE[a.id].color }} />{a.label}<b>{pct(core.gdp[a.id][Number(label)] ?? 0)}</b></span>)}
              </div>
            )} />
            {[...areas].reverse().map((a) => (
              <Line key={a.id} dataKey={a.id} stroke={STYLE[a.id].color} strokeWidth={STYLE[a.id].width} strokeDasharray={STYLE[a.id].dash}
                dot={years.length < 2 ? { r: 4 } : false} activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }} isAnimationActive={false}
                label={({ x, index }: { x?: number | string; index?: number }) => index === rows.length - 1
                  ? <text key={a.id} x={Number(x) + 10} y={labelY.get(a.id)! + 4} fill="var(--ink)" fontSize={13}>{a.label}</text> : <g key={`${a.id}${index}`} />} />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <details className={s.data}><summary>ดูเป็นตาราง</summary><GdpTable years={years} mark={(y) => y >= from && y <= to} /></details>
    </div>
  );
}
