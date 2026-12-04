# Bodas de ejemplo

Invitaciones **regulares** (no muestras): sin `demo`, con panel y clave; la confirmación, las dedicatorias, la trivia y el álbum sí se guardan. Datos ficticios; fotos libres (CC0, `CREDITOS.md`).

| Evento | Tema | Qué es |
|---|---|---|
| `boda-isabella-mateo` | `lacre` | Isabella & Mateo, 23-oct-2027, San Miguel de Allende: papelería fina con todas las secciones del tema, trivia y álbum |
| `boda-isabella-mateo-encaje` | `encaje` | La versión en encaje (salvia y marfil, todas las secciones, trivia y álbum); antes era la muestra `demo-boda-encaje` |
| `boda-mariana-diego` | `fiesta` | Mariana & Diego, 13-nov-2027, Guanajuato: fiesta mexicana colorida (papel picado, mariachis, talavera, lotería, piñata), 16 secciones sin música propia (Spotify) |
| `baby-shower-emilia` | `arrullo` | No es boda, pero vive aquí con las demás: baby shower de Emilia (papás Sofía y Andrés), sábado 20-feb-2027, Querétaro: moño que se desata, carriola, gansito, tendedero de ropita, cajas de regalo, trivia y deseos para la bebé; 18 secciones, fotos de bebé sin rostros en `media-arrullo/` (créditos en `CREDITOS-arrullo.md`) y sin fuente de música (se pone en el gestor) |
| `xv-valentina` | `seda` | No es boda: los XV de Valentina, sábado 13-mar-2027, Puebla. Es el mismo diseño de los XV de Annie (sobre con forro, peonías, lacre, itinerario con dibujos, cintas de colores, pliegos rosas), con datos ficticios; 18 secciones, fotos de quinceañera de Pexels en `media-seda/` (créditos en `CREDITOS-seda.md`); las peonías y el lacre son piezas del tema, no las del cliente. Sin canción: el MP3 se sube en el gestor |
| `xv-bianca` | `vino` | No es boda: los XV de Bianca Morales, sábado 17-abr-2027, Querétaro. Es el mismo diseño de los XV de Betzabe (borgoña, marfil y oro, tiara, saxofón, lacre con la «B», estrellas), con datos ficticios; 18 secciones, fotos de una sesión de quinceañera de Pexels en `media-vino/` (créditos en `CREDITOS-vino.md`). Sin la cubierta del sobre en manos (era de la clienta) ni canción (el MP3 se sube en el gestor) |
| `cumple-carlota` | `rodeo` | No es boda: el cumple 3 de Carlota, sábado 20-mar-2027, Tequisquiapan. Es el mismo diseño del cumple de Madison (sobre vaquero rosa sobre vichy, placa con el nombre, letrero, reata, botas, cartel y banderines) con datos ficticios. Formato corto de 8 secciones y **sin confirmación** (`rsvp_modo=off`): no lleva enlaces personales y se comparte solo `/e/cumple-carlota`. Fotos libres en `media-rodeo/`: la misma niña de Pexels en el sobre y al abrirlo, y una galería sin rostros (créditos en `CREDITOS-rodeo.md`). Sin canción: el MP3 se sube en el gestor |

- Armar en local: `python3 deploy/bodas-ejemplo/armar.py` (arma las siete; escribe en `eventos/`, fuera de git) y luego `docker compose exec -T api php artisan invitacion:validar <slug>`.
- La primera vez genera al azar la clave del panel y dos invitaciones (tokens de 12 caracteres) y los imprime; no se versionan. Si el evento ya existe, conserva los suyos y solo reescribe el diseño y las fotos.
- **Claves y tokens se respetan:** si `eventos/<slug>` ya tiene `clave_panel` en `ajustes.csv` o `invitaciones.csv`, el generador no los cambia (así no se rompen los enlaces ya entregados); solo reescribe `invitacion.csv`, `publicado=SI` y las fotos. Nunca crea `demo`.
- `media/` (lacre y fiesta, las mismas fotos) `media-encaje/`, `media-arrullo/`, `media-seda/`, `media-vino/` y `media-rodeo/` llevan solo las fotos que usa cada una (con sus miniaturas `-480`); créditos en `CREDITOS.md`, `CREDITOS-encaje.md`, `CREDITOS-arrullo.md`, `CREDITOS-seda.md`, `CREDITOS-vino.md` y `CREDITOS-rodeo.md`.
- `baby-shower-emilia` no trae dedicatorias escritas (`install` no las genera): el muro (`muro,SI`) empieza vacío y se llena desde la propia invitación.
