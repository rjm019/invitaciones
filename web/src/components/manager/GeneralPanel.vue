<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useClipboard } from '@/composables/useClipboard'
import { useEditor } from '@/composables/useEditorContext'
import { useManagerPeople } from '@/composables/useManagerPeople'
import { useManagerSession } from '@/composables/useManagerSession'
import { useToasts } from '@/composables/useToasts'
import { reminderCost } from '@/services/reminderService'
import { initials } from '@/services/managerAccountService'
import { PANEL_PASSWORD_MAX, panelPasswordProblem } from '@/services/passwordService'
import type { ManagerSettings, SettingsChange } from '@/types/design'
import FieldInput from './FieldInput.vue'
import KeyInput from './KeyInput.vue'
import ManagerIcon from './ManagerIcon.vue'
import SharePreview from './SharePreview.vue'

/**
 * "Datos generales": lo del evento (nombres, fecha, salón, confirmaciones, música, el
 * mensaje de WhatsApp y la tarjeta), el acceso del cliente a su panel (crear, cambiar o
 * quitar su clave), si la invitación se ve y quién la edita en el gestor. Eso último, la
 * clave, "visible" y, para quien administra, lo que el cliente movió en su panel (su fecha
 * límite y sus cambios) se guardan al instante (no esperan a "Publicar").
 */
const props = defineProps<{ settings: ManagerSettings | null }>()
const emit = defineEmits<{ settings: [changes: SettingsChange] }>()
const { isAdmin } = useManagerSession()
const { slug, catalog, design, issues, setBlock } = useEditor()
const { toast } = useToasts()
const { copy } = useClipboard()

const groups = computed(() =>
  catalog.value.event_groups.map((g) => ({
    ...g,
    fields: g.fields.filter((f) => !f.hidden && f.key !== 'tema'),
  })),
)
const error = (key: string) =>
  issues.value
    .find((i) => i.block === 'evento' && i.field === key && i.level === 'error')
    ?.message.split(': ')
    .slice(1)
    .join(': ') ?? null

const showPassword = ref(false)
/** Editar la clave: se escribe otra (o se genera) y se guarda con el botón. */
const editingPassword = ref(false)
const draftPassword = ref('')
const passwordError = ref('')
const keyInput = ref<InstanceType<typeof KeyInput> | null>(null)
/** Como EventSettings::MAX_DEADLINE_CHANGES: las veces que el cliente mueve su fecha límite. */
const DEADLINE_CHANGES_MAX = 3
const CHANGE_OPTIONS = Array.from({ length: DEADLINE_CHANGES_MAX + 1 }, (_, n) => n)
/** Quitar la clave apaga el panel del cliente: se pregunta antes. */
const confirmRemove = ref(false)
const publicUrl = computed(() => `${location.origin}/e/${slug}`)
const panelUrl = computed(() => `${location.origin}/panel/${slug}`)

const VARIABLES = [
  { token: '{familia}', label: 'Nombre de la invitación' },
  { token: '{, familia}', label: '", Familia Pérez" si tiene nombre' },
  { token: '{pases}', label: '"4 pases"' },
  { token: '{enlace}', label: 'El enlace' },
]
function insert(token: string): void {
  const current = design.value.event.mensaje_whatsapp ?? ''
  setBlock(
    'event',
    'mensaje_whatsapp',
    `${current}${current && !current.endsWith(' ') ? ' ' : ''}${token}`,
  )
}
const sampleMessage = computed(() =>
  (design.value.event.mensaje_whatsapp ?? '')
    .replace(/\{,\s*familia\}/g, ', Familia Pérez')
    .replace(/\{familia\}/g, 'Familia Pérez')
    .replace(/\{pases\}/g, '4 pases')
    .replace(/\{enlace\}/g, `${location.origin}/i/…`),
)

function editPassword(): void {
  draftPassword.value = props.settings?.panel_password ?? ''
  passwordError.value = ''
  confirmRemove.value = false
  editingPassword.value = true
  showPassword.value = false
}
function removePassword(): void {
  confirmRemove.value = false
  showPassword.value = false
  emit('settings', { panel_password: null })
}
function savePassword(): void {
  const problem = panelPasswordProblem(draftPassword.value)
  passwordError.value = problem ?? ''
  if (problem !== null) return
  // Sin cambios: no hay nada que guardar (ni que anotar en el historial).
  if (draftPassword.value === (props.settings?.panel_password ?? '')) {
    cancelPassword()
    return
  }
  emit('settings', { panel_password: draftPassword.value })
}
function cancelPassword(): void {
  editingPassword.value = false
  draftPassword.value = ''
  passwordError.value = ''
  showPassword.value = false
}
// Cuando el servidor confirma la clave nueva, se deja de editar. Si falla, sigue abierto
// con lo escrito para poder corregir.
watch(
  () => props.settings?.panel_password,
  (value) => {
    if (editingPassword.value && value === draftPassword.value) cancelPassword()
  },
)
async function copyText(text: string, what: string): Promise<void> {
  if (await copy(text)) toast(`${what} copiado`)
}

// Quién la edita: quien administra elige entre las personas que solo editan.
const { people, load: loadPeople } = useManagerPeople()
const peopleError = ref('')
const assigned = computed(() => new Set((props.settings?.people ?? []).map((p) => p.username)))
const editors = computed(() =>
  people.value.filter((p) => p.role === 'editor' && (p.active || assigned.value.has(p.username))),
)
const assignedNames = computed(() =>
  (props.settings?.people ?? [])
    .filter((p) => p.role !== 'admin')
    .map((p) => p.name)
    .join(', '),
)
onMounted(async () => {
  if (!isAdmin.value) return
  try {
    await loadPeople()
  } catch (e) {
    peopleError.value = e instanceof Error ? e.message : 'No se pudo cargar la lista de personas.'
  }
})
// Recordatorios por WhatsApp (solo quien administra): el tope se guarda al salir del campo.
const capDraft = ref('')
watch(
  () => props.settings?.whatsapp_cap,
  (cap) => {
    capDraft.value = cap === undefined ? '' : String(cap)
  },
  { immediate: true },
)
function saveCap(): void {
  const n = Number(capDraft.value)
  if (!Number.isInteger(n) || n < 1 || n > 5000) {
    capDraft.value = String(props.settings?.whatsapp_cap ?? '')
    return
  }
  if (n !== props.settings?.whatsapp_cap) emit('settings', { whatsapp_cap: n })
}

function assign(username: string, on: boolean): void {
  const next = new Set(assigned.value)
  if (on) next.add(username)
  else next.delete(username)
  emit('settings', { people: [...next] })
}
</script>

<template>
  <div class="general">
    <header class="general__head">
      <span class="general__icon"><ManagerIcon name="sliders" /></span>
      <div>
        <h2>Datos generales</h2>
        <p>Del evento, para todas las secciones.</p>
      </div>
    </header>

    <div class="general__scroll">
      <section class="g-group">
        <h3 class="g-group__title">Publicación</h3>
        <template v-if="settings?.template">
          <p class="g-note">
            <ManagerIcon name="layer-group" /> Es una plantilla: nunca se publica ni tiene panel del
            cliente.
          </p>
        </template>
        <template v-else-if="settings">
          <label class="g-switch">
            <input
              type="checkbox"
              :checked="settings.published"
              @change="emit('settings', { published: ($event.target as HTMLInputElement).checked })"
            />
            <span class="g-switch__track" />
            <span>
              <strong>{{ settings.published ? 'Visible para los invitados' : 'Oculta' }}</strong>
              <small class="general__sub">Cambia al instante.</small>
            </span>
          </label>
          <div class="general__link">
            <code>{{ publicUrl }}</code>
            <button
              type="button"
              class="g-icon-btn"
              aria-label="Copiar el enlace"
              title="Copiar"
              @click="copyText(publicUrl, 'Enlace')"
            >
              <ManagerIcon name="copy" />
            </button>
            <a
              class="g-icon-btn"
              :href="publicUrl"
              target="_blank"
              rel="noopener"
              aria-label="Abrir la invitación"
              title="Abrir"
              ><ManagerIcon name="arrow-up-right-from-square"
            /></a>
          </div>

          <h3 class="g-group__title general__subtitle">Acceso del cliente</h3>
          <p class="g-help">
            Con esta clave el cliente entra a su panel: genera los enlaces de sus invitados y ve
            quién confirmó.
          </p>
          <template v-if="!editingPassword">
            <div class="general__password">
              <input
                class="g-input"
                :type="showPassword ? 'text' : 'password'"
                :value="settings.panel_password ?? ''"
                :placeholder="settings.panel_password ? '' : 'Sin clave: el panel está apagado'"
                readonly
                aria-label="Clave del panel del cliente"
              />
              <button
                v-if="settings.panel_password"
                type="button"
                class="g-icon-btn"
                :aria-label="showPassword ? 'Ocultar la clave' : 'Ver la clave'"
                @click="showPassword = !showPassword"
              >
                <ManagerIcon :name="showPassword ? 'eye-slash' : 'eye'" />
              </button>
              <button
                v-if="settings.panel_password"
                type="button"
                class="g-icon-btn"
                aria-label="Copiar la clave"
                @click="copyText(settings.panel_password, 'Clave')"
              >
                <ManagerIcon name="copy" />
              </button>
            </div>
            <p v-if="!settings.panel_password" class="g-note general__note">
              <ManagerIcon name="circle-info" />
              <span
                >Sin clave nadie puede entrar al panel: créala para que el cliente vea sus invitados
                y confirmaciones.</span
              >
            </p>
            <template v-if="confirmRemove">
              <p class="g-note g-note--warn general__note">
                <ManagerIcon name="triangle-exclamation" />
                <span
                  >Sin clave nadie entra al panel; si el cliente lo tiene abierto, se le cierra. Los
                  enlaces de sus invitados siguen sirviendo.</span
                >
              </p>
              <div class="g-row general__actions">
                <button
                  type="button"
                  class="g-btn g-btn--small g-btn--danger"
                  @click="removePassword"
                >
                  <ManagerIcon name="xmark" /> Sí, quitar la clave
                </button>
                <button
                  type="button"
                  class="g-btn g-btn--small g-btn--ghost"
                  @click="confirmRemove = false"
                >
                  Cancelar
                </button>
              </div>
            </template>
            <div v-else class="g-row general__actions">
              <button type="button" class="g-btn g-btn--small" @click="editPassword">
                <ManagerIcon name="key" />
                {{ settings.panel_password ? 'Cambiar clave' : 'Crear clave' }}
              </button>
              <button
                v-if="settings.panel_password"
                type="button"
                class="g-btn g-btn--small g-btn--ghost"
                @click="confirmRemove = true"
              >
                <ManagerIcon name="xmark" /> Quitar clave
              </button>
              <a
                v-if="settings.panel_password"
                class="g-btn g-btn--small g-btn--ghost"
                :href="panelUrl"
                target="_blank"
                rel="noopener"
                ><ManagerIcon name="user" /> Abrir su panel</a
              >
            </div>
          </template>
          <template v-else>
            <KeyInput
              ref="keyInput"
              id="panel-password"
              v-model="draftPassword"
              class="general__key"
              label="Nueva clave del panel del cliente"
              :maxlength="PANEL_PASSWORD_MAX"
              :invalid="!!passwordError"
              :describedby="passwordError ? 'panel-password-error' : undefined"
              @update:model-value="passwordError = ''"
              @enter="savePassword"
            />
            <p
              v-if="passwordError"
              id="panel-password-error"
              class="g-error general__error"
              role="alert"
            >
              {{ passwordError }}
            </p>
            <p v-if="settings.panel_password" class="g-note g-note--warn general__note">
              <ManagerIcon name="triangle-exclamation" />
              <span
                >Si el cliente tiene su panel abierto, tendrá que entrar con la clave nueva.</span
              >
            </p>
            <div class="g-row general__actions">
              <button
                type="button"
                class="g-btn g-btn--small g-btn--primary"
                :disabled="!draftPassword"
                @click="savePassword"
              >
                <ManagerIcon name="check" /> Guardar clave
              </button>
              <button type="button" class="g-btn g-btn--small" @click="keyInput?.generate()">
                <ManagerIcon name="wand-magic-sparkles" /> Generar aleatoria
              </button>
              <button type="button" class="g-btn g-btn--small g-btn--ghost" @click="cancelPassword">
                Cancelar
              </button>
            </div>
          </template>
        </template>
      </section>

      <section v-if="settings && !settings.template && isAdmin" class="g-group">
        <h3 class="g-group__title">Avisos al abrir la invitación</h3>
        <p class="g-help">
          Cada invitado los ve al abrir su enlace personal. El cliente los arma en su panel con las
          plantillas (confirmación, dresscode, ubicación o personalizable); aquí se decide cuántos
          caben. Cambia al instante.
        </p>
        <label class="g-label" for="notices-max">Avisos permitidos</label>
        <select
          id="notices-max"
          class="g-select"
          :value="settings.notices_max ?? 0"
          @change="
            emit('settings', { notices_max: Number(($event.target as HTMLSelectElement).value) })
          "
        >
          <option v-for="n in 6" :key="n" :value="n - 1">
            {{ n === 1 ? 'Ninguno' : n - 1 }}
          </option>
        </select>
      </section>

      <section v-if="settings && !settings.template && isAdmin" class="g-group">
        <h3 class="g-group__title">Recordatorios por WhatsApp</h3>
        <p class="g-help">
          Se les escribe a los invitados que no han respondido. El cliente los enciende en su panel;
          aquí se autoriza y se pone el tope de mensajes.
        </p>
        <label class="g-switch">
          <input
            type="checkbox"
            :checked="!!settings.whatsapp_reminders"
            @change="
              emit('settings', { whatsapp_reminders: ($event.target as HTMLInputElement).checked })
            "
          />
          <span class="g-switch__track" />
          <span>
            <strong>Activar recordatorios en esta invitación</strong>
            <small class="general__sub">Cambia al instante.</small>
          </span>
        </label>
        <label class="general__changes" for="whatsapp-cap">
          <span>Tope de mensajes</span>
          <input
            id="whatsapp-cap"
            v-model="capDraft"
            class="g-input"
            type="number"
            min="1"
            max="5000"
            inputmode="numeric"
            @change="saveCap"
            @keydown.enter.prevent="saveCap"
          />
        </label>
        <p class="g-help">
          Enviados: {{ settings.whatsapp_used ?? 0 }} (≈ ${{
            reminderCost(settings.whatsapp_used ?? 0)
          }}
          MXN)
        </p>
      </section>

      <section v-if="settings && !settings.template" class="g-group">
        <h3 class="g-group__title">Quién la edita</h3>
        <template v-if="isAdmin">
          <p class="g-help">
            Quien administra ve todas. Marca quién más la ve y la edita en el gestor.
          </p>
          <p v-if="peopleError" class="g-error" role="alert">{{ peopleError }}</p>
          <ul v-if="editors.length" class="general__people">
            <li v-for="p in editors" :key="p.username">
              <label class="general__person">
                <input
                  type="checkbox"
                  :checked="assigned.has(p.username)"
                  @change="assign(p.username, ($event.target as HTMLInputElement).checked)"
                />
                <span class="general__avatar" aria-hidden="true">{{ initials(p.name) }}</span>
                <span class="general__who">
                  {{ p.name }}
                  <small>{{ p.username }}{{ p.active ? '' : ' · sin acceso' }}</small>
                </span>
              </label>
            </li>
          </ul>
          <p v-else-if="!peopleError" class="g-note">
            <ManagerIcon name="users" />
            <span
              >Todavía no hay personas que solo editan. Agrégalas en tu menú → Personas del
              gestor.</span
            >
          </p>
        </template>
        <p v-else class="g-help">
          La editan {{ assignedNames || 'solo tú' }}, y quien administra el gestor.
        </p>
      </section>

      <section v-for="g in groups" :key="g.label" class="g-group">
        <h3 class="g-group__title">{{ g.label }}</h3>
        <template v-if="g.label === 'Confirmaciones' && settings && !settings.template">
          <p v-if="settings.owner_deadline" class="g-note g-note--warn general__note">
            <ManagerIcon name="circle-info" />
            <span
              >El cliente movió la fecha límite al
              <strong>{{ settings.owner_deadline }}</strong> desde su panel ({{
                settings.deadline_changes
              }}
              de {{ DEADLINE_CHANGES_MAX }} cambios): esa es la que vale. Si publicas otra, te
              preguntaremos cuál dejar.</span
            >
          </p>
          <div v-if="isAdmin" class="general__client">
            <label class="general__changes" for="deadline-changes">
              <span>
                Cambios de fecha que ya usó el cliente
                <small class="general__sub"
                  >Puede moverla desde su panel hasta {{ DEADLINE_CHANGES_MAX }} veces.</small
                >
              </span>
              <select
                id="deadline-changes"
                class="g-select"
                :value="settings.deadline_changes"
                @change="
                  emit('settings', {
                    deadline_changes: Number(($event.target as HTMLSelectElement).value),
                  })
                "
              >
                <option v-for="n in CHANGE_OPTIONS" :key="n" :value="n">
                  {{ n }} de {{ DEADLINE_CHANGES_MAX }}
                </option>
              </select>
            </label>
            <button
              v-if="settings.owner_deadline"
              type="button"
              class="g-btn g-btn--small"
              @click="emit('settings', { owner_deadline: null })"
            >
              <ManagerIcon name="rotate-left" /> Quitar su fecha y dejar la de la invitación
            </button>
          </div>
        </template>
        <template v-for="f in g.fields" :key="f.key">
          <FieldInput
            :def="f"
            :data-field-key="f.key"
            :model-value="design.event[f.key] ?? ''"
            :error="error(f.key)"
            @update:model-value="(v) => setBlock('event', f.key, v)"
          />
          <div v-if="f.key === 'mensaje_whatsapp'" class="general__vars">
            <button
              v-for="v in VARIABLES"
              :key="v.token"
              type="button"
              class="g-chip"
              :title="v.label"
              @click="insert(v.token)"
            >
              {{ v.token }}
            </button>
            <p v-if="sampleMessage" class="general__sample">{{ sampleMessage }}</p>
          </div>
        </template>
        <SharePreview v-if="g.label === 'Compartir' && !settings?.template" />
      </section>
    </div>
  </div>
</template>

<style scoped>
.general {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  grid-template-rows: auto 1fr;
  height: 100%;
  min-height: 0;
}
.general__head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px 12px;
  border-bottom: 1px solid var(--g-line);
}
.general__head h2 {
  font-size: 15px;
  font-weight: 700;
}
.general__head p {
  color: var(--g-faint);
  font-size: 12px;
}
.general__icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--g-surface-3);
  color: var(--g-muted);
}
.general__scroll {
  min-height: 0;
  overflow: auto;
}
.general__sub {
  display: block;
  color: var(--g-faint);
  font-size: 12px;
}
.general__link {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 12px;
  padding: 4px 4px 4px 10px;
  border: 1px solid var(--g-line);
  border-radius: 9px;
  background: var(--g-surface-2);
}
.general__link code {
  flex: 1;
  overflow: hidden;
  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.general__subtitle {
  margin-top: 20px;
}
.general__password {
  display: flex;
  gap: 4px;
  margin-top: 8px;
}
.general__password input {
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
}
.general__key {
  margin-top: 8px;
}
.general__error {
  margin-top: 6px;
}
.general__client {
  display: grid;
  gap: 8px;
  justify-items: start;
  margin-bottom: 12px;
}
.general__changes {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  width: 100%;
}
.general__changes .g-select {
  width: auto;
}
.general__actions {
  flex-wrap: wrap;
  margin-top: 8px;
}
.general__note {
  margin-bottom: 12px;
}
.general__people {
  display: grid;
  gap: 2px;
  margin: 8px 0 0;
  padding: 0;
  list-style: none;
}
.general__person {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 6px 4px;
  border-radius: 8px;
  cursor: pointer;
}
.general__person:hover {
  background: var(--g-surface-2);
}
.general__avatar {
  display: grid;
  flex: none;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: var(--g-accent-soft);
  color: var(--g-accent);
  font-size: 11.5px;
  font-weight: 700;
}
.general__who {
  display: grid;
  min-width: 0;
}
.general__who small {
  color: var(--g-faint);
  font-size: 12px;
}
.general__vars {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 6px;
}
.general__sample {
  width: 100%;
  margin-top: 4px;
  padding: 10px 12px;
  border-radius: 12px 12px 12px 4px;
  background: #e7f8ee;
  color: #14432a;
  font-size: 12.5px;
  white-space: pre-wrap;
}
</style>
