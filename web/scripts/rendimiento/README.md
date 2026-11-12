# Rendimiento: medir y comparar

Guiones de desarrollo para comprobar que un cambio de rendimiento mejora los números **sin cambiar el diseño**. Corren en la imagen local `capturas-landing:local` (Chromium y `puppeteer-core`), en la red del contenedor `web`.

```bash
# desde la raíz del repo; SALIDA es una carpeta fuera del repo
correr() {
  docker run --rm --network container:invitaciones-web-1 \
    -v "$PWD/web/scripts/rendimiento":/guiones:ro -v "$SALIDA":/salida \
    capturas-landing:local sh -c 'cp /guiones/*.mjs /work/ && cd /work && node "$@"' sh "$@"
}

correr medir.mjs baby-shower-emilia
correr comparar.mjs capturar baby-shower-emilia /salida/antes
# …cambio…
correr comparar.mjs capturar baby-shower-emilia /salida/despues
correr comparar.mjs diff /salida/antes /salida/despues
```

- `medir.mjs`: elementos, animaciones corriendo, secciones en pausa, cuadros por segundo y trabajo del hilo principal. El contenedor pinta por software: sirve para comparar, no como valor absoluto.
- `comparar.mjs`: una captura por sección con el reloj fijo y las animaciones congeladas en tiempos fijos; `diff` da la diferencia pixel a pixel.

Umbrales: un cambio que no toca el dibujo debe dar 0 %. Al pasar piezas animadas a capas propias se acepta media ≤ 2/255 y más de 32 en ≤ 0.6 % de los pixeles (el grano cae hasta medio pixel corrido), y se revisan las capturas a ojo.
