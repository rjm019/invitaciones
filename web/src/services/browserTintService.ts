/**
 * Color de las barras del navegador del celular. Una página no puede ocultarlas, pero sí
 * fundirlas con lo que muestra: Safari las toma del fondo de la página (y del elemento fijo que
 * toca la orilla) y los demás navegadores, de `theme-color`.
 * Devuelve la función que deja todo como estaba.
 */
export function tintBrowser(doc: Document, color: string): () => void {
  if (!color || color === 'transparent' || color === 'rgba(0, 0, 0, 0)') return () => undefined
  const roots = [doc.documentElement, doc.body]
  const before = roots.map((el) => el.style.backgroundColor)
  roots.forEach((el) => (el.style.backgroundColor = color))

  const found = doc.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
  const meta = found ?? doc.head.appendChild(doc.createElement('meta'))
  const content = found?.getAttribute('content') ?? ''
  meta.setAttribute('name', 'theme-color')
  meta.setAttribute('content', color)

  return () => {
    roots.forEach((el, i) => (el.style.backgroundColor = before[i] ?? ''))
    if (found) meta.setAttribute('content', content)
    else meta.remove()
  }
}
