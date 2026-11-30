<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/ui/AppIcon.vue'
import FxText from '@/components/ui/FxText.vue'
import { useEvent } from '@/composables/useEvent'
import { vReveal } from '@/directives/reveal'
import { dateParts, hourMinute, time12h } from '@/services/dateFormatService'
import { decorOr } from '@/services/decorService'
import { ENGRAVED_ICONS, placeDrawing } from '@/services/engravedIconService'
import { placeCalendarUrl } from '@/services/locationService'
import type { EventLocation, ResolvedSection } from '@/types/event'

/**
 * Ubicación en boletos ("boleto"): arriba el rótulo (`titulo`) y un boleto de papel (`paper-card`:
 * con `tarjeta=perforado` lleva perforaciones y filete) por cada lugar: su foto si la tiene (con
 * varios lugares, el que no la trae lleva un dibujo de línea), la etiqueta en versalitas, el lugar
 * en caligrafía grande, la cuadrícula «día mes | hora» entre dos filetes, la dirección, los botones
 * «Cómo llegar» (`boton`) y, con `calendario`, «Agregar al calendario», y el año al pie. En el último
 * boleto asoma por la esquina de abajo el saxofón dorado (ranura `saxofon`, `imagen_saxofon`; sin
 * ella, `saxofon.webp` de la media o de los adornos compartidos; si no existe, no se deja hueco),
 * en el espacio del pie, sin tapar textos ni botones (el año va centrado). Mismos datos que `bolsillo`: los lugares de la
 * sección (o de la invitación) o, si no hay, el salón del evento. Quieto; con `entrada_alterna`
 * los boletos entran desde un lado y desde el otro. Sirve en cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event, resolveAsset } = useEvent()

const title = computed(() => props.section.title ?? 'La celebración será en')
const button = computed(() => props.section.button ?? 'Cómo llegar')
const sax = computed(() =>
  decorOr(props.section.decor, 'saxophone', resolveAsset.value('saxofon.webp')),
)

function dated(startsAt: string | null | undefined) {
  return startsAt ? dateParts(startsAt, event.value.timezone) : null
}
const calendar = (l: EventLocation) =>
  props.section.calendar ? placeCalendarUrl(l, event.value.title) : null

const places = computed(() => {
  const own = props.section.places ?? event.value.locations
  if (own.length >= 2) {
    return own.map((l) => ({
      label: l.label,
      name: l.name,
      address: l.address,
      maps: l.maps_url,
      photo: l.photo,
      drawing: l.photo ? null : ENGRAVED_ICONS[placeDrawing(l.kind, l.icon, l.label)],
      date: dated(l.starts_at ?? event.value.starts_at),
      time: l.time ? time12h(l.time) : null,
      calendarUrl: calendar(l),
    }))
  }
  // Uno solo: el lugar propio o el salón; sin hora propia, la del evento.
  const one = own[0]
  const v = event.value.venue
  const start = event.value.starts_at
  const startTime = start ? time12h(hourMinute(start, event.value.timezone)) : null
  return [
    {
      label: one?.label ?? '',
      name: one ? one.name : v.display_name || v.name,
      address: one ? one.address : [v.address, v.city].filter(Boolean).join(', '),
      maps: one ? one.maps_url : v.maps_url,
      photo: one?.photo ?? v.photo,
      drawing: null as string | null,
      date: dated(one?.starts_at ?? start),
      time: one?.time ? time12h(one.time) : startTime,
      calendarUrl: one ? calendar(one) : null,
    },
  ]
})
</script>

<template>
  <div class="lt">
    <p class="lt__heading" data-text="title"><FxText :text="title" :effects="section.effects" /></p>

    <div
      v-for="(p, i) in places"
      :key="i"
      v-reveal="section.effects.includes('slide-alternate')"
      :data-fx-slide="i % 2 ? 'right' : 'left'"
      class="lt__ticket"
      :class="{ 'lt__ticket--sax': !!sax && i === places.length - 1 }"
    >
      <div class="lt__frame">
        <article class="lt__card paper-card">
          <figure v-if="p.photo" class="lt__photo">
            <img :src="p.photo" :alt="p.name" class="lt__img fx-photo" loading="lazy" decoding="async" />
          </figure>
          <!-- eslint-disable-next-line vue/no-v-html -- dibujo constante del código, sin datos del evento -->
          <svg v-else-if="p.drawing" class="lt__drawing" viewBox="0 0 48 48" aria-hidden="true" v-html="p.drawing" />
          <p v-if="p.label" class="lt__label" data-text="label">{{ p.label }}</p>
          <h2 class="lt__name" data-text="place">{{ p.name }}</h2>

          <div v-if="p.date || p.time" class="lt__grid">
            <p v-if="p.date" class="lt__cell" data-text="detail">
              <span class="lt__day">{{ p.date.day }}</span>
              <span class="lt__month">{{ p.date.month }}</span>
            </p>
            <p v-if="p.time" class="lt__cell lt__cell--time" data-text="detail">{{ p.time }}</p>
          </div>

          <p v-if="p.address" class="lt__address" data-text="detail">{{ p.address }}</p>

          <div v-if="p.maps || p.calendarUrl" class="lt__buttons">
            <a
              v-if="p.maps"
              :href="p.maps"
              class="lt__button inv-btn"
              data-text="button"
              target="_blank"
              rel="noopener"
              :aria-label="`${button}: ${p.name}`"
            >
              <AppIcon name="location-dot" /> {{ button }}
            </a>
            <a
              v-if="p.calendarUrl"
              :href="p.calendarUrl"
              class="lt__button lt__button--calendar inv-btn"
              data-text="button"
              target="_blank"
              rel="noopener"
              :aria-label="`Agregar al calendario: ${p.name}`"
            >
              <AppIcon name="calendar-plus" /> Agregar al calendario
            </a>
          </div>

          <div class="lt__foot">
            <p v-if="p.date" class="lt__year" data-text="detail">{{ p.date.year }}</p>
          </div>
        </article>
      </div>
      <img
        v-if="sax && i === places.length - 1"
        :src="sax"
        alt=""
        class="lt__sax"
        draggable="false"
        loading="lazy"
        decoding="async"
      />
    </div>
  </div>
</template>

<style scoped>
.lt {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.6rem;
  max-width: 24rem;
  margin: 0 auto;
  padding-block: 0.4rem;
  text-align: center;
}
.lt__heading {
  margin: 0;
  justify-self: center;
  max-width: 18rem;
  font-family: var(--t-title-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.8rem * var(--t-title-size, 1));
  line-height: 1.9;
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  text-transform: uppercase;
  color: var(--t-title-color, var(--color-text));
}
.lt__ticket {
  position: relative;
  width: 100%;
  max-width: 21rem;
  justify-self: center;
}
.lt__ticket--sax {
  margin-bottom: 1.6rem;
}
.lt__frame {
  /* la máscara del boleto recorta la sombra de afuera: va en este envoltorio */
  filter: drop-shadow(0 1px 1px rgb(20 0 4 / 0.22)) drop-shadow(0 14px 18px rgb(20 0 4 / 0.34));
}
.lt__card {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 0.75rem;
  padding: 2.2rem 1.5rem 1.9rem;
  color: var(--color-text);
  background: var(--color-paper, var(--color-surface));
}
.lt__photo {
  width: 100%;
  margin: 0 0 0.3rem;
  padding: 0.3rem;
  border: 1px solid color-mix(in srgb, var(--color-oro, var(--color-accent)) 70%, transparent);
}
.lt__img {
  display: block;
  width: 100%;
  aspect-ratio: 4 / 3;
  object-fit: cover;
}
.lt__drawing {
  width: 38%;
  height: auto;
  overflow: visible;
  fill: none;
  stroke: var(--color-primary);
  stroke-width: 0.9;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.lt__label {
  margin: 0;
  font-family: var(--t-label-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.7rem * var(--t-label-size, 1));
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  text-transform: uppercase;
  color: var(--t-label-color, var(--color-text));
}
.lt__name {
  margin: 0;
  max-width: 100%;
  font-family: var(--t-place-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.3rem, 12.5cqi, 3rem) * var(--t-place-size, 1));
  line-height: 1.12;
  text-wrap: balance;
  overflow-wrap: anywhere;
  color: var(--t-place-color, var(--color-primary));
}
/* La cuadrícula del boleto: dos filetes y, con día y hora, una división al centro. */
.lt__grid {
  display: grid;
  grid-auto-flow: column;
  grid-auto-columns: minmax(0, 1fr);
  width: 100%;
  margin-block: 0.2rem;
  border-block: 1px solid color-mix(in srgb, var(--color-text) 35%, transparent);
}
.lt__cell {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: center;
  align-content: center;
  gap: 0 0.45rem;
  min-height: 4.2rem;
  margin: 0;
  padding: 0.5rem 0.3rem;
  color: var(--t-detail-color, var(--color-text));
}
.lt__cell + .lt__cell {
  border-left: 1px solid color-mix(in srgb, var(--color-text) 35%, transparent);
}
.lt__day {
  font-family: var(--t-detail-font, var(--font-script));
  font-size: calc(2.5rem * var(--t-detail-size, 1));
  line-height: 1;
}
.lt__month {
  font-family: var(--t-detail-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.7rem * var(--t-detail-size, 1));
  letter-spacing: 0.2em;
  text-transform: uppercase;
}
.lt__cell--time {
  font-family: var(--t-detail-font, var(--font-script));
  font-size: calc(1.9rem * var(--t-detail-size, 1));
  line-height: 1.1;
  white-space: nowrap;
}
.lt__address {
  margin: 0;
  max-width: 16rem;
  font-family: var(--t-detail-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.74rem * var(--t-detail-size, 1));
  line-height: 1.8;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  text-wrap: balance;
  color: var(--t-detail-color, var(--color-text));
}
.lt__buttons {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.6rem;
  width: fit-content;
  max-width: 100%;
  margin-top: 0.3rem;
}
.lt__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.7rem 0.8rem;
  border: var(--btn-border, 1px solid currentColor);
  border-radius: var(--btn-radius, 2px);
  background: var(--btn-bg, transparent);
  font-family: var(--font-button, var(--font-caps));
  font-weight: 600;
  font-size: clamp(0.6rem, 3cqi, 0.68rem);
  letter-spacing: var(--btn-tracking, 0.18em);
  text-transform: var(--btn-case, uppercase);
  text-decoration: var(--btn-decoration, none);
  color: var(--t-button-color, var(--btn-color, var(--color-text)));
  box-shadow: var(--btn-shadow, none);
  clip-path: var(--btn-clip, none);
}
.lt__foot {
  display: grid;
  place-items: center;
  width: 100%;
}
.lt__year {
  margin: 0.3rem 0 0;
  font-family: var(--t-detail-font, var(--font-script));
  font-size: calc(1.5rem * var(--t-detail-size, 1));
  line-height: 1.2;
  color: var(--t-detail-color, var(--color-primary));
}
/*
 * El saxofón, chico, asoma por la esquina de abajo a la derecha del último boleto; el año sigue
 * centrado. El pie le guarda su alto (4rem más el relleno de abajo, 1.9rem ≥ lo que sube desde la
 * orilla: 7rem − 1.4rem), así no tapa textos ni botones.
 */
.lt__ticket--sax .lt__foot {
  min-height: 4rem;
}
.lt__sax {
  position: absolute;
  right: -0.7rem;
  bottom: -1.4rem;
  width: 27%;
  height: 7rem;
  object-fit: contain;
  object-position: right bottom;
  transform: rotate(calc(5deg * var(--tilt-scale, 1)));
  filter: drop-shadow(0 6px 6px rgb(20 0 4 / 0.35));
  pointer-events: none;
}
</style>
