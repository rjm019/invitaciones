import type { SheetDef } from '@/types/event'

/** Un tramo de la página: un pliego con sus secciones seguidas, o una sección suelta (sheet null). */
export interface SheetRun<T> {
  sheet: SheetDef | null
  sections: T[]
}

/** Giro por defecto: alterna −0.8° y +0.8° según la posición del pliego. */
export const DEFAULT_TILT = 0.8

/**
 * Agrupa la lista ordenada de secciones visibles en tramos. Secciones seguidas con el mismo
 * `sheet_group` existente van juntas en un pliego; las que no tienen o cuyo id no existe van
 * sueltas (un tramo por sección). Un pliego sin `tilt` recibe el giro alterno.
 */
export function groupSheets<T extends { sheet_group?: string }>(
  sections: T[],
  sheets: SheetDef[] | undefined,
): SheetRun<T>[] {
  const byId = new Map((sheets ?? []).map((s) => [s.id, s]))
  const runs: SheetRun<T>[] = []
  let position = 0
  for (const section of sections) {
    const def = section.sheet_group ? byId.get(section.sheet_group) : undefined
    const last = runs[runs.length - 1]
    if (def && last?.sheet?.id === def.id) {
      last.sections.push(section)
    } else if (def) {
      const tilt = def.tilt ?? (position % 2 === 0 ? -DEFAULT_TILT : DEFAULT_TILT)
      position++
      runs.push({ sheet: { ...def, tilt }, sections: [section] })
    } else {
      runs.push({ sheet: null, sections: [section] })
    }
  }
  return runs
}
