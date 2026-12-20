// Passer ses tâches sur un autre appareil sans serveur : elles voyagent dans le lien lui-même,
// après le « # ». Cette partie d'une adresse n'est jamais envoyée au serveur par le navigateur.
// Format : #import=z… (JSON compressé) ou #import=j… (JSON brut, ce que produit l'ancienne adresse aoidt.)
import type { Task } from './tasks';

type Row = [string, string, number, number, string, 0 | 1, string];
interface Packet { v: 1; t: Row[]; g: [string, string][] }

const b64url = (bytes: Uint8Array) => {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};
const fromB64url = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function pipe(bytes: Uint8Array, stream: CompressionStream | DecompressionStream) {
  const out = new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream));
  return new Uint8Array(await out.arrayBuffer());
}

export async function encode(tasks: Task[], gone: Record<string, number>) {
  const p: Packet = {
    v: 1,
    t: tasks.map((t) => [t.id, t.name, t.importance, t.duration, t.due, t.done ? 1 : 0, t.updated.toString(36)]),
    g: Object.entries(gone).map(([id, at]) => [id, at.toString(36)])
  };
  const json = new TextEncoder().encode(JSON.stringify(p));
  if (typeof CompressionStream === 'function') {
    try { return 'z' + b64url(await pipe(json, new CompressionStream('deflate-raw'))); } catch { /* repli sans compression */ }
  }
  return 'j' + b64url(json);
}

const valid = (r: unknown): r is Row =>
  Array.isArray(r) && typeof r[0] === 'string' && typeof r[1] === 'string' && r[1].trim() !== '' &&
  Number.isFinite(r[2]) && Number.isFinite(r[3]) && /^\d{4}-\d{2}-\d{2}$/.test(String(r[4]));

export async function decode(code: string): Promise<{ tasks: Task[]; gone: Record<string, number> } | null> {
  try {
    const raw = fromB64url(code.slice(1));
    const bytes = code[0] === 'z' ? await pipe(raw, new DecompressionStream('deflate-raw')) : raw;
    const p = JSON.parse(new TextDecoder().decode(bytes)) as Packet;
    if (p.v !== 1 || !Array.isArray(p.t)) return null;
    const tasks = p.t.filter(valid).map((r): Task => ({
      id: r[0].slice(0, 40),
      name: r[1].slice(0, 200),
      importance: Math.min(5, Math.max(1, Math.round(r[2]))),
      duration: Math.min(999, Math.max(0, r[3])),
      due: r[4],
      done: r[5] === 1,
      updated: parseInt(r[6], 36) || 0
    }));
    const gone: Record<string, number> = {};
    for (const g of Array.isArray(p.g) ? p.g : []) if (Array.isArray(g) && typeof g[0] === 'string') gone[g[0]] = parseInt(g[1], 36) || 0;
    return { tasks, gone };
  } catch {
    return null;
  }
}
