import { defineConfig, devices } from '@playwright/test';

/** ใช้ Chrome ที่ติดตั้งในเครื่อง จึงไม่ต้องดาวน์โหลดเบราว์เซอร์เพิ่ม และทดสอบกับไฟล์ที่ build แล้ว */
export default defineConfig({
  testDir: 'tests/e2e',
  workers: 4,
  fullyParallel: true,
  timeout: 25_000,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4173', channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 780 } } },
  ],
  webServer: { command: 'npm run build && npm run preview', url: 'http://localhost:4173', reuseExistingServer: true, timeout: 90_000 },
});
