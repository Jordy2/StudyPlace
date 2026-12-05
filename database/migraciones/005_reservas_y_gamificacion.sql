-- Migración M6 y M10 base: tablas de reservas, participantes, reglas de puntos e historial XP.
-- Repetible e idempotente para bases ya inicializadas.
USE `studyplace_db`;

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

CREATE TABLE IF NOT EXISTS `reglas_puntos` (
  `id` INT AUTO_INCREMENT PRIMARY KEY,
  `accion` VARCHAR(50) NOT NULL UNIQUE,
  `descripcion` VARCHAR(150) NOT NULL,
  `puntos` INT NOT NULL,
  `estado` ENUM('activo', 'inactivo') NOT NULL DEFAULT 'activo',
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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
