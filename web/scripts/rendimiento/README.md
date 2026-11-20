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
- `perfil.mjs <slug> [--cpu=4] [--exigir "clave<=valor,…"]`: imprime el detalle por sección y una línea `RESUMEN {json}` con `fuera` (animaciones fuera del compositor), `reposo` y `ocupado` (máximo entre secciones, hilo principal sin que nadie pida cuadros), `elementos`, `filtros`, `filtroMP` y `capasMB` (lo que pesa en iPhone, a 3x) y, con `--cpu`, `bajar`, `largos` y `lista`. Con `--exigir` sale con 1 si una clave pasa de su tope. Tarda varios minutos con `--cpu`.
- `comun.mjs`: `lanzar()`, `abrirPortada()` y `sleep`, que comparten los guiones.
- `comparar.mjs`: una captura por sección con el reloj fijo y las animaciones congeladas en tiempos fijos; `diff` da la diferencia pixel a pixel.

Umbrales: un cambio que no toca el dibujo debe dar 0 %. Al pasar piezas animadas a capas propias se acepta media ≤ 2/255 y más de 32 en ≤ 0.6 % de los pixeles (el grano cae hasta medio pixel corrido), y se revisan las capturas a ojo.

## Medidor en el iPhone

Con `?medir=1` en la dirección (`http://<ip-de-la-mac>:4173/e/baby-shower-emilia?medir=1`, con `docker compose --profile vista-previa up -d preview`) aparece un recuadro con `lista en X s`, cuadros/s, atasco más largo, tiempo atascado y elementos; un toque lo pone en ceros. Se baja toda la página y se anotan lista, atasco más largo y tiempo atascado. Sin `?medir=1` no se descarga.

## Hoy (base, `baby-shower-emilia`, antes de la etapa 1)

| Qué | Hoy |
|---|---|
| Hilo principal en reposo | 12 a 53 cuadros/s; 43 a 116 % ocupado |
| Bajar toda la página ya montada, CPU ÷4 | 943 s; peor cuadro 17.9 s |
| Elementos | 4 666 al cargar; 15 577 recorrida |
| Grupos con filtro de acuarela | 1 194 |
| Animaciones fuera del compositor | 4 (`fab-curl`, `fab-daisy`, `qc__star`, `lpa__dot`) |
