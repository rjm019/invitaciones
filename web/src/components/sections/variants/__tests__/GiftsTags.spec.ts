import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { computed, defineComponent, h, nextTick } from 'vue'
import { provideEvent } from '@/composables/useEvent'
import type { EventConfig, ResolvedSection } from '@/types/event'
import GiftsTags from '../GiftsTags.vue'

const STORE = { name: 'Liverpool', store: 'liverpool', note: 'Mesa de regalos', url: 'https://example.com/mesa', event_number: '51234' }
const BANK = { title: 'Datos bancarios', text: '', bank: 'Banco', account: '000000000000000000', holder: 'Nombre', box: false, hidden: false, private: true }
const HIDDEN = { title: 'Lluvia de sobres', text: '', bank: '', account: '', holder: '', box: false, hidden: true, private: false }

function render(theme: string, envelope: unknown = null) {
  return mount(
    defineComponent({
      setup() {
        provideEvent({
          event: computed(() => ({ theme, gifts: { stores: [STORE], envelope } }) as unknown as EventConfig),
          resolveAsset: computed(() => (path?: string | null) => path ?? null),
        })
        return () =>
          h(GiftsTags, {
            section: { id: 'g', title: 'Tu presencia es mi mejor regalo', text: 'Un detalle', decor: {}, effects: [] } as unknown as ResolvedSection,
          })
      },
    }),
    { attachTo: document.body },
  )
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('GiftsTags', () => {
  it('en encaje sigue siendo la etiqueta de siempre', () => {
    const w = render('encaje')
    expect(w.find('.tagf').exists()).toBe(false)
    expect(w.find('.tag').exists()).toBe(true)
  })

  it('en seda cuelga del listón por su ojal y gira al tocarla', async () => {
    const w = render('seda')
    expect(w.find('.tagf__eyelet').attributes('data-thread-front')).toBeDefined()
    expect(w.find('.tagf__face--front').text()).toContain('Tu presencia es mi mejor regalo')
    expect(w.find('.tagf__face--front').text()).toContain('Mesa de regalos · Liverpool')
    expect(w.find('.tagf__card').classes()).not.toContain('is-open')
    await w.find('.tagf__face--front').trigger('click')
    await nextTick()
    expect(w.find('.tagf__card').classes()).toContain('is-open')
    expect(w.find('.tagf__face--back').text()).toContain('51234')
    expect(w.find('.tagf__face--back .tagf__copy').exists()).toBe(true)
    expect(w.find('.tagf__face--back a').attributes('href')).toBe('https://example.com/mesa')
    await w.find('.tagf__face--back').trigger('click')
    expect(w.find('.tagf__card').classes()).not.toContain('is-open')
  })

  it('los datos bancarios solo salen si el servidor los mandó (enlace personal)', async () => {
    const personal = render('seda', BANK)
    expect(personal.findAll('.tagf')).toHaveLength(2)
    expect(personal.text()).toContain('0000')
    personal.unmount()
    const general = render('seda', HIDDEN)
    expect(general.text()).toContain('vienen en tu invitación personal')
    expect(general.text()).not.toContain('000000')
    expect(general.findAll('.tagf__toggle')).toHaveLength(1)
  })
})
