CREATE DATABASE IF NOT EXISTS `studyplace_db`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `studyplace_db`;

-- Tabla de usuarios del sistema
CREATE TABLE IF NOT EXISTS `usuarios` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nombre` VARCHAR(100) NOT NULL,
  `correo` VARCHAR(150) NOT NULL UNIQUE,
  `password_hash` VARCHAR(255) NOT NULL,
  `rol` ENUM('estudiante', 'mentor', 'administrador') NOT NULL,
  `semestre` TINYINT UNSIGNED NULL,
  `estado` ENUM('activo', 'suspendido', 'eliminado') NOT NULL DEFAULT 'activo',
  `intentos_fallidos` TINYINT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_usuarios_correo` (`correo`),
  INDEX `idx_usuarios_rol` (`rol`),
  INDEX `idx_usuarios_estado` (`estado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de tokens de autenticación para sesiones desacopladas
CREATE TABLE IF NOT EXISTS `tokens_sesion` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `usuario_id` INT NOT NULL,
  `token` VARCHAR(64) NOT NULL UNIQUE,
  `expira_en` DATETIME NOT NULL,
  `creado_en` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_tokens_token` (`token`),
  INDEX `idx_tokens_expira` (`expira_en`),
  CONSTRAINT `fk_tokens_usuario` FOREIGN KEY (`usuario_id`)
    REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Usuario administrador semilla (RF16)
-- Contraseña por defecto: Admin123*
INSERT INTO `usuarios` (`nombre`, `correo`, `password_hash`, `rol`, `semestre`, `estado`)
VALUES (
  'Administrador General',
  'admin@studyplace.local',
  '$2y$12$8/p4kMgt9Gg7y/Q2sDWVheEsFnUL45PegKJASyMr/8Y4H6lYigPqS',
  'administrador',
  NULL,
  'activo'
)
ON DUPLICATE KEY UPDATE
  `nombre` = VALUES(`nombre`),
  `password_hash` = VALUES(`password_hash`),
  `estado` = 'activo';

-- Tabla de materias (RF6)
CREATE TABLE IF NOT EXISTS `materias` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `codigo` VARCHAR(30) NOT NULL UNIQUE,
  `nombre` VARCHAR(150) NOT NULL,
  `descripcion` TEXT NULL,
  `estado` ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_materias_codigo` (`codigo`),
  INDEX `idx_materias_estado` (`estado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de espacios: aulas físicas y salas virtuales (RF8)
CREATE TABLE IF NOT EXISTS `espacios` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `nombre` VARCHAR(100) NOT NULL,
  `tipo` ENUM('fisico', 'virtual') NOT NULL,
  `capacidad` INT UNSIGNED NULL,
  `ubicacion` VARCHAR(255) NULL,
  `enlace_virtual` VARCHAR(255) NULL,
  `estado` ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_espacios_tipo` (`tipo`),
  INDEX `idx_espacios_estado` (`estado`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Datos semilla iniciales para materias (RF6)
INSERT INTO `materias` (`codigo`, `nombre`, `descripcion`, `estado`)
VALUES
  ('MAT-101', 'Cálculo Diferencial', 'Fundamentos de límites, derivadas y aplicaciones.', 'activo'),
  ('MAT-102', 'Cálculo Integral y Vectorial', 'Integrales definidas, métodos de integración y cálculo multivariable.', 'activo'),
  ('MAT-103', 'Álgebra Lineal', 'Matrices, determinantes, espacios vectoriales y transformaciones lineales.', 'activo'),
  ('MAT-201', 'Ecuaciones Diferenciales', 'Ecuaciones diferenciales ordinarias, modelado y transformadas de Laplace.', 'activo'),
  ('PRG-101', 'Fundamentos de Programación', 'Lógica algorítmica, estructuras de control, tipos de datos y modularidad.', 'activo'),
  ('PRG-201', 'Estructuras de Datos y Algoritmos', 'Pilas, colas, listas enlazadas, árboles binarios, grafos y complejidad.', 'activo'),
  ('PRG-301', 'Programación Orientada a Objetos', 'Clases, encapsulamiento, herencia, polimorfismo y patrones de diseño.', 'activo'),
  ('PRG-401', 'Desarrollo y Programación Web', 'Arquitectura frontend y backend, consumo de APIs REST, autenticación y JS moderno.', 'activo'),
  ('BD-301', 'Bases de Datos Relacionales', 'Modelo relacional, SQL, normalización, índices y transacciones ACID.', 'activo'),
  ('BD-401', 'Bases de Datos Avanzadas y NoSQL', 'Modelos NoSQL de documentos, clave-valor, grafos y alta disponibilidad.', 'activo'),
  ('FIS-101', 'Física General y Mecánica', 'Cinemática, dinámica, leyes de Newton, trabajo, energía y cantidad de movimiento.', 'activo'),
  ('EST-201', 'Probabilidad y Estadística', 'Estadística descriptiva, distribuciones probabilísticas e inferencia estadística.', 'activo'),
  ('RED-301', 'Redes de Comunicación', 'Modelo OSI y TCP/IP, direccionamiento IPv4/IPv6, enrutamiento y conmutación.', 'activo'),
  ('SO-201', 'Sistemas Operativos', 'Gestión de procesos, sincronización, memoria virtual y sistemas de archivos.', 'activo'),
  ('ING-401', 'Ingeniería y Arquitectura de Software', 'Metodologías ágiles, ciclo de vida del software, diagramas UML y calidad.', 'activo'),
  ('IA-501', 'Inteligencia Artificial y Machine Learning', 'Búsqueda heurística, aprendizaje supervisado, redes neuronales y visión artificial.', 'activo')
ON DUPLICATE KEY UPDATE
  `nombre` = VALUES(`nombre`),
  `descripcion` = VALUES(`descripcion`),
  `estado` = 'activo';

-- Datos semilla iniciales para espacios (RF8)
INSERT INTO `espacios` (`nombre`, `tipo`, `capacidad`, `ubicacion`, `enlace_virtual`, `estado`)
SELECT e.nombre, e.tipo, e.capacidad, e.ubicacion, e.enlace_virtual, 'activo'
FROM (
  SELECT 'Aula 104 - Edificio Central' AS nombre, 'fisico' AS tipo, 25 AS capacidad, 'Facultad de Ingeniería, Piso 1' AS ubicacion, NULL AS enlace_virtual
  UNION ALL SELECT 'Laboratorio de Cómputo B', 'fisico', 20, 'Edificio de Tecnologías, Piso 2', NULL
  UNION ALL SELECT 'Sala Virtual Google Meet 1', 'virtual', NULL, NULL, 'https://meet.google.com/abc-defg-hij'
  UNION ALL SELECT 'Sala Virtual Zoom Académica', 'virtual', NULL, NULL, 'https://zoom.us/j/1234567890'
) AS e
WHERE NOT EXISTS (
  SELECT 1 FROM `espacios` ex WHERE ex.nombre = e.nombre
);

-- Tabla de materias dominadas por mentores (RF5)
CREATE TABLE IF NOT EXISTS `mentor_materias` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `usuario_id` INT NOT NULL,
  `materia_id` INT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_mentor_materia` (`usuario_id`, `materia_id`),
  INDEX `idx_mentor_materias_usuario` (`usuario_id`),
  INDEX `idx_mentor_materias_materia` (`materia_id`),
  CONSTRAINT `fk_mentor_materias_usuario` FOREIGN KEY (`usuario_id`)
    REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_mentor_materias_materia` FOREIGN KEY (`materia_id`)
    REFERENCES `materias` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Horarios disponibles configurados por el mentor (RF7)
CREATE TABLE IF NOT EXISTS `disponibilidad_mentor` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `mentor_id` INT NOT NULL,
  `dia_semana` ENUM('lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado', 'domingo') NOT NULL,
  `hora_inicio` TIME NOT NULL,
  `hora_fin` TIME NOT NULL,
  `estado` ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_disponibilidad_mentor` (`mentor_id`),
  INDEX `idx_disponibilidad_dia` (`dia_semana`),
  CONSTRAINT `fk_disponibilidad_mentor`
    FOREIGN KEY (`mentor_id`) REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Registro de auditoría de acciones del administrador (RF19 base, RNF7)
CREATE TABLE IF NOT EXISTS `auditoria_admin` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `admin_id` INT NOT NULL,
  `accion` VARCHAR(50) NOT NULL,
  `usuario_afectado_id` INT NULL,
  `detalle` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX `idx_auditoria_admin` (`admin_id`),
  INDEX `idx_auditoria_afectado` (`usuario_afectado_id`),
  INDEX `idx_auditoria_fecha` (`created_at`),
  CONSTRAINT `fk_auditoria_admin` FOREIGN KEY (`admin_id`)
    REFERENCES `usuarios` (`id`),
  CONSTRAINT `fk_auditoria_afectado` FOREIGN KEY (`usuario_afectado_id`)
    REFERENCES `usuarios` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Tabla de reservas de tutorías (M6: RF10, RF11, RNF3)
CREATE TABLE IF NOT EXISTS `reservas` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `mentor_id` INT NOT NULL,
  `materia_id` INT NOT NULL,
  `disponibilidad_id` INT NOT NULL,
  `espacio_id` INT NULL,
  `solicitante_id` INT NOT NULL,
  `tipo` ENUM('individual', 'grupal') NOT NULL DEFAULT 'individual',
  `fecha` DATE NOT NULL,
  `hora_inicio` TIME NOT NULL,
  `hora_fin` TIME NOT NULL,
  `cupo_maximo` TINYINT UNSIGNED NOT NULL DEFAULT 1,
  `estado` ENUM('pendiente', 'aceptada', 'rechazada', 'cancelada', 'completada') NOT NULL DEFAULT 'pendiente',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX `idx_reservas_mentor_fecha` (`mentor_id`, `fecha`, `estado`),
  INDEX `idx_reservas_espacio_fecha` (`espacio_id`, `fecha`, `estado`),
  INDEX `idx_reservas_solicitante` (`solicitante_id`),
  INDEX `idx_reservas_disponibilidad` (`disponibilidad_id`),
  CONSTRAINT `fk_reservas_mentor` FOREIGN KEY (`mentor_id`)
    REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reservas_materia` FOREIGN KEY (`materia_id`)
    REFERENCES `materias` (`id`),
  CONSTRAINT `fk_reservas_disponibilidad` FOREIGN KEY (`disponibilidad_id`)
    REFERENCES `disponibilidad_mentor` (`id`),
  CONSTRAINT `fk_reservas_espacio` FOREIGN KEY (`espacio_id`)
    REFERENCES `espacios` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_reservas_solicitante` FOREIGN KEY (`solicitante_id`)
    REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Participantes inscritos en cada reserva (M6: RF10, RF11)
CREATE TABLE IF NOT EXISTS `reserva_participantes` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `reserva_id` INT NOT NULL,
  `estudiante_id` INT NOT NULL,
  `estado` ENUM('activo', 'cancelado') NOT NULL DEFAULT 'activo',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_reserva_estudiante` (`reserva_id`, `estudiante_id`),
  INDEX `idx_participantes_estudiante` (`estudiante_id`, `estado`),
  CONSTRAINT `fk_participantes_reserva` FOREIGN KEY (`reserva_id`)
    REFERENCES `reservas` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_participantes_estudiante` FOREIGN KEY (`estudiante_id`)
    REFERENCES `usuarios` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Reglas de puntos XP por acción (M10 base: RF20)
CREATE TABLE IF NOT EXISTS `reglas_puntos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `accion` VARCHAR(50) NOT NULL UNIQUE,
  `descripcion` VARCHAR(150) NOT NULL,
  `puntos` INT NOT NULL,
  `estado` ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Historial de XP ganado. El UNIQUE evita puntos duplicados (M10 base: RNF8)
CREATE TABLE IF NOT EXISTS `historial_xp` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `usuario_id` INT NOT NULL,
  `accion` VARCHAR(50) NOT NULL,
  `referencia` VARCHAR(50) NOT NULL DEFAULT '',
  `puntos` INT NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY `uk_xp_unico` (`usuario_id`, `accion`, `referencia`),
  INDEX `idx_historial_xp_usuario` (`usuario_id`),
  CONSTRAINT `fk_historial_xp_usuario` FOREIGN KEY (`usuario_id`)
    REFERENCES `usuarios` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_historial_xp_accion` FOREIGN KEY (`accion`)
    REFERENCES `reglas_puntos` (`accion`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- =====================================================================
-- DATOS SEMILLA DE PROYECTO (IDEMPOTENTES)
-- =====================================================================

-- 1. Reglas de puntos XP (RF20)
INSERT INTO `reglas_puntos` (`accion`, `descripcion`, `puntos`)
VALUES
  ('completar_perfil', 'Completar el perfil', 50),
  ('configurar_disponibilidad', 'Configurar disponibilidad horaria', 30),
  ('solicitar_sesion', 'Solicitar una sesión', 10),
  ('asistir_sesion', 'Asistir a una sesión', 25),
  ('dictar_sesion', 'Dictar una sesión', 40),
  ('dejar_resena', 'Dejar una reseña', 10),
  ('recibir_resena', 'Recibir una reseña', 15)
ON DUPLICATE KEY UPDATE
  `descripcion` = VALUES(`descripcion`),
  `puntos` = VALUES(`puntos`);

-- 2. Usuarios semilla (Mentores: Mentor123* | Estudiantes: Estudiante123*)
INSERT IGNORE INTO `usuarios` (`nombre`, `correo`, `password_hash`, `rol`, `semestre`, `estado`)
VALUES
  ('Carlos Mendoza', 'mentor.carlos@studyplace.local', '$2y$12$Vm/8azWFNONXM4ysiDsoJetcEJ9VlLK2qvoKsoEYuKn.SXVhajmRa', 'mentor', NULL, 'activo'),
  ('Ana Torres', 'mentor.ana@studyplace.local', '$2y$12$Vm/8azWFNONXM4ysiDsoJetcEJ9VlLK2qvoKsoEYuKn.SXVhajmRa', 'mentor', NULL, 'activo'),
  ('Luis Paredes', 'mentor.luis@studyplace.local', '$2y$12$Vm/8azWFNONXM4ysiDsoJetcEJ9VlLK2qvoKsoEYuKn.SXVhajmRa', 'mentor', NULL, 'activo'),
  ('Sofía Castro', 'estudiante.sofia@studyplace.local', '$2y$12$oTL6OV23DS7iiUIDdV3nFuX5d.ZfK7z9F0knpztZ3..y3vVxoX6Jq', 'estudiante', 4, 'activo'),
  ('Diego Salazar', 'estudiante.diego@studyplace.local', '$2y$12$oTL6OV23DS7iiUIDdV3nFuX5d.ZfK7z9F0knpztZ3..y3vVxoX6Jq', 'estudiante', 5, 'activo'),
  ('Lucía Herrera', 'estudiante.lucia@studyplace.local', '$2y$12$oTL6OV23DS7iiUIDdV3nFuX5d.ZfK7z9F0knpztZ3..y3vVxoX6Jq', 'estudiante', 2, 'activo'),
  ('Mateo Vega', 'suspendido.prueba@studyplace.local', '$2y$12$oTL6OV23DS7iiUIDdV3nFuX5d.ZfK7z9F0knpztZ3..y3vVxoX6Jq', 'estudiante', 3, 'suspendido');

-- 3. Materias dominadas por mentores semilla (RF5)
INSERT IGNORE INTO `mentor_materias` (`usuario_id`, `materia_id`)
SELECT u.id, m.id
FROM `usuarios` u
INNER JOIN `materias` m ON (
  (u.correo = 'mentor.carlos@studyplace.local' AND m.codigo IN ('MAT-101', 'MAT-103', 'PRG-101', 'EST-201')) OR
  (u.correo = 'mentor.ana@studyplace.local' AND m.codigo IN ('PRG-201', 'PRG-301', 'PRG-401', 'BD-301')) OR
  (u.correo = 'mentor.luis@studyplace.local' AND m.codigo IN ('BD-301', 'FIS-101', 'RED-301', 'ING-401'))
);

-- 4. Disponibilidad horaria de mentores semilla (RF7)
INSERT INTO `disponibilidad_mentor` (`mentor_id`, `dia_semana`, `hora_inicio`, `hora_fin`, `estado`)
SELECT u.id, franja.dia_semana, franja.hora_inicio, franja.hora_fin, 'activo'
FROM `usuarios` u
INNER JOIN (
  SELECT 'mentor.carlos@studyplace.local' AS correo, 'lunes' AS dia_semana, '08:00:00' AS hora_inicio, '12:00:00' AS hora_fin
  UNION ALL SELECT 'mentor.carlos@studyplace.local', 'miercoles', '14:00:00', '18:00:00'
  UNION ALL SELECT 'mentor.ana@studyplace.local', 'martes', '09:00:00', '13:00:00'
  UNION ALL SELECT 'mentor.ana@studyplace.local', 'jueves', '15:00:00', '19:00:00'
  UNION ALL SELECT 'mentor.luis@studyplace.local', 'viernes', '10:00:00', '14:00:00'
  UNION ALL SELECT 'mentor.luis@studyplace.local', 'sabado', '09:00:00', '12:00:00'
) AS franja ON franja.correo = u.correo
WHERE NOT EXISTS (
  SELECT 1 FROM `disponibilidad_mentor` d
  WHERE d.mentor_id = u.id
    AND d.dia_semana = franja.dia_semana
    AND d.hora_inicio = franja.hora_inicio
);

-- 5. Reservas semilla (1 individual y 1 grupal abierta para probar unión en M6)
INSERT INTO `reservas` (`mentor_id`, `materia_id`, `disponibilidad_id`, `espacio_id`, `solicitante_id`, `tipo`, `fecha`, `hora_inicio`, `hora_fin`, `cupo_maximo`, `estado`)
SELECT
  mentor.id,
  mat.id,
  disp.id,
  esp.id,
  est.id,
  'individual',
  DATE_ADD(CURDATE(), INTERVAL (7 + (0 - WEEKDAY(CURDATE()) + 7) % 7) DAY),
  '09:00:00',
  '10:00:00',
  1,
  'pendiente'
FROM `usuarios` mentor
INNER JOIN `materias` mat ON mat.codigo = 'MAT-101'
INNER JOIN `disponibilidad_mentor` disp ON disp.mentor_id = mentor.id AND disp.dia_semana = 'lunes' AND disp.estado = 'activo'
INNER JOIN `espacios` esp ON esp.nombre = 'Aula 104 - Edificio Central'
INNER JOIN `usuarios` est ON est.correo = 'estudiante.sofia@studyplace.local'
WHERE mentor.correo = 'mentor.carlos@studyplace.local'
  AND NOT EXISTS (
    SELECT 1 FROM `reservas` r
    WHERE r.mentor_id = mentor.id AND r.solicitante_id = est.id AND r.tipo = 'individual'
  )
LIMIT 1;

INSERT INTO `reservas` (`mentor_id`, `materia_id`, `disponibilidad_id`, `espacio_id`, `solicitante_id`, `tipo`, `fecha`, `hora_inicio`, `hora_fin`, `cupo_maximo`, `estado`)
SELECT
  mentor.id,
  mat.id,
  disp.id,
  esp.id,
  est.id,
  'grupal',
  DATE_ADD(CURDATE(), INTERVAL (7 + (1 - WEEKDAY(CURDATE()) + 7) % 7) DAY),
  '10:00:00',
  '11:30:00',
  5,
  'pendiente'
FROM `usuarios` mentor
INNER JOIN `materias` mat ON mat.codigo = 'PRG-401'
INNER JOIN `disponibilidad_mentor` disp ON disp.mentor_id = mentor.id AND disp.dia_semana = 'martes' AND disp.estado = 'activo'
INNER JOIN `espacios` esp ON esp.nombre = 'Sala Virtual Google Meet 1'
INNER JOIN `usuarios` est ON est.correo = 'estudiante.diego@studyplace.local'
WHERE mentor.correo = 'mentor.ana@studyplace.local'
  AND NOT EXISTS (
    SELECT 1 FROM `reservas` r
    WHERE r.mentor_id = mentor.id AND r.solicitante_id = est.id AND r.tipo = 'grupal'
  )
LIMIT 1;

-- Participantes semilla de las reservas creadas
INSERT IGNORE INTO `reserva_participantes` (`reserva_id`, `estudiante_id`, `estado`)
SELECT r.id, r.solicitante_id, 'activo'
FROM `reservas` r;

-- 6. Historial XP semilla (RF20, RNF8)
INSERT IGNORE INTO `historial_xp` (`usuario_id`, `accion`, `referencia`, `puntos`)
SELECT u.id, 'completar_perfil', '', 50
FROM `usuarios` u
WHERE u.correo IN (
  'mentor.carlos@studyplace.local',
  'mentor.ana@studyplace.local',
  'mentor.luis@studyplace.local',
  'estudiante.sofia@studyplace.local',
  'estudiante.diego@studyplace.local'
);

INSERT IGNORE INTO `historial_xp` (`usuario_id`, `accion`, `referencia`, `puntos`)
SELECT u.id, 'configurar_disponibilidad', '', 30
FROM `usuarios` u
WHERE u.correo IN (
  'mentor.carlos@studyplace.local',
  'mentor.ana@studyplace.local',
  'mentor.luis@studyplace.local'
);

INSERT IGNORE INTO `historial_xp` (`usuario_id`, `accion`, `referencia`, `puntos`)
SELECT r.solicitante_id, 'solicitar_sesion', CAST(r.id AS CHAR), 10
FROM `reservas` r;

-- 7. Auditoría inicial semilla (RF19 base)
INSERT INTO `auditoria_admin` (`admin_id`, `accion`, `usuario_afectado_id`, `detalle`)
SELECT adm.id, 'suspender_usuario', af.id, 'Usuario suspendido.prueba@studyplace.local suspendido (semilla inicial).'
FROM `usuarios` adm
INNER JOIN `usuarios` af ON af.correo = 'suspendido.prueba@studyplace.local'
WHERE adm.correo = 'admin@studyplace.local'
  AND NOT EXISTS (
    SELECT 1 FROM `auditoria_admin` a
    WHERE a.usuario_afectado_id = af.id AND a.accion = 'suspender_usuario'
  )
LIMIT 1;
