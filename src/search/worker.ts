/// <reference lib="webworker" />
import sqlite3InitModule from '@sqlite.org/sqlite-wasm';
import { search, type Filters, type Hit } from './query.ts';

export type Request = { id: number; q: string; filters: Filters };
export type Response = { id: number; hits?: Hit[]; error?: string };

async function open() {
  const [sqlite3, res] = await Promise.all([sqlite3InitModule(), fetch(`${import.meta.env.BASE_URL}app.db`)]);
  if (!res.ok) throw new Error(`โหลด app.db ไม่ได้ (${res.status})`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  const db = new sqlite3.oo1.DB(':memory:');
  const p = sqlite3.wasm.allocFromTypedArray(bytes);
  db.checkRc(sqlite3.capi.sqlite3_deserialize(db.pointer!, 'main', p, bytes.byteLength, bytes.byteLength,
    sqlite3.capi.SQLITE_DESERIALIZE_FREEONCLOSE | sqlite3.capi.SQLITE_DESERIALIZE_READONLY));
  return db;
}
const db = open();
db.catch(() => {});

self.onmessage = async (e: MessageEvent<Request>) => {
  const { id, q, filters } = e.data;
  try {
    const d = await db;
    const hits = search((sql, bind) => d.exec({ sql, bind, rowMode: 'object', returnValue: 'resultRows' }) as unknown as Hit[], q, filters);
    self.postMessage({ id, hits } satisfies Response);
  } catch (err) {
    self.postMessage({ id, error: (err as Error).message } satisfies Response);
  }
};
