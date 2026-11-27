<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import { useClipboard } from '@/composables/useClipboard'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { decorOr } from '@/services/decorService'
import { groupDigits, storeMonogram, storeNumberLabel } from '@/services/giftService'
import type { ResolvedSection } from '@/types/event'

/**
 * Mesa de regalos en joyero ("joyero"): un joyero de terciopelo sobre seda que se ABRE al
 * entrar a la vista. Son dos capas, el joyero cerrado y el abierto (con su forro de satén y un
 * collar de perlas), que se cruzan con `opacity`, y la tapa que se levanta con `transform`.
 * Sin imágenes se dibuja en HTML y CSS (terciopelo del color primario suave, herrajes de oro
 * rosa); la invitación puede traer las suyas en las ranuras `joyero_cerrado` y
 * `joyero_abierto` (si faltan las dos, el dibujo). Encima del joyero van el título, el texto y
 * el botón «Datos bancarios» (`boton`), que voltea la tarjeta de la transferencia. Debajo,
 * cada tienda (Liverpool, Amazon…) y la transferencia son una tarjeta de papel de barba
 * (`paper-deckle`) que gira al tocarla: es la misma lógica de "volteo" (el frente es un botón
 * con aria-pressed, el dorso tiene "Ocultar" y la cara que no se ve queda inerte). Por el
 * enlace general los datos bancarios no llegan (GiftPrivacy los quita en el servidor): esa
 * tarjeta no gira y avisa dónde están. Con "menos movimiento" el joyero ya está abierto y las
 * caras de las tarjetas solo se funden. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const { copied, copy } = useClipboard()

// Se abre cuando la seda con el joyero está a la vista (no las tarjetas de abajo).
const stage = ref<HTMLElement | null>(null)
const opened = useInView(stage, { threshold: 0.55 })

const title = computed(() => props.section.title ?? 'Mesa de regalos')
const button = computed(() => props.section.button ?? 'Datos bancarios')
const storeButton = 'Ver mesa'
const closedImg = computed(() => decorOr(props.section.decor, 'jewel_closed', null))
const openImg = computed(() => decorOr(props.section.decor, 'jewel_open', null))
const withImages = computed(() => !!closedImg.value && !!openImg.value)

const stores = computed(() =>
  (event.value.gifts?.stores ?? []).map((store, i) => ({
    ...store,
    id: `store-${i}`,
    initial: storeMonogram(store),
    numberLabel: storeNumberLabel(store),
  })),
)
const envelope = computed(() => event.value.gifts?.envelope ?? null)
const uid = `gj-${props.section.id}`

const open = reactive<Record<string, boolean>>({})
const faces = new Map<string, HTMLElement>()
const keep = (id: string) => (el: unknown) => {
  if (el instanceof HTMLElement) faces.set(id, el)
  else faces.delete(id)
}
const toggle = (id: string) => {
  open[id] = !open[id]
  // El foco sigue a la cara que se ve: el primer control del dorso o el botón del frente.
  void nextTick(() =>
    faces
      .get(`${id}-${open[id] ? 'back' : 'front'}`)
      ?.querySelector<HTMLElement>('button, a')
      ?.focus({ preventScroll: true }),
  )
}
// Un toque en el papel del dorso (fuera de sus botones) la vuelve a girar.
const onBack = (id: string, e: MouseEvent) => {
  if (!(e.target as HTMLElement).closest('a, button')) toggle(id)
}
// El botón del joyero abre la tarjeta de la transferencia y la lleva a la vista.
const showTransfer = () => {
  if (!open.transfer) toggle('transfer')
  faces.get('transfer-back')?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
}
</script>

<template>
  <div :id="uid" class="gj" :class="{ 'is-open': opened }">
    <div ref="stage" class="gj__stage paper-deckle">
      <header class="gj__head">
        <h2 class="gj__title" data-text="title">{{ title }}</h2>
        <p v-if="section.text" class="gj__text" data-text="text">{{ section.text }}</p>
        <button
          v-if="envelope?.account"
          type="button"
          class="gj__button inv-btn"
          data-text="button"
          :aria-controls="`${uid}-transfer`"
          @click="showTransfer"
        >
          {{ button }}
        </button>
        <p v-else-if="envelope?.hidden" class="gj__private">
          Los datos para tu regalo vienen en tu invitación personal.
        </p>
      </header>

      <!-- El joyero: dos capas que se cruzan, y la tapa que se levanta. -->
      <div class="gj__scene" aria-hidden="true">
        <template v-if="withImages">
          <img class="gj__layer gj__layer--shut" :src="closedImg!" alt="" decoding="async" />
          <img class="gj__layer gj__layer--ajar" :src="openImg!" alt="" decoding="async" />
        </template>
        <template v-else>
          <span class="gj__shadow" />
          <div class="gj__layer gj__layer--shut gj__box">
            <span class="gj__feet" />
            <span class="gj__base" />
            <span class="gj__lid-wrap"><span class="gj__lid" /></span>
            <span class="gj__seam" />
            <span class="gj__clasp" />
          </div>
          <div class="gj__layer gj__layer--ajar gj__box">
            <span class="gj__feet" />
            <span class="gj__back-lid"><span class="gj__back-lining" /></span>
            <span class="gj__base" />
            <span class="gj__lining">
              <svg class="gj__pearls" viewBox="0 0 200 60" focusable="false">
                <defs>
                  <radialGradient id="gj-pearl" cx="35%" cy="30%" r="75%">
                    <stop offset="0" stop-color="#fffdfb" />
                    <stop offset="0.55" stop-color="#f1e3df" />
                    <stop offset="1" stop-color="#cdb4b0" />
                  </radialGradient>
                </defs>
                <circle
                  v-for="n in 15"
                  :key="n"
                  :cx="14 + (n - 1) * 12.7"
                  :cy="14 + 30 * Math.sin(((n - 1) / 14) * Math.PI) ** 1.4"
                  r="6"
                  fill="url(#gj-pearl)"
                />
              </svg>
            </span>
            <span class="gj__seam gj__seam--front" />
            <span class="gj__clasp" />
          </div>
        </template>
      </div>
    </div>

    <ul v-if="stores.length || envelope" class="gj__cards">
      <li v-for="store in stores" :key="store.id" class="gj__item">
        <div class="gj__card" :class="{ 'is-open': open[store.id] }">
          <div class="gj__inner">
            <div
              :ref="keep(`${store.id}-front`)"
              class="gj__face gj__face--front paper-deckle"
              :inert="open[store.id] || undefined"
            >
              <span class="gj__mono" aria-hidden="true">{{ store.initial }}</span>
              <h3 class="gj__name" data-text="store">{{ store.name }}</h3>
              <p v-if="store.note" class="gj__note" data-text="store">{{ store.note }}</p>
              <button
                type="button"
                class="gj__toggle"
                :aria-pressed="!!open[store.id]"
                :aria-controls="`${uid}-${store.id}`"
                :aria-label="`Ver los datos de ${store.name}`"
                @click="toggle(store.id)"
              >
                Toca para ver los datos
              </button>
            </div>
            <div
              :id="`${uid}-${store.id}`"
              :ref="keep(`${store.id}-back`)"
              class="gj__face gj__face--back paper-deckle"
              :inert="!open[store.id] || undefined"
              @click="onBack(store.id, $event)"
            >
              <p class="gj__label">{{ store.name }}</p>
              <template v-if="store.event_number">
                <p class="gj__kicker">{{ store.numberLabel }}</p>
                <p class="gj__number">{{ store.event_number }}</p>
                <button
                  type="button"
                  class="gj__copy"
                  :aria-label="`Copiar el ${store.numberLabel.toLowerCase()} ${store.event_number}`"
                  @click="copy(store.event_number, store.id)"
                >
                  <AppIcon name="copy" /> {{ copied === store.id ? 'Copiado' : 'Copiar' }}
                </button>
              </template>
              <a
                v-if="store.url"
                :href="store.url"
                class="gj__link inv-btn"
                target="_blank"
                rel="noopener"
                :aria-label="`${storeButton}: ${store.name}`"
              >
                {{ storeButton }}
              </a>
              <button
                type="button"
                class="gj__hide"
                :aria-pressed="!!open[store.id]"
                :aria-label="`Ocultar los datos de ${store.name}`"
                @click="toggle(store.id)"
              >
                Ocultar
              </button>
            </div>
          </div>
        </div>
      </li>

      <li v-if="envelope" class="gj__item">
        <div class="gj__card" :class="{ 'is-open': open.transfer, 'is-fixed': !envelope.account }">
          <div class="gj__inner">
            <div
              :ref="keep('transfer-front')"
              class="gj__face gj__face--front paper-deckle"
              :inert="open.transfer || undefined"
            >
              <span class="gj__mono" aria-hidden="true">$</span>
              <h3 class="gj__name" data-text="envelope">
                {{ envelope.title || 'Datos bancarios' }}
              </h3>
              <p v-if="envelope.text" class="gj__note" data-text="envelope">{{ envelope.text }}</p>
              <button
                v-if="envelope.account"
                type="button"
                class="gj__toggle"
                :aria-pressed="!!open.transfer"
                :aria-controls="`${uid}-transfer`"
                aria-label="Ver los datos para la transferencia"
                @click="toggle('transfer')"
              >
                Toca para ver los datos
              </button>
              <p v-else-if="envelope.hidden" class="gj__private">
                Los datos para tu regalo vienen en tu invitación personal.
              </p>
            </div>
            <div
              v-if="envelope.account"
              :id="`${uid}-transfer`"
              :ref="keep('transfer-back')"
              class="gj__face gj__face--back paper-deckle"
              :inert="!open.transfer || undefined"
              @click="onBack('transfer', $event)"
            >
              <p v-if="envelope.bank" class="gj__label">{{ envelope.bank }}</p>
              <p class="gj__kicker">Cuenta o CLABE</p>
              <p class="gj__number gj__number--account" data-text="account">
                {{ groupDigits(envelope.account) }}
              </p>
              <p v-if="envelope.holder" class="gj__holder">{{ envelope.holder }}</p>
              <button
                type="button"
                class="gj__copy"
                aria-label="Copiar el número de cuenta"
                @click="copy(envelope.account, 'account')"
              >
                <AppIcon name="copy" /> {{ copied === 'account' ? 'Copiado' : 'Copiar' }}
              </button>
              <button
                type="button"
                class="gj__hide"
                :aria-pressed="!!open.transfer"
                aria-label="Ocultar los datos para la transferencia"
                @click="toggle('transfer')"
              >
                Ocultar
              </button>
            </div>
          </div>
        </div>
        <p v-if="envelope.box" class="gj__box-note">También habrá caja para sobres en el salón.</p>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.gj {
  --gj-velvet: var(--color-primary-soft, #c98fa6);
  --gj-velvet-dark: color-mix(in srgb, var(--gj-velvet) 72%, #4a1d31);
  --gj-velvet-light: color-mix(in srgb, var(--gj-velvet) 70%, #fff);
  --gj-gold: var(--seal-gold, var(--color-oro, #c9a08e));
  --gj-gold-light: var(--seal-light, #f7dccf);
  --gj-silk: var(--color-accent-soft, #e9c6d6);
  --gj-paper: var(--color-paper, var(--color-surface));
  --gj-ink: var(--color-text, #6e2e48);
  container-type: inline-size;
  display: grid;
  gap: var(--space-3);
  max-width: 28rem;
  margin: 0 auto;
}

/* ---- La seda y el joyero ---- */
.gj__stage {
  position: relative;
  overflow: clip;
  isolation: isolate;
  aspect-ratio: 5 / 6.4;
  --deckle-edge: 0.5rem;
  background:
    radial-gradient(90% 38% at 12% 74%, rgb(255 255 255 / 0.55), transparent 70%),
    radial-gradient(70% 26% at 88% 90%, rgb(255 255 255 / 0.4), transparent 70%),
    radial-gradient(80% 20% at 30% 96%, color-mix(in srgb, var(--gj-velvet) 60%, transparent), transparent 75%),
    linear-gradient(172deg, var(--gj-silk), color-mix(in srgb, var(--gj-silk) 70%, var(--gj-velvet)) 55%, var(--gj-silk));
}
.gj__head {
  position: relative;
  z-index: 2;
  display: grid;
  justify-items: center;
  gap: 0.55rem;
  padding: 1.6rem 1.4rem 0;
  text-align: center;
}
.gj__title {
  margin: 0;
  max-width: 14ch;
  font-family: var(--t-title-font, var(--font-serif));
  font-weight: 400;
  font-size: calc(clamp(1.7rem, 8.4cqi, 2.3rem) * var(--t-title-size, 1));
  line-height: 1.1;
  color: var(--t-title-color, var(--gj-ink));
  text-wrap: balance;
}
.gj__text {
  max-width: 26ch;
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(0.92rem * var(--t-text-size, 1));
  line-height: 1.45;
  color: var(--t-text-color, var(--gj-ink));
}
.gj__button {
  margin-top: 0.2rem;
  padding: 0.7rem 1.5rem;
  border: 1.5px solid var(--color-primary);
  border-radius: 999px;
  background: color-mix(in srgb, var(--gj-paper) 55%, transparent);
  font-family: var(--font-button, var(--font-caps));
  font-weight: 500;
  font-size: calc(0.68rem * var(--t-button-size, 1));
  letter-spacing: 0.22em;
  text-transform: uppercase;
  color: var(--t-button-color, var(--color-primary));
  cursor: pointer;
}
.gj__private {
  margin: 0;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 0.92rem;
  color: var(--gj-ink);
}
.gj__scene {
  position: absolute;
  inset: auto 0 6% 0;
  height: 48%;
  z-index: 1;
}
.gj__shadow {
  position: absolute;
  left: 50%;
  bottom: 3%;
  width: 78%;
  height: 12%;
  translate: -50% 0;
  background: radial-gradient(closest-side, rgb(74 29 49 / 0.4), transparent);
}
.gj__layer {
  position: absolute;
  left: 50%;
  bottom: 8%;
  translate: -50% 0;
  transition: opacity calc(0.9s * var(--motion-scale)) ease calc(0.35s * var(--motion-scale));
}
img.gj__layer {
  width: 100%;
  height: 100%;
  bottom: 0;
  object-fit: contain;
  object-position: center bottom;
}
.gj__layer--shut {
  opacity: 1;
}
.gj__layer--ajar {
  opacity: 0;
}
.is-open .gj__layer--shut {
  opacity: 0;
}
.is-open .gj__layer--ajar {
  opacity: 1;
}

/* El joyero dibujado: un cuerpo de terciopelo, su tapa y los herrajes de oro rosa. */
.gj__box {
  width: 66cqi;
  height: 40cqi;
}
.gj__feet {
  position: absolute;
  inset: auto 6% -2.4cqi;
  height: 3cqi;
  background:
    radial-gradient(closest-side, var(--gj-gold), color-mix(in srgb, var(--gj-gold) 55%, #3f2530)) 0 0 / 5cqi 100% no-repeat,
    radial-gradient(closest-side, var(--gj-gold), color-mix(in srgb, var(--gj-gold) 55%, #3f2530)) 100% 0 / 5cqi 100% no-repeat;
}
.gj__base,
.gj__lid,
.gj__back-lid {
  display: block;
  background:
    radial-gradient(120% 90% at 28% 18%, rgb(255 255 255 / 0.2), transparent 60%),
    radial-gradient(rgb(255 255 255 / 0.1) 0.6px, transparent 0.9px) 0 0 / 3px 3px,
    linear-gradient(180deg, var(--gj-velvet-light), var(--gj-velvet) 40%, var(--gj-velvet-dark));
  box-shadow:
    inset 0 0 1.6cqi rgb(74 29 49 / 0.35),
    0 1.2cqi 2cqi -1cqi rgb(74 29 49 / 0.55);
}
.gj__base {
  position: absolute;
  inset: 44% 0 0;
  border-radius: 3cqi 3cqi 5cqi 5cqi;
}
.gj__lid-wrap {
  position: absolute;
  inset: 0 0 52%;
  transform-origin: 50% 100%;
  transition: transform calc(0.9s * var(--motion-scale)) cubic-bezier(0.4, 0, 0.2, 1);
}
.gj__lid {
  width: 100%;
  height: 100%;
  border-radius: 9cqi 9cqi 2cqi 2cqi / 7cqi 7cqi 2cqi 2cqi;
}
.is-open .gj__lid-wrap {
  transform: translateY(-14%) scaleY(0.45);
}
.gj__seam {
  position: absolute;
  inset: 47.5% 0 auto;
  height: 0.5cqi;
  background: linear-gradient(90deg, transparent, var(--gj-gold) 12%, var(--gj-gold-light) 50%, var(--gj-gold) 88%, transparent);
}
.gj__clasp {
  position: absolute;
  left: 50%;
  top: 47.5%;
  width: 5.2cqi;
  height: 7cqi;
  translate: -50% -22%;
  border-radius: 40% 40% 50% 50%;
  background:
    radial-gradient(closest-side at 38% 28%, var(--gj-gold-light), transparent 60%),
    linear-gradient(180deg, var(--gj-gold), color-mix(in srgb, var(--gj-gold) 60%, #3f2530));
  box-shadow: 0 0.6cqi 1cqi rgb(74 29 49 / 0.45);
}

/* El abierto: la tapa de atrás, el forro de satén y las perlas. */
.gj__back-lid {
  position: absolute;
  inset: -34% 5% 58%;
  border-radius: 6cqi 6cqi 1cqi 1cqi;
}
.gj__back-lining {
  position: absolute;
  inset: 12% 9% 0;
  border-radius: 4cqi 4cqi 0 0;
  background:
    radial-gradient(90% 70% at 50% 0%, rgb(255 255 255 / 0.85), transparent 75%),
    linear-gradient(180deg, color-mix(in srgb, var(--gj-silk) 45%, #fff), color-mix(in srgb, var(--gj-silk) 80%, #fff));
  box-shadow: inset 0 1cqi 2cqi rgb(74 29 49 / 0.2);
}
.gj__lining {
  position: absolute;
  inset: 40% 3% 18%;
  border-radius: 50% / 38%;
  background:
    radial-gradient(70% 90% at 50% 20%, #fff, transparent 70%),
    linear-gradient(180deg, color-mix(in srgb, var(--gj-silk) 55%, #fff), color-mix(in srgb, var(--gj-silk) 70%, #fff));
  box-shadow:
    inset 0 0.8cqi 1.6cqi rgb(74 29 49 / 0.25),
    0 0 0 0.9cqi var(--gj-velvet);
}
.gj__pearls {
  position: absolute;
  inset: 12% 6% 0;
  width: 88%;
  height: auto;
  filter: drop-shadow(0 0.4cqi 0.5cqi rgb(74 29 49 / 0.3));
}
.gj__seam--front {
  inset: auto 0 20%;
  top: auto;
}

/* ---- Las tarjetas que giran (papel de barba) ---- */
.gj__cards {
  display: grid;
  gap: 1rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.gj__item {
  display: grid;
  gap: 0.5rem;
}
.gj__card {
  display: grid;
  perspective: 900px;
}
.gj__inner {
  position: relative;
  display: grid;
  min-height: 11.5rem;
  transform-style: preserve-3d;
  transition: transform calc(0.85s * var(--motion-scale)) cubic-bezier(0.3, 0.7, 0.2, 1.08);
}
.gj__card.is-open .gj__inner {
  transform: rotateY(180deg);
}
.gj__face {
  --deckle-edge: 0.5rem;
  grid-area: 1 / 1;
  position: relative;
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 0.35rem;
  padding: 1.4rem 1.1rem;
  text-align: center;
  color: var(--gj-ink);
  background: var(--gj-paper);
  backface-visibility: hidden;
  -webkit-backface-visibility: hidden;
}
.gj__face--back {
  transform: rotateY(180deg);
  cursor: pointer;
}
.gj__mono {
  display: grid;
  place-items: center;
  width: 2.4rem;
  aspect-ratio: 1;
  border: 1px solid color-mix(in srgb, var(--gj-gold) 80%, transparent);
  border-radius: 50%;
  font-family: var(--font-serif);
  font-size: 1.15rem;
  color: var(--color-oro, var(--gj-gold));
}
.gj__name {
  margin: 0;
  font-family: var(--t-store-font, var(--font-serif));
  font-weight: 500;
  font-size: calc(1.3rem * var(--t-store-size, 1));
  line-height: 1.2;
  color: var(--t-store-color, var(--gj-ink));
}
.gj__note {
  margin: 0;
  max-width: 28ch;
  font-family: var(--font-serif);
  font-size: 0.92rem;
  line-height: 1.4;
  opacity: 0.85;
}
/* El botón del frente cubre toda la tarjeta: se toca donde sea. */
.gj__toggle {
  margin-top: 0.3rem;
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--font-caps);
  font-weight: 500;
  font-size: 0.64rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--color-oro, var(--gj-gold));
  cursor: pointer;
}
.gj__toggle::after {
  content: '';
  position: absolute;
  inset: 0;
}
.gj__toggle:focus-visible {
  outline: none;
}
.gj__toggle:focus-visible::after {
  outline: 1px solid var(--gj-ink);
  outline-offset: -0.8rem;
}
.gj__label {
  margin: 0;
  font-family: var(--font-caps);
  font-weight: 500;
  font-size: 0.78rem;
  letter-spacing: 0.22em;
  text-transform: uppercase;
}
.gj__kicker {
  margin: 0.2rem 0 0;
  font-family: var(--font-caps);
  font-size: 0.62rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--color-oro, var(--gj-ink));
}
.gj__number {
  margin: 0;
  font-family: var(--font-serif);
  font-size: calc(clamp(1.15rem, 5.4cqi, 1.45rem) * var(--t-account-size, 1));
  letter-spacing: 0.06em;
  font-variant-numeric: tabular-nums;
  line-height: 1.25;
  overflow-wrap: anywhere;
}
.gj__holder {
  margin: 0;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 0.95rem;
}
.gj__copy,
.gj__link {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin-top: 0.15rem;
  padding: 0.4rem 0.95rem;
  border: 1.5px solid var(--color-primary);
  border-radius: 999px;
  background: transparent;
  font-family: var(--font-caps);
  font-weight: 500;
  font-size: 0.64rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  text-decoration: none;
  color: var(--color-primary);
  cursor: pointer;
}
.gj__copy :deep(.app-icon) {
  width: 0.85em;
  height: 0.85em;
}
.gj__hide {
  margin-top: 0.1rem;
  padding: 0.1rem 0.3rem;
  border: 0;
  background: none;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 0.9rem;
  text-decoration: underline;
  text-underline-offset: 0.2em;
  color: var(--gj-ink);
  cursor: pointer;
}
.gj__button:focus-visible,
.gj__copy:focus-visible,
.gj__link:focus-visible,
.gj__hide:focus-visible {
  outline: 1px solid currentColor;
  outline-offset: 3px;
}
.gj__box-note {
  margin: 0;
  text-align: center;
  font-family: var(--font-serif);
  font-style: italic;
  font-size: 0.92rem;
  color: var(--color-text);
}

/* Menos movimiento: el joyero ya está abierto y las caras de las tarjetas se funden. */
@media (prefers-reduced-motion: reduce) {
  .gj__layer,
  .gj__lid-wrap {
    transition: none;
  }
  .gj__layer--shut {
    opacity: 0;
  }
  .gj__layer--ajar {
    opacity: 1;
  }
  .gj__lid-wrap {
    transform: translateY(-14%) scaleY(0.45);
  }
  .gj__inner,
  .gj__card.is-open .gj__inner {
    transform: none;
    transition: none;
  }
  .gj__face {
    backface-visibility: visible;
    -webkit-backface-visibility: visible;
    transition: opacity calc(0.3s * var(--motion-scale)) ease;
  }
  .gj__face--back {
    transform: none;
    opacity: 0;
  }
  .gj__card.is-open .gj__face--back {
    opacity: 1;
  }
  .gj__card.is-open .gj__face--front {
    opacity: 0;
  }
}
</style>
