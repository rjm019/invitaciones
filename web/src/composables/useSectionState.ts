import { inject, provide, type InjectionKey, type Ref } from 'vue'

/** Lo que una sección comparte con lo que lleva adentro. */
export interface SectionState {
  /** La sección está cerca de la pantalla (lejos, lo que se anima solo puede pausarse). */
  near: Readonly<Ref<boolean>>
}

const KEY: InjectionKey<SectionState> = Symbol('section-state')

export function provideSectionState(state: SectionState): void {
  provide(KEY, state)
}

/** null fuera de una sección. */
export function useSectionState(): SectionState | null {
  return inject(KEY, null)
}
