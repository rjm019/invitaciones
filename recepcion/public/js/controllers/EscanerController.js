/*
 * EscanerController — lee con la cámara el QR de una invitación y avisa a quién encontró.
 * La cámara solo se abre en HTTPS o en localhost. Al cerrar el modal se apaga la cámara
 * y se detiene el intervalo.
 *
 *   var e = new EscanerController(lista);
 *   e.alEncontrar = function (huella, invitados) { … };
 *   e.abrir();
 */
(function (raiz) {
  'use strict';

  var CADA_MS = 200;     // un cuadro cada 200 ms basta y no calienta el celular
  var ANCHO_MAX = 640;   // se lee en chico: jsQR es más rápido y el QR sigue legible

  function EscanerController(lista) {
    this.lista = lista;
    this.alEncontrar = null;
    this.flujo = null;
    this.intervalo = null;
    this.lienzo = null;
  }

  EscanerController.prototype.abrir = function () {
    var self = this;
    var media = raiz.navigator && raiz.navigator.mediaDevices;
    if (!media || !media.getUserMedia || !raiz.jsQR) {
      return this.error('La cámara no está disponible',
        'Abre el buscador con https:// (o desde este mismo equipo) y en un navegador actual.', false);
    }

    Swal.fire({
      title: 'Escanear invitación',
      html: '<div class="escaner"><video playsinline muted autoplay></video><i class="escaner-marco"></i></div>' +
            '<p class="sutil escaner-ayuda">Apunta al QR de la invitación</p>',
      showConfirmButton: false,
      showCloseButton: true,
      didOpen: function (modal) { self.encender(modal.querySelector('video')); },
      willClose: function () { self.apagar(); }
    });
  };

  EscanerController.prototype.encender = function (video) {
    var self = this;
    raiz.navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
      .then(function (flujo) {
        // si el modal se cerró mientras se pedía permiso, no dejar la cámara prendida
        if (!Swal.isVisible()) { flujo.getTracks().forEach(function (t) { t.stop(); }); return; }
        self.flujo = flujo;
        video.srcObject = flujo;
        var p = video.play();
        if (p && p.catch) p.catch(function () {});
        self.intervalo = setInterval(function () { self.leerCuadro(video); }, CADA_MS);
      })
      .catch(function (e) {
        var permiso = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
        self.error(permiso ? 'Sin permiso para la cámara' : 'No se pudo abrir la cámara',
          permiso ? 'Permite el uso de la cámara para este sitio en el navegador y vuelve a intentar.'
                  : 'Revisa que ninguna otra app la esté usando.', false);
      });
  };

  EscanerController.prototype.apagar = function () {
    if (this.intervalo) clearInterval(this.intervalo);
    this.intervalo = null;
    if (this.flujo) this.flujo.getTracks().forEach(function (t) { t.stop(); });
    this.flujo = null;
  };

  EscanerController.prototype.leerCuadro = function (video) {
    if (!this.intervalo || video.readyState < 2 || !video.videoWidth) return;
    var escala = Math.min(1, ANCHO_MAX / video.videoWidth);
    var w = Math.round(video.videoWidth * escala), h = Math.round(video.videoHeight * escala);
    if (!this.lienzo) this.lienzo = document.createElement('canvas');
    this.lienzo.width = w;
    this.lienzo.height = h;
    var ctx = this.lienzo.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(video, 0, 0, w, h);
    var codigo = raiz.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'attemptBoth' });
    if (!codigo || !codigo.data) return;
    this.apagar();
    this.procesar(codigo.data);
  };

  EscanerController.prototype.procesar = function (texto) {
    var self = this;
    var token = raiz.QrService.tokenDe(texto);
    if (!token) return this.error('Este QR no es de una invitación', '', true);

    return raiz.QrService.huella(token).then(function (h) {
      var encontrados = self.lista.invitados.filter(function (g) { return g.invitacion === h; });
      if (!encontrados.length) {
        return self.error('Esta invitación no está en la lista', 'Búscalos por nombre.', true);
      }
      Swal.close();
      if (self.alEncontrar) self.alEncontrar(h, encontrados);
    }, function (e) {
      self.error('No se pudo leer el QR', e && e.message ? e.message : '', true);
    });
  };

  EscanerController.prototype.error = function (titulo, texto, otraVez) {
    var self = this;
    return Swal.fire({
      icon: 'error', title: titulo, text: texto,
      showCancelButton: otraVez, confirmButtonText: otraVez ? 'Escanear otra' : 'Entendido',
      cancelButtonText: 'Cerrar'
    }).then(function (r) { if (otraVez && r.isConfirmed) self.abrir(); });
  };

  raiz.EscanerController = EscanerController;
})(typeof window !== 'undefined' ? window : this);
