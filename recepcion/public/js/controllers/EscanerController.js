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
    if (!raiz.jsQR) return this.error('No se cargó el lector de QR', 'Recarga la página.', false);

    Swal.fire({
      title: 'Escanear invitación',
      html: '<div class="escaner"><i class="escaner-marco"></i>' +
            '<button type="button" class="boton primario escaner-tocar" hidden>Toca para encender la cámara</button></div>' +
            '<p class="sutil escaner-ayuda">Encendiendo la cámara…</p>' +
            '<label class="boton escaner-foto">📷 Tomar foto del QR' +
            '<input type="file" accept="image/*" capture="environment" hidden></label>',
      showConfirmButton: false,
      showCloseButton: true,
      didOpen: function (modal) {
        modal.querySelector('.escaner-foto input').addEventListener('change', function (e) {
          if (e.target.files && e.target.files[0]) self.leerFoto(e.target.files[0]);
        });
        self.encender(modal);
      },
      willClose: function () { self.apagar(); }
    });
  };

  EscanerController.prototype.estado = function (modal, texto) {
    var p = modal.querySelector('.escaner-ayuda');
    if (p) p.textContent = texto;
  };

  // El <video> se arma desde JS: en iPhone, "muted" y "playsinline" escritos en el HTML del
  // modal no siempre cuentan y el video se queda en negro.
  EscanerController.prototype.encender = function (modal) {
    var self = this;
    var media = raiz.navigator && raiz.navigator.mediaDevices;
    if (!media || !media.getUserMedia) {
      return this.estado(modal, 'Este navegador no deja usar la cámara aquí (¿se abrió dentro de WhatsApp o Instagram?). ' +
        'Usa «Tomar foto del QR» o abre el buscador en Safari o Chrome.');
    }
    var video = document.createElement('video');
    video.muted = true;
    video.playsInline = true;
    video.autoplay = true;
    video.setAttribute('muted', '');
    video.setAttribute('playsinline', '');
    modal.querySelector('.escaner').insertBefore(video, modal.querySelector('.escaner-marco'));

    function pedir(restricciones) {
      return media.getUserMedia({ video: restricciones, audio: false });
    }
    pedir({ facingMode: { ideal: 'environment' } })
      .catch(function (e) {
        // algunas cámaras no aceptan facingMode: se pide cualquiera
        if (e && (e.name === 'OverconstrainedError' || e.name === 'NotFoundError')) return pedir(true);
        throw e;
      })
      .then(function (flujo) {
        // si el modal se cerró mientras se pedía permiso, no dejar la cámara prendida
        if (!Swal.isVisible()) { flujo.getTracks().forEach(function (t) { t.stop(); }); return; }
        self.flujo = flujo;
        video.srcObject = flujo;
        self.reproducir(modal, video);
        self.intervalo = setInterval(function () { self.leerCuadro(video); }, CADA_MS);
      })
      .catch(function (e) {
        var permiso = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
        self.estado(modal, (permiso
          ? 'Sin permiso para la cámara: actívalo en los ajustes del navegador para este sitio.'
          : 'No se pudo abrir la cámara (' + (e && e.name || 'error') + ').') + ' Puedes usar «Tomar foto del QR».');
      });
  };

  EscanerController.prototype.reproducir = function (modal, video) {
    var self = this;
    var tocar = modal.querySelector('.escaner-tocar');
    function listo() { tocar.hidden = true; self.estado(modal, 'Apunta al QR de la invitación'); }
    function pedirToque() {
      tocar.hidden = false;
      self.estado(modal, 'El navegador pide un toque para mostrar la cámara.');
    }
    tocar.onclick = function () {
      var p = video.play();
      if (p && p.then) p.then(listo, pedirToque); else listo();
    };
    var p = video.play();
    if (p && p.then) p.then(listo, pedirToque); else listo();
    // si a los 3 s sigue sin imagen, ofrecer el toque (pasa en algunos iPhone)
    setTimeout(function () { if (self.flujo && !video.videoWidth) pedirToque(); }, 3000);
  };

  // Respaldo que funciona en cualquier celular: la cámara del sistema toma la foto.
  EscanerController.prototype.leerFoto = function (archivo) {
    var self = this;
    var url = URL.createObjectURL(archivo);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var codigo = null;
      // se prueba a varios tamaños: una foto grande con el QR chico se lee mejor sin reducir
      [1600, 1000, 700].some(function (max) {
        var escala = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
        codigo = self.leerImagen(img, img.naturalWidth * escala, img.naturalHeight * escala);
        return codigo;
      });
      self.apagar();
      if (codigo) self.procesar(codigo.data);
      else self.error('No se encontró un QR en la foto', 'Acércate un poco y que el QR salga completo y enfocado.', true);
    };
    img.onerror = function () { URL.revokeObjectURL(url); self.error('No se pudo abrir la foto', '', true); };
    img.src = url;
  };

  EscanerController.prototype.leerImagen = function (fuente, ancho, alto) {
    var w = Math.max(1, Math.round(ancho)), h = Math.max(1, Math.round(alto));
    if (!this.lienzo) this.lienzo = document.createElement('canvas');
    this.lienzo.width = w;
    this.lienzo.height = h;
    var ctx = this.lienzo.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(fuente, 0, 0, w, h);
    return raiz.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'attemptBoth' });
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
    var codigo = this.leerImagen(video, video.videoWidth * escala, video.videoHeight * escala);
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
