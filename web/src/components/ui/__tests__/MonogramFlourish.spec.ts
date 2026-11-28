import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import MonogramFlourish from '../MonogramFlourish.vue'

describe('MonogramFlourish', () => {
  it('por defecto es fino: las iniciales en versalitas sobre una línea con rombo, sin floreos', () => {
    const wrapper = mount(MonogramFlourish, { props: { initials: 'X V' } })
    const svg = wrapper.find('svg')
    expect(svg.classes()).toContain('monoflourish--fine')
    expect(svg.attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('.monoflourish__caps').text()).toBe('XV')
    expect(wrapper.find('.monoflourish__gem').exists()).toBe(true)
    expect(wrapper.find('.monoflourish__hand').exists()).toBe(false)
  })

  it('con variant="flourish" la X va en trazos propios y la segunda en serif, decorativo por defecto', () => {
    const wrapper = mount(MonogramFlourish, { props: { initials: 'X V', variant: 'flourish' } })
    const svg = wrapper.find('svg')
    expect(svg.attributes('aria-hidden')).toBe('true')
    expect(svg.attributes('role')).toBeUndefined()
    expect(wrapper.findAll('.monoflourish__script')).toHaveLength(0)
    expect(wrapper.findAll('.monoflourish__hand path').length).toBeGreaterThan(4)
    expect(wrapper.find('.monoflourish__serif').text()).toBe('V')
  })

  it('con variant="flourish", otra primera letra usa la fuente script', () => {
    const wrapper = mount(MonogramFlourish, { props: { initials: 'E V', variant: 'flourish' } })
    expect(wrapper.find('.monoflourish__script').text()).toBe('E')
    expect(wrapper.find('.monoflourish__hand').exists()).toBe(false)
  })

  it('con decorative=false es una imagen con etiqueta y respeta el tamaño', () => {
    const wrapper = mount(MonogramFlourish, {
      props: { initials: 'X V', decorative: false, size: '160px' },
    })
    const svg = wrapper.find('svg')
    expect(svg.attributes('role')).toBe('img')
    expect(svg.attributes('aria-label')).toBe('Monograma X V')
    expect(svg.attributes('style')).toContain('160px')
  })

  it('sin iniciales ni invitación no pinta nada', () => {
    expect(mount(MonogramFlourish).find('svg').exists()).toBe(false)
  })
})
