<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useInvitation } from '@/composables/useInvitation'
import { noticeDrawings, noticeKey, pendingNotices } from '@/services/noticeService'
import type { InvitationNotice } from '@/types/invitation'

/**
 * Avisos al abrir la invitación personal: un modal con una hoja por aviso, puntos debajo que
 * dicen cuántos son y en cuál va, y un solo botón ("Siguiente" y, en el último, "OK"): solo
 * se cierra con él. Cada aviso se recuerda por dispositivo (ver noticeService). La tarjeta usa
 * los colores y letras de la invitación; los dibujos van siempre en línea negra.
 */
const context = useInvitation()
const dialog = ref<HTMLDialogElement | null>(null)
const queue = ref<InvitationNotice[]>([])
const index = ref(0)
const last = computed(() => index.value >= queue.value.length - 1)

function seen(key: string): boolean {
  try {
    return localStorage.getItem(key) === '1'
  } catch {
    return false
  }
}

function markSeen() {
  const days = context?.invitation.value?.deadline_days
  try {
    for (const notice of queue.value) {
      localStorage.setItem(noticeKey(context?.token ?? '', notice, days), '1')
    }
  } catch {
    /* sin almacenamiento: los avisos volverán a salir al recargar */
  }
}

function open() {
  void nextTick(() => {
    if (queue.value.length && !dialog.value?.open) dialog.value?.showModal()
  })
}

function advance() {
  if (!last.value) {
    index.value++
    return
  }
  markSeen()
  queue.value = []
  dialog.value?.close()
}

watch(
  () => context?.invitation.value?.notices,
  (notices) => {
    if (queue.value.length || !notices?.length) return
    index.value = 0
    queue.value = pendingNotices(
      context?.token ?? '',
      notices,
      context?.invitation.value?.deadline_days,
      seen,
    )
    open()
  },
  { immediate: true },
)
</script>

<template>
  <!-- Escape no lo cierra; si el navegador lo cierra de todos modos, vuelve a abrirse. -->
  <dialog
    v-if="queue.length"
    ref="dialog"
    class="notices"
    :aria-labelledby="`notice-text-${index}`"
    @cancel.prevent
    @close="open"
  >
    <div class="notices__card">
      <div class="notices__pages" aria-live="polite">
        <div
          v-for="(notice, i) in queue"
          :key="i"
          class="notices__page"
          :class="{ 'is-current': i === index, 'is-past': i < index }"
          :aria-hidden="i !== index"
        >
          <div v-if="noticeDrawings(notice.kind).length" class="notices__art" aria-hidden="true">
            <!-- eslint-disable vue/no-v-html -- dibujos constantes del código, sin datos del evento -->
            <svg
              v-for="(drawing, d) in noticeDrawings(notice.kind)"
              :key="d"
              viewBox="0 0 48 48"
              v-html="drawing"
            />
            <!-- eslint-enable vue/no-v-html -->
          </div>
          <p :id="`notice-text-${i}`" class="notices__text">{{ notice.text }}</p>
        </div>
      </div>
      <button type="button" class="notices__button" @click="advance">
        {{ last ? 'OK' : 'Siguiente' }}
      </button>
    </div>
    <div
      v-if="queue.length > 1"
      class="notices__dots"
      role="img"
      :aria-label="`Aviso ${index + 1} de ${queue.length}`"
    >
      <span
        v-for="(_, i) in queue"
        :key="i"
        class="notices__dot"
        :class="{ 'is-current': i === index }"
      />
    </div>
  </dialog>
</template>

<style scoped>
.notices {
  width: min(100% - 2rem, 22rem);
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--color-text);
  text-align: center;
  overflow: visible;
}
.notices::backdrop {
  background: rgb(0 0 0 / 0.75);
}
.notices__card {
  padding: 1.7rem 1.4rem 1.4rem;
  border: 1px solid var(--color-frame);
  border-radius: 16px;
  background: var(--color-surface);
  box-shadow: 0 20px 60px rgb(0 0 0 / 0.3);
  overflow: hidden;
}
/* Las hojas van encimadas: la tarjeta mide lo del aviso más largo y no brinca al avanzar. */
.notices__pages {
  display: grid;
  margin-bottom: 1.3rem;
}
.notices__page {
  grid-area: 1 / 1;
  align-self: center;
  visibility: hidden;
  opacity: 0;
  transform: translateX(2rem);
  transition:
    transform calc(0.35s * var(--motion-scale)) ease-out,
    opacity calc(0.35s * var(--motion-scale)) ease-out,
    visibility 0s linear calc(0.35s * var(--motion-scale));
}
.notices__page.is-past {
  transform: translateX(-2rem);
}
.notices__page.is-current {
  visibility: visible;
  opacity: 1;
  transform: none;
  transition-delay: 0s;
}
/* Placa clara detrás del dibujo: la línea negra se ve igual en invitaciones oscuras. */
.notices__art {
  display: flex;
  justify-content: center;
  gap: 0.6rem;
  width: fit-content;
  margin: 0 auto 1rem;
  padding: 0.7rem 1.1rem;
  border-radius: 999px;
  background: #fff;
  color: #111;
}
.notices__art svg {
  height: 4.2rem;
  width: 4.2rem;
  overflow: visible;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.3;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.notices__text {
  margin: 0;
  font-family: var(--font-serif);
  font-size: 1.2rem;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.notices__button {
  min-width: 8rem;
  padding: 0.6rem 1.6rem;
  border: 0;
  border-radius: 999px;
  background: var(--color-primary);
  color: var(--color-surface);
  font-family: var(--font-button);
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
}
.notices__button:focus-visible {
  outline: 2px solid var(--color-primary);
  outline-offset: 3px;
}
.notices__dots {
  display: flex;
  justify-content: center;
  gap: 0.6rem;
  width: fit-content;
  margin: 0.9rem auto 0;
  padding: 0.5rem 0.8rem;
  border-radius: 999px;
  background: rgb(0 0 0 / 0.7);
}
.notices__dot {
  width: 0.6rem;
  height: 0.6rem;
  border: 1.5px solid #fff;
  border-radius: 50%;
}
.notices__dot.is-current {
  background: #fff;
}
@media (prefers-reduced-motion: reduce) {
  .notices__page {
    transform: none !important;
    transition: none !important;
  }
}
</style>
