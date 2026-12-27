<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import LavaLamp from './components/LavaLamp.vue';
import TaskFields from './components/TaskFields.vue';
import TaskRow from './components/TaskRow.vue';
import TransferDialog from './components/TransferDialog.vue';
import {
  state, open, ranked, listed, finished, stats, add, edit, setDone, remove, restore, clearDone, merge,
  dueLabel, daysUntil, hours, type Sort, type Task
} from './tasks';
import { decode } from './transfer';

const top = computed(() => ranked.value.slice(0, 3));
const SORTS: [Sort, string][] = [['idt', 'Priorité'], ['due', 'Échéance'], ['importance', 'Importance'], ['duration', 'Durée']];
const transfer = ref(false);

// la cire chauffe un instant quand une tâche est faite
const hot = ref(false);
let hotT = 0;
const warm = () => { hot.value = true; clearTimeout(hotT); hotT = window.setTimeout(() => { hot.value = false; }, 2600); };

// un seul message à la fois, avec « Annuler » quand c'est possible
const toast = ref<{ text: string; undo?: () => void; n: number } | null>(null);
let toastT = 0;
function say(text: string, undo?: () => void) {
  toast.value = { text, undo, n: (toast.value?.n || 0) + 1 };
  clearTimeout(toastT);
  toastT = window.setTimeout(() => { toast.value = null; }, 5000);
}
const undo = () => { toast.value?.undo?.(); toast.value = null; };
const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

function finish(t: Task) { setDone(t.id, true); warm(); say(`« ${t.name} » faite`, () => setDone(t.id, false)); }
function reopen(t: Task) { setDone(t.id, false); }
function drop(t: Task) { const x = remove(t.id); say(`« ${t.name} » supprimée`, () => x && restore(x)); }
function clear() { const xs = clearDone(); say(plural(xs.length, 'tâche effacée', 'tâches effacées'), () => xs.forEach(restore)); }

// tâches arrivées d'un autre appareil (ou de l'ancienne adresse aoidt.)
onMounted(async () => {
  const m = /^#import=([zj][A-Za-z0-9_-]+)$/.exec(location.hash);
  if (!m) return;
  history.replaceState(null, '', location.pathname);
  const p = await decode(m[1]);
  if (!p) { say('Ce lien est abîmé : aucune tâche ajoutée.'); return; }
  const r = merge(p.tasks, p.gone);
  say(r.added ? plural(r.added, 'tâche ajoutée', 'tâches ajoutées') + (r.changed ? `, ${plural(r.changed, 'mise à jour', 'mises à jour')}` : '')
    : r.changed ? plural(r.changed, 'tâche mise à jour', 'tâches mises à jour') : 'Déjà à jour');
});
</script>

<template>
  <LavaLamp :hot="hot" />
  <main class="wrap">
    <header class="top">
      <a class="mark" href="https://getget.space" aria-label="prio., un outil de getget.space">prio.</a>
      <button v-if="state.tasks.length" class="btn small ghost other" type="button" @click="transfer = true">
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="1.5" width="7.5" height="13" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.5" /><path d="M11.5 5.5h2.5v7a1.5 1.5 0 0 1-1.5 1.5h-3" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" /></svg>
        Autre appareil
      </button>
    </header>

    <section v-if="top.length" class="now" aria-labelledby="h-now">
      <h2 id="h-now" class="label">Maintenant</h2>
      <TransitionGroup tag="ol" name="now" class="now-list">
        <li v-for="(t, i) in top" :key="t.id" :class="{ first: i === 0 }">
          <button class="go" type="button" :aria-label="`« ${t.name} » est faite`" @click="finish(t)">
            <svg :width="i === 0 ? 20 : 16" :height="i === 0 ? 20 : 16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3l6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
          <div class="what">
            <p class="nm">{{ t.name }}</p>
            <p class="meta num">
              <span :class="{ late: daysUntil(t.due) < 0, today: daysUntil(t.due) === 0 }">{{ dueLabel(t.due) }}</span>
              <span>{{ hours(t.duration) }} h</span>
            </p>
          </div>
        </li>
      </TransitionGroup>
    </section>

    <section v-if="open.length" class="stats num" aria-label="Heures prévues">
      <p><b>{{ hours(stats.total) }}<small>h</small></b><span>à faire</span></p>
      <p><b>{{ hours(stats.week) }}<small>h</small></b><span>d’ici dimanche</span></p>
      <p><b>{{ hours(stats.perDay) }}<small>h</small></b><span>par jour</span></p>
      <p><b>{{ hours(stats.next) }}<small>h</small></b><span>semaine prochaine</span></p>
    </section>

    <section class="all" aria-labelledby="h-all">
      <h2 id="h-all" class="label" :class="{ 'sr-only': !open.length }">Toutes les tâches</h2>
      <TaskFields class="add" label="Ajouter" @save="add($event)" />
      <div v-if="listed.length > 1" class="sorts" role="group" aria-label="Trier">
        <button v-for="[k, l] in SORTS" :key="k" class="chip" type="button" :aria-pressed="state.sort === k" @click="state.sort = k">{{ l }}</button>
      </div>
      <TransitionGroup tag="ul" name="row" class="rows">
        <TaskRow v-for="t in listed" :key="t.id" :task="t" @done="finish(t)" @save="edit(t.id, $event)" @remove="drop(t)" />
      </TransitionGroup>
      <details v-if="finished.length" class="finished">
        <summary>Faites <span class="faint num">{{ finished.length }}</span></summary>
        <ul class="rows">
          <TaskRow v-for="t in finished" :key="t.id" :task="t" @undo="reopen(t)" @save="edit(t.id, $event)" @remove="drop(t)" />
        </ul>
        <button class="btn small ghost danger" type="button" @click="clear">Effacer les tâches faites</button>
      </details>
    </section>
  </main>

  <TransferDialog :open="transfer" @close="transfer = false" />

  <div class="toast-zone" aria-live="polite" role="status">
    <Transition name="toast">
      <div v-if="toast" :key="toast.n" class="toast">
        <span>{{ toast.text }}</span>
        <button v-if="toast.undo" class="btn small" type="button" @click="undo">Annuler</button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.wrap {
  position: relative;
  z-index: 1;
  text-shadow: 0 1px 16px rgb(13 12 17 / .6);
  max-width: 760px;
  margin: 0 auto;
  padding: max(36px, calc(var(--heure) + 16px)) max(28px, env(safe-area-inset-right))
    calc(96px + env(safe-area-inset-bottom)) max(28px, env(safe-area-inset-left));
  display: grid;
  gap: 44px;
}
.top { display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.mark { width: max-content; font: 800 72px/1 'Funnel Display', 'Funnel Sans', system-ui, sans-serif; letter-spacing: -.035em; text-decoration: none; animation: rise .8s var(--out) both; }
.other { color: var(--soft); animation: fade .8s .3s both; }
.label { font-size: 13px; font-weight: 700; color: var(--faint); margin-bottom: 10px; }

/* Maintenant : les trois tâches à faire d'abord, la première en grand */
.now { animation: rise .8s .08s var(--out) both; }
.now-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 4px; }
.now-list li { display: grid; grid-template-columns: auto minmax(0, 1fr); gap: 16px; align-items: center; padding: 10px 0; }
.go { display: grid; place-items: center; width: 40px; height: 40px; border-radius: 50%; border: 1.5px solid color-mix(in srgb, var(--ink) 36%, transparent); background: color-mix(in srgb, var(--ground) 50%, transparent); color: var(--soft); cursor: pointer; transition: border-color .2s, background-color .2s, color .2s, transform .25s var(--spring); }
.go:hover { border-color: var(--accent); background: var(--accent); color: var(--ground); }
.go:active { transform: scale(.88); }
.first .go { width: 56px; height: 56px; border-width: 2px; }
.nm { font: 800 22px/1.15 'Funnel Display', 'Funnel Sans', sans-serif; letter-spacing: -.015em; overflow-wrap: anywhere; }
.first .nm { font-size: 36px; line-height: 1.05; letter-spacing: -.025em; }
.meta { display: flex; gap: 12px; margin-top: 4px; font-size: 15px; color: var(--faint); }
.first .meta { font-size: 16px; }
.meta .late { color: var(--hot); font-weight: 600; }
.meta .today { color: var(--accent); font-weight: 600; }
.now-enter-active, .now-leave-active { transition: opacity .35s, transform .4s var(--out); }
.now-enter-from { opacity: 0; transform: translateY(8px); }
.now-leave-to { opacity: 0; transform: translateX(24px); }
.now-leave-active { position: absolute; }
.now-move { transition: transform .4s var(--out); }

/* Compteurs d'heures */
.stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin: 0; animation: rise .8s .14s var(--out) both; }
.stats p { display: grid; gap: 2px; padding: 14px 16px; border: 1px solid var(--line); border-radius: 16px; background: color-mix(in srgb, var(--ground) 72%, transparent); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px); }
.stats b { font: 800 30px/1 'Funnel Display', 'Funnel Sans', sans-serif; letter-spacing: -.02em; }
.stats small { font-size: 16px; font-weight: 700; margin-left: 2px; color: var(--soft); }
.stats span { font-size: 13px; color: var(--faint); }

/* Toutes les tâches */
.all { display: grid; gap: 14px; animation: rise .8s .2s var(--out) both; }
.all .label { margin-bottom: 0; }
.sorts { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
.chip { border: 1px solid var(--line); background: none; border-radius: 999px; padding: 6px 13px; font-size: 14px; font-weight: 600; color: var(--soft); cursor: pointer; transition: color .2s, background-color .2s, border-color .2s; }
.chip:hover { color: var(--ink); }
.chip[aria-pressed="true"] { background: var(--ink); border-color: var(--ink); color: var(--ground); }
.rows { list-style: none; margin: 0; padding: 0; position: relative; }
.row-enter-active { transition: opacity .3s, transform .35s var(--out); }
.row-enter-from { opacity: 0; transform: translateY(6px); }
.row-leave-active { transition: opacity .25s, transform .3s var(--out); position: absolute; width: 100%; }
.row-leave-to { opacity: 0; transform: translateX(16px); }
.row-move { transition: transform .35s var(--out); }
.finished { margin-top: 18px; }
.finished summary { cursor: pointer; font-weight: 600; color: var(--soft); padding: 6px 0; width: max-content; list-style-position: outside; }
.finished summary:hover { color: var(--ink); }
.finished .btn { margin-top: 10px; }

/* Message */
.toast-zone { position: fixed; left: 0; right: 0; bottom: calc(20px + env(safe-area-inset-bottom)); display: grid; justify-items: center; pointer-events: none; z-index: 10; padding: 0 16px; }
.toast { pointer-events: auto; display: flex; align-items: center; gap: 14px; max-width: 100%; padding: 8px 8px 8px 18px; border-radius: 999px; background: var(--ink); color: var(--ground); font-weight: 600; box-shadow: 0 16px 40px rgba(0, 0, 0, .45); }
.toast span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.toast .btn { border-color: color-mix(in srgb, var(--ground) 25%, transparent); color: var(--ground); }
.toast .btn:hover { background: color-mix(in srgb, var(--ground) 10%, transparent); }
.toast:not(:has(.btn)) { padding-right: 18px; }
.toast-enter-active { transition: opacity .25s, transform .35s var(--spring); }
.toast-leave-active { transition: opacity .2s, transform .2s; }
.toast-enter-from, .toast-leave-to { opacity: 0; transform: translateY(14px) scale(.96); }

@media (max-width: 759px) {
  .wrap { gap: 36px; padding-left: max(20px, env(safe-area-inset-left)); padding-right: max(20px, env(safe-area-inset-right)); }
  .mark { font-size: 54px; margin-top: 56px; }
  .top { align-items: flex-end; }
  .first .nm { font-size: 28px; }
  .first .go { width: 48px; height: 48px; }
  .stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
</style>
