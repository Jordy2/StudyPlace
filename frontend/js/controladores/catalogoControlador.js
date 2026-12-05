/**
 * Controlador CRUD de catálogos de materias y espacios para administrador en catalogos.html (RF6, RF8).
 */
const CatalogoControlador = {
  materias: [],
  espacios: [],

  async inicializar() {
    await window.Layout?.esperarInicializacion();
    if (!window.Layout?.requerirRol('administrador')) return;

    window.CatalogoVista.configurarEventos({
      onNuevaMateria: () => window.CatalogoVista.abrirModalMateria(null),
      onNuevoEspacio: () => window.CatalogoVista.abrirModalEspacio(null),
      onCambiarTipoEspacio: (tipo) => window.CatalogoVista.actualizarCamposTipoEspacio(tipo),
      onGuardarMateria: () => this.guardarMateria(),
      onGuardarEspacio: () => this.guardarEspacio(),
      onEditarMateria: (id) => {
        const materia = this.materias.find((m) => Number(m.id) === id);
        if (materia) window.CatalogoVista.abrirModalMateria(materia);
      },
      onEliminarMateria: (id) => {
        const materia = this.materias.find((m) => Number(m.id) === id);
        if (materia) this.solicitarEliminar('materia', materia);
      },
      onEditarEspacio: (id) => {
        const espacio = this.espacios.find((e) => Number(e.id) === id);
        if (espacio) window.CatalogoVista.abrirModalEspacio(espacio);
      },
      onEliminarEspacio: (id) => {
        const espacio = this.espacios.find((e) => Number(e.id) === id);
        if (espacio) this.solicitarEliminar('espacio', espacio);
      },
    });

    await this.cargarDatos();
  },

  async cargarDatos() {
    await Promise.all([this.cargarMaterias(), this.cargarEspacios()]);
  },

  async cargarMaterias() {
    try {
      this.materias = await window.CatalogoModelo.obtenerMaterias(true);
      window.CatalogoVista.renderizarMaterias(this.materias);
    } catch (e) {
      window.CatalogoVista.mostrarAlerta(`Error al cargar materias: ${e.message}`, true);
    }
  },

  async cargarEspacios() {
    try {
      this.espacios = await window.CatalogoModelo.obtenerEspacios(null, true);
      window.CatalogoVista.renderizarEspacios(this.espacios);
    } catch (e) {
      window.CatalogoVista.mostrarAlerta(`Error al cargar espacios: ${e.message}`, true);
    }
  },

  solicitarEliminar(tipo, item) {
    const entidad = { tipo, id: item.id, nombre: item.nombre || item.codigo };
    window.CatalogoVista.abrirModalEliminar(tipo, entidad.nombre, () => this.confirmarEliminacion(entidad));
  },

  async confirmarEliminacion(entidad) {
    try {
      if (entidad.tipo === 'materia') {
        await window.CatalogoModelo.eliminarMateria(entidad.id);
        window.CatalogoVista.mostrarAlerta('Materia dada de baja exitosamente.');
        await this.cargarMaterias();
      } else {
        await window.CatalogoModelo.eliminarEspacio(entidad.id);
        window.CatalogoVista.mostrarAlerta('Espacio dado de baja exitosamente.');
        await this.cargarEspacios();
      }
    } catch (e) {
      window.CatalogoVista.mostrarAlerta(e.message, true);
    } finally {
      window.CatalogoVista.cerrarModal('modal-confirmar-eliminar');
    }
  },

  async guardarMateria() {
    const { id, ...datos } = window.CatalogoVista.obtenerDatosMateria();

    if (!/^[A-Z0-9_-]{2,30}$/.test(datos.codigo)) {
      window.CatalogoVista.mostrarAlerta('El código debe ser alfanumérico (2-30 caracteres, guiones o guiones bajos).', true);
      return;
    }

    if (!window.Utilidades.Validadores.esTextoEnRango(datos.nombre, 3, 150)) {
      window.CatalogoVista.mostrarAlerta('El nombre de la materia debe tener entre 3 y 150 caracteres.', true);
      return;
    }

    window.CatalogoVista.setCargandoMateria(true);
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
    } finally {
      window.CatalogoVista.setCargandoMateria(false);
    }
  },

  async guardarEspacio() {
    const { id, ...datos } = window.CatalogoVista.obtenerDatosEspacio();
    const { Validadores } = window.Utilidades;

    if (!Validadores.esTextoEnRango(datos.nombre, 3, 100)) {
      window.CatalogoVista.mostrarAlerta('El nombre del espacio debe tener entre 3 y 100 caracteres.', true);
      return;
    }

    if (datos.tipo === 'fisico') {
      const cap = Number(datos.capacidad);
      if (!Number.isInteger(cap) || cap < 1 || cap > 500) {
        window.CatalogoVista.mostrarAlerta('La capacidad debe ser un número entero entre 1 y 500.', true);
        return;
      }
      if (datos.ubicacion && datos.ubicacion.length > 255) {
        window.CatalogoVista.mostrarAlerta('La ubicación física no puede exceder los 255 caracteres.', true);
        return;
      }
    } else if (!Validadores.esUrlWebSegura(datos.enlace_virtual, 255)) {
      window.CatalogoVista.mostrarAlerta('El enlace virtual debe ser una URL válida con protocolo http o https.', true);
      return;
    }

    window.CatalogoVista.setCargandoEspacio(true);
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
    } finally {
      window.CatalogoVista.setCargandoEspacio(false);
    }
  },
};

window.CatalogoControlador = CatalogoControlador;

document.addEventListener('DOMContentLoaded', () => {
  CatalogoControlador.inicializar();
});
