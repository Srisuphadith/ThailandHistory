import type { Category, Outcome, Role, Section } from '../schema/content.ts';

export const OUTCOME: Record<Outcome, string> = {
  success: 'รัฐประหาร', failed: 'ไม่สำเร็จ', plot: 'ถูกจับก่อนลงมือ',
};
export const ROLE: Record<Role, string> = {
  leader: 'ผู้นำ', accused: 'ผู้ถูกกล่าวหา', target: 'เป้าหมาย', ousted: 'ถูกยึดอำนาจ', installed: 'นายกฯ คนถัดมา',
};
export const CATEGORY: Record<Category, string> = {
  policy: 'นโยบาย', crisis: 'วิกฤต', external: 'ต่างประเทศ', politics: 'การเมือง', disaster: 'ภัยพิบัติ',
};
export const SECTION: Record<Section, string> = {
  entry: 'เข้าดำรงตำแหน่ง', exit: 'พ้นตำแหน่ง', summary: 'สรุป', what: 'เกิดอะไรขึ้น', cause: 'สาเหตุ',
  result: 'ผลที่เกิดขึ้น', impact: 'ผลต่อเนื่อง', constitution: 'รัฐธรรมนูญ สภา และการเลือกตั้ง',
  fate: 'ทำไมไม่สำเร็จ และผลต่อผู้ก่อการ', counting: 'หมายเหตุการนับ',
};
export const CONFIDENCE = { high: 'สูง', medium: 'ปานกลาง', low: 'ต่ำ' } as const;
export const TIER: Record<number, string> = {
  1: 'ปฐมภูมิ', 2: 'วิชาการ', 3: 'สื่อ', 4: 'สารานุกรม',
};

const LEADING = /^[เแโใไ]/;
/** ตัวอักษรย่อสำหรับช่องที่ยังไม่มีรูป ข้ามสระหน้าเพื่อให้ได้พยัญชนะ */
export const initials = (name: string) =>
  name.split(/\s+/).filter((w) => !/\.$|^จอมพล$/.test(w)).slice(0, 2).map((w) => w.replace(LEADING, '').charAt(0)).join('');
export const GLOSSARY = { regime: 'ระบอบและรัฐธรรมนูญ', parliament: 'สภาและรัฐบาล', power: 'กฎหมายและอำนาจพิเศษ', body: 'คณะและองค์กร' } as const;
/** ทางลัดไปหน้าข้อมูล สำหรับคนที่รู้พื้นฐานแล้ว */
export const QUICK = [
  { label: 'ลำดับเวลา', href: '/' }, { label: 'รัฐธรรมนูญ', href: '/constitutions' },
  { label: 'การเลือกตั้ง', href: '/elections' }, { label: 'กราฟเศรษฐกิจและสังคม', href: '/#indicators' },
];
export const BEGIN = [
  { label: 'ภาพรวม 5 นาที', href: '/start' }, { label: 'ก่อน 2475', href: '/before-2475' }, { label: 'ศัพท์', href: '/glossary' },
];
