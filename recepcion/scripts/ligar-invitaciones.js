#!/usr/bin/env node
/*
 * Agrega a un layout plano la columna `invitacion` (huella del token) para el lector de QR.
 *
 *   node scripts/ligar-invitaciones.js <layout.csv> <invitaciones.csv> <respuestas.csv> <salida.csv>
 *
 * invitaciones.csv y respuestas.csv son los del evento (eventos/<slug>/, o bajados de Fly con
 * deploy/bajar-evento.sh). El layout es la tabla plana del buscador (id, mesa, nombre, …).
 * Al final imprime quién quedó sin invitación y qué parejas fueron solo por nombre de pila.
 */
'use strict';

var fs = require('fs');
var Csv = require('../public/js/services/CsvService.js');
var Qr = require('../public/js/services/QrService.js');
var Ligador = require('./ligador.js');

function objetos(ruta) {
  var filas = Csv.parsea(fs.readFileSync(ruta, 'utf8')).filter(function (f) { return f.join('') !== ''; });
  var enc = filas.shift().map(function (h) { return h.trim().toLowerCase(); });
  return { enc: enc, filas: filas, objs: filas.map(function (f) {
    var o = {};
    enc.forEach(function (h, i) { o[h] = (f[i] || '').trim(); });
    return o;
  }) };
}

var args = process.argv.slice(2);
if (args.length !== 4) {
  console.error('Uso: node scripts/ligar-invitaciones.js <layout.csv> <invitaciones.csv> <respuestas.csv> <salida.csv>');
  process.exit(1);
}

var layout = objetos(args[0]);
if (layout.enc.indexOf('nombre') === -1 || layout.enc.indexOf('mesa') === -1) {
  console.error('El layout debe ser la tabla plana del buscador (con columnas mesa y nombre).');
  process.exit(1);
}
var invitaciones = objetos(args[1]).objs;
var respuestas = objetos(args[2]).objs;

var renglones = layout.objs.map(function (g) {
  return { nombre: g.nombre, libre: /^si$/i.test(g.libre || '') || !g.nombre };
});
var ligas = Ligador.liga(renglones, invitaciones, respuestas);

Promise.all(ligas.map(function (l) { return l.token ? Qr.huella(l.token) : ''; })).then(function (huellas) {
  var col = layout.enc.indexOf('invitacion');
  var enc = layout.enc.slice();
  if (col === -1) { col = enc.length; enc.push('invitacion'); }
  var filas = layout.filas.map(function (f, i) {
    var copia = f.slice();
    while (copia.length < enc.length) copia.push('');
    copia[col] = huellas[i];
    return copia;
  });
  fs.writeFileSync(args[3], Csv.genera([enc].concat(filas)));

  var personas = renglones.filter(function (r) { return !r.libre; }).length;
  var sin = [], dudosas = [];
  ligas.forEach(function (l, i) {
    var g = layout.objs[i];
    if (renglones[i].libre) return;
    if (!l.token) sin.push('  mesa ' + g.mesa + '  ' + g.nombre);
    else if (!l.seguro) dudosas.push('  mesa ' + g.mesa + '  ' + g.nombre + '  →  ' + l.con);
  });
  console.log('Ligados: ' + (personas - sin.length) + ' de ' + personas + ' personas. Archivo: ' + args[3]);
  if (dudosas.length) console.log('\nSolo por nombre de pila (revisar):\n' + dudosas.join('\n'));
  if (sin.length) console.log('\nSin invitación (su QR dará error):\n' + sin.join('\n'));
});
