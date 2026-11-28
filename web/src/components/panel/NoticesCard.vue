<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ApiError } from '@/services/http'
import { DEADLINE_KIND, noticeDrawings } from '@/services/noticeService'
import { noticePreview } from '@/services/panelService'
import type { PanelNotice, PanelNoticeTemplate, PanelNotices } from '@/types/panel'

/**
 * Avisos que saltan cuando cada invitado abre su enlace. El dueño los arma con las plantillas,
 * en el orden en que van a salir; cuántos caben lo decide el gestor.
 */
const props = defineProps<{
  notices: PanelNotices
  /** ¿Siguen abiertas las confirmaciones? Cerradas, el recordatorio ya no sale. */
  open: boolean
  change: (notices: PanelNotice[]) => Promise<void>
}>()

interface Row extends PanelNotice {
  id: number
}

let nextId = 0
const rows = ref<Row[]>([])
const sending = ref(false)
const error = ref('')
const done = ref('')

const saved = computed(() => JSON.stringify(props.notices.items))
const dirty = computed(
  () => JSON.stringify(rows.value.map(({ kind, text }) => ({ kind, text }))) !== saved.value,
)
const full = computed(() => rows.value.length >= props.notices.max)

// El panel se actualiza solo: lo guardado en el servidor manda cuando cambia.
watch(
  saved,
  () => {
    rows.value = props.notices.items.map((item) => ({ ...item, id: nextId++ }))
  },
  { immediate: true },
)

function label(kind: string): string {
  return props.notices.templates.find((t) => t.kind === kind)?.label ?? kind
}

function taken(template: PanelNoticeTemplate): boolean {
  return template.kind === DEADLINE_KIND && rows.value.some((row) => row.kind === DEADLINE_KIND)
}

function touched() {
  error.value = ''
  done.value = ''
}

function add(template: PanelNoticeTemplate) {
  touched()
  rows.value.push({ kind: template.kind, text: template.default, id: nextId++ })
}

function remove(index: number) {
  touched()
  rows.value.splice(index, 1)
}

function move(index: number, step: -1 | 1) {
  touched()
  const [row] = rows.value.splice(index, 1)
  if (row) rows.value.splice(index + step, 0, row)
}

async function save() {
  touched()
  sending.value = true
  try {
    await props.change(rows.value.map(({ kind, text }) => ({ kind, text })))
    done.value = rows.value.length
      ? 'Listo: tus avisos quedaron guardados.'
      : 'Listo: tu invitación ya no muestra avisos.'
  } catch (e) {
    const fields = e instanceof ApiError && !Array.isArray(e.errors) ? e.errors : {}
    error.value =
      Object.values(fields ?? {})[0]?.[0] ?? (e instanceof Error ? e.message : 'No se pudo guardar.')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <section class="p-card notices" aria-labelledby="notices-title">
    <h2 id="notices-title" class="p-card__title">Avisos al abrir la invitación</h2>
    <p class="p-hint">
      Salen cuando cada invitado abre su enlace, en este orden. Cada quien los ve una vez; si
      cambias un texto, vuelve a salirle.
      <strong>{{ rows.length }} de {{ notices.max }}.</strong>
    </p>

    <form novalidate @submit.prevent="save">
      <ol v-if="rows.length" class="notices__list">
        <li v-for="(row, i) in rows" :key="row.id" class="notices__item">
          <div class="notices__head">
            <span v-if="noticeDrawings(row.kind).length" class="notices__art" aria-hidden="true">
              <!-- eslint-disable vue/no-v-html -- dibujos constantes del código, sin datos del evento -->
              <svg
                v-for="(drawing, d) in noticeDrawings(row.kind)"
                :key="d"
                viewBox="0 0 48 48"
                v-html="drawing"
              />
              <!-- eslint-enable vue/no-v-html -->
            </span>
            <label :for="`notice-${row.id}`">{{ i + 1 }}. {{ label(row.kind) }}</label>
          </div>
          <textarea
            :id="`notice-${row.id}`"
            v-model="row.text"
            rows="3"
            maxlength="160"
            placeholder="Escribe tu aviso"
            :disabled="sending"
            @input="touched"
          />
          <template v-if="row.kind === DEADLINE_KIND">
            <p class="p-hint">
              Deja <strong>{cuando}</strong> donde quieras que diga «hoy», «mañana» o «en 3 días».
              {{
                open
                  ? 'Solo lo ve quien todavía tiene lugares sin nombre.'
                  : 'Las confirmaciones ya cerraron: este aviso no sale.'
              }}
            </p>
            <p class="notices__preview">Ejemplo: {{ noticePreview(row.text) }}</p>
          </template>
          <div class="notices__tools">
            <button
              type="button"
              class="p-link"
              :disabled="sending || i === 0"
              @click="move(i, -1)"
            >
              Subir
            </button>
            <button
              type="button"
              class="p-link"
              :disabled="sending || i === rows.length - 1"
              @click="move(i, 1)"
            >
              Bajar
            </button>
            <button type="button" class="p-link notices__remove" :disabled="sending" @click="remove(i)">
              Quitar
            </button>
          </div>
        </li>
      </ol>
      <p v-else class="notices__empty">Todavía no hay avisos.</p>

      <fieldset class="notices__add" :disabled="sending || full">
        <legend>Agregar aviso</legend>
        <button
          v-for="template in notices.templates"
          :key="template.kind"
          type="button"
          class="p-button p-button--small p-button--ghost"
          :data-kind="template.kind"
          :disabled="taken(template)"
          @click="add(template)"
        >
          {{ template.label }}
        </button>
      </fieldset>
      <p v-if="full" class="p-hint">Ya usaste todos tus avisos: quita uno para agregar otro.</p>

      <div class="p-actions">
        <button type="submit" class="p-button p-button--small" :disabled="sending || !dirty">
          {{ sending ? 'Guardando…' : 'Guardar avisos' }}
        </button>
      </div>
      <p v-if="error" class="p-error" role="alert">{{ error }}</p>
      <p v-if="done" class="notices__done" role="status">{{ done }}</p>
    </form>
  </section>
</template>

<style scoped>
.notices > .p-hint {
  margin-bottom: 0.9rem;
}
.notices form {
  display: grid;
  gap: 0.8rem;
}
.notices__list {
  display: grid;
  gap: 0.8rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.notices__item {
  display: grid;
  gap: 0.4rem;
  padding: 0.8rem;
  border: 1px solid var(--p-line);
  border-radius: 12px;
}
.notices__item textarea {
  resize: vertical;
}
.notices__item .p-hint,
.notices__preview {
  margin: 0;
}
.notices__preview {
  font-style: italic;
}
.notices__head {
  display: flex;
  align-items: center;
  gap: 0.6rem;
  font-weight: 600;
}
.notices__art {
  display: flex;
  padding: 0.15rem 0.35rem;
  border-radius: 999px;
  background: #fff;
  color: #111;
}
.notices__art svg {
  width: 1.9rem;
  height: 1.9rem;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.notices__tools {
  display: flex;
  gap: 1.2rem;
}
.notices__tools button:disabled {
  opacity: 0.4;
  cursor: default;
}
.notices__remove {
  margin-left: auto;
}
.notices__empty {
  margin: 0;
}
.notices__add {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin: 0;
  padding: 0;
  border: 0;
}
.notices__add legend {
  margin-bottom: 0.4rem;
  padding: 0;
  font-weight: 600;
}
.notices__add button:disabled {
  opacity: 0.4;
  cursor: default;
}
.notices__done {
  margin: 0;
  color: var(--p-ok);
  font-weight: 600;
}
</style>
