<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FxText from '@/components/ui/FxText.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useEvent } from '@/composables/useEvent'
import { vReveal } from '@/directives/reveal'
import { googleCalendarUrl } from '@/services/calendarService'
import { pad2 } from '@/services/countdownService'
import { dateParts, hourMinute, time12h } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import { motionTime } from '@/services/effectsService'
import starUrl from '@/themes/_shared/assets/estrella.svg?url'
import paperUrl from '@/themes/_shared/assets/papel-algodon.webp?url'
import type { ResolvedSection } from '@/types/event'

/**
 * Fecha en un sobre bajo las estrellas ("sobre-celeste"): arriba la frase (`titulo`) en versalitas;
 * un sobre cerrado del color `sobre` (`--color-envelope`), apenas girado (× `--tilt-scale`), con las
 * solapas dibujadas en un SVG quieto, puntitos dorados cosidos por las orillas y la fecha en
 * caligrafía encima; alrededor, estrellas doradas que titilan (solo opacity, en `div`: nada se
 * anima dentro del SVG). Con la ranura `sobre_cerrado` (`imagen_sobre_cerrado`) el sobre es esa
 * foto (3:2), con el lacre de la ranura `lacre` en la punta de la solapa y la fecha abajo; las
 * estrellas toman las ranuras `estrella` y `estrella_cinco`. Efectos: `flotar` (el sobre flota
 * suave), `lacre_estampado`, `destello` (sobre el lacre) y `pan_de_oro` (la fecha). Debajo, el día de la semana y la hora (`hora,NO` la quita), la cuenta
 * regresiva compacta (`cuenta,NO` la quita) y «Guardar la fecha» (`boton`) al calendario. Todo sale
 * del evento. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const left = useCountdown(() => event.value.starts_at)

const label = computed(() => props.section.title ?? 'Reserva la fecha')
const button = computed(() => props.section.button ?? 'Guardar la fecha')
const parts = computed(() =>
  event.value.starts_at ? dateParts(event.value.starts_at, event.value.timezone) : null,
)
const time = computed(() =>
  event.value.starts_at && props.section.show_time !== false
    ? time12h(hourMinute(event.value.starts_at, event.value.timezone))
    : null,
)
const units = computed(() => [
  { value: String(left.value.days), label: 'días' },
  { value: pad2(left.value.hours), label: 'horas' },
  { value: pad2(left.value.minutes), label: 'min' },
])
const calendarUrl = computed(() =>
  event.value.starts_at
    ? googleCalendarUrl({
        title: [event.value.title, event.value.celebrant.full_name].filter(Boolean).join(' · '),
        startsAt: event.value.starts_at,
        location: [event.value.venue.display_name || event.value.venue.name, event.value.venue.city]
          .filter(Boolean)
          .join(', '),
      })
    : null,
)

const picture = computed(() => decorOr(props.section.decor, 'envelope_closed', null))
const seal = computed(() => decorOr(props.section.decor, 'seal', null))
const has = (effect: string) => props.section.effects.includes(effect)
const glint = (src: string) => ({ '--fx-glint-mask': `url(${JSON.stringify(src)})` })

// Las estrellas: lugar y ancho en % del cielo, ritmo y desfase de su destello (s), giro en
// grados y si es la de cinco puntas (solo con fotos).
const SKY = [
  { x: 80, y: 1, size: 10, time: 5.4, delay: 0, turn: 14, five: true },
  { x: 5, y: 6, size: 8, time: 3.4, delay: -0.8, turn: -12, five: false },
  { x: 22, y: 1, size: 3.5, time: 2.8, delay: -1.9, turn: 20, five: true },
  { x: 66, y: 8, size: 4, time: 3.9, delay: -0.3, turn: -6, five: false },
  { x: 93, y: 46, size: 4.5, time: 3.1, delay: -2.2, turn: -18, five: true },
  { x: 0, y: 66, size: 3.5, time: 4.1, delay: -1.4, turn: 8, five: false },
  { x: 12, y: 88, size: 5.5, time: 3.6, delay: -2.8, turn: -16, five: true },
  { x: 78, y: 91, size: 3, time: 2.9, delay: -0.6, turn: 10, five: false },
  { x: 90, y: 81, size: 6.5, time: 4.4, delay: -3.2, turn: 18, five: false },
]
const sky = computed(() => {
  const four = decorOr(props.section.decor, 'star', null)
  const five = decorOr(props.section.decor, 'star_five', four)
  return SKY.map((s) => {
    const photo = s.five ? five : four
    return photo
      ? { ...s, src: photo, size: s.size * 1.15, rotate: `${s.turn}deg` }
      : { ...s, src: starUrl, rotate: undefined }
  })
})
const envelopeStyle = { '--sdc-tex': `url("${paperUrl.replace(/"/g, '%22')}")` }
</script>

<template>
  <div class="sdc">
    <p class="sdc__label" data-text="title"><FxText :text="label" :effects="section.effects" /></p>

    <div class="sdc__stage">
      <div class="sdc__sky" aria-hidden="true">
        <div
          v-for="(s, i) in sky"
          :key="i"
          class="sdc__spark"
          :style="{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: `${s.size}%`,
            animationDuration: motionTime(s.time),
            animationDelay: motionTime(s.delay),
          }"
        >
          <img :src="s.src" alt="" draggable="false" loading="lazy" :style="{ rotate: s.rotate }" />
        </div>
      </div>

      <!-- Lo que flota es el envoltorio: el sobre conserva su giro. -->
      <div class="sdc__float decor-float">
        <div class="sdc__envelope" :class="{ 'sdc__envelope--photo': picture }" :style="envelopeStyle">
          <img v-if="picture" :src="picture" alt="" class="sdc__photo" draggable="false" loading="lazy" decoding="async" />
          <svg v-else class="sdc__art" viewBox="0 0 300 200" aria-hidden="true" focusable="false">
            <rect class="sdc__back" width="300" height="200" rx="3" />
            <path class="sdc__side" d="M0 0L152 104L0 200Z" />
            <path class="sdc__side sdc__side--right" d="M300 0L148 104L300 200Z" />
            <path class="sdc__fold-shade" d="M0 200L141 90Q150 83 159 90L300 200Z" transform="translate(0 -2.5)" />
            <path class="sdc__bottom" d="M0 200L141 91Q150 84 159 91L300 200Z" />
            <path class="sdc__flap-shade" d="M0 0H300L159 108Q150 115 141 108Z" transform="translate(0 4)" />
            <path class="sdc__flap" d="M0 0H300L159 108Q150 115 141 108Z" />
            <path class="sdc__glint" d="M1 .6L141 108Q150 115 159 108L299 .6" />
            <path class="sdc__stitch" d="M12 4.5L143.5 104.5Q150 109 156.5 104.5L288 4.5" />
            <path class="sdc__stitch" d="M5.5 14V194.5H294.5V14" />
          </svg>
          <span v-if="!picture" class="sdc__grain" aria-hidden="true" />
          <span v-if="seal" class="sdc__seal" aria-hidden="true">
            <span v-reveal="has('seal-stamp')" class="sdc__press" data-fx-stamp>
              <WaxSeal size="100%" :image="seal" />
              <span v-if="has('metal-glint')" class="fx-glint" :style="glint(seal)" />
            </span>
          </span>
          <p
            v-if="parts"
            class="sdc__date"
            :aria-label="`${parts.day} de ${parts.month} de ${parts.year}`"
          >
            <span class="sdc__day" data-text="date" aria-hidden="true">
              <FxText v-if="has('gold-leaf')" :text="`${parts.day} de ${parts.month}`" :effects="section.effects" :allow="['gold-leaf']" />
              <template v-else>{{ parts.day }} de {{ parts.month }}</template>
            </span>
            <span class="sdc__year" data-text="year" aria-hidden="true">{{ parts.year }}</span>
          </p>
        </div>
      </div>
    </div>

    <p v-if="parts" class="sdc__when" data-text="year">
      {{ parts.weekday }}<template v-if="time"> · {{ time }}</template>
    </p>
    <ul
      v-if="!left.isOver && section.countdown !== false"
      class="sdc__count"
      role="timer"
      :aria-label="`Faltan ${left.days} días`"
    >
      <li v-for="u in units" :key="u.label" class="sdc__unit">
        <span class="sdc__num" data-text="digits">{{ u.value }}</span>
        <span class="sdc__unit-label" data-text="units">{{ u.label }}</span>
      </li>
    </ul>
    <a
      v-if="calendarUrl"
      :href="calendarUrl"
      class="sdc__button inv-btn"
      data-text="button"
      target="_blank"
      rel="noopener"
    >
      <AppIcon name="calendar-plus" /> {{ button }}
    </a>
  </div>
</template>

<style scoped>
.sdc {
  --sdc-env: var(--color-envelope, var(--color-accent-strong, var(--color-primary)));
  --sdc-gold: var(--color-oro-claro, var(--color-oro, var(--color-accent-soft)));
  container-type: inline-size;
  display: grid;
  justify-items: center;
  gap: 0.9rem;
  max-width: 26rem;
  margin: 0 auto;
  padding-block: 0.4rem;
  text-align: center;
  color: var(--color-text);
}
.sdc__label {
  margin: 0;
  max-width: 18rem;
  font-family: var(--t-title-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.8rem * var(--t-title-size, 1));
  line-height: 1.9;
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--t-title-color, var(--color-text));
}
.sdc__stage {
  position: relative;
  width: 100%;
  padding: 10cqi 7cqi;
}
.sdc__sky {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}
.sdc__spark {
  position: absolute;
  animation: sdc-twinkle calc(3.4s * var(--motion-scale)) ease-in-out infinite;
}
.sdc__spark img {
  display: block;
  width: 100%;
  height: auto;
}
@keyframes sdc-twinkle {
  50% {
    opacity: 0.28;
  }
}

/* El sobre: quieto, apenas girado, con su sombra. */
.sdc__float {
  position: relative;
}
.sdc__press {
  --fx-delay: 0.5s;
  position: relative;
  display: block;
}
.sdc__press :deep(.seal) {
  display: block;
}
/* Con el brillo de metal y el de pan de oro a la vez, el degradado va en el texto mismo (si no,
   se pierde al llevar algo animado adentro). */
.invitation[data-metal] .sdc__day :deep(:is(.fxt:not(.fxt--gold-leaf), .fxt__base)) {
  background-image: linear-gradient(
    180deg,
    color-mix(in srgb, currentColor 40%, #fff) 0%,
    currentColor 40%,
    color-mix(in srgb, currentColor 72%, #000) 58%,
    color-mix(in srgb, currentColor 78%, #fff) 82%,
    currentColor 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
}
.sdc__day :deep(.fxt__gleam-text) {
  color: #fff8e1;
}
.sdc__envelope {
  container-type: inline-size;
  position: relative;
  aspect-ratio: 3 / 2;
  transform: rotate(calc(-5deg * var(--tilt-scale, 1)));
  box-shadow:
    0 2px 3px rgb(10 0 2 / 0.3),
    0 18px 28px -10px rgb(10 0 2 / 0.55);
}
.sdc__art {
  display: block;
  width: 100%;
  height: 100%;
}
.sdc__back {
  fill: color-mix(in srgb, var(--sdc-env) 92%, #000);
}
.sdc__side {
  fill: color-mix(in srgb, var(--sdc-env) 97%, #fff);
}
.sdc__side--right {
  fill: color-mix(in srgb, var(--sdc-env) 92%, #000);
}
.sdc__bottom {
  fill: var(--sdc-env);
}
.sdc__flap {
  fill: color-mix(in srgb, var(--sdc-env) 93%, #fff);
}
.sdc__fold-shade {
  fill: rgb(0 0 0 / 0.22);
}
.sdc__flap-shade {
  fill: rgb(0 0 0 / 0.3);
}
.sdc__glint {
  fill: none;
  stroke: color-mix(in srgb, var(--sdc-env) 62%, var(--sdc-gold));
  stroke-width: 0.8;
}
.sdc__stitch {
  fill: none;
  stroke: var(--sdc-gold);
  stroke-width: 1.8;
  stroke-linecap: round;
  stroke-dasharray: 0.01 5.2;
}
/* La fibra del papel, encima de todo el sobre. */
.sdc__grain {
  position: absolute;
  inset: 0;
  background: var(--sdc-tex) 0 0 / 16rem repeat;
  mix-blend-mode: soft-light;
  opacity: 0.7;
  pointer-events: none;
}
.sdc__date {
  position: absolute;
  inset: 57% 4cqi 5% 4cqi;
  display: grid;
  align-content: center;
  justify-items: center;
  gap: 1cqi;
  margin: 0;
}
.sdc__day {
  font-family: var(--t-date-font, var(--font-script));
  font-size: calc(13.5cqi * var(--t-date-size, 1));
  line-height: 1.05;
  white-space: nowrap;
  color: var(--t-date-color, var(--sdc-gold));
}
.sdc__year {
  font-family: var(--t-year-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(3.9cqi * var(--t-year-size, 1));
  letter-spacing: 0.5em;
  text-indent: 0.5em;
  color: var(--t-year-color, var(--sdc-gold));
}
.sdc__when {
  margin: 0;
  font-family: var(--t-year-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.74rem * var(--t-year-size, 1));
  letter-spacing: 0.28em;
  text-transform: uppercase;
  color: var(--t-year-color, var(--color-text));
}
.sdc__count {
  display: flex;
  justify-content: center;
  margin: 0;
  padding: 0;
  list-style: none;
}
.sdc__unit {
  display: grid;
  justify-items: center;
  min-width: 4.6rem;
  padding-inline: 0.4rem;
}
.sdc__unit + .sdc__unit {
  border-left: 1px solid color-mix(in srgb, var(--color-primary) 45%, transparent);
}
.sdc__num {
  font-family: var(--t-digits-font, var(--font-display));
  font-size: calc(1.8rem * var(--t-digits-size, 1));
  font-variant-numeric: tabular-nums lining-nums;
  line-height: 1.15;
  color: var(--t-digits-color, var(--color-text));
}
.sdc__unit-label {
  font-family: var(--t-units-font, var(--font-caps));
  font-size: calc(0.6rem * var(--t-units-size, 1));
  letter-spacing: 0.24em;
  text-transform: uppercase;
  color: var(--t-units-color, var(--color-text));
}
.sdc__button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.4rem;
  padding: 0.75rem 1.4rem;
  border: var(--btn-border, 1px solid currentColor);
  border-radius: var(--btn-radius, 2px);
  background: var(--btn-bg, transparent);
  font-family: var(--font-button, var(--font-caps));
  font-weight: 600;
  font-size: 0.72rem;
  letter-spacing: var(--btn-tracking, 0.2em);
  text-transform: var(--btn-case, uppercase);
  text-decoration: var(--btn-decoration, none);
  color: var(--t-button-color, var(--btn-color, var(--color-text)));
  box-shadow: var(--btn-shadow, none);
  clip-path: var(--btn-clip, none);
}
/* En foto: el sobre ya trae su forma y su sombra; la fecha va en la solapa de abajo. */
.sdc__envelope--photo {
  border-radius: 0.2rem;
}
.sdc__photo {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.sdc__envelope--photo .sdc__date {
  inset: 64% 4cqi 4% 4cqi;
}
/* La sombra solo en el año: bajo el día con brillo de metal (relleno transparente) lo apagaría. */
.sdc__envelope--photo .sdc__year {
  text-shadow: 0 1px 2px rgb(20 0 4 / 0.65);
}
.sdc__envelope--photo .sdc__day {
  font-size: calc(12.5cqi * var(--t-date-size, 1));
}
/* El lacre, en la punta de la solapa. */
.sdc__seal {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 17cqi;
  aspect-ratio: 1;
  translate: -50% -50%;
}
@media (prefers-reduced-motion: reduce) {
  .sdc__spark {
    animation: none;
  }
}
</style>
