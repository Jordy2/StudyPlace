/**
 * Controlador CRUD de catálogos de materias y espacios para administrador en catalogos.html (RF6, RF8).
 */
const CatalogoControlador = {
  materiaEnEdicion: null,
  espacioEnEdicion: null,
  entidadAEliminar: null,

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol('administrador')) return;

    this.configurarEventos();
    await this.cargarDatos();
  },

  configurarEventos() {
    window.Utilidades.configurarTabs();

    document.getElementById('btn-nueva-materia')?.addEventListener('click', () => {
      this.materiaEnEdicion = null;
      window.CatalogoVista.abrirModalMateria(null);
    });

    document.getElementById('btn-nuevo-espacio')?.addEventListener('click', () => {
      this.espacioEnEdicion = null;
      window.CatalogoVista.abrirModalEspacio(null);
    });

    document.querySelectorAll('.modal-close, .btn-modal-cancelar').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const modal = e.target.closest('.modal-overlay');
        if (modal?.id) window.CatalogoVista.cerrarModal(modal.id);
      });
    });

    const selectTipo = document.getElementById('espacio-tipo');
    selectTipo?.addEventListener('change', (e) => {
      window.CatalogoVista.actualizarCamposTipoEspacio(e.target.value);
    });

    document.getElementById('form-materia')?.addEventListener('submit', (e) => this.guardarMateria(e));
    document.getElementById('form-espacio')?.addEventListener('submit', (e) => this.guardarEspacio(e));
    document.getElementById('btn-confirmar-eliminar')?.addEventListener('click', () => this.confirmarEliminacion());
  },

  async cargarDatos() {
    await Promise.all([this.cargarMaterias(), this.cargarEspacios()]);
  },

  async cargarMaterias() {
    try {
      const materias = await window.CatalogoModelo.obtenerMaterias(true);
      window.CatalogoVista.renderizarMaterias(
        materias,
        (m) => this.abrirEditarMateria(m),
        (m) => this.solicitarEliminar('materia', m)
      );
    } catch (e) {
      window.CatalogoVista.mostrarAlerta(`Error al cargar materias: ${e.message}`, true);
    }
  },

  async cargarEspacios() {
    try {
      const espacios = await window.CatalogoModelo.obtenerEspacios(null, true);
      window.CatalogoVista.renderizarEspacios(
        espacios,
        (esp) => this.abrirEditarEspacio(esp),
        (esp) => this.solicitarEliminar('espacio', esp)
      );
    } catch (e) {
      window.CatalogoVista.mostrarAlerta(`Error al cargar espacios: ${e.message}`, true);
    }
  },

  abrirEditarMateria(m) {
    this.materiaEnEdicion = m;
    window.CatalogoVista.abrirModalMateria(m);
  },

  abrirEditarEspacio(e) {
    this.espacioEnEdicion = e;
    window.CatalogoVista.abrirModalEspacio(e);
  },

  solicitarEliminar(tipo, item) {
    this.entidadAEliminar = { tipo, id: item.id, nombre: item.nombre || item.codigo };
    window.CatalogoVista.abrirModalEliminar(tipo, this.entidadAEliminar.nombre);
  },

  async confirmarEliminacion() {
    if (!this.entidadAEliminar) return;

    try {
      if (this.entidadAEliminar.tipo === 'materia') {
        await window.CatalogoModelo.eliminarMateria(this.entidadAEliminar.id);
        window.CatalogoVista.mostrarAlerta('Materia dada de baja exitosamente.');
        await this.cargarMaterias();
      } else {
        await window.CatalogoModelo.eliminarEspacio(this.entidadAEliminar.id);
        window.CatalogoVista.mostrarAlerta('Espacio dado de baja exitosamente.');
        await this.cargarEspacios();
      }
    } catch (e) {
      window.CatalogoVista.mostrarAlerta(e.message, true);
    } finally {
      this.entidadAEliminar = null;
      window.CatalogoVista.cerrarModal('modal-confirmar-eliminar');
    }
  },

  async guardarMateria(e) {
    e.preventDefault();
    const id = document.getElementById('modal-materia-id').value;
    const datos = {
      codigo: document.getElementById('materia-codigo').value.trim().toUpperCase(),
      nombre: document.getElementById('materia-nombre').value.trim(),
      descripcion: document.getElementById('materia-descripcion').value.trim(),
      estado: document.getElementById('materia-estado').value,
    };

    if (!/^[A-Z0-9_-]{2,30}$/.test(datos.codigo)) {
      window.CatalogoVista.mostrarAlerta('El código debe ser alfanumérico (2-30 caracteres, guiones o guiones bajos).', true);
      return;
    }

    if (datos.nombre.length < 3 || datos.nombre.length > 150) {
      window.CatalogoVista.mostrarAlerta('El nombre de la materia debe tener entre 3 y 150 caracteres.', true);
      return;
    }

    try {
      if (id) {
        await window.CatalogoModelo.actualizarMateria(id, datos);
        window.CatalogoVista.mostrarAlerta('Materia actualizada correctamente.');
      } else {
        await window.CatalogoModelo.crearMateria(datos);
        window.CatalogoVista.mostrarAlerta('Materia creada correctamente.');
      }
      window.CatalogoVista.cerrarModal('modal-materia');
      await this.cargarMaterias();
    } catch (err) {
      window.CatalogoVista.mostrarAlerta(err.message, true);
    }
  },

  async guardarEspacio(e) {
    e.preventDefault();
    const id = document.getElementById('modal-espacio-id').value;
    const tipo = document.getElementById('espacio-tipo').value;
    const datos = {
      nombre: document.getElementById('espacio-nombre').value.trim(),
      tipo: tipo,
      capacidad: tipo === 'fisico' ? document.getElementById('espacio-capacidad').value : null,
      ubicacion: tipo === 'fisico' ? document.getElementById('espacio-ubicacion').value.trim() : null,
      enlace_virtual: tipo === 'virtual' ? document.getElementById('espacio-enlace').value.trim() : null,
      estado: document.getElementById('espacio-estado').value,
    };

    if (datos.nombre.length < 3 || datos.nombre.length > 100) {
      window.CatalogoVista.mostrarAlerta('El nombre del espacio debe tener entre 3 y 100 caracteres.', true);
      return;
    }

    if (tipo === 'fisico') {
      const cap = Number(datos.capacidad);
      if (!Number.isInteger(cap) || cap < 1 || cap > 500) {
        window.CatalogoVista.mostrarAlerta('La capacidad debe ser un número entero entre 1 y 500.', true);
        return;
      }
      if (datos.ubicacion && datos.ubicacion.length > 255) {
        window.CatalogoVista.mostrarAlerta('La ubicación física no puede exceder los 255 caracteres.', true);
        return;
      }
    } else {
      if (!datos.enlace_virtual || datos.enlace_virtual.length > 255 || !/^https?:\/\/\S+$/i.test(datos.enlace_virtual)) {
        window.CatalogoVista.mostrarAlerta('El enlace virtual debe ser una URL válida con protocolo http o https.', true);
        return;
      }
    }

    try {
      if (id) {
        await window.CatalogoModelo.actualizarEspacio(id, datos);
        window.CatalogoVista.mostrarAlerta('Espacio actualizado correctamente.');
      } else {
        await window.CatalogoModelo.crearEspacio(datos);
        window.CatalogoVista.mostrarAlerta('Espacio creado correctamente.');
      }
      window.CatalogoVista.cerrarModal('modal-espacio');
      await this.cargarEspacios();
    } catch (err) {
      window.CatalogoVista.mostrarAlerta(err.message, true);
    }
  },
};

window.CatalogoControlador = CatalogoControlador;

document.addEventListener('DOMContentLoaded', () => {
  CatalogoControlador.inicializar();
});
