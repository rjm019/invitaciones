<script setup lang="ts">
import { computed, ref } from 'vue'
import FxText from '@/components/ui/FxText.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useEvent } from '@/composables/useEvent'
import { useInView } from '@/composables/useInView'
import { useReducedMotion } from '@/composables/useReducedMotion'
import { vReveal } from '@/directives/reveal'
import { dateParts } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import { motionTime } from '@/services/effectsService'
import { coupleNames, formalDate } from '@/services/stationeryService'
import starUrl from '@/themes/_shared/assets/estrella.svg?url'
import paperUrl from '@/themes/_shared/assets/papel-algodon.webp?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Cierre en sobre marfil ("sobre-marfil"): una tiara chica (ranura `corona`, `imagen_corona`; sin
 * ella, `tiara-oro.webp`; con `ninguna`, nada) sobre un sobre cerrado de papel de algodón, dibujado
 * con solapas en SVG quietos y sus sombras; el `titulo` en caligrafía sobre la solapa de arriba, un
 * lacre de oro en la punta y, al pie del sobre, el `texto`, los nombres en versalitas (con el "&"
 * si son dos) y la fecha. Alrededor, estrellitas que titilan (solo opacity). Mismos datos que
 * `lacre`. Al verse, la tiara baja, el sobre aparece y el lacre se asienta; con menos movimiento,
 * ya está. El sobre crece con su texto.
 *
 * Con `imagen`, la foto de despedida va grande arriba, en arco con marco marfil y filete de oro,
 * y la tiara corona el arco. Con la ranura `sobre_cerrado` el sobre es esa foto (3:2) y con
 * `lacre` el lacre es esa foto; las estrellas toman `estrella` y `estrella_cinco`. Efectos:
 * `acercamiento` (la foto), `corona_desciende`, `lacre_estampado`, `destello`, `pan_de_oro` (los
 * nombres) y `estallido_estrellas` (SectionShell). Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()
const reduced = useReducedMotion()

const root = ref<HTMLElement | null>(null)
const seen = useInView(root, { threshold: 0.2 })
const shown = computed(() => reduced.value || seen.value)

const names = computed(() =>
  coupleNames(event.value.celebrant.full_name || event.value.celebrant.short_name || event.value.title),
)
const date = computed(() =>
  event.value.starts_at ? formalDate(dateParts(event.value.starts_at, event.value.timezone)) : '',
)
const has = (effect: string) => props.section.effects.includes(effect)
const crown = computed(() =>
  decorOr(props.section.decor, 'crown', resolveAsset.value('tiara-oro.webp')),
)
const glint = (src: string) => ({ '--fx-glint-mask': `url(${JSON.stringify(src)})` })
// La foto de despedida (`imagen`): enmarcada arriba, con la tiara sobre el arco.
const photo = computed(() => resolveAsset.value(props.section.image))
const picture = computed(() => decorOr(props.section.decor, 'envelope_closed', null))
const seal = computed(() => decorOr(props.section.decor, 'seal', null))
const envelopeStyle = computed(() =>
  picture.value
    ? { backgroundImage: `url("${picture.value.replace(/"/g, '%22')}")` }
    : undefined,
)
const paperStyle = { '--cie-tex': `url("${paperUrl.replace(/"/g, '%22')}")` }

// Las estrellitas: lugar (% del bloque), ancho (cqi), ritmo y desfase de su destello (s), giro
// en grados y si es la de cinco puntas (solo con fotos).
const SKY = [
  { x: 6, y: 5, size: 7, time: 3.6, delay: -0.4, turn: -14, five: true },
  { x: 17, y: 22, size: 3.5, time: 2.9, delay: -1.8, turn: 12, five: false },
  { x: 86, y: 10, size: 4.5, time: 4.2, delay: -2.5, turn: 18, five: false },
  { x: 79, y: 31, size: 3, time: 3.2, delay: -0.9, turn: -8, five: true },
  { x: 1, y: 40, size: 3.5, time: 3.9, delay: -3.1, turn: 22, five: false },
  { x: 92, y: 42, size: 6, time: 3.4, delay: -1.3, turn: -20, five: true },
]
const sky = computed(() => {
  const four = decorOr(props.section.decor, 'star', null)
  const five = decorOr(props.section.decor, 'star_five', four)
  return SKY.map((s) => {
    const own = s.five ? five : four
    return own
      ? { ...s, src: own, size: s.size * 1.2, rotate: `${s.turn}deg` }
      : { ...s, src: starUrl, rotate: undefined }
  })
})
</script>

<template>
  <div ref="root" class="cie" :class="{ 'is-in': shown }" :style="paperStyle">
    <div class="cie__sky" aria-hidden="true">
      <div
        v-for="(s, i) in sky"
        :key="i"
        class="cie__spark"
        :style="{
          left: `${s.x}%`,
          top: `${s.y}%`,
          width: `${s.size}cqi`,
          animationDuration: motionTime(s.time),
          animationDelay: motionTime(s.delay),
        }"
      >
        <img :src="s.src" alt="" draggable="false" loading="lazy" :style="{ rotate: s.rotate }" />
      </div>
    </div>

    <!-- Lo que se mueve es el envoltorio; la sombra va en la foto, que está quieta. -->
    <div v-if="crown" class="cie__crown" :class="{ 'cie__crown--arch': photo }" aria-hidden="true">
      <div
        v-reveal="has('crown-drop')"
        class="cie__tiara"
        :class="{ 'cie__tiara--plain': !has('crown-drop') }"
        data-fx-crown
      >
        <img :src="crown" alt="" draggable="false" loading="lazy" decoding="async" />
        <span v-if="has('metal-glint')" class="fx-glint" :style="glint(crown)" />
      </div>
    </div>
    <figure v-if="photo" class="cie__portrait">
      <div class="cie__frame">
        <div class="cie__view fx-photo">
          <img :src="photo" :alt="`Foto de ${names.join(' y ')}`" class="cie__shot" loading="lazy" decoding="async" />
        </div>
      </div>
    </figure>

    <div
      class="cie__envelope"
      :class="{ 'cie__envelope--photo': picture }"
      :style="envelopeStyle"
    >
      <div class="cie__top">
        <svg v-if="!picture" class="cie__art" viewBox="0 0 300 136" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path class="cie__side" d="M0 0L150 136V137H0Z" />
          <path class="cie__side cie__side--right" d="M300 0L150 136V137H300Z" />
          <path class="cie__flap-shade" d="M0 0H300L164 129Q150 142 136 129Z" transform="translate(0 5)" />
          <path class="cie__flap-shade cie__flap-shade--near" d="M0 0H300L164 129Q150 142 136 129Z" transform="translate(0 1.5)" />
          <path class="cie__flap" d="M0 0H300L164 129Q150 142 136 129Z" />
          <path class="cie__glint" d="M1 .8L136 129Q150 142 164 129L299 .8" />
        </svg>
        <h2 v-if="section.title" class="cie__title" data-text="title"><FxText :text="section.title" :effects="section.effects" /></h2>
        <span class="cie__seal" :class="{ 'cie__seal--stamp': has('seal-stamp') }" aria-hidden="true">
          <span v-reveal="has('seal-stamp')" class="cie__press" data-fx-stamp>
            <WaxSeal tone="gold" size="100%" seed="sobre-marfil" :image="seal" />
            <span v-if="seal && has('metal-glint')" class="fx-glint" :style="glint(seal)" />
          </span>
        </span>
      </div>
      <div class="cie__foot">
        <svg v-if="!picture" class="cie__art" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path class="cie__side" d="M0 -1H150V0L0 100Z" />
          <path class="cie__side cie__side--right" d="M300 -1H150V0L300 100Z" />
          <path class="cie__fold-shade" d="M0 100L138 7Q150 -1 162 7L300 100Z" transform="translate(0 -2.5)" />
          <path class="cie__bottom" d="M0 100L138 8Q150 0 162 8L300 100Z" />
          <path class="cie__glint" d="M1 99.4L138 8Q150 0 162 8L299 99.4" />
        </svg>
        <p v-if="section.text" class="cie__text" data-text="text">{{ section.text }}</p>
        <p v-if="names[0]" class="cie__names" data-text="signature">
          <template v-if="names.length === 2">
            {{ names[0] }} <span class="cie__amp">&amp;</span> {{ names[1] }}
          </template>
          <FxText v-else-if="has('gold-leaf')" :text="names[0]" :effects="section.effects" :allow="['gold-leaf']" />
          <template v-else>{{ names[0] }}</template>
        </p>
        <p v-if="date" class="cie__date">{{ date }}</p>
      </div>
    </div>
  </div>
</template>

<style scoped>
.cie {
  --cie-paper: var(--color-marfil, var(--color-paper, var(--color-surface)));
  --cie-ink: var(--color-borgona, var(--color-text));
  --cie-gold: var(--color-oro, var(--color-accent));
  --cie-shade: color-mix(in srgb, var(--cie-gold) 45%, #3a1a10);
  container-type: inline-size;
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  width: 100%;
  max-width: 23rem;
  margin: 0 auto;
  padding-block: 0.6rem 0.8rem;
  text-align: center;
}
.cie__sky {
  position: absolute;
  inset: 0;
  z-index: 3;
  pointer-events: none;
}
.cie__spark {
  position: absolute;
  animation: cie-twinkle calc(3.4s * var(--motion-scale)) ease-in-out infinite;
}
.cie__spark img {
  display: block;
  width: 100%;
  height: auto;
}
@keyframes cie-twinkle {
  50% {
    opacity: 0.25;
  }
}

/* La tiara: arriba del sobre o, con foto, coronando el arco (su aro se encima en el marco). */
.cie__crown {
  z-index: 2;
  display: flex;
  justify-content: center;
  width: 100%;
  margin-bottom: 4cqi;
  pointer-events: none;
}
.cie__crown--arch {
  margin-bottom: -5.5cqi;
}
.cie__tiara {
  position: relative;
  width: 52cqi;
}
.cie__crown--arch .cie__tiara {
  width: 42cqi;
}
.cie__tiara img {
  display: block;
  width: 100%;
  height: auto;
  aspect-ratio: 560 / 261;
  filter: drop-shadow(0 1cqi 1cqi rgb(10 0 2 / 0.4)) drop-shadow(0 3cqi 4cqi rgb(10 0 2 / 0.4));
  user-select: none;
}
/* Sin el efecto, la tiara baja con el resto. */
.cie__tiara--plain {
  opacity: 0;
  transform: translateY(-6cqi);
  transition:
    opacity calc(0.9s * var(--motion-scale)) ease calc(0.35s * var(--motion-scale)),
    transform calc(1.3s * var(--motion-scale)) cubic-bezier(0.2, 0.7, 0.2, 1) calc(0.35s * var(--motion-scale));
}
.cie.is-in .cie__tiara--plain {
  opacity: 1;
  transform: none;
}

.cie__envelope {
  position: relative;
  z-index: 1;
  width: 94%;
  color: var(--cie-ink);
  background: color-mix(in srgb, var(--cie-paper) 94%, var(--cie-shade));
  box-shadow:
    0 1px 2px rgb(10 0 2 / 0.35),
    0 22px 30px -14px rgb(10 0 2 / 0.7);
  opacity: 0;
  transform: translateY(2rem);
  transition:
    opacity calc(0.7s * var(--motion-scale)) ease,
    transform calc(0.9s * var(--motion-scale)) cubic-bezier(0.2, 0.7, 0.2, 1);
}
.cie.is-in .cie__portrait,
.cie.is-in .cie__envelope {
  opacity: 1;
  transform: none;
}
/* La fibra del papel, encima del sobre (debajo de las letras y del lacre). */
.cie__top::after,
.cie__foot::after {
  content: '';
  position: absolute;
  inset: 0;
  background: var(--cie-tex) 0 0 / 16rem repeat;
  mix-blend-mode: multiply;
  opacity: 0.17;
  pointer-events: none;
}
.cie__top {
  position: relative;
  z-index: 1;
  aspect-ratio: 300 / 136;
  width: 100%;
}
.cie__foot {
  position: relative;
  display: grid;
  justify-items: center;
  align-content: end;
  gap: 0.35rem;
  min-height: 31cqi;
  padding: 12.5cqi 1.2rem 1.2rem;
}
.cie__art {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.cie__side {
  fill: color-mix(in srgb, var(--cie-paper) 95%, var(--cie-shade));
}
.cie__side--right {
  fill: color-mix(in srgb, var(--cie-paper) 92%, var(--cie-shade));
}
.cie__bottom {
  fill: color-mix(in srgb, var(--cie-paper) 98%, var(--cie-shade));
}
.cie__flap {
  fill: var(--cie-paper);
}
.cie__flap-shade {
  fill: color-mix(in srgb, var(--cie-shade) 12%, transparent);
}
.cie__flap-shade--near {
  fill: color-mix(in srgb, var(--cie-shade) 16%, transparent);
}
.cie__fold-shade {
  fill: color-mix(in srgb, var(--cie-shade) 14%, transparent);
}
.cie__glint {
  fill: none;
  stroke: color-mix(in srgb, var(--cie-paper) 55%, #fff);
  stroke-width: 1.2;
  vector-effect: non-scaling-stroke;
}
.cie__title {
  position: absolute;
  top: 6%;
  left: 50%;
  z-index: 2;
  width: 78%;
  margin: 0;
  translate: -50% 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(1.6rem, 9cqi, 2.2rem) * var(--t-title-size, 1));
  line-height: 1.12;
  text-wrap: balance;
  color: var(--t-title-color, var(--cie-ink));
}
.cie__seal {
  position: absolute;
  bottom: 0;
  left: 50%;
  z-index: 3;
  display: block;
  width: 23cqi;
  aspect-ratio: 1;
  translate: -50% 50%;
  transform: scale(1.35);
  opacity: 0;
  transition:
    opacity calc(0.4s * var(--motion-scale)) ease calc(0.8s * var(--motion-scale)),
    transform calc(0.6s * var(--motion-scale)) cubic-bezier(0.3, 0.7, 0.3, 1.2) calc(0.8s * var(--motion-scale));
}
.cie.is-in .cie__seal {
  transform: none;
  opacity: 1;
}
/* Con "lacres que se estampan" la entrada la hace el efecto, no el asiento de siempre. */
.cie__seal--stamp,
.cie.is-in .cie__seal--stamp {
  opacity: 1;
  transform: none;
  transition: none;
}
.cie__press {
  --fx-delay: 0.7s;
  position: relative;
  display: block;
}
.cie__seal :deep(.seal) {
  display: block;
}
.cie__names :deep(.fxt__gleam-text) {
  color: var(--cie-gold);
}
.cie__text,
.cie__names,
.cie__date {
  position: relative;
  z-index: 1;
  margin: 0;
}
.cie__text {
  max-width: 15rem;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(1.05rem * var(--t-text-size, 1));
  line-height: 1.4;
  text-wrap: balance;
  color: var(--t-text-color, var(--cie-ink));
}
.cie__names {
  font-family: var(--t-signature-font, var(--font-caps));
  font-weight: 700;
  font-size: calc(0.86rem * var(--t-signature-size, 1));
  letter-spacing: 0.26em;
  text-indent: 0.26em;
  line-height: 1.7;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--t-signature-color, var(--cie-ink));
}
.cie__amp {
  font-family: var(--font-script);
  font-weight: 400;
  font-size: 1.7em;
  line-height: 0;
  letter-spacing: 0;
  text-transform: none;
}
.cie__date {
  font-family: var(--font-caps);
  font-weight: 600;
  font-size: 0.66rem;
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--cie-ink) 82%, transparent);
}
/* ---- La foto de despedida: arco con marco marfil y filete de oro ---- */
.cie__portrait {
  position: relative;
  width: 82cqi;
  margin: 0 0 1.8rem;
  opacity: 0;
  transform: translateY(1.5rem);
  transition:
    opacity calc(0.8s * var(--motion-scale)) ease,
    transform calc(1s * var(--motion-scale)) cubic-bezier(0.2, 0.7, 0.2, 1);
}
.cie__frame {
  padding: 2.2cqi;
  border-radius: 50cqi 50cqi 0.3rem 0.3rem;
  background: var(--paper-grain, none) 0 0 / 20rem repeat, var(--cie-paper);
  box-shadow:
    0 1px 2px rgb(10 0 2 / 0.35),
    0 22px 30px -14px rgb(10 0 2 / 0.7);
}
/* La ventana de la foto: recorta en arco (el acercamiento no se sale) y lleva el filete encima. */
.cie__view {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  border-radius: 50cqi 50cqi 0.15rem 0.15rem;
}
.cie__view::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid var(--cie-gold);
  border-radius: inherit;
  pointer-events: none;
}
.cie__shot {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 5;
  object-fit: cover;
  object-position: 50% 40%;
}

/* ---- El sobre en foto: su forma y sus sombras ya vienen; la punta de la solapa, al 52 % ---- */
.cie__envelope--photo {
  background-position: center;
  background-size: 100% 100%;
}
.cie__envelope--photo .cie__top {
  aspect-ratio: 150 / 52;
}
.cie__envelope--photo .cie__top::after,
.cie__envelope--photo .cie__foot::after {
  display: none;
}
.cie__envelope--photo .cie__title {
  top: 5%;
  width: 70%;
  font-size: calc(clamp(1.45rem, 7.6cqi, 1.95rem) * var(--t-title-size, 1));
}
.cie__envelope--photo .cie__seal {
  width: 19cqi;
}
.cie__envelope--photo .cie__foot {
  gap: 0.15rem;
  min-height: 30cqi;
  padding: 9.5cqi 1.2rem 0.8rem;
}

@media (prefers-reduced-motion: reduce) {
  .cie__spark {
    animation: none;
  }
  .cie__portrait,
  .cie__envelope,
  .cie__seal {
    transition: none;
  }
  .cie__tiara--plain {
    transition: none;
  }
}
</style>
