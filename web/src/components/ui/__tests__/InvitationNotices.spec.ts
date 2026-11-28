import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { createInvitationContext, provideInvitationContext } from '@/composables/useInvitation'
import type { Invitation, InvitationNotice } from '@/types/invitation'
import InvitationNotices from '../InvitationNotices.vue'

const DRESS: InvitationNotice = { kind: 'vestimenta', text: 'All black' }
const PLACE: InvitationNotice = { kind: 'ubicacion', text: 'Revisa el salón' }

async function render(notices?: InvitationNotice[]) {
  const context = createInvitationContext('tok')
  context.invitation.value = { notices } as Invitation
  const wrapper = mount(
    defineComponent({
      setup() {
        provideInvitationContext(context)
        return () => h(InvitationNotices)
      },
    }),
  )
  await nextTick()
  await nextTick()
  return wrapper
}

describe('InvitationNotices', () => {
  beforeEach(() => {
    localStorage.clear()
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open')
    }
  })

  it('sin avisos no hay modal', async () => {
    expect((await render()).find('dialog').exists()).toBe(false)
  })

  it('un solo aviso: dibujo, OK y sin puntos', async () => {
    const wrapper = await render([DRESS])
    expect(wrapper.find('dialog').attributes('open')).toBeDefined()
    expect(wrapper.findAll('.notices__art svg')).toHaveLength(2)
    expect(wrapper.find('button').text()).toBe('OK')
    expect(wrapper.find('.notices__dots').exists()).toBe(false)
  })

  it('con varios avanza con Siguiente, llena el punto actual y cierra con OK', async () => {
    const wrapper = await render([DRESS, PLACE])
    const current = () =>
      wrapper.findAll('.notices__dot').map((dot) => dot.classes().includes('is-current'))
    expect(current()).toEqual([true, false])
    expect(wrapper.find('button').text()).toBe('Siguiente')

    await wrapper.find('button').trigger('click')
    expect(current()).toEqual([false, true])
    expect(wrapper.find('.notices__page.is-current').text()).toBe(PLACE.text)
    expect(wrapper.find('button').text()).toBe('OK')

    await wrapper.find('button').trigger('click')
    expect(wrapper.find('dialog').exists()).toBe(false)
    expect((await render([DRESS, PLACE])).find('dialog').exists()).toBe(false)
  })

  it('solo vuelve a salir el aviso que cambió', async () => {
    await (await render([DRESS])).find('button').trigger('click')
    const wrapper = await render([{ ...DRESS, text: 'Todo de negro' }, PLACE])
    expect(wrapper.findAll('.notices__page')).toHaveLength(2)
    expect(wrapper.text()).toContain('Todo de negro')
  })

  it('si no se llega al OK, vuelve a salir', async () => {
    await (await render([DRESS, PLACE])).find('button').trigger('click')
    expect((await render([DRESS, PLACE])).findAll('.notices__page')).toHaveLength(2)
  })

  it('Escape no lo cierra', async () => {
    const wrapper = await render([DRESS])
    const event = new Event('cancel', { cancelable: true })
    wrapper.find('dialog').element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
  })
})
