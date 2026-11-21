/*
 * ligador — empareja cada renglón del layout con su invitación (para el lector de QR).
 * Lógica pura: recibe filas ya leídas y devuelve, por renglón, el token de su invitación o
 * nada. El script ligar-invitaciones.js lee los archivos y escribe el resultado.
 *
 * Fuentes de nombres por invitación (solo las no eliminadas):
 *   - respuestas.csv: una persona por lugar. Cada nombre se usa para un solo renglón.
 *   - invitaciones.csv, campo `para` ("Brayan Gutiérrez", "Familia García Parra"): puede
 *     cubrir a varios renglones (Brayan y "Esposa de Brayan Gutierrez").
 *
 * Paso 1, parejas seguras: el primer nombre coincide y además otra palabra (apellido); la
 *   mejor pareja gana primero.
 * Paso 2, parejas de un solo nombre ("Mateo", "Iker"): solo con nombres que nadie usó y
 *   si apuntan a UNA sola invitación.
 * Lo demás queda sin invitación: al leer su QR el buscador avisa que no está en la lista.
 */
(function (raiz, fabrica) {
  if (typeof module !== 'undefined' && module.exports) module.exports = fabrica();
  else raiz.Ligador = fabrica();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var VACIAS = { de: 1, del: 1, la: 1, las: 1, los: 1, y: 1, e: 1, fam: 1, familia: 1, esposa: 1,
                 esposo: 1, jr: 1, sr: 1, hijo: 1, hija: 1 };
  var ALIAS = { ma: 'maria', geovanna: 'giovanna', poul: 'paul', lili: 'lilia', kriss: 'cristina' };

  function palabras(nombre) {
    return String(nombre || '')
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z]+/g, ' ').trim().split(/\s+/)
      .filter(function (p) { return p.length > 1 && !VACIAS[p]; })
      .map(function (p) { return ALIAS[p] || p; });
  }

  // 0: no son la misma persona · 1: solo el nombre de pila · >= 2: nombre y apellido.
  function parecido(a, b) {
    if (!a.length || !b.length) return 0;
    var primero = b.indexOf(a[0]) !== -1 || a.indexOf(b[0]) !== -1;
    if (!primero) return 0;
    var comunes = a.filter(function (p, i) { return b.indexOf(p) !== -1 && a.indexOf(p) === i; }).length;
    if (comunes >= 2) {
      var union = a.length + b.length - comunes;
      return comunes + comunes / union;   // a empate de palabras, gana la más parecida
    }
    return (a.length === 1 || b.length === 1) && a[0] === b[0] ? 1 : 0;
  }

  function candidatos(invitaciones, respuestas) {
    var activas = {};
    invitaciones.forEach(function (i) {
      if (!String(i.eliminada || '').trim()) activas[String(i.id)] = i;
    });
    var lista = [];
    respuestas.forEach(function (r, n) {
      var inv = activas[String(r.invitacion)];
      if (inv && String(r.nombre || '').trim()) {
        lista.push({ clave: 'r' + n, token: inv.token, nombre: r.nombre, p: palabras(r.nombre), unico: true });
      }
    });
    Object.keys(activas).forEach(function (id) {
      var inv = activas[id];
      if (String(inv.para || '').trim()) {
        lista.push({ clave: 'i' + id, token: inv.token, nombre: inv.para, p: palabras(inv.para), unico: false });
      }
    });
    return lista;
  }

  /**
   * @param layout       [{ nombre, libre }]  (en el orden del archivo)
   * @param invitaciones [{ id, token, para, eliminada }]
   * @param respuestas   [{ invitacion, nombre }]
   * @return [{ token: string|null, con: string, seguro: boolean }] uno por renglón del layout
   */
  function liga(layout, invitaciones, respuestas) {
    var cands = candidatos(invitaciones, respuestas);
    var usados = {};
    var salida = layout.map(function () { return { token: null, con: '', seguro: false }; });
    var filas = layout.map(function (g) { return g.libre ? [] : palabras(g.nombre); });

    // Paso 1: todas las parejas seguras, de la mejor a la peor.
    var parejas = [];
    filas.forEach(function (p, i) {
      cands.forEach(function (c) {
        var s = parecido(p, c.p);
        if (s >= 2) parejas.push({ i: i, c: c, s: s });
      });
    });
    parejas.sort(function (a, b) { return b.s - a.s || (a.c.unico ? -1 : 1); });
    parejas.forEach(function (x) {
      if (salida[x.i].token || (x.c.unico && usados[x.c.clave])) return;
      salida[x.i] = { token: x.c.token, con: x.c.nombre, seguro: true };
      if (x.c.unico) usados[x.c.clave] = true;
      else gastarRespuesta(cands, usados, x.c.token, filas[x.i]);
    });

    // Paso 2: nombre de pila contra lo que quedó libre, solo si apunta a una sola invitación.
    filas.forEach(function (p, i) {
      if (salida[i].token || !p.length) return;
      var posibles = cands.filter(function (c) {
        return !(c.unico && usados[c.clave]) && parecido(p, c.p) === 1;
      });
      // una persona que respondió con ese nombre pesa más que el `para` de otra invitación
      var respondieron = posibles.filter(function (c) { return c.unico; });
      if (respondieron.length) posibles = respondieron;
      var tokens = posibles.map(function (c) { return c.token; })
        .filter(function (t, k, a) { return a.indexOf(t) === k; });
      if (tokens.length !== 1) return;
      var c = posibles.filter(function (x) { return x.unico; })[0] || posibles[0];
      salida[i] = { token: c.token, con: c.nombre, seguro: false };
      if (c.unico) usados[c.clave] = true;
    });

    return salida;
  }

  // Quien se ligó por el `para` ocupa también su lugar en las respuestas de esa invitación
  // (el "Diego" de "Diego Ramírez"), para que otro Diego no se lo lleve en el paso 2.
  function gastarRespuesta(cands, usados, token, p) {
    for (var k = 0; k < cands.length; k++) {
      var c = cands[k];
      if (c.unico && !usados[c.clave] && c.token === token && parecido(p, c.p) >= 1) {
        usados[c.clave] = true;
        return;
      }
    }
  }

  return { liga: liga, palabras: palabras, parecido: parecido };
});
