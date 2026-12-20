// Les tâches de prio., dans ce navigateur seulement (rien n'est envoyé nulle part).
// Chaque tâche a une importance (1 à 5), une durée en heures et une échéance (jour) ;
// l'indice IDT dit par laquelle commencer : importance × durée ÷ temps restant.
import { computed, reactive, ref, watch } from 'vue';

export interface Task {
  id: string;
  name: string;
  importance: number; // 1 à 5
  duration: number; // heures
  due: string; // AAAA-MM-JJ
  done: boolean;
  updated: number; // horodatage de la dernière modification, pour fusionner deux appareils
}
export type Draft = Pick<Task, 'name' | 'importance' | 'duration' | 'due'>;
export type Sort = 'idt' | 'due' | 'importance' | 'duration';

interface Saved {
  v: 1;
  tasks: Task[];
  gone: Record<string, number>; // tâches supprimées (id → date), pour qu'un transfert ne les ramène pas
  sort: Sort;
}

const KEY = 'prio';
const FORGET = 120 * 864e5; // une suppression est retenue 4 mois

const blank = (): Saved => ({ v: 1, tasks: [], gone: {}, sort: 'idt' });

function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const s = { ...blank(), ...JSON.parse(raw) } as Saved;
    const now = Date.now();
    for (const id of Object.keys(s.gone)) if (now - s.gone[id] > FORGET) delete s.gone[id];
    return s;
  } catch {
    return blank();
  }
}

export const state = reactive<Saved>(load());
watch(state, () => {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* stockage plein ou interdit : tant pis */ }
}, { deep: true });

// --- Dates (jours locaux) ---------------------------------------------------------------------
const pad = (n: number) => String(n).padStart(2, '0');
export const ymd = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const dayOf = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s: string, n: number) => { const d = dayOf(s); d.setDate(d.getDate() + n); return ymd(d); };

// « aujourd'hui » se met à jour tout seul (page laissée ouverte la nuit, retour sur l'onglet)
export const today = ref(ymd(new Date()));
const tick = () => { const t = ymd(new Date()); if (t !== today.value) today.value = t; };
setInterval(tick, 60_000);
document.addEventListener('visibilitychange', tick);

export const daysUntil = (due: string) => Math.round((dayOf(due).getTime() - dayOf(today.value).getTime()) / 864e5);

// Indice IDT, comme dans aoidt : en retard, il grimpe chaque jour ; plus l'échéance est loin, plus il baisse.
export function idt(t: Task) {
  const d = daysUntil(t.due);
  const ratio = d === 0 ? 1 : d < 0 ? 1 / (1 - d) : d + 1;
  return (t.importance * t.duration) / ratio;
}

const WEEKDAYS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const shortDate = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
export function dueLabel(due: string) {
  const d = daysUntil(due);
  if (d === 0) return 'aujourd’hui';
  if (d === 1) return 'demain';
  if (d === -1) return 'hier';
  if (d < 0) return `il y a ${-d} j`;
  if (d < 7) return WEEKDAYS[dayOf(due).getDay()];
  return shortDate.format(dayOf(due));
}

const hoursFmt = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });
export const hours = (n: number) => hoursFmt.format(n);

// --- Vues ---------------------------------------------------------------------------------------
export const open = computed(() => state.tasks.filter((t) => !t.done));
export const finished = computed(() => state.tasks.filter((t) => t.done).sort((a, b) => b.updated - a.updated));

const byIdt = (a: Task, b: Task) => idt(b) - idt(a) || a.due.localeCompare(b.due);
const SORTS: Record<Sort, (a: Task, b: Task) => number> = {
  idt: byIdt,
  due: (a, b) => a.due.localeCompare(b.due) || byIdt(a, b),
  importance: (a, b) => b.importance - a.importance || byIdt(a, b),
  duration: (a, b) => b.duration - a.duration || byIdt(a, b)
};
export const ranked = computed(() => [...open.value].sort(byIdt).filter((t) => idt(t) > 0));
export const listed = computed(() => [...open.value].sort(SORTS[state.sort]));

// Compteurs d'heures, comme dans aoidt : semaine du lundi au dimanche
export const stats = computed(() => {
  const now = today.value;
  const dow = (dayOf(now).getDay() + 6) % 7; // 0 = lundi
  const sunday = addDays(now, 6 - dow);
  const nextSunday = addDays(sunday, 7);
  const sum = (ts: Task[]) => ts.reduce((s, t) => s + t.duration, 0);
  const week = sum(open.value.filter((t) => t.due <= sunday));
  return {
    total: sum(open.value),
    week,
    perDay: week / (7 - dow),
    next: sum(open.value.filter((t) => t.due > sunday && t.due <= nextSunday))
  };
});

// --- Actions ------------------------------------------------------------------------------------
const newId = () => Date.now().toString(36).slice(-5) + Math.random().toString(36).slice(2, 6);
const touch = (t: Task) => { t.updated = Date.now(); };

export function add(d: Draft) {
  const t: Task = { id: newId(), name: d.name.trim(), importance: d.importance, duration: d.duration, due: d.due, done: false, updated: Date.now() };
  state.tasks.push(t);
  return t;
}
export function edit(id: string, d: Draft) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  Object.assign(t, { ...d, name: d.name.trim() });
  touch(t);
}
export function setDone(id: string, done: boolean) {
  const t = state.tasks.find((x) => x.id === id);
  if (!t) return;
  t.done = done;
  touch(t);
}
export function remove(id: string) {
  const t = state.tasks.find((x) => x.id === id);
  state.tasks = state.tasks.filter((x) => x.id !== id);
  state.gone[id] = Date.now();
  return t;
}
export function restore(t: Task) {
  delete state.gone[t.id];
  touch(t);
  state.tasks.push(t);
}
export function clearDone() {
  const done = finished.value;
  done.forEach((t) => remove(t.id));
  return done;
}

// Fusion avec les tâches d'un autre appareil : la version la plus récente de chaque tâche gagne,
// une tâche supprimée ici après sa dernière modification là-bas reste supprimée.
export function merge(incoming: Task[], gone: Record<string, number> = {}) {
  let added = 0, changed = 0;
  for (const [id, at] of Object.entries(gone)) {
    const t = state.tasks.find((x) => x.id === id);
    if (t && t.updated <= at) { state.tasks = state.tasks.filter((x) => x.id !== id); changed++; }
    state.gone[id] = Math.max(state.gone[id] || 0, at);
  }
  for (const t of incoming) {
    if ((state.gone[t.id] || 0) >= t.updated) continue;
    const mine = state.tasks.find((x) => x.id === t.id);
    if (!mine) { state.tasks.push(t); added++; }
    else if (t.updated > mine.updated) { Object.assign(mine, t); changed++; }
  }
  return { added, changed };
}
