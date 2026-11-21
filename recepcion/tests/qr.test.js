/*
 * Pruebas del lector de QR (QrService) y del ligador de invitaciones.
 * Correr: docker run --rm -v "$PWD":/app -w /app node:20-alpine node tests/qr.test.js
 */
'use strict';

var crypto = require('crypto');
var Qr = require('../public/js/services/QrService.js');
var Ligador = require('../scripts/ligador.js');
var Invitado = require('../public/js/models/Invitado.js');
var LayoutService = require('../public/js/services/LayoutService.js');
var CsvService = require('../public/js/services/CsvService.js');
// ArchivoService solo vive en el navegador: se carga sobre globalThis, como en index.html.
globalThis.CsvService = CsvService;
require('../public/js/services/ArchivoService.js');
var ArchivoService = globalThis.ArchivoService;

var fallos = 0;
function verifica(etiqueta, real, esperado) {
  var ok = JSON.stringify(real) === JSON.stringify(esperado);
  if (!ok) fallos++;
  console.log((ok ? '  OK   ' : '  FALLA') + '  ' + etiqueta +
    (ok ? '' : '\n         esperado: ' + JSON.stringify(esperado) + '\n         obtenido: ' + JSON.stringify(real)));
}

console.log('\n=== Token del QR ===\n');
verifica('enlace de producción', Qr.tokenDe('https://invitaciones-jiro.fly.dev/i/biuevl72cvDO'), 'biuevl72cvDO');
verifica('con parámetros', Qr.tokenDe('https://x.dev/i/AbC123xyz789?utm=qr'), 'AbC123xyz789');
verifica('con espacios alrededor', Qr.tokenDe('  https://x.dev/i/AbC123xyz789/ '), 'AbC123xyz789');
verifica('enlace de evento, no de invitación', Qr.tokenDe('https://x.dev/e/xv-ximena'), null);
verifica('texto cualquiera', Qr.tokenDe('hola'), null);
verifica('vacío', Qr.tokenDe(null), null);

console.log('\n=== Ligador ===\n');
var invitaciones = [
  { id: '1', token: 'TOK1', para: 'Familia Castro Guido', eliminada: '' },
  { id: '2', token: 'TOK2', para: 'Brayan Gutiérrez', eliminada: '' },
  { id: '3', token: 'TOK3', para: 'Diego Ramírez', eliminada: '' },
  { id: '4', token: 'TOK4', para: 'Romina Escudero', eliminada: '' },
  { id: '5', token: 'TOK5', para: 'Romina Gómez', eliminada: '' },
  { id: '6', token: 'TOK6', para: 'Pruebas', eliminada: '2026-10-21 21:49' }
];
var respuestas = [
  { invitacion: '1', nombre: 'Geovanna Guido' },
  { invitacion: '1', nombre: 'Elena Castro' },
  { invitacion: '3', nombre: 'Diego' },
  { invitacion: '4', nombre: 'Romina' },
  { invitacion: '6', nombre: 'Ana Prueba' }
];
var layout = [
  { nombre: 'Giovanna Guido' }, { nombre: 'Elena Castro' }, { nombre: 'Brayan Gutierrez' },
  { nombre: 'Esposa de Brayan Gutierrez' }, { nombre: 'Diego Ramirez' }, { nombre: 'Diego Orlop' },
  { nombre: 'Romina Gomez' }, { nombre: 'Romina' }, { nombre: 'Ana Prueba' }, { nombre: 'Escolta' },
  { nombre: '', libre: true }
];
var r = Ligador.liga(layout, invitaciones, respuestas).map(function (x) { return x.token; });
verifica('alias de nombre (Giovanna/Geovanna)', r[0], 'TOK1');
verifica('nombre y apellido exactos', r[1], 'TOK1');
verifica('por el "para" de una invitación sin respuesta', r[2], 'TOK2');
verifica('la esposa va con su invitación', r[3], 'TOK2');
verifica('por el "para" con apellido', r[4], 'TOK3');
verifica('otro Diego no se lleva el lugar de Diego Ramírez', r[5], null);
verifica('Romina Gómez por su invitación', r[6], 'TOK5');
verifica('solo "Romina": gana quien respondió así', r[7], 'TOK4');
verifica('invitación eliminada no cuenta', r[8], null);
verifica('sin pareja queda vacío', r[9], null);
verifica('lugar libre queda vacío', r[10], null);

console.log('\n=== Huella e invitación en el renglón ===\n');
var esperada = crypto.createHash('sha256').update('biuevl72cvDO').digest('hex').slice(0, 16);
var g = new Invitado({ id: 1, mesa: 2, nombre: 'Ana', invitacion: esperada });
verifica('el renglón guarda la huella', g.aObjeto().invitacion, esperada);
verifica('buscar inv:<huella> encuentra al renglón',
  g.textoBusqueda().indexOf(Qr.busqueda(esperada).toUpperCase()) !== -1, true);
var plano = CsvService.parsea('id,mesa,nombre,tipo,invitacion\r\n1,2,Ana,adulto,' + esperada.toUpperCase() + '\r\n');
verifica('el importador lee la columna invitacion',
  LayoutService.normaliza(plano).invitados[0].invitacion, esperada);
verifica('la exportación conserva la huella',
  ArchivoService.csvInvitados({ invitados: [g] }).indexOf(esperada) !== -1, true);

Qr.huella('biuevl72cvDO').then(function (h) {
  verifica('huella = SHA-256 del token, 16 hex', h, esperada);
  console.log('\n' + (fallos ? '✗ ' + fallos + ' prueba(s) fallando\n' : '✓ Todas las pruebas pasaron\n'));
  process.exit(fallos ? 1 : 0);
});
