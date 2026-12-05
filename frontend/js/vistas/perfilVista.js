/** Vista de perfil académico y selector de materias dominadas para mentores. */
const PerfilVista = {
  mostrarAlerta(mensaje, esError = false) {
    window.Utilidades.mostrarAlerta('alerta-global', mensaje, esError, { scrollArriba: true });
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
      const iniciales = (usuario.nombre || 'U')
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0].toUpperCase())
        .join('');
      elAvatar.textContent = iniciales;
    }

    this.configurarCamposPorRol(usuario.rol);
  },

  configurarCamposPorRol(rol) {
    const grupoSemestre = document.getElementById('grupo-semestre');
    const seccionMaterias = document.getElementById('seccion-materias');

    if (rol === 'estudiante') {
      if (grupoSemestre) grupoSemestre.style.display = 'flex';
      if (seccionMaterias) seccionMaterias.style.display = 'none';
    } else if (rol === 'mentor') {
      if (grupoSemestre) grupoSemestre.style.display = 'none';
      if (seccionMaterias) seccionMaterias.style.display = 'block';
    } else {
      if (grupoSemestre) grupoSemestre.style.display = 'none';
      if (seccionMaterias) seccionMaterias.style.display = 'none';
    }
  },

  renderizarMaterias(catalogo, materiasDominadasIds = []) {
    const contenedor = document.getElementById('contenedor-materias');
    if (!contenedor) return;

    if (!catalogo || catalogo.length === 0) {
      contenedor.innerHTML = '<div class="empty-cell materias-empty">No hay materias activas en el catálogo general.</div>';
      this.actualizarContadorMaterias(0);
      return;
    }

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
          value="${this.escaparHtml(materia.id)}"
          ${isChecked ? 'checked' : ''}
        >
        <div class="materia-card-info">
          <div class="materia-card-title">${this.escaparHtml(materia.nombre)}</div>
          <div class="materia-card-code">Código: <strong>${this.escaparHtml(materia.codigo)}</strong></div>
          ${materia.descripcion ? `<div class="materia-card-desc">${this.escaparHtml(materia.descripcion)}</div>` : ''}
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
      tarjeta.style.display = texto.includes(limpio) ? 'flex' : 'none';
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
    const btn = document.getElementById(btnId);
    if (!btn) return;

    btn.disabled = cargando;
    if (tipo === 'materias') {
      btn.textContent = cargando ? 'Guardando materias...' : 'Guardar Materias Dominadas';
    } else {
      btn.textContent = cargando ? 'Guardando cambios...' : 'Guardar Cambios';
    }
  },

  escaparHtml(texto) {
    return window.Utilidades.escaparHtml(texto);
  },
};

window.PerfilVista = PerfilVista;
