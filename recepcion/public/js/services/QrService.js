/*
 * QrService — del texto de un QR a la huella de la invitación. Sin DOM.
 *
 * El QR de cada invitación lleva su enlace (https://…/i/{token}). En el layout no va el
 * token (la lista del buscador es pública y el token abre la invitación): va una huella,
 * los primeros 16 caracteres del SHA-256 del token. Aquí se saca la misma huella del QR.
 *
 *   QrService.tokenDe('https://x.fly.dev/i/AbC123xyz789')   // → 'AbC123xyz789'
 *   QrService.huella('AbC123xyz789').then(function (h) { … }) // → '3fa2…' (16 hex)
 */
(function (raiz, fabrica) {
  if (typeof module !== 'undefined' && module.exports) module.exports = fabrica();
  else raiz.QrService = fabrica();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  var LARGO_HUELLA = 16;
  var TOKEN = /\/i\/([A-Za-z0-9]{6,32})(?:[/?#]|$)/;

  function tokenDe(texto) {
    var m = TOKEN.exec(String(texto == null ? '' : texto).trim());
    return m ? m[1] : null;
  }

  // crypto.subtle existe en HTTPS, en localhost y en Node 20.
  function sha256Hex(texto) {
    var sutil = typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle;
    if (!sutil) return Promise.reject(new Error('Este navegador no puede leer QR aquí (hace falta HTTPS).'));
    var bytes = new TextEncoder().encode(texto);
    return sutil.digest('SHA-256', bytes).then(function (buf) {
      return Array.prototype.map.call(new Uint8Array(buf), function (b) {
        return (b < 16 ? '0' : '') + b.toString(16);
      }).join('');
    });
  }

  function huella(token) {
    return sha256Hex(String(token)).then(function (hex) { return hex.slice(0, LARGO_HUELLA); });
  }

  // Lo que se escribe en el buscador para ver solo a esa invitación (Invitado.textoBusqueda).
  function busqueda(h) {
    return 'inv:' + h;
  }

  return { tokenDe: tokenDe, huella: huella, busqueda: busqueda, LARGO_HUELLA: LARGO_HUELLA };
});
