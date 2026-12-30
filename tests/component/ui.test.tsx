// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { Citation } from '../../src/components/Citation.tsx';
import { AnalysisBlock, Fact } from '../../src/components/Claims.tsx';
import { PersonPhoto } from '../../src/components/PersonPhoto.tsx';
import { routes } from '../../src/routes.tsx';
import type { ClaimView } from '../../src/schema/site.ts';

// act แบบ async ให้ React แสดงเนื้อหาที่โหลดทีหลังจนเสร็จ
const open = (path: string) => act(async () => { render(<RouterProvider router={createMemoryRouter(routes, { initialEntries: [path] })} />); });
const analysis: ClaimView = { section: 'impact', kind: 'analysis', body: '<b>ตีความ</b>', refs: [{ n: 1, locator: '' }],
  confidence: 'medium', model: 'claude-opus-5-6', analyzed_at: '2026-12-30' };

describe('ป้ายวิเคราะห์', () => {
  it('มีป้าย ความมั่นใจ โมเดล และวันที่เสมอ', () => {
    render(<MemoryRouter><AnalysisBlock claims={[analysis]} /></MemoryRouter>);
    const box = screen.getByRole('complementary', { name: 'Claude วิเคราะห์' });
    expect(box).toHaveTextContent('ความมั่นใจปานกลาง');
    expect(box).toHaveTextContent('claude-opus-5-6 · 30 ธ.ค. 2569');
    expect(box.querySelector('b')).toBeNull();
  });
  it('แสดงผ่านช่องข้อเท็จจริงไม่ได้', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<MemoryRouter><Fact claim={analysis} /></MemoryRouter>)).toThrow(/AnalysisBlock/);
    spy.mockRestore();
  });
});
it('เลขอ้างอิงเปิดดูแหล่ง และปิดด้วย Escape', async () => {
  render(<MemoryRouter><Citation refs={[{ n: 1, locator: 'ตาราง 2' }]} /></MemoryRouter>);
  const b = screen.getByRole('button', { name: 'แหล่งอ้างอิง 1' });
  await userEvent.click(b);
  const box = screen.getByRole('group', { name: 'รายละเอียดแหล่งอ้างอิง 1' });
  expect(within(box).getByRole('link', { name: 'ดูในหน้ารวม' })).toHaveAttribute('href', '/references#ref-1');
  expect(box).toHaveTextContent('ตาราง 2');
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('group')).toBeNull();
  expect(b).toHaveFocus();
});
describe('รูปบุคคล', () => {
  const p = { id: 'prem', name: 'เปรม ติณสูลานนท์' };
  it('ไม่มีไฟล์แสดงตัวอักษรย่อ', () => { render(<PersonPhoto person={p} />); expect(screen.getByText('ปต')).toBeInTheDocument(); });
  it('ไฟล์เสียกลับไปใช้ตัวอักษรย่อ', () => {
    render(<PersonPhoto person={{ ...p, image: { file: '/people/prem.jpg' } }} />);
    fireEvent.error(screen.getByRole('img', { name: 'รูปเปรม ติณสูลานนท์' }));
    expect(screen.getByText('ปต')).toBeInTheDocument();
  });
});
describe('หน้า', () => {
  it('timeline มี 63 card กับเหตุการณ์ 15 ใบ และซ่อนตามชนิดได้', async () => {
    await open('/');
    // กราฟใต้ลำดับเวลาโหลดทีหลังและเป็น article เหมือนกัน จึงนับเฉพาะในลำดับเวลา
    const cards = () => within(screen.getByRole('region', { name: /ลำดับเวลา/ })).getAllByRole('article');
    expect(cards()).toHaveLength(78);
    await userEvent.click(screen.getByRole('checkbox', { name: /นายกรัฐมนตรี/ }));
    expect(cards()).toHaveLength(37);
    await userEvent.click(screen.getByRole('checkbox', { name: /เหตุการณ์สำคัญ/ }));
    expect(cards()).toHaveLength(22);
    await userEvent.click(screen.getByRole('checkbox', { name: /ที่สำเร็จ/ }));
    const left = cards();
    expect(left).toHaveLength(9);
    left.forEach((c) => { expect(c).toHaveTextContent(/ไม่สำเร็จ|ถูกจับก่อนลงมือ/); expect(c).toHaveTextContent('เกิดในสมัย'); });
  });
  it('รัฐประหารก่อนปี 2514 ไม่แสดง GDP', async () => {
    await open('/coup/coup-1947');
    expect(await screen.findByText(/ไม่มีข้อมูล GDP ที่น่าเชื่อถือพอ/)).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });
  it('นายกรัฐมนตรีก่อนปี 2514 บอกว่าไม่มีข้อมูล GDP ทั้งบน card และในหน้า', async () => {
    await open('/term/sarit');
    expect(await screen.findByText(/^ไม่มีข้อมูล ชุดข้อมูล GDP/)).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
    cleanup();
    await open('/');
    expect(screen.getAllByText('ไม่มีข้อมูล')).toHaveLength(14);
  });
  it('รัฐประหาร 2514 ไม่มีค่าปีก่อนหน้า', async () => {
    await open('/coup/coup-1971');
    const rows = within(await screen.findByRole('table')).getAllByRole('row');
    expect(rows[1]).toHaveTextContent('2513 ปีก่อนหน้าไม่มีข้อมูล');
    expect(rows[2]).toHaveTextContent('2514 ปีที่เกิด4.9%');
  });
  it('ลิงก์ไปเหตุการณ์เปิดเหตุการณ์นั้น', async () => {
    await open('/term/chavalit#financial-crisis-1997');
    const h = await screen.findByRole('heading', { name: /ต้มยำกุ้ง/ });
    expect(h.closest('details')).toHaveAttribute('open');
  });
  it('id ที่ไม่มีแสดงหน้าไม่พบ', async () => { await open('/term/nobody'); expect(screen.getByRole('heading', { name: 'ไม่พบหน้านี้' })).toBeInTheDocument(); });
});
