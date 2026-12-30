import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { cards, core } from '../data.ts';
import indicatorJson from '../generated/indicators.json';
import { yearCE } from '../lib/date.ts';
import { AREAS } from '../lib/gdp.ts';
import { GROUP, scale, show, withUnit, yearsOf, yearTicks } from '../lib/indicator.ts';
import { GROUPS, type Area, type Group } from '../schema/content.ts';
import type { IndicatorView } from '../schema/site.ts';
import { Citation } from './Citation.tsx';
import { STYLE } from './GdpChart.tsx';
import chart from './GdpChart.module.css';
import s from './Indicators.module.css';

const growth: IndicatorView = {
  id: 'gdp-growth', group: 'economy', title: 'GDP โตต่อปี', unit: '%', digits: 1, ref: core.gdpRef,
  note: 'หักผลของราคาแล้ว ชุดเดียวกับที่ใช้บน card', values: core.gdp,
};
const all = [growth, ...(indicatorJson as unknown as IndicatorView[])];
const coups = [...new Set(cards.flatMap((c) => (c.type === 'coup' && c.outcome === 'success' ? [yearCE(c.date)] : [])))];
const pmIn = (year: number) => [...new Set(cards.flatMap((c) =>
  c.type === 'term' && yearCE(c.start) <= year && (!c.end || yearCE(c.end) >= year) ? [core.people[c.person]!.name] : []))];
const HEIGHT = 220; const TOP = 14; const AXIS = 28;

export default function Indicators() {
  const [group, setGroup] = useState<Group>(() => {
    const saved = sessionStorage.getItem('indicators:group');
    return GROUPS.find((g) => g === saved) ?? 'economy';
  });
  const [off, setOff] = useState<Area[]>([]);
  const list = all.filter((i) => i.group === group);
  return (
    <>
      <div className={s.groups} role="group" aria-label="หมวดของกราฟ">
        {GROUPS.map((g) => (
          <button key={g} type="button" className="btn" aria-pressed={g === group}
            onClick={() => { setGroup(g); sessionStorage.setItem('indicators:group', g); }}>{GROUP[g]}</button>
        ))}
      </div>
      <div className={chart.legend} role="group" aria-label="เส้นในกราฟ">
        {AREAS.map((a) => {
          const key = <svg width="26" height="10" aria-hidden="true"><line x1="0" x2="26" y1="5" y2="5" stroke={STYLE[a.id].color} strokeWidth={STYLE[a.id].width} strokeDasharray={STYLE[a.id].dash} /></svg>;
          return a.id === 'THA' ? <span key={a.id}>{key}{a.label}</span> : (
            <label key={a.id}><input type="checkbox" checked={!off.includes(a.id)}
              onChange={() => setOff((o) => (o.includes(a.id) ? o.filter((x) => x !== a.id) : [...o, a.id]))} />{key}{a.label}</label>
          );
        })}
        <span><i className={s.coup} aria-hidden="true" />ปีที่มีรัฐประหารสำเร็จ</span>
      </div>
      <div className={s.grid}>{list.map((i) => <Chart key={i.id} i={i} off={off} />)}</div>
    </>
  );
}

function Chart({ i, off }: { i: IndicatorView; off: Area[] }) {
  const tha = yearsOf(i, 'THA');
  const from = Math.min(...tha);
  const to = Math.max(...tha);
  const has = AREAS.filter((a) => yearsOf(i, a.id).some((y) => y >= from && y <= to));
  const areas = has.filter((a) => !off.includes(a.id));
  const years = Array.from({ length: to - from + 1 }, (_, k) => from + k);
  const filled = years.filter((y) => has.some((a) => i.values[a.id][y] !== undefined));
  const rows = filled.map((year) => ({ year, ...Object.fromEntries(areas.map((a) => [a.id, i.values[a.id][year]])) }));
  const ticks = scale(areas.flatMap((a) => filled.map((y) => i.values[a.id][y]).filter((v) => v !== undefined)));
  const min = ticks[0]!; const max = ticks.at(-1)!;
  const tickDigits = Math.max(0, ...ticks.map((t) => (String(t).split('.')[1] ?? '').length));

  // ป้ายปลายเส้น: คิดตำแหน่งเองแล้วดันให้ห่างกันพออ่าน
  const at = (v: number) => TOP + ((max - v) / (max - min)) * (HEIGHT - TOP - AXIS);
  const labels = areas.map((a) => { const y = filled.findLast((f) => i.values[a.id][f] !== undefined)!; return { ...a, last: y, y: at(i.values[a.id][y]!) }; })
    .sort((a, b) => a.y - b.y);
  labels.forEach((l, k) => { if (k) l.y = Math.max(l.y, labels[k - 1]!.y + 16); });
  const over = (labels.at(-1)?.y ?? 0) - (HEIGHT - AXIS);
  if (over > 0) labels.forEach((l, k) => { l.y = Math.min(l.y, HEIGHT - AXIS - (labels.length - 1 - k) * 16); });
  const label = new Map(labels.map((l) => [l.id, l]));

  const now = i.values.THA[to]!;
  const rank = i.ranks?.[to];
  const sparse = tha.length < (to - from + 1) * 0.6;
  return (
    <article className={s.card} aria-labelledby={`ind-${i.id}`}>
      <h3 id={`ind-${i.id}`}>{i.title} <Citation refs={[{ n: i.ref, locator: '' }]} /></h3>
      <p className={s.now}>
        <strong>{withUnit(now, i)}</strong> <span className="muted">ไทย ปี {to + 543}</span>
        {rank && <span className={s.rank}>อันดับ {rank[0]} จาก {rank[1]} ประเทศ</span>}
      </p>
      <div className={chart.plot} role="img" aria-label={`กราฟเส้น${i.title} หน่วย${i.unit} ปี ${from + 543} ถึง ${to + 543} ดูตัวเลขได้ในตารางด้านล่าง`}>
        <ResponsiveContainer width="100%" height={HEIGHT} initialDimension={{ width: 400, height: HEIGHT }}>
          <LineChart data={rows} margin={{ top: TOP, right: 80, bottom: 0, left: 0 }} accessibilityLayer={false}>
            <CartesianGrid vertical={false} stroke="var(--rule)" />
            {coups.filter((y) => y >= from && y <= to).map((y) => <ReferenceLine key={y} x={y} stroke="var(--red)" strokeOpacity={0.75} strokeWidth={1.5} strokeDasharray="2 3" />)}
            <XAxis dataKey="year" type="number" domain={[from, to]} ticks={yearTicks(from, to)} tickFormatter={(y: number) => String(y + 543)}
              height={AXIS} tick={{ fill: 'var(--ink-2)', fontSize: 13 }} axisLine={false} tickLine={false} interval="preserveStartEnd" minTickGap={8} />
            <YAxis domain={[min, max]} ticks={ticks} tickFormatter={(v: number) => show(v, tickDigits)}
              width={52} tick={{ fill: 'var(--ink-2)', fontSize: 13 }} axisLine={false} tickLine={false} />
            {min < 0 && <ReferenceLine y={0} stroke="var(--rule-strong)" />}
            <Tooltip wrapperStyle={{ zIndex: 2 }} cursor={{ stroke: 'var(--rule-strong)' }} content={({ active, label: year }) => {
              if (!active || year === undefined) return null;
              const y = Number(year);
              return (
                <div className={chart.tip}>
                  <strong>ปี {y + 543}</strong>
                  {areas.filter((a) => i.values[a.id][y] !== undefined).map((a) => <span key={a.id}><i style={{ background: STYLE[a.id].color }} />{a.label}<b>{show(i.values[a.id][y]!, i.digits)}</b></span>)}
                  {i.ranks?.[y] && <small>ไทยอันดับ {i.ranks[y][0]} จาก {i.ranks[y][1]}</small>}
                  <small className={s.pm}>นายกฯ ในปีนั้น: {pmIn(y).join(', ')}</small>
                </div>
              );
            }} />
            {[...areas].reverse().map((a) => (
              <Line key={a.id} dataKey={a.id} connectNulls stroke={STYLE[a.id].color} strokeWidth={STYLE[a.id].width} strokeDasharray={STYLE[a.id].dash}
                dot={sparse ? { r: 3, fill: STYLE[a.id].color, strokeWidth: 0, strokeDasharray: '0' } : false} activeDot={{ r: 5, stroke: 'var(--surface)', strokeWidth: 2 }} isAnimationActive={false} />
            ))}
            {labels.map((l) => <ReferenceLine key={l.id} y={max} stroke="none" ifOverflow="visible"
              label={({ viewBox }: { viewBox?: { x?: number; width?: number } }) => <text x={(viewBox?.x ?? 0) + (viewBox?.width ?? 0) + 8} y={label.get(l.id)!.y + 4} fill="var(--ink)" fontSize={13}>{l.label}</text>} />)}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <p className={s.note}>{i.unit.startsWith('%') || i.unit.includes('–') || i.unit.includes('ต่อ') ? `หน่วย: ${i.unit} · ` : ''}{i.note}</p>
      <details className={chart.data}><summary>ดูเป็นตาราง</summary>
        <div className={`table ${s.table}`} tabIndex={0} role="region" aria-label={`ตาราง${i.title}`}>
          <table>
            <thead><tr><th scope="col">ปี</th>{has.map((a) => <th key={a.id} scope="col">{a.label}</th>)}{i.ranks && <th scope="col">อันดับไทย</th>}</tr></thead>
            <tbody>{filled.toReversed().map((y) => (
              <tr key={y}><th scope="row">{y + 543}</th>
                {has.map((a) => <td key={a.id}>{i.values[a.id][y] === undefined ? <span className="muted">ไม่มี</span> : show(i.values[a.id][y]!, i.digits)}</td>)}
                {i.ranks && <td>{i.ranks[y] ? `${i.ranks[y][0]} จาก ${i.ranks[y][1]}` : <span className="muted">ไม่มี</span>}</td>}
              </tr>
            ))}</tbody>
          </table>
        </div>
      </details>
    </article>
  );
}
