<script setup lang="ts">
import { onBeforeUnmount, onMounted, shallowRef } from 'vue'
import { spriteStats } from '@/composables/useArtSprites'
import { createStallMeter } from '@/services/stallMeterService'

/**
 * Recuadro de medición para el celular: solo se monta con `?medir=1` en la dirección.
 * Muestra cuándo quedó lista la invitación, cuadros por segundo, el atasco más largo, el
 * tiempo atascado y los elementos de la página. Un toque lo pone en ceros.
 */
const meter = createStallMeter()
const readyAt = shallowRef(0)
const fps = shallowRef(0)
const longest = shallowRef(0)
const stalled = shallowRef(0)
const elements = shallowRef(0)
const sprites = shallowRef({ baked: 0, inline: 0, pending: 0 })

let frame = 0
let timer: ReturnType<typeof setInterval> | undefined

function tick(time: number) {
  meter.push(time)
  frame = requestAnimationFrame(tick)
}

function refresh() {
  const stats = meter.stats()
  fps.value = Math.round(stats.fps)
  longest.value = Math.round(stats.longestStall)
  stalled.value = Math.round(stats.stalledTime)
  elements.value = document.querySelectorAll('*').length
  sprites.value = spriteStats()
}

function reset() {
  meter.reset()
  refresh()
}

onMounted(() => {
  // Se monta cuando la invitación queda lista: el reloj de la página cuenta desde que se abrió.
  readyAt.value = performance.now()
  frame = requestAnimationFrame(tick)
  timer = setInterval(refresh, 500)
  refresh()
})

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  clearInterval(timer)
})
</script>

<template>
  <div class="perf-meter" role="status" @click="reset">
    <div>lista en {{ (readyAt / 1000).toFixed(1) }} s</div>
    <div>{{ fps }} cuadros/s</div>
    <div>atasco más largo {{ longest }} ms</div>
    <div>tiempo atascado {{ stalled }} ms</div>
    <div>{{ elements }} elementos</div>
    <div>estampas: {{ sprites.baked }} horneadas, {{ sprites.inline }} en línea</div>
    <div class="perf-meter__hint">toca para poner en ceros</div>
  </div>
</template>

<style scoped>
.perf-meter {
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 9999;
  padding: 6px 8px;
  border-radius: 6px;
  background: rgb(0 0 0 / 78%);
  color: #fff;
  font:
    11px/1.35 ui-monospace,
    monospace;
  pointer-events: auto;
}

.perf-meter__hint {
  opacity: 0.6;
}
</style>
