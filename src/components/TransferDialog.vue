<script setup lang="ts">
// « Autre appareil » : un lien (et son QR code) qui contient les tâches. Rien ne passe par un serveur.
import { computed, ref, watch } from 'vue';
import qrcode from 'qrcode-generator';
import { state } from '../tasks';
import { encode } from '../transfer';

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ (e: 'close'): void }>();
const dlg = ref<HTMLDialogElement | null>(null);
const link = ref('');
const copied = ref(false);

watch(() => props.open, async (o) => {
  if (!o) { dlg.value?.open && dlg.value.close(); return; }
  copied.value = false;
  link.value = location.origin + '/#import=' + await encode(state.tasks, state.gone);
  if (!dlg.value?.open) dlg.value?.showModal();
});

// QR code dessiné en un seul tracé SVG ; au-delà de ~2 300 caractères il devient illisible à l'écran
const qr = computed(() => {
  if (!link.value || link.value.length > 2300) return null;
  const q = qrcode(0, 'L');
  q.addData(link.value, 'Byte');
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
  return { n, d };
});

async function copy() {
  try {
    await navigator.clipboard.writeText(link.value);
    copied.value = true;
    setTimeout(() => { copied.value = false; }, 2200);
  } catch { /* le lien reste affiché et sélectionnable */ }
}
const share = 'share' in navigator;
async function send() {
  try { await navigator.share({ title: 'prio.', url: link.value }); } catch { /* annulé */ }
}
</script>

<template>
  <dialog ref="dlg" class="dlg" aria-labelledby="tr-title" @close="emit('close')" @click.self="emit('close')">
    <div class="box">
      <h2 id="tr-title">Autre appareil</h2>
      <p class="muted">Ouvre ce lien sur l’autre appareil : {{ state.tasks.length > 1 ? `tes ${state.tasks.length} tâches s’y ajoutent` : 'ta tâche s’y ajoute' }}. Il ne passe par aucun serveur.</p>
      <div v-if="qr" class="qr">
        <svg :viewBox="`-2 -2 ${qr.n + 4} ${qr.n + 4}`" shape-rendering="crispEdges" role="img" aria-label="QR code du lien"><rect x="-2" y="-2" :width="qr.n + 4" :height="qr.n + 4" fill="#fff" /><path :d="qr.d" fill="#0d0c11" /></svg>
      </div>
      <p v-else-if="link" class="faint">Trop de tâches pour un QR code : envoie-toi le lien.</p>
      <input class="input link" :value="link" readonly aria-label="Lien" @focus="($event.target as HTMLInputElement).select()">
      <div class="acts">
        <button class="btn primary" type="button" @click="copy">{{ copied ? 'Copié' : 'Copier le lien' }}</button>
        <button v-if="share" class="btn" type="button" @click="send">Partager</button>
        <button class="btn ghost" type="button" @click="emit('close')">Fermer</button>
      </div>
    </div>
  </dialog>
</template>

<style scoped>
.dlg { padding: 0; border: 1px solid var(--line); border-radius: 22px; background: var(--plate); color: var(--ink); width: min(440px, calc(100vw - 32px)); max-height: calc(100dvh - 32px); box-shadow: 0 30px 80px rgba(0, 0, 0, .6); }
.dlg[open] { animation: pop .3s var(--out); }
.dlg::backdrop { background: rgba(8, 7, 11, .6); backdrop-filter: blur(6px); animation: fade .3s ease; }
.box { display: grid; gap: 16px; padding: 24px; }
h2 { font: 800 28px/1.1 'Funnel Display', 'Funnel Sans', sans-serif; letter-spacing: -.02em; }
.muted { font-size: 15px; }
.qr { justify-self: center; width: min(280px, 100%); aspect-ratio: 1; border-radius: 14px; overflow: hidden; }
.qr svg { display: block; width: 100%; height: 100%; }
.link { font-size: 13px; color: var(--faint); }
.acts { display: flex; gap: 8px; flex-wrap: wrap; }
@keyframes pop { from { opacity: 0; transform: translateY(10px) scale(.98); } }
</style>
