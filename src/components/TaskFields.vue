<script setup lang="ts">
// Les champs d'une tâche : nom, importance, durée, échéance. Sert à l'ajout et à la modification.
import { computed, nextTick, ref } from 'vue';
import Dots from './Dots.vue';
import { today, type Draft } from '../tasks';

const props = defineProps<{ start?: Draft; label: string; editing?: boolean }>();
const emit = defineEmits<{ (e: 'save', d: Draft): void; (e: 'cancel'): void }>();

const fresh = (): Draft => ({ name: '', importance: 3, duration: 1, due: today.value });
const d = ref<Draft>({ ...(props.start || fresh()) });
const nameEl = ref<HTMLInputElement | null>(null);
const uid = Math.random().toString(36).slice(2, 7);

const ok = computed(() => d.value.name.trim() !== '' && Number(d.value.duration) > 0 && Number(d.value.duration) <= 999 && /^\d{4}-\d{2}-\d{2}$/.test(d.value.due));
function send() {
  if (!ok.value) return;
  emit('save', { ...d.value, duration: Math.round(Number(d.value.duration) * 4) / 4 });
  if (!props.editing) {
    // on garde l'importance, la durée et l'échéance : on saisit souvent plusieurs tâches proches d'affilée
    d.value.name = '';
    nextTick(() => nameEl.value?.focus());
  }
}
const keys = (e: KeyboardEvent) => { if (e.key === 'Escape' && props.editing) emit('cancel'); };
defineExpose({ focus: () => nameEl.value?.focus() });
</script>

<template>
  <form class="fields" :class="{ editing }" novalidate @submit.prevent="send" @keydown="keys">
    <label class="sr-only" :for="`n-${uid}`">Tâche</label>
    <input :id="`n-${uid}`" ref="nameEl" v-model="d.name" class="input name" type="text" maxlength="200" autocomplete="off"
      :placeholder="editing ? '' : 'Nouvelle tâche'" enterkeyhint="done">
    <div class="opts">
      <div class="ctl">
        <span class="cap" aria-hidden="true">Importance</span>
        <Dots edit :value="d.importance" @update="d.importance = $event" />
      </div>
      <label class="ctl dur">
        <span class="cap">Durée</span>
        <span class="wrap-in">
          <input v-model.number="d.duration" class="input num" type="number" inputmode="decimal" min="0.25" max="999" step="0.25">
          <span class="unit" aria-hidden="true">h</span>
        </span>
      </label>
      <label class="ctl due">
        <span class="cap">Échéance</span>
        <input v-model="d.due" class="input num" type="date" required>
      </label>
      <button class="btn primary" type="submit" :disabled="!ok">{{ label }}</button>
      <button v-if="editing" class="btn ghost" type="button" @click="emit('cancel')">Annuler</button>
    </div>
  </form>
</template>

<style scoped>
.fields { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 10px; align-items: center; }
.name { font-size: 17px; }
.opts { display: flex; align-items: flex-end; gap: 10px; flex-wrap: wrap; }
.ctl { display: grid; gap: 2px; }
.cap { font-size: 12px; font-weight: 600; color: var(--faint); padding-left: 2px; }
.wrap-in { position: relative; display: block; }
.dur .input { width: 84px; padding-right: 26px; text-align: right; -moz-appearance: textfield; }
.dur .input::-webkit-inner-spin-button, .dur .input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
.unit { position: absolute; right: 12px; top: 50%; transform: translateY(-50%); color: var(--faint); pointer-events: none; }
.fields:not(.editing) { align-items: end; }
.due .input { width: auto; min-width: 140px; }
.due .input::-webkit-calendar-picker-indicator { filter: invert(.85); cursor: pointer; }
.editing { grid-template-columns: 1fr; }
@media (max-width: 759px) {
  .fields { grid-template-columns: 1fr; }
  .opts { gap: 8px; }
  .due { flex: 1; }
  .due .input { width: 100%; min-width: 0; }
  .opts .btn.primary { flex-basis: 100%; }
  .editing .opts .btn { flex: 1; }
}
</style>
