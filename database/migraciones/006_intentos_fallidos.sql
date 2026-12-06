-- Migración M1 (seguridad): control de intentos fallidos consecutivos de inicio de sesión.
-- No fija USE para permitir ejecución tanto en local (studyplace_db) como en hosting.

ALTER TABLE `usuarios`
  ADD COLUMN `intentos_fallidos` TINYINT UNSIGNED NOT NULL DEFAULT 0 AFTER `estado`;
