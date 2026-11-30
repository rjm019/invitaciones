<script setup lang="ts">
import { computed } from 'vue'
import FxText from '@/components/ui/FxText.vue'
import WaxSeal from '@/components/ui/WaxSeal.vue'
import { useCountdown } from '@/composables/useCountdown'
import { useEvent } from '@/composables/useEvent'
import { vReveal } from '@/directives/reveal'
import { pad2 } from '@/services/countdownService'
import { decorOr } from '@/services/decorService'
import type { ResolvedSection } from '@/types/event'

/**
 * Cuenta regresiva en lacres ("lacres"): el título en caligrafía y cuatro lacres de oro (en dos
 * filas; a lo ancho, en una), cada uno con su número como grabado en la cera y la unidad debajo.
 * El lacre es el de la invitación sin su monograma ni su cartela: se pinta una sola vez (sus datos
 * no cambian y va en su propia capa), así que cada segundo solo cambia el número, que entra con
 * opacity y transform. useCountdown no escribe mientras la sección está lejos de la pantalla.
 * Al llegar el día, «¡Hoy es el gran día!». Con la ranura `lacre` (un lacre liso en foto) los
 * cuatro son esa foto y el número va en relieve encima. Efectos: `lacre_estampado` (cada lacre cae
 * y rebota, uno tras otro) y `destello` (reflejo sobre dos de los lacres en foto). Sirve en
 * cualquier tema.
 */
const props = defineProps<{ section: ResolvedSection }>()
const { event } = useEvent()
const left = useCountdown(() => event.value.starts_at)
const seal = computed(() => decorOr(props.section.decor, 'seal', null))
const has = (effect: string) => props.section.effects.includes(effect)
const glint = (src: string, i: number) => ({
  '--fx-glint-mask': `url(${JSON.stringify(src)})`,
  '--fx-delay': `${i * 0.7}s`,
})

const title = computed(() => props.section.title ?? 'Faltan')
const units = computed(() => [
  { key: 'days', value: String(left.value.days), label: 'Días' },
  { key: 'hours', value: pad2(left.value.hours), label: 'Horas' },
  { key: 'minutes', value: pad2(left.value.minutes), label: 'Minutos' },
  { key: 'seconds', value: pad2(left.value.seconds), label: 'Segundos' },
])
</script>

<template>
  <div class="cs">
    <h2 class="cs__title" data-text="title"><FxText :text="title" :effects="section.effects" /></h2>

    <p v-if="left.isOver" class="cs__today">¡Hoy es el gran día!</p>
    <div v-else class="cs__seals" :class="{ 'cs__seals--photo': seal }" role="timer" aria-live="off">
      <div v-for="(u, i) in units" :key="u.key" class="cs__unit" data-cascade>
        <div
          v-reveal="has('seal-stamp')"
          class="cs__coin"
          data-fx-stamp
          :style="has('seal-stamp') ? { '--fx-delay': `${i * 0.2}s` } : undefined"
        >
          <span class="cs__wax" aria-hidden="true">
            <!-- `icon` hace que se pinte aun sin iniciales; el signo y la cartela se ocultan abajo -->
            <WaxSeal tone="gold" size="100%" :seed="`cuenta-${u.key}`" icon="play" :image="seal" />
            <!-- Solo en dos lacres en diagonal: cuatro reflejos pesan demasiado en el celular. -->
            <span v-if="seal && has('metal-glint') && i % 3 === 0" class="fx-glint" :style="glint(seal, i)" />
          </span>
          <span
            :key="u.value"
            class="cs__num"
            :class="{ 'is-long': u.value.length > 2 }"
            data-text="digits"
            >{{ u.value }}</span
          >
        </div>
        <span class="cs__label" data-text="units">{{ u.label }}</span>
      </div>
    </div>

    <p v-if="section.text" class="cs__text" data-text="text">{{ section.text }}</p>
  </div>
</template>

<style scoped>
.cs {
  container-type: inline-size;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 1.3rem;
  max-width: 34rem;
  margin: 0 auto;
  padding-block: 0.4rem;
  text-align: center;
  color: var(--color-text);
}
.cs__title {
  margin: 0;
  font-family: var(--t-title-font, var(--font-script));
  font-weight: 400;
  font-size: calc(clamp(2.5rem, 13cqi, 3.4rem) * var(--t-title-size, 1));
  line-height: 1.15;
  text-wrap: balance;
  color: var(--t-title-color, var(--color-primary));
}
.cs__seals {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1.3rem 1.4rem;
  width: min(100%, 18.5rem);
}
.cs__unit {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  gap: 0.55rem;
}
.cs__coin {
  container-type: inline-size;
  position: relative;
  width: 100%;
  max-width: 8.4rem;
  aspect-ratio: 1;
}
/* El lacre en su propia capa: cambiar el número no vuelve a pintar su filtro. */
.cs__wax {
  position: relative;
  display: block;
  transform: translateZ(0);
  will-change: transform;
}
/* Lacre liso: fuera el signo y la cartela; queda el anillo de perlas. */
.cs__wax :deep(.seal) {
  display: block;
}
.cs__wax :deep(.seal__icon),
.cs__wax :deep(.seal__relief > g) {
  display: none;
}
/* El número, hundido en la cera: tinta oscura con un filo de luz abajo. */
.cs .cs__num[data-text='digits'] {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  margin: 0;
  padding: 0;
  background-image: none;
  -webkit-text-fill-color: currentColor;
  font-family: var(--t-digits-font, var(--font-serif));
  font-weight: 700;
  font-size: calc(33cqi * var(--t-digits-size, 1));
  line-height: 1;
  font-variant-numeric: lining-nums tabular-nums;
  color: var(
    --t-digits-color,
    color-mix(in srgb, var(--seal-gold, var(--color-oro, #b08d57)) 28%, #1d0d00)
  );
  text-shadow:
    0 1px 0 rgb(255 243 208 / 0.75),
    0 -1px 0 rgb(60 35 0 / 0.3);
  animation: cs-tick calc(0.55s * var(--motion-scale)) ease-out;
}
.cs .cs__num.is-long[data-text='digits'] {
  font-size: calc(27cqi * var(--t-digits-size, 1));
}
.cs__label {
  font-family: var(--t-units-font, var(--font-caps));
  font-weight: 600;
  font-size: calc(0.7rem * var(--t-units-size, 1));
  letter-spacing: 0.3em;
  text-indent: 0.3em;
  text-transform: uppercase;
  color: var(--t-units-color, var(--color-text));
}
.cs__today,
.cs__text {
  max-width: 22rem;
  margin: 0;
  font-family: var(--t-text-font, var(--font-serif));
  font-size: calc(1.15rem * var(--t-text-size, 1));
  line-height: 1.55;
  text-wrap: balance;
  color: var(--t-text-color, var(--color-text));
}
@keyframes cs-tick {
  from {
    opacity: 0.25;
    transform: translateY(-0.14em);
  }
  to {
    opacity: 1;
    transform: none;
  }
}
/* En foto: cada lacre girado distinto (se notan menos iguales) y el número con más relieve. */
.cs__seals--photo .cs__unit:nth-child(2) .cs__wax :deep(.seal) {
  rotate: 105deg;
}
.cs__seals--photo .cs__unit:nth-child(3) .cs__wax :deep(.seal) {
  rotate: 220deg;
}
.cs__seals--photo .cs__unit:nth-child(4) .cs__wax :deep(.seal),
.cs__seals--photo .cs__unit:nth-child(4) .fx-glint {
  rotate: 310deg;
}
.cs .cs__seals--photo .cs__num[data-text='digits'] {
  font-size: calc(31cqi * var(--t-digits-size, 1));
  color: var(--t-digits-color, #3a1c02);
  text-shadow:
    0 1px 0 rgb(255 240 196 / 0.85),
    0 -1px 1px rgb(50 25 0 / 0.45),
    0 0 6px rgb(255 232 170 / 0.45);
}
.cs .cs__seals--photo .cs__num.is-long[data-text='digits'] {
  font-size: calc(25cqi * var(--t-digits-size, 1));
}
/* Con sitio, los cuatro en una fila. */
@container (min-width: 30rem) {
  .cs__seals {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    width: 100%;
  }
}
@media (prefers-reduced-motion: reduce) {
  .cs .cs__num[data-text='digits'] {
    animation: none;
  }
}
</style>
