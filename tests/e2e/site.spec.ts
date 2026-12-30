import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const core = JSON.parse(readFileSync('src/generated/core.json', 'utf8')) as { items: { type: string; id: string; end?: string | null }[] };
const noGdp = new Set(core.items.filter((i) => i.type === 'term' && i.end && i.end < '1971').map((i) => `/term/${i.id}`));
const pages = core.items.filter((i) => i.type === 'term' || i.type === 'coup').map((i) => `/${i.type}/${i.id}`);

function watch(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}
const noOverflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

for (let part = 0; part < 3; part++) test(`ทุกหน้ารายละเอียดเปิดได้ ชุด ${part + 1}`, async ({ page }) => {
  const errors = watch(page);
  for (const p of pages.filter((_, i) => i % 3 === part)) {
    await page.goto(p);
    await expect(page.getByRole('heading', { name: 'แหล่งอ้างอิงในหน้านี้' })).toBeVisible();
    await expect(page.getByRole('complementary', { name: 'Claude วิเคราะห์' }).last()).toBeAttached();
    if (noGdp.has(p)) await expect(page.getByText(/^ไม่มีข้อมูล ชุดข้อมูล GDP/)).toBeVisible();
    else if (p.startsWith('/term')) await expect(page.locator('.recharts-line-curve').first()).toBeVisible();
    expect(await noOverflow(page), `${p} ล้นจอ`).toBe(true);
  }
  expect(errors).toEqual([]);
});

for (const scheme of ['light', 'dark'] as const) test(`ไม่มีปัญหาการเข้าถึง โหมด ${scheme}`, async ({ page }) => {
  await page.emulateMedia({ colorScheme: scheme });
  for (const p of ['/', '/start', '/before-2475', '/constitutions#con-16', '/elections#el-2023', '/glossary', '/term/chuan-2#financial-crisis-1997', '/term/phibun-1', '/coup/coup-2006', '/coup/rebellion-1981', '/search?q=บาท', '/references', '/method', '/nope']) {
    await page.goto(p);
    if (p.startsWith('/search')) await expect(page.getByText(/^พบ \d+ รายการ/)).toBeVisible();
    else if (p.startsWith('/term')) await expect(page.locator(noGdp.has(p) ? '#world-war-2' : '.recharts-line-curve').first()).toBeVisible();
    else if (p.startsWith('/coup')) await expect(page.getByRole('table')).toBeVisible();
    else if (/^\/(start|before|const|elect|gloss)/.test(p)) await expect(page.getByRole('button', { name: /แหล่งอ้างอิง/ }).first()).toBeVisible();
    else if (p === '/references') await expect(page.locator('#ref-1')).toBeVisible();
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(r.violations.map((v) => `${p} ${v.id}: ${v.nodes.slice(0, 3).map((n) => n.target + ' ' + n.failureSummary).join(' | ')}`)).toEqual([]);
    expect(await noOverflow(page), `${p} ล้นจอ`).toBe(true);
  }
});

test('timeline: ปุ่ม คีย์บอร์ด และจำตำแหน่งเมื่อกลับมา', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const region = page.getByRole('region', { name: /ลำดับเวลา/ });
  const left = () => region.evaluate((e) => Math.round(e.scrollLeft));
  await expect(page.getByRole('button', { name: 'เลื่อนไปก่อนหน้า' })).toBeDisabled();
  await page.getByRole('button', { name: 'เลื่อนไปถัดไป' }).click();
  await expect.poll(left).toBeGreaterThan(100);
  await region.focus();
  await page.keyboard.press('End');
  await expect(page.getByRole('button', { name: 'เลื่อนไปถัดไป' })).toBeDisabled();
  await page.keyboard.press('Home');
  await expect.poll(left).toBe(0);
  await page.getByRole('button', { name: '2540' }).click();
  await expect(page.getByRole('link', { name: 'ชวน หลีกภัย' }).last()).toBeInViewport();
  // ให้ card อยู่ในจอเต็มใบก่อนวัด ไม่งั้น click จะเลื่อนหน้าเองหลังวัดแล้ว
  await page.locator('#chuan-2').evaluate((e) => e.scrollIntoView({ inline: 'center', block: 'nearest' }));
  const before = await left();
  expect(before).toBeGreaterThan(1000);
  await page.getByRole('link', { name: 'ชวน หลีกภัย' }).last().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('ชวน หลีกภัย');
  await expect(page.locator('main')).toBeFocused();
  await page.goBack();
  await expect.poll(left).toBe(before);
});

test('card เหตุการณ์พาไปยังเหตุการณ์นั้น', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'เหตุการณ์ 14 ตุลาคม 2516' }).click();
  await expect(page).toHaveURL(/thanom-2#october-1973$/);
  await expect(page.locator('#october-1973')).toHaveAttribute('open', '');
  await expect(page.locator('#october-1973')).toBeInViewport();
});

test('ใช้คีย์บอร์ดเปิด card ได้และเห็นจุดที่เลือก', async ({ page }) => {
  await page.goto('/');
  const link = page.getByRole('link', { name: 'กบฏบวรเดช' });
  await link.focus();
  await page.keyboard.press('Shift+Tab');
  await page.keyboard.press('Tab');
  await expect(link).toBeFocused();
  expect(await link.evaluate((e) => getComputedStyle(e, '::after').outlineStyle)).toBe('solid');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/rebellion-boworadet/);
});

test('ค้นหาใน browser จริง ไปถึงเหตุการณ์ และตามเลขอ้างอิงไปหน้ารวม', async ({ page }) => {
  const errors = watch(page);
  const db: string[] = [];
  page.on('request', (r) => { if (r.url().endsWith('app.db')) db.push(r.url()); });
  await page.goto('/');
  expect(db).toEqual([]);
  await page.getByRole('searchbox').fill('ต้มยำกุ้ง');
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: /วิกฤตการเงิน 2540/ }).click();
  const event = page.locator('#financial-crisis-1997');
  await expect(event).toHaveAttribute('open', '');
  await expect(event).toBeInViewport();
  const cite = event.getByRole('button', { name: /แหล่งอ้างอิง/ }).first();
  await cite.click();
  await page.getByRole('link', { name: 'ดูในหน้ารวม' }).click();
  await expect(page).toHaveURL(/references#ref-\d+/);
  await expect(page.locator(`#${new URL(page.url()).hash.slice(1)}`)).toBeInViewport();
  await page.goto('/search?q=บาท&type=policy');
  await expect(page.getByRole('link', { name: /ลดค่าเงินบาท/ })).toBeVisible();
  await page.goto('/search?q=ฮฮฮฮ');
  await expect(page.getByText(/ไม่พบ "ฮฮฮฮ"/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('ข้อมูลอ้างอิงบน card กดได้โดยไม่เปิดหน้า card', async ({ page }) => {
  await page.goto('/#prem');
  const card = page.locator('#prem');
  await card.getByRole('button', { name: 'แหล่งอ้างอิง 1' }).click();
  await expect(page.getByRole('group', { name: 'รายละเอียดแหล่งอ้างอิง 1' })).toBeVisible();
  await expect(page).toHaveURL(/#prem$/);
});

test('กราฟใต้ลำดับเวลา: เปลี่ยนหมวด เปิดตาราง และไม่ล้นจอ', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/#indicators');
  const area = page.locator('#indicators');
  await expect(area.locator('.recharts-line-curve').first()).toBeVisible();
  for (const [group, title] of [['การศึกษา', 'PISA คณิตศาสตร์'], ['คุณภาพชีวิต', 'ดัชนีการพัฒนามนุษย์ (HDI)'], ['การเมืองและการทุจริต', 'ดัชนีการรับรู้การทุจริต (CPI)'], ['เศรษฐกิจ', 'GDP ต่อหัว']] as const) {
    await area.getByRole('button', { name: group }).click();
    await expect(area.getByRole('article', { name: title })).toBeVisible();
    const r = await new AxeBuilder({ page }).include('#indicators').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(r.violations.map((v) => `${group} ${v.id}: ${v.nodes[0]?.failureSummary}`)).toEqual([]);
    expect(await noOverflow(page)).toBe(true);
  }
  await area.getByRole('button', { name: 'การศึกษา' }).click();
  const math = area.getByRole('article', { name: 'PISA คณิตศาสตร์' });
  await math.getByText('ดูเป็นตาราง').click();
  await expect(math.getByRole('columnheader', { name: 'อันดับไทย' })).toBeVisible();
  await math.locator('.recharts-wrapper').hover();
  await expect(math.getByText(/^นายกฯ ในปีนั้น:/)).toBeVisible();
  expect(errors).toEqual([]);
});

test('หน้าเริ่มต้นและเมนูพาไปแต่ละหมวด', async ({ page, isMobile }) => {
  const errors = watch(page);
  await page.goto('/');
  await page.getByRole('link', { name: 'ภาพรวม 5 นาที' }).last().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('การเมืองการปกครองไทยใน 5 นาที');
  await page.getByRole('link', { name: 'รัฐธรรมนูญ 2540' }).click();
  await expect(page.locator('#con-16')).toHaveAttribute('open', '');
  await expect(page.locator('#con-16')).toBeInViewport();
  const nav = page.getByRole('navigation', { name: 'หน้าหลัก' });
  if (isMobile) await page.getByRole('button', { name: 'เมนู' }).click();
  await nav.getByRole('link', { name: 'การเลือกตั้ง' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('การเลือกตั้งทั่วไปทุกครั้ง');
  if (isMobile) await expect(nav).toBeHidden();
  expect(errors).toEqual([]);
});

test('กรองตาราง เปิดรายละเอียด และหาศัพท์', async ({ page }) => {
  await page.goto('/elections');
  const rows = page.getByRole('table').getByRole('rowheader');
  await expect(rows).toHaveCount(28);
  await page.getByRole('combobox').selectOption('notFirst');
  await expect(rows).toHaveCount(8);
  await page.getByRole('rowheader', { name: '2566' }).getByRole('link').click();
  await expect(page.locator('#el-2023')).toHaveAttribute('open', '');
  await page.goto('/constitutions');
  await expect(rows).toHaveCount(20);
  await page.getByRole('combobox').selectOption('coup');
  await expect(rows).toHaveCount(9);
  await page.goto('/glossary');
  await page.getByLabel('หาคำ').fill('สนช');
  await expect(page.getByText('สภานิติบัญญัติแห่งชาติ', { exact: false }).first()).toBeVisible();
  await page.goto('/search?q=รสช&type=glossary');
  await expect(page.getByRole('main').getByRole('link', { name: /รสช/ }).first()).toBeVisible();
});
