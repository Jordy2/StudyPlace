# TEMA

> Gestión de Mentoria de Pares y Tutorías Académicas.

Sistema web donde **estudiantes** pueden buscar **mentores** por materia y día, reservar sesiones de tutoría, confirmar su asistencia y dejar reseñas. Incluye puntos, insignias y rankings (gamificación) y un panel para el **administrador**.

## Integrantes del grupo

- Agudo Triana Jordy Manuel (Lider)
- Moreira Moreno Abel Daniel
- Mora Flores Briggitte Lisbeth
- Orellana Lavayen Dherian Mikael
- Herrera Motoche Danny Alexander
- Rodriguez Tierra Cesar Emanuel
- Carrillo Villao Alex Antonio
- Reyes Pozo Emily Lissette
- Ronald Steven Baque Pérez


## Requisitos funcionales

### Usuarios y seguridad
- **RF1.** Registro de usuarios (estudiante o mentor) con datos académicos y semestre actual.
- **RF2.** Inicio y cierre de sesión. Las cuentas suspendidas o eliminadas no pueden ingresar.
- **RF3.** Gestión de roles (estudiante, mentor y administrador).
- **RF4.** Restricción de acceso a las páginas y a la API según el rol.
- **RF5.** Gestión de perfil y selección de materias dominadas.
- **RF16.** Rol de administrador con permisos para administrar todo el sitio. Sus cuentas se crean solo desde la base de datos, nunca por el registro público.
- **RF17.** El administrador puede listar, buscar, editar, cambiar de rol (estudiante/mentor), suspender, reactivar y eliminar usuarios de roles inferiores. No puede modificar ni eliminar a otros administradores ni a sí mismo.
- **RF18.** El administrador puede cancelar cualquier reserva o sesión y eliminar reseñas inapropiadas.
- **RF19.** Registro de auditoría de las acciones del administrador (quién, qué, sobre quién y cuándo).

### Catálogo y horarios
- **RF6.** Catálogo de materias con código único. Solo el administrador crea, edita y elimina; los demás roles consultan.
- **RF7.** Configuración de franjas generales de disponibilidad por mentor (día, hora de inicio y fin). Las materias que domina se gestionan en el perfil (RF5), no se repiten en cada franja horaria.
- **RF8.** Catálogo de espacios: aulas físicas (con capacidad) y salas virtuales (enlace externo). Solo el administrador crea, edita y elimina; los demás roles consultan.

### Búsqueda
- **RF9.** Búsqueda de mentores filtrando por las materias dominadas de su perfil (RF5) y sus días disponibles (RF7), sin recargar la página.

### Reservas
- **RF10.** Reserva de sesiones individuales o grupales con cupo máximo.
- **RF11.** Validación de choques de horario y bloqueo por sobrecupo.
- **RF12.** Aceptación o rechazo de solicitudes por parte del mentor.

### Asistencia y evaluación
- **RF13.** Confirmación de asistencia mediante PIN de sesión.
- **RF14.** Reseñas de estudiantes a mentores (1 a 5 estrellas y comentario), habilitadas solo tras confirmar la asistencia.
- **RF15.** Acumulación de horas de vinculación para el mentor.
- **RF20.** Gamificación: puntos de experiencia (XP) por acciones (completar perfil, configurar disponibilidad, solicitar sesión, asistir, dictar sesión, dejar o recibir reseñas), niveles según el XP con barra de progreso y una página "Mis logros". Las reglas de puntos se guardan en una tabla.
- **RF21.** Gamificación: insignias que se otorgan automáticamente al cumplir condiciones (ej. "Primera sesión", "Mentor 5 estrellas", "10 sesiones").
- **RF22.** Gamificación: ranking de mentores (horas y reseñas) y de estudiantes (sesiones asistidas).

## Requisitos no funcionales

- **RNF1. Seguridad:** las contraseñas se almacenan con hash y el acceso a las páginas y a la API se controla según el rol. Cada endpoint verifica el rol en el servidor mediante un middleware; los de administración solo responden al administrador.
- **RNF2. Validación:** las entradas se validan en el back-end antes de procesarse, aunque el front también valide.
- **RNF3. Integridad:** las reservas no superan el cupo ni generan choques de horario, incluso con solicitudes simultáneas. Al suspender o eliminar un usuario no quedan reservas, reseñas ni horarios huérfanos (se recomienda baja lógica).
- **RNF4. Usabilidad:** interfaz sencilla y coherente, legible en computador y celular. El menú se adapta al rol.
- **RNF5. Alcance:** el sistema no incluye pagos ni servidores de video propios; las aulas virtuales usan enlaces externos.
- **RNF6. Arquitectura desacoplada:** el front-end (HTML/CSS/JS) no contiene código del servidor y se comunica con el back-end solo mediante una API JSON, de modo que se publique como sitio estático en GitHub Pages. El back-end (PHP y MySQL) se aloja aparte (XAMPP en desarrollo y demostración local, o un hosting con PHP y MySQL para acceso en línea). La API habilita CORS para el dominio de GitHub Pages.
- **RNF7. Trazabilidad:** las acciones del administrador quedan registradas en auditoría y las acciones destructivas piden confirmación.
- **RNF8. Gamificación justa:** los puntos los otorga solo el servidor y cada acción da puntos una sola vez, aunque se repita la petición.
- **RNF9. Diseño (MVC + SOLID):** el back-end es PHP orientado a objetos sin framework y sigue el patrón MVC adaptado a una API JSON, con capas de servicio y repositorio:
  - **Modelo:** entidades (`Modelos/`), servicios de negocio (`Servicios/`) y repositorios con el SQL (`Repositorios/`).
  - **Vista:** la representación JSON de la respuesta (`Vistas/`) y el front-end estático, que pinta la interfaz.
  - **Controlador:** clases (`Controladores/`) que reciben la petición, llaman al servicio y devuelven la respuesta.
  - Los endpoints de `api/` solo instancian el controlador y lo ejecutan. Los servicios dependen de interfaces (`Contratos/`), no de clases concretas.
- **RNF10. Autenticación entre dominios:** como el front (GitHub Pages) y la API están en dominios distintos, la sesión se maneja con un **token** que el front guarda y envía en el encabezado `Authorization`, en lugar de depender de cookies de `$_SESSION`. *(Decisión a confirmar en el módulo 1.)*
 
## Arquitectura
 
- **Frontend:** Se publica en GitHub Pages
- **Backend:** PHP orientado a objetos, sin framework. Recibe peticiones, aplica las reglas y guarda en MySQL.
- **Base de datos:** MySQL.

### Actualizar una base de datos existente

Si la base ya tenía la versión anterior de `disponibilidad_mentor` vinculada a materias, ejecuta una sola vez `database/migraciones/002_disponibilidad_general.sql` después de actualizar el código. La migración conserva una copia de la tabla anterior en `disponibilidad_mentor_legado`. Si los datos de las materias muestran signos `?` en lugar de tildes, ejecuta `database/migraciones/003_corregir_tildes_materias.sql`; esta corrección de datos es repetible y no cambia el esquema. Para activar la gestión de usuarios y la auditoría (módulo 11), ejecuta una sola vez `database/migraciones/004_auditoria.sql`; crea la tabla `auditoria_admin`. Para una instalación nueva, usa `database/script.sql`.

## Instalación y ejecución en el IDE

### Qué necesitas antes de empezar

- XAMPP, que incluye Apache, MySQL y PHP. Debe ser PHP 8.0 o superior.
- Git.
- Visual Studio Code.

### Pasos

1. Descarga el proyecto dentro de la carpeta `htdocs` de XAMPP. Abre una terminal, entra a esa carpeta con el comando `cd C:\xampp\htdocs` y luego escribe `git clone https://github.com/Jordy2/StudyPlace.git`.

2. Abre el proyecto en Visual Studio Code. Ve a Archivo → Abrir carpeta y elige `C:\xampp\htdocs\StudyPlace`.

3. Prepara la base de datos:
   - Abre el Panel de Control de XAMPP y pulsa Start en Apache y en MySQL.
   - Entra a `http://localhost/phpmyadmin` en el navegador.
   - Crea una base de datos llamada `studyplace_db` con el cotejamiento `utf8mb4_unicode_ci`.
   - Entra a esa base de datos, ve a la pestaña Importar y selecciona el archivo `database/script.sql` del proyecto.

4. Revisa que la configuración local sea correcta:
   - En `backend/config/database.php` deben estar estos valores: host `localhost`, base de datos `studyplace_db`, usuario `root`, contraseña vacía y puerto `3306`.
   - En `frontend/js/config.js`, `BASE_URL` apunta automáticamente a `http://localhost/StudyPlace/backend/api` cuando se accede desde `localhost` o `127.0.0.1` (en producción usa `URL_API_PRODUCCION`, salvo que se defina `window.STUDYPLACE_API_URL` o `<meta name="studyplace-api-url">`).

5. Comprueba que todo funciona:
   - Abre `http://localhost/StudyPlace/backend/api/health.php`. Si la API está bien, responderá sin errores.
   - Abre `http://localhost/StudyPlace/frontend/index.html` para ver la aplicación.

### Credenciales de prueba (datos semilla)

Al importar `database/script.sql`, el sistema carga usuarios de demostración para todos los roles:

| Rol | Estado | Correo | Contraseña |
|---|---|---|---|
| **Administrador** | `activo` | `admin@studyplace.local` | `Admin123*` |
| **Mentor** (Carlos Mendoza) | `activo` | `mentor.carlos@studyplace.local` | `Mentor123*` |
| **Mentor** (Ana Torres) | `activo` | `mentor.ana@studyplace.local` | `Mentor123*` |
| **Mentor** (Luis Paredes) | `activo` | `mentor.luis@studyplace.local` | `Mentor123*` |
| **Estudiante** (Sofía Castro) | `activo` | `estudiante.sofia@studyplace.local` | `Estudiante123*` |
| **Estudiante** (Diego Salazar) | `activo` | `estudiante.diego@studyplace.local` | `Estudiante123*` |
| **Estudiante** (Lucía Herrera) | `activo` | `estudiante.lucia@studyplace.local` | `Estudiante123*` |
| **Estudiante** (Mateo Vega — prueba bloqueo) | `suspendido` | `suspendido.prueba@studyplace.local` | `Estudiante123*` |

> **Nota:** Estas credenciales son exclusivamente para pruebas y demostración en entorno local; deben reemplazarse antes de cualquier despliegue en producción.

## Despliegue en producción (GitHub Pages + Backend PHP)

El proyecto está preparado para publicar el **frontend** en GitHub Pages y el **backend** en un hosting PHP/MySQL independiente (por ejemplo `https://studyplace.zkreations.com/`):

1. **Sube el backend al servidor:**
   - Sube el contenido de `backend/` (`api/`, `config/`, `lib/`, `src/`) a la raíz de tu dominio o subdominio (de modo que la API quede accesible en `https://studyplace.zkreations.com/api`).
   - *(Si decides subir la carpeta `backend/` completa dentro de la raíz, actualiza `URL_API_PRODUCCION` en `frontend/js/config.js` a `https://studyplace.zkreations.com/backend/api`).*

2. **Configura el entorno (`backend/.env`):**
   - Copia `backend/.env.example` a `backend/.env` (archivo ignorado por Git) y completa tus credenciales de MySQL (`DB_HOST`, `DB_NAME`, `DB_USER`, `DB_PASS`, `DB_PORT`).
   - En `CORS_ORIGINS`, indica el dominio exacto de tu frontend en GitHub Pages (por defecto `https://jordy2.github.io`, sin `/` al final; puedes separar varios orígenes por coma).

3. **Prepara la base de datos en el hosting:**
   - Crea la base de datos con cotejamiento `utf8mb4_unicode_ci` e importa `database/script.sql`.
   - Reemplaza o elimina las cuentas semilla de prueba antes de abrir el sitio al público.

4. **Verifica la API y el frontend:**
   - Abre `https://studyplace.zkreations.com/api/health.php` para confirmar la conexión con MySQL.
   - Publica la carpeta `frontend/` en GitHub Pages. `frontend/js/config.js` detectará que no está en `localhost` y usará `URL_API_PRODUCCION` automáticamente.
   - El archivo `backend/api/.htaccess` ya reenvía la cabecera `Authorization` para mantener las sesiones `Bearer` en hostings Apache con CGI/PHP-FPM.

### Ejecutar las pruebas

Abre la terminal de Visual Studio Code (menú Terminal → Nueva terminal) y ejecuta estos comandos, uno por uno, desde la carpeta del proyecto:

`php backend/tests/verificar_modulo1.php`
`php backend/tests/verificar_modulo2.php`
`php backend/tests/verificar_modulo3.php`
`php backend/tests/verificar_modulos4_5.php`
`php backend/tests/verificar_modulo6.php`
`php backend/tests/verificar_modulo10.php`
`php backend/tests/verificar_modulo11.php`
`php backend/tests/verificar_integracion_repositorios.php`
`php backend/tests/verificar_seguridad_y_http.php`

## Roles
 
| Rol | Qué puede hacer | Requisitos asociados |
|---|---|---|
| Estudiante | Buscar mentores, solicitar reservas, confirmar asistencia con PIN, calificar con reseñas, ganar puntos (XP), desbloquear insignias y consultar rankings | RF1, RF2, RF4, RF5, RF9, RF10, RF13, RF14, RF20, RF21, RF22 |
| Mentor | Configurar disponibilidad horaria, gestionar solicitudes (aceptar/rechazar), generar PIN de sesión, acumular horas de vinculación, ganar puntos e insignias | RF1, RF2, RF4, RF5, RF7, RF12, RF13, RF15, RF20, RF21 |
| Administrador | Gestionar usuarios (suspender/reactivar/eliminar/cambio de rol), administrar catálogos (materias y espacios), moderar reservas y reseñas, y consultar auditoría. Se crea solo desde la base de datos | RF3, RF4, RF6, RF8, RF16, RF17, RF18, RF19 |

## Estructura de carpetas
 
```
root/
├── frontend/        ← la página web (se publica en GitHub Pages)
├── backend/         ← la API en PHP (se copia a xampp/htdocs)
├── database/        ← script.sql y datos_prueba.sql
├── docs/            ← sitio de documentación (Hugo)
└── documentacion/   ← entregables del profesor (.docx y bitácoras)
```
 
### backend
 
```
backend/
├── api/             ← endpoints organizados por recurso/módulo
│   ├── admin/           ← gestión de usuarios, moderación y auditoría
│   ├── asistencia/      ← generación de PIN y registro de asistencia
│   ├── auth/            ← registro, login, logout, sesión
│   ├── busqueda/        ← búsqueda de mentores con filtros
│   ├── catalogos/       ← materias y espacios
│   ├── disponibilidad/  ← horarios disponibles del mentor
│   ├── gamificacion/    ← puntos XP, insignias, niveles y ranking
│   ├── perfil/          ← perfil y materias dominadas
│   ├── reservas/        ← creación y consulta de reservas
│   ├── resenas/         ← calificaciones y comentarios
│   └── solicitudes/     ← aceptación/rechazo de tutorías
├── src/
│   ├── Controladores/   ← reciben la petición y responden
│   ├── Servicios/       ← aquí va la lógica ("las reglas")
│   ├── Repositorios/    ← aquí va TODO el SQL
│   ├── Modelos/         ← clases simples: Usuario, Reserva...
│   ├── Contratos/       ← interfaces
│   ├── Middleware/      ← revisa sesión y rol
│   ├── Validadores/     ← reglas de reserva (cupo, choque de horario)
│   ├── Insignias/       ← una clase por insignia
│   ├── Vistas/          ← formato del JSON de salida
│   └── Contenedor.php   ← arma y conecta todas las clases
├── lib/             ← utilidades: autoload, cors, respuesta
└── config/          ← conexión a la base de datos
```
 
### frontend
 
```
frontend/
├── index.html       ← página de inicio / bienvenida
├── paginas/         ← una página HTML por pantalla (login, perfil, buscar, reservas, admin, logros...)
├── css/             ← estilos modulares (tokens.css, base.css, layout.css, componentes.css y paginas/)
└── js/
    ├── api.js           ← único lugar que habla con el backend
    ├── config.js        ← dirección del backend según entorno
    ├── componentes/     ← utilidades, modal, tabla, menú por rol y layout de sesión
    ├── modelos/         ← comunicación con la API por módulo
    ├── vistas/          ← manipulación del DOM y renderizado en pantalla
    └── controladores/   ← coordinación de eventos, validaciones y flujo Modelo ↔ Vista
```

## Comunicación entre capas
 
Cuando un usuario hace una acción, la petición recorre siempre:
 
```
Página → api.js → endpoint (api/) → Controlador → Servicio → Repositorio → MySQL
```
 
| Capa | Hace | NO hace |
|---|---|---|
| Endpoint (`api/`) | Crea el controlador y lo ejecuta | Lógica ni SQL |
| Controlador | Lee la petición y devuelve la respuesta | Lógica ni SQL |
| Servicio | Aplica las reglas del negocio | SQL ni leer `$_POST` |
| Repositorio | Escribe el SQL | Reglas del negocio |
 
Otras reglas del equipo:
 
- Los servicios reciben sus repositorios **por el constructor** (no crean la conexión ellos mismos).
- Para agregar una regla de reserva o una insignia nueva, se **crea una clase nueva**, no se edita las existentes.
- Todo dato se valida tanto en el frontend como en el backend.
- Las contraseñas se guardan con hash. Nunca en texto plano.
- Los puntos de gamificación los da solo el servidor, una sola vez por acción.
- Las acciones destructivas piden confirmación.

  
## Orden de desarrollo

El orden de implementación, las dependencias técnicas, el estado de avance y los responsables de cada módulo se encuentran detallados en [MODULOS.md](MODULOS.md).
 
### Alcance primer parcial
  
- **Módulos incluidos:** Módulos 1 al 6, junto con las versiones base de **M10** (puntos, niveles y "Mis logros") y **M11** (gestión de usuarios y auditoría inicial).
- **Requisitos funcionales cubiertos:** RF1, RF2, RF3, RF4, RF5, RF6, RF7, RF8, RF9, RF10, RF11, RF16, RF17 (CRUD y estado de usuarios) y RF20 (base de puntos XP y niveles).

### Alcance segundo parcial

- **Módulos incluidos:** Módulos 7, 8, 9, completitud de **M10** (insignias automáticas y rankings) y moderación avanzada en **M11** (cancelación de sesiones y eliminación de reseñas).
- **Requisitos funcionales cubiertos:** RF12, RF13, RF14, RF15, RF18, RF19 (auditoría completa de moderación), RF21 y RF22. 
 
## Qué NO incluye el proyecto
 
- Pagos.
- Servidor de video propio. Las aulas virtuales usan enlaces externos (Meet, Zoom, etc.).

## Checklist de entrega

### Primer parcial
- [x] Repositorio grupal en GitHub (`https://github.com/Jordy2/StudyPlace.git`).
- [x] Base de datos e infraestructura inicial (`database/script.sql` y migraciones).
- [x] Módulos del Primer Parcial (`M1`–`M6`, `M10 base`, `M11 base`) implementados y scripts en `backend/tests/`.
- [x] Documento de alcance (`documentacion/Alcande del proyecto.pdf`) y control en `MODULOS.md`.
- [x] Adjuntar el **Plan de Pruebas**.
- [x] Adjuntar el **Documento de Diseño Detallado (actualizado)**.
- [x] Implementar y documentar una **técnica de tolerancia a fallos**.
- [x] Comentar el código fuente (`backend/` y `frontend/js/`).
- [x] Documentar cómo abrir y ejecutar el proyecto en el IDE.
- [ ] Elaborar la **Bitácora de actividades** (7 h/integrante, módulos y % de avance parcial).
- [x] Incluir el **Artículo de investigación**.

### Segundo parcial
- [ ] Completar módulos del Segundo Parcial (`M7`–`M9`, `M10 completo`, `M11 moderación`).
- [ ] Redactar **Manual de Usuario** y **Manual Técnico de Desarrollo**.
- [ ] Redactar **Política de Mantenimiento** del sistema.
- [ ] Mantener código comentado e instrucciones para abrir el proyecto en el IDE.
- [ ] Elaborar la **Bitácora de actividades** (7 h/integrante, módulos y % de avance).
- [ ] Subir video a **YouTube** (≤ 10 min) cubriendo cada punto de la métrica.
