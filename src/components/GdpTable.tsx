import { core } from '../data.ts';
import { AREAS, pct } from '../lib/gdp.ts';

/** ตารางคือข้อมูลชุดเดียวกับกราฟ แถวเป็นปี เลื่อนแนวนอนได้บนจอเล็ก */
export function GdpTable({ years, mark, note }: { years: number[]; mark?: (y: number) => boolean; note?: (y: number) => string }) {
  return (
    <div className="table" tabIndex={0} role="region" aria-label="ตาราง GDP โตต่อปี">
      <table>
        <thead><tr><th scope="col">ปี</th>{AREAS.map((a) => <th key={a.id} scope="col">{a.label}</th>)}</tr></thead>
        <tbody>
          {years.map((y) => (
            <tr key={y}>
              <th scope="row">{y + 543}{note ? ` ${note(y)}` : mark?.(y) ? ' ในตำแหน่ง' : ''}</th>
              {AREAS.map((a) => <td key={a.id}>{core.gdp[a.id][y] === undefined ? 'ไม่มีข้อมูล' : pct(core.gdp[a.id][y]!)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
