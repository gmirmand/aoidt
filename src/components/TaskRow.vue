<script setup lang="ts">
// Une ligne de la liste complète : cocher, modifier (en place), supprimer.
import { computed, nextTick, ref } from 'vue';
import Dots from './Dots.vue';
import TaskFields from './TaskFields.vue';
import { daysUntil, dueLabel, hours, type Draft, type Task } from '../tasks';

const props = defineProps<{ task: Task }>();
const emit = defineEmits<{ (e: 'done'): void; (e: 'undo'): void; (e: 'save', d: Draft): void; (e: 'remove'): void }>();

const editing = ref(false);
const fields = ref<InstanceType<typeof TaskFields> | null>(null);
const late = computed(() => !props.task.done && daysUntil(props.task.due) < 0);
const now = computed(() => !props.task.done && daysUntil(props.task.due) === 0);
function start() { editing.value = true; nextTick(() => fields.value?.focus()); }
function save(d: Draft) { emit('save', d); editing.value = false; }
</script>

<template>
  <li class="row" :class="{ done: task.done, editing }">
    <template v-if="!editing">
      <button class="check" type="button" :aria-pressed="task.done" :aria-label="task.done ? `Remettre « ${task.name} » à faire` : `« ${task.name} » est faite`"
        @click="task.done ? emit('undo') : emit('done')">
        <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3l6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
      <button class="body" type="button" :aria-label="`Modifier « ${task.name} »`" @click="start">
        <span class="name">{{ task.name }}</span>
        <span class="meta num">
          <span :class="{ late, now }">{{ dueLabel(task.due) }}</span>
          <span>{{ hours(task.duration) }} h</span>
          <Dots :value="task.importance" />
        </span>
      </button>
      <button class="btn ghost small icon del" type="button" :aria-label="`Supprimer « ${task.name} »`" @click="emit('remove')">
        <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.7 8.5h5.6l.7-8.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
      </button>
    </template>
    <TaskFields v-else ref="fields" editing label="Enregistrer" :start="{ name: task.name, importance: task.importance, duration: task.duration, due: task.due }"
      @save="save" @cancel="editing = false" />
  </li>
</template>

<style scoped>
.row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 10px 0; border-top: 1px solid var(--line); }
.row.editing { grid-template-columns: 1fr; padding: 14px 0; }
.check { display: grid; place-items: center; width: 30px; height: 30px; border: 1.5px solid color-mix(in srgb, var(--ink) 34%, transparent); border-radius: 50%; background: none; color: transparent; cursor: pointer; transition: border-color .2s, background-color .2s, color .2s, transform .2s var(--spring); }
.check:hover { border-color: var(--accent); color: var(--accent); }
.check:active { transform: scale(.9); }
.done .check { background: var(--accent); border-color: var(--accent); color: var(--ground); }
.body { display: grid; gap: 2px; text-align: left; border: 0; background: none; padding: 4px 0; cursor: pointer; min-width: 0; }
.name { font-size: 17px; font-weight: 600; overflow-wrap: anywhere; transition: color .2s; }
.body:hover .name { color: #fff; }
.meta { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; font-size: 14px; color: var(--faint); }
.meta .late { color: var(--hot); font-weight: 600; }
.meta .now { color: var(--accent); font-weight: 600; }
.del { color: var(--faint); opacity: 0; transition: opacity .15s, color .15s, background-color .15s; }
.row:hover .del, .del:focus-visible { opacity: 1; }
.del:hover { color: var(--danger); }
.done .name { color: var(--faint); text-decoration: line-through; text-decoration-color: color-mix(in srgb, var(--ink) 30%, transparent); }
@media (hover: none) { .del { opacity: 1; } }
</style>
