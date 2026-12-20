<script setup lang="ts">
// Importance de 1 à 5, en points. Modifiable (boutons radio) ou simple affichage.
const props = defineProps<{ value: number; edit?: boolean; id?: string }>();
const emit = defineEmits<{ (e: 'update', v: number): void }>();
const pick = (v: number) => emit('update', v);
const keys = (e: KeyboardEvent) => {
  const step = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
  if (!step) return;
  e.preventDefault();
  const v = Math.min(5, Math.max(1, props.value + step));
  pick(v);
  ((e.currentTarget as HTMLElement).querySelectorAll('button')[v - 1] as HTMLElement | undefined)?.focus();
};
</script>

<template>
  <span v-if="!edit" class="dots" :aria-label="`Importance ${value} sur 5`" role="img">
    <i v-for="n in 5" :key="n" :class="{ on: n <= value }"></i>
  </span>
  <span v-else :id="id" class="dots edit" role="radiogroup" aria-label="Importance" @keydown="keys">
    <button v-for="n in 5" :key="n" type="button" role="radio" :aria-checked="n === value" :aria-label="`${n} sur 5`"
      :tabindex="n === value ? 0 : -1" @click="pick(n)"><i :class="{ on: n <= value }"></i></button>
  </span>
</template>

<style scoped>
.dots { display: inline-flex; align-items: center; gap: 4px; }
i { display: block; width: 7px; height: 7px; border-radius: 50%; background: var(--line); transition: background-color .2s, transform .25s var(--spring); }
i.on { background: var(--ink); }
.edit { gap: 0; }
.edit button { display: grid; place-items: center; width: 22px; height: 40px; padding: 0; border: 0; background: none; cursor: pointer; border-radius: 6px; }
.edit i { width: 10px; height: 10px; }
.edit i.on { background: var(--accent); }
.edit button:hover i { transform: scale(1.25); }
</style>
