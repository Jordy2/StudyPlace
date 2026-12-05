/** Vista de perfil académico y selector de materias dominadas para mentores. */
const PerfilVista = {
  configurarEventos({ onGuardarPerfil, onGuardarMaterias, onFiltrarMaterias, onMarcarTodas } = {}) {
    window.Utilidades.inicializarTogglePasswords();

    document.getElementById('form-perfil')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onGuardarPerfil?.();
    });

    document.getElementById('form-materias')?.addEventListener('submit', (e) => {
      e.preventDefault();
      onGuardarMaterias?.();
    });

    document.getElementById('filtro-materias')?.addEventListener('input', (e) => {
      onFiltrarMaterias?.(e.target.value);
    });

    document.getElementById('btn-seleccionar-todas')?.addEventListener('click', () => onMarcarTodas?.(true));
    document.getElementById('btn-deseleccionar-todas')?.addEventListener('click', () => onMarcarTodas?.(false));
  },

  mostrarAlerta(mensaje, esError = false) {
    window.Utilidades.mostrarAlerta('alerta-global', mensaje, esError, { scrollArriba: true });
  },

  obtenerDatosPerfil() {
    return {
      nombre: document.getElementById('nombre')?.value.trim() || '',
      correo: document.getElementById('correo')?.value.trim() || '',
      semestre: document.getElementById('semestre')?.value || '',
      password: document.getElementById('password')?.value || '',
      passwordConfirm: document.getElementById('password_confirm')?.value || '',
    };
  },

  renderizarDatosUsuario(usuario) {
    if (!usuario) return;

    const nombreInput = document.getElementById('nombre');
    const correoInput = document.getElementById('correo');
    const rolInput = document.getElementById('rol');
    const semestreInput = document.getElementById('semestre');

    if (nombreInput) nombreInput.value = usuario.nombre || '';
    if (correoInput) correoInput.value = usuario.correo || '';
    if (rolInput) rolInput.value = usuario.rol ? usuario.rol.toUpperCase() : '';
    if (semestreInput && usuario.semestre) semestreInput.value = usuario.semestre;

    const elNombre = document.getElementById('resumen-nombre');
    const elCorreo = document.getElementById('resumen-correo');
    const elRol = document.getElementById('resumen-rol');
    const elAvatar = document.getElementById('resumen-avatar');

    if (elNombre) elNombre.textContent = usuario.nombre;
    if (elCorreo) elCorreo.textContent = usuario.correo;
    if (elRol) {
      elRol.textContent = usuario.rol;
      elRol.className = 'badge badge-rol';
    }
    if (elAvatar) {
      elAvatar.textContent = window.Utilidades.obtenerIniciales(usuario.nombre);
    }

    this.configurarCamposPorRol(usuario.rol);
  },

  configurarCamposPorRol(rol) {
    const grupoSemestre = document.getElementById('grupo-semestre');
    const seccionMaterias = document.getElementById('seccion-materias');

    if (grupoSemestre) grupoSemestre.hidden = rol !== 'estudiante';
    if (seccionMaterias) seccionMaterias.hidden = rol !== 'mentor';
  },

  renderizarMaterias(catalogo, materiasDominadasIds = []) {
    const contenedor = document.getElementById('contenedor-materias');
    if (!contenedor) return;

    if (!catalogo || catalogo.length === 0) {
      contenedor.innerHTML = '<div class="empty-cell materias-empty">No hay materias activas en el catálogo general.</div>';
      this.actualizarContadorMaterias(0);
      return;
    }

    const { escaparHtml } = window.Utilidades;
    contenedor.innerHTML = '';
    const idsSet = new Set(materiasDominadasIds.map((id) => Number(id)));

    catalogo.forEach((materia) => {
      const label = document.createElement('label');
      label.className = 'materia-card-label';
      const isChecked = idsSet.has(Number(materia.id));

      label.innerHTML = `
        <input
          type="checkbox"
          name="materias[]"
          value="${escaparHtml(materia.id)}"
          ${isChecked ? 'checked' : ''}
        >
        <div class="materia-card-info">
          <div class="materia-card-title">${escaparHtml(materia.nombre)}</div>
          <div class="materia-card-code">Código: <strong>${escaparHtml(materia.codigo)}</strong></div>
          ${materia.descripcion ? `<div class="materia-card-desc">${escaparHtml(materia.descripcion)}</div>` : ''}
        </div>
      `;

      const checkbox = label.querySelector('input[type="checkbox"]');
      checkbox.addEventListener('change', () => {
        label.classList.toggle('selected', checkbox.checked);
        this.actualizarContadorMaterias();
      });

      label.classList.toggle('selected', isChecked);
      contenedor.appendChild(label);
    });

    this.actualizarContadorMaterias();
  },

  filtrarMateriasVisual(termino) {
    const limpio = termino.toLowerCase().trim();
    document.querySelectorAll('#contenedor-materias .materia-card-label').forEach((tarjeta) => {
      const texto = tarjeta.textContent.toLowerCase();
      tarjeta.hidden = !texto.includes(limpio);
    });
  },

  marcarTodasMaterias(seleccionar) {
    document.querySelectorAll('#contenedor-materias input[type="checkbox"]').forEach((cb) => {
      cb.checked = seleccionar;
      cb.closest('label')?.classList.toggle('selected', seleccionar);
    });
    this.actualizarContadorMaterias();
  },

  actualizarContadorMaterias(cantidad = null) {
    const elContador = document.getElementById('contador-materias');
    if (!elContador) return;

    const total = cantidad !== null
      ? cantidad
      : document.querySelectorAll('#contenedor-materias input[type="checkbox"]:checked').length;

    elContador.textContent = `${total} ${total === 1 ? 'materia seleccionada' : 'materias seleccionadas'}`;
  },

  obtenerMateriasSeleccionadas() {
    const checkboxes = document.querySelectorAll('#contenedor-materias input[name="materias[]"]:checked');
    return Array.from(checkboxes).map((cb) => parseInt(cb.value, 10));
  },

  limpiarCamposPassword() {
    const pass = document.getElementById('password');
    const passConfirm = document.getElementById('password_confirm');
    if (pass) pass.value = '';
    if (passConfirm) passConfirm.value = '';
  },

  setBotonCargando(cargando, tipo = 'perfil') {
    const btnId = tipo === 'materias' ? 'btn-submit-materias' : 'btn-submit-perfil';
    const textoReposo = tipo === 'materias' ? 'Guardar Materias Dominadas' : 'Guardar Cambios';
    const textoCargando = tipo === 'materias' ? 'Guardando materias...' : 'Guardando cambios...';
    window.Utilidades.setBotonCargando(btnId, cargando, textoReposo, textoCargando);
  },
};

window.PerfilVista = PerfilVista;
