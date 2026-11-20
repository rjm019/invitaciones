import { describe, expect, it, vi } from 'vitest'
import { createSpriteBaker, type SpriteLoaders } from '../useArtSprites'

function loaders(overrides: Partial<SpriteLoaders> = {}): SpriteLoaders & { rasterize: ReturnType<typeof vi.fn> } {
  let n = 0
  return {
    rasterize: vi.fn(async () => `blob:fake/${++n}`),
    revoke: vi.fn(),
    idle: () => Promise.resolve(),
    ...overrides,
  } as SpriteLoaders & { rasterize: ReturnType<typeof vi.fn> }
}
const job = () => ({ svg: '<svg/>', width: 10, height: 10 })

describe('createSpriteBaker', () => {
  it('la primera que pide una clave es la dueña; las demás la ven pedida', async () => {
    const baker = createSpriteBaker(loaders())
    expect(baker.claim('a', job)).toBe(true)
    expect(baker.claim('a', job)).toBe(false)
    expect(baker.stateOf('a')?.status).toBe('pending')
    await baker.whenSettled()
    expect(baker.stateOf('a')).toEqual({ status: 'ready', url: 'blob:fake/1' })
  })

  it('hornea de una en una, en orden, cediendo el hilo entre piezas', async () => {
    const order: string[] = []
    const l = loaders({
      idle: () => {
        order.push('idle')
        return Promise.resolve()
      },
      rasterize: vi.fn(async (svg: string) => {
        order.push(svg)
        return `blob:${svg}`
      }),
    })
    const baker = createSpriteBaker(l)
    baker.claim('a', () => ({ svg: 'A', width: 1, height: 1 }))
    baker.claim('b', () => ({ svg: 'B', width: 1, height: 1 }))
    await baker.whenSettled()
    expect(order).toEqual(['idle', 'A', 'idle', 'B'])
  })

  it('si la fuente ya no está (job nulo) la clave vuelve a quedar libre', async () => {
    const baker = createSpriteBaker(loaders())
    baker.claim('a', () => null)
    await baker.whenSettled()
    expect(baker.stateOf('a')).toBeUndefined()
    expect(baker.claim('a', job)).toBe(true)
  })

  it('si hornear falla la clave queda fallida y se cuenta en línea', async () => {
    const baker = createSpriteBaker(loaders({ rasterize: vi.fn().mockRejectedValue(new Error('x')) }))
    baker.claim('a', job)
    await baker.whenSettled()
    expect(baker.stateOf('a')?.status).toBe('failed')
    expect(baker.stats()).toEqual({ baked: 0, inline: 1, pending: 0 })
  })

  it('whenSettled espera lo retenido y lo pendiente; sin nada se resuelve ya', async () => {
    const baker = createSpriteBaker(loaders())
    await baker.whenSettled()
    const release = baker.hold()
    let done = false
    void baker.whenSettled().then(() => (done = true))
    await Promise.resolve()
    expect(done).toBe(false)
    release()
    await Promise.resolve()
    expect(done).toBe(true)
  })

  it('cuenta las horneadas', async () => {
    const baker = createSpriteBaker(loaders())
    baker.claim('a', job)
    baker.claim('b', job)
    await baker.whenSettled()
    expect(baker.stats()).toEqual({ baked: 2, inline: 0, pending: 0 })
  })
})
