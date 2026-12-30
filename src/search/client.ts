import type { Filters, Hit } from './query.ts';
import type { Request, Response } from './worker.ts';

let worker: Worker | undefined;
let seq = 0;
const waiting = new Map<number, { resolve: (h: Hit[]) => void; reject: (e: Error) => void }>();

/** worker และฐานข้อมูลเริ่มโหลดเมื่อค้นหาครั้งแรก */
export function runSearch(q: string, filters: Filters): Promise<Hit[]> {
  if (!worker) {
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<Response>) => {
      const w = waiting.get(e.data.id);
      waiting.delete(e.data.id);
      if (e.data.hits) w?.resolve(e.data.hits); else w?.reject(new Error(e.data.error));
    };
    worker.onerror = () => {
      waiting.forEach((w) => w.reject(new Error('เปิดระบบค้นหาไม่ได้')));
      waiting.clear();
      worker = undefined;
    };
  }
  const id = ++seq;
  return new Promise((resolve, reject) => {
    waiting.set(id, { resolve, reject });
    worker!.postMessage({ id, q, filters } satisfies Request);
  });
}
