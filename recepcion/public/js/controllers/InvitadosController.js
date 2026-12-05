/*
 * InvitadosController — marcar llegadas, editar notas y filtrar la lista.
 */
(function (raiz) {
  'use strict';

  // Mismo criterio que el buscador principal: sin acentos y sin mayúsculas,
  // para que "muñoz" encuentre a MUNOZ y al revés.
  function normaliza(s) {
    return raiz.Invitado.quitaAcentos(s).toUpperCase();
  }

  function InvitadosController(lista, vista, almacen, contexto) {
    this.lista = lista;
    this.vista = vista;
    this.almacen = almacen;
    this.contexto = contexto || {};   // { hostess: fn }

    var self = this;

    vista.alAlternar = function (id) { self.alternar(id); };
    vista.alEditarNota = function (id) { self.editarNota(id); };
    vista.alVerMesa = function (mesa, id) { self.verMesa(mesa, id); };
    vista.alCambiarLugar = function (id) { self.cambiarLugar(id); };
  }

  InvitadosController.prototype.hostess = function () {
    return this.contexto.hostess ? this.contexto.hostess() : '';
  };

  InvitadosController.prototype.clave = function () {
    return this.contexto.clave || '';
  };

  // Marcar es directo; desmarcar siempre pide confirmación.
  InvitadosController.prototype.alternar = function (id) {
    var g = this.lista.obtener(id);
    if (!g) return;

    if (!g.llego) {
      this.lista.marcar(id, this.hostess());
      this.almacen.guardarEstado(this.lista);
      return;
    }

    var self = this;
    var esc = raiz.ListaView.esc;
    var quien = g.marcado_por ? ' por <b>' + esc(g.marcado_por) + '</b>' : '';
    var cuando = g.hora ? ' a las ' + esc(g.hora) : '';

    // Quitar una llegada siempre se confirma: botones grandes para que sea rápido y sin errores.
    Swal.fire({
      title: '¿Quitar la llegada?',
      html: '<div class="confirmar-nombre">' + esc(g.nombre) + '</div>' +
            '<div class="confirmar-detalle">Mesa ' + g.mesa + '<br>Registrado' + quien + cuando + '</div>',
      showCancelButton: true,
      reverseButtons: true,
      focusCancel: true,
      confirmButtonText: 'Sí, quitar',
      cancelButtonText: 'No, dejarlo',
      buttonsStyling: false,
      customClass: {
        popup: 'confirmar-grande',
        actions: 'confirmar-acciones',
        confirmButton: 'confirmar-btn confirmar-si',
        cancelButton: 'confirmar-btn confirmar-no'
      }
    }).then(function (r) {
      if (!r.isConfirmed) return;
      self.lista.desmarcar(id);
      self.almacen.guardarEstado(self.lista);
    });
  };

  InvitadosController.prototype.editarNota = function (id) {
    var g = this.lista.obtener(id);
    if (!g) return;

    var self = this;
    var actual = g.comentario || '';

    Swal.fire({
      title: g.nombre,
      html: '<div class="sutil" style="font-size:14px;margin-bottom:6px">Mesa ' + g.mesa + '</div>',
      input: 'textarea',
      inputValue: actual,
      inputPlaceholder: 'Ej. vegetariano, silla de ruedas, llega tarde…',
      inputAttributes: { maxlength: 300, rows: 3 },
      showCancelButton: true,
      reverseButtons: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#8a6d3b',
      cancelButtonColor: '#8a8177',
      showDenyButton: Boolean(actual),
      denyButtonText: 'Borrar',
      denyButtonColor: '#b3261e'
    }).then(function (r) {
      if (r.isDenied) self.lista.quitarNota(id);
      else if (r.isConfirmed) self.lista.ponerNota(id, r.value || '', self.hostess());
      else return;
      self.almacen.guardarEstado(self.lista);
    });
  };

  // ---------- sustituciones ----------
  //
  // Un renglón es un LUGAR de la mesa. Aquí se decide quién lo ocupa: alguien
  // que llegó sin estar en la lista, alguien ya registrado que se cambia de mesa
  // (y deja su lugar disponible), o nadie. También se agregan sillas extra.
  // Todo el flujo pide el código de autorización.
  InvitadosController.prototype.cambiarLugar = function (id) {
    var g = this.lista.obtener(id);
    if (g) this.dialogoLugar(g, g.mesa);
  };

  // Silla extra en una mesa que recibió más gente de la planeada.
  InvitadosController.prototype.agregarLugar = function (mesa) {
    this.dialogoLugar(null, mesa);
  };

  // `lugar` es el asiento que se está tocando; si viene null se crea uno extra
  // en `mesa` al confirmar. Lo demás del flujo es idéntico en los dos casos.
  InvitadosController.prototype.dialogoLugar = function (lugar, mesa) {
    var g = lugar;
    var self = this;
    var lista = this.lista;
    var esc = raiz.ListaView.esc;

    // Mover de mesa solo aplica a quien ocupa el lugar y aún no llega.
    var puedeMover = !!g && !g.libre && !g.llego;

    var catActual = g ? g.categoria : lista.categoriaPorDefecto();
    var categorias = lista.categorias.map(function (c) {
      return '<option value="' + esc(c.id) + '"' + (c.id === catActual ? ' selected' : '') + '>' +
             esc(c.etiqueta) + '</option>';
    }).join('');

    var quien = !g
      ? 'Silla <b>extra</b> en la <b>mesa ' + mesa + '</b> · queda marcada con <b>+1</b>'
      : (g.libre
          ? 'Lugar disponible en la <b>mesa ' + g.mesa + '</b>' +
            (g.sustituye_a ? ' · era de <b>' + esc(g.sustituye_a) + '</b>' : '')
          : 'Lugar de <b>' + esc(g.nombre) + '</b> · <b>mesa ' + g.mesa + '</b>');

    function opcion(valor, titulo, pie, marcada) {
      return '<label class="opcion"><input type="radio" name="lg-op" value="' + valor + '"' +
             (marcada ? ' checked' : '') + '>' +
             '<span><b>' + titulo + '</b><i>' + pie + '</i></span></label>';
    }

    var html =
      '<div class="form-lugar">' +
        '<p class="lugar-quien sutil">' + quien + '</p>' +

        opcion('nueva', 'Llega otra persona', 'Se registra en este lugar', true) +
        '<div class="campo" data-de="nueva">' +
          '<input type="text" id="lg-nombre" maxlength="120" autocomplete="off"' +
            ' placeholder="Nombre de quien llega">' +
          '<select id="lg-categoria">' + categorias + '</select>' +
        '</div>' +

        (puedeMover
          ? opcion('mover', 'Pasarlo a otra mesa',
                   'Su lugar aquí queda disponible') +
            '<div class="campo" data-de="mover" hidden>' +
              '<input type="number" id="lg-mesa" min="0" inputmode="numeric"' +
                ' placeholder="Número de mesa">' +
            '</div>'
          : '') +

        (!g
          ? opcion('libre', 'Dejarlo disponible por ahora', 'La silla queda lista para ocuparse')
          : (g.libre
              ? ''
              : opcion('libre', 'Ya no llega nadie',
                       'El lugar queda disponible dentro de la mesa'))) +

        '<label class="campo-clave">Código de autorización' +
          '<input type="password" id="lg-clave" inputmode="numeric" autocomplete="off"' +
            ' placeholder="····">' +
        '</label>' +
      '</div>';

    Swal.fire({
      title: !g ? 'Agregar lugar' : (g.libre ? 'Ocupar el lugar' : 'Sustituir invitado'),
      html: html,
      width: 460,
      focusConfirm: false,
      showCancelButton: true,
      reverseButtons: true,
      confirmButtonText: 'Guardar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#8a6d3b',
      cancelButtonColor: '#8a8177',
      didOpen: function () {
        var campos = document.querySelectorAll('.form-lugar .campo');
        function refrescar() {
          var op = document.querySelector('.form-lugar input[name="lg-op"]:checked').value;
          Array.prototype.forEach.call(campos, function (c) {
            c.hidden = (c.dataset.de !== op);
          });
          if (op === 'mover') document.getElementById('lg-mesa').focus();
        }
        Array.prototype.forEach.call(
          document.querySelectorAll('.form-lugar input[name="lg-op"]'),
          function (r) { r.addEventListener('change', refrescar); }
        );

        refrescar();
        document.getElementById('lg-nombre').focus();
      },
      preConfirm: function () {
        var op = document.querySelector('.form-lugar input[name="lg-op"]:checked').value;
        var datos = { op: op };

        if (op === 'nueva') {
          datos.nombre = document.getElementById('lg-nombre').value.trim();
          datos.categoria = document.getElementById('lg-categoria').value;
          if (!datos.nombre) {
            Swal.showValidationMessage('Escribe el nombre de quien llega');
            return false;
          }
        } else if (op === 'mover') {
          var destino = document.getElementById('lg-mesa').value.trim();
          datos.mesa = Number(destino);
          if (destino === '' || !isFinite(datos.mesa) || datos.mesa < 0 || datos.mesa === g.mesa ||
              lista.numerosDeMesa().indexOf(datos.mesa) === -1) {
            Swal.showValidationMessage('Escribe una mesa distinta que exista');
            return false;
          }
        }

        if (document.getElementById('lg-clave').value !== self.clave()) {
          Swal.showValidationMessage('Código de autorización incorrecto');
          return false;
        }
        return datos;
      }
    }).then(function (r) {
      if (!r.isConfirmed || !r.value) return;

      // Se leen antes de tocar el modelo: ocupar y mover cambian estos datos.
      var v = r.value;
      var esNuevo = !g;
      var eraLibre = esNuevo || g.libre;
      var mesaDestino = esNuevo ? mesa : g.mesa;
      var quienEra = eraLibre ? (g && g.sustituye_a) : g.nombre;
      var extra = '';

      // La silla extra se crea hasta aquí: si cancelan, la mesa no crece.
      if (esNuevo) {
        g = lista.agregarLugar(mesa, self.hostess());
        if (!g) return;
        extra = ' (silla extra +1)';
      }

      var id = g.id;
      var aviso;

      if (v.op === 'nueva') {
        lista.ocupar(id, { nombre: v.nombre, categoria: v.categoria }, self.hostess());
        aviso = v.nombre + ' queda en la mesa ' + mesaDestino + extra +
                (eraLibre ? '' : ', en lugar de ' + quienEra);
      } else if (v.op === 'mover') {
        var nombre = g.nombre;
        var mesaAnterior = g.mesa;
        var nuevo = lista.moverAMesa(id, v.mesa, self.hostess());
        if (!nuevo) return;
        aviso = nombre + ' pasa a la mesa ' + v.mesa +
                (nuevo.extra ? ' (silla extra +1)' : '') +
                '; su lugar en la mesa ' + mesaAnterior + ' queda disponible';
      } else if (esNuevo) {
        aviso = 'La mesa ' + mesaDestino + ' tiene un lugar disponible más (silla extra +1)';
      } else {
        lista.liberar(id, self.hostess());
        aviso = 'El lugar de ' + quienEra + ' queda disponible en la mesa ' + mesaDestino;
      }

      self.almacen.guardarEstado(lista);
      Swal.fire({ icon: 'success', title: 'Listo', text: aviso, timer: 2600, timerProgressBar: true });
    });
  };

  // Mesa nueva con N lugares disponibles; pide el código de autorización.
  InvitadosController.prototype.agregarMesa = function () {
    var self = this;
    var lista = this.lista;
    var numeros = lista.numerosDeMesa();
    var siguiente = numeros.length ? numeros[numeros.length - 1] + 1 : 1;

    Swal.fire({
      title: 'Agregar mesa',
      html:
        '<div class="form-lugar">' +
          '<label class="campo-clave">Número de mesa' +
            '<input type="number" id="am-mesa" min="0" inputmode="numeric" value="' + siguiente + '">' +
          '</label>' +
          '<label class="campo-clave">Lugares' +
            '<input type="number" id="am-lugares" min="1" max="50" inputmode="numeric" value="10">' +
          '</label>' +
          '<label class="campo-clave">Código de autorización' +
            '<input type="password" id="am-clave" inputmode="numeric" autocomplete="off" placeholder="····">' +
          '</label>' +
        '</div>',
      width: 380,
      focusConfirm: false,
      showCancelButton: true,
      reverseButtons: true,
      confirmButtonText: 'Agregar',
      cancelButtonText: 'Cancelar',
      confirmButtonColor: '#8a6d3b',
      cancelButtonColor: '#8a8177',
      preConfirm: function () {
        var mesa = Number(document.getElementById('am-mesa').value);
        var lugares = Number(document.getElementById('am-lugares').value);
        if (!isFinite(mesa) || mesa < 0 || document.getElementById('am-mesa').value.trim() === '') {
          Swal.showValidationMessage('Escribe el número de mesa');
          return false;
        }
        if (lista.numerosDeMesa().indexOf(mesa) !== -1) {
          Swal.showValidationMessage('La mesa ' + mesa + ' ya existe');
          return false;
        }
        if (!(lugares >= 1 && lugares <= 50)) {
          Swal.showValidationMessage('Los lugares van de 1 a 50');
          return false;
        }
        if (document.getElementById('am-clave').value !== self.clave()) {
          Swal.showValidationMessage('Código de autorización incorrecto');
          return false;
        }
        return { mesa: mesa, lugares: lugares };
      }
    }).then(function (r) {
      if (!r.isConfirmed || !r.value) return;
      if (!lista.agregarMesa(r.value.mesa, r.value.lugares, self.hostess())) return;
      self.almacen.guardarEstado(lista);
      Swal.fire({ icon: 'success', title: 'Listo', timer: 2200, timerProgressBar: true,
        text: 'Mesa ' + r.value.mesa + ' con ' + r.value.lugares + ' lugares disponibles' });
    });
  };

  InvitadosController.prototype.verMesa = function (mesa, id) {
    this.lista.ponerFiltro('mesa', mesa, id);
    window.scrollTo(0, 0);
  };

  raiz.InvitadosController = InvitadosController;

})(typeof globalThis !== 'undefined' ? globalThis : this);
