<?php
/** Pruebas de integración contra MySQL del Módulo 10 base (gamificación XP y niveles). */

require_once __DIR__ . '/../lib/autoload.php';

use App\Contenedor;
use App\Contratos\GamificacionRepositorioInterface;
use App\Contratos\GamificacionServicioInterface;
use App\Controladores\GamificacionControlador;

echo "INICIANDO PRUEBAS AUTOMATIZADAS DEL MÓDULO 10 (BASE: PUNTOS XP Y LOGROS)\n\n";

$contenedor = new Contenedor();
$pdo = $contenedor->obtenerConexion();
$gamificacionRepo = $contenedor->obtenerGamificacionRepositorio();
$gamificacion = $contenedor->obtenerGamificacionServicio();
$gamificacionControlador = $contenedor->obtenerGamificacionControlador();
$perfilServicio = $contenedor->obtenerPerfilServicio();
$disponibilidadServicio = $contenedor->obtenerDisponibilidadServicio();

$totalPruebas = 0;
$pruebasPasadas = 0;

function assertPrueba(string $descripcion, bool $condicion): void {
  global $totalPruebas, $pruebasPasadas;
  $totalPruebas++;
  if ($condicion) {
    $pruebasPasadas++;
    echo "\033[32m✔ [PASS]\033[0m " . $descripcion . "\n";
  } else {
    echo "\033[31m✘ [FAIL]\033[0m " . $descripcion . "\n";
  }
}

assertPrueba(
  'SOLID (DIP/LSP): Contenedor resuelve interfaces y controlador de Gamificación',
  $gamificacionRepo instanceof GamificacionRepositorioInterface &&
  $gamificacion instanceof GamificacionServicioInterface &&
  $gamificacionControlador instanceof GamificacionControlador
);

// Usuario temporal solo para esta prueba
$correoPrueba = 'xp.test@studyplace.local';
$correoMentor = 'xp.mentor.test@studyplace.local';
$stmtClean = $pdo->prepare('DELETE FROM usuarios WHERE correo IN (?, ?)');
$stmtClean->execute([$correoPrueba, $correoMentor]);

$stmtCrear = $pdo->prepare(
  "INSERT INTO usuarios (nombre, correo, password_hash, rol, semestre)
   VALUES ('Estudiante XP', :correo, 'no_usar', 'estudiante', 1)"
);
$stmtCrear->execute([':correo' => $correoPrueba]);
$usuarioId = (int) $pdo->lastInsertId();

$stmtMentor = $pdo->prepare(
  "INSERT INTO usuarios (nombre, correo, password_hash, rol, semestre)
   VALUES ('Mentor XP', :correo, 'no_usar', 'mentor', NULL)"
);
$stmtMentor->execute([':correo' => $correoMentor]);
$mentorId = (int) $pdo->lastInsertId();

try {
  // 1. Las reglas iniciales existen (RF20)
  $stmtReglas = $pdo->query("SELECT COUNT(*) FROM reglas_puntos WHERE estado = 'activo'");
  assertPrueba(
    'RF20: Las 7 reglas de puntos iniciales están cargadas en la tabla',
    (int) $stmtReglas->fetchColumn() >= 7
  );

  // 2. Otorgar puntos por primera vez (RF20)
  assertPrueba(
    'RF20: Se otorgan 50 puntos por completar_perfil la primera vez',
    $gamificacion->otorgarPuntos($usuarioId, 'completar_perfil') === 50
  );

  // 3. No duplicar puntos (RNF8)
  assertPrueba(
    'RNF8: Repetir la misma acción no otorga puntos de nuevo',
    $gamificacion->otorgarPuntos($usuarioId, 'completar_perfil') === 0
  );

  // 4. Misma acción con referencias distintas (RNF8)
  assertPrueba(
    'RNF8: solicitar_sesion con referencia 1 otorga 10 puntos',
    $gamificacion->otorgarPuntos($usuarioId, 'solicitar_sesion', '1') === 10
  );

  assertPrueba(
    'RNF8: solicitar_sesion con otra referencia (2) vuelve a otorgar 10 puntos',
    $gamificacion->otorgarPuntos($usuarioId, 'solicitar_sesion', '2') === 10
  );

  assertPrueba(
    'RNF8: repetir solicitar_sesion con la referencia 1 no otorga puntos',
    $gamificacion->otorgarPuntos($usuarioId, 'solicitar_sesion', '1') === 0
  );

  // 5. Acción inexistente o parámetros inválidos
  assertPrueba(
    'RF20: Una acción que no existe en la tabla de reglas devuelve 0 puntos',
    $gamificacion->otorgarPuntos($usuarioId, 'accion_que_no_existe') === 0 &&
    $gamificacion->otorgarPuntos(0, 'completar_perfil') === 0
  );

  // 6. XP total
  $total = $gamificacion->obtenerXpTotal($usuarioId);
  assertPrueba(
    "RF20: El XP total acumulado es 70 (50 + 10 + 10), obtenido: {$total}",
    $total === 70
  );

  // 7. Historial: solo 3 filas, sin duplicados (RNF8)
  $stmtHist = $pdo->prepare('SELECT COUNT(*) FROM historial_xp WHERE usuario_id = :id');
  $stmtHist->execute([':id' => $usuarioId]);
  assertPrueba(
    'RNF8: El historial de XP tiene exactamente 3 registros, sin duplicados',
    (int) $stmtHist->fetchColumn() === 3
  );

  // 8. Cálculo de nivel (RF20) incluyendo casos límite
  $nivel = $gamificacion->calcularNivel(250);
  $nivelCero = $gamificacion->calcularNivel(0);
  $nivelNegativo = $gamificacion->calcularNivel(-30);
  assertPrueba(
    'RF20: calcularNivel(250) -> nivel 3 (50%), y entradas <= 0 -> nivel 1 (0%)',
    $nivel['nivel'] === 3 && $nivel['progreso_porcentaje'] === 50 &&
    $nivelCero['nivel'] === 1 && $nivelCero['progreso_porcentaje'] === 0 &&
    $nivelNegativo['nivel'] === 1 && $nivelNegativo['xp'] === 0
  );

  // 9. Resumen de logros para pantalla Mis Logros
  $resumen = $gamificacion->obtenerResumenLogros($usuarioId);
  assertPrueba(
    'RF20: obtenerResumenLogros devuelve nivel, historial (3) y reglas activas (>= 7)',
    $resumen['nivel']['xp'] === 70 &&
    count($resumen['historial']) === 3 &&
    count($resumen['reglas']) >= 7
  );

  // 10. Integración real con PerfilServicio y DisponibilidadServicio
  $perfilServicio->actualizarPerfil($mentorId, ['nombre' => 'Mentor XP Actualizado']);
  $disponibilidadServicio->crear($mentorId, [
    'dia_semana' => 'lunes',
    'hora_inicio' => '08:00',
    'hora_fin' => '10:00',
  ]);
  $xpMentor = $gamificacion->obtenerXpTotal($mentorId);
  assertPrueba(
    "RF20: PerfilServicio (+50) y DisponibilidadServicio (+30) otorgan 80 XP al mentor (obtenido: {$xpMentor})",
    $xpMentor === 80
  );
} catch (Throwable $e) {
  assertPrueba('Error inesperado durante las pruebas: ' . $e->getMessage(), false);
}

// Limpieza (historial_xp y disponibilidad se borran por ON DELETE CASCADE)
$stmtClean->execute([$correoPrueba, $correoMentor]);

echo "\nRESULTADOS: {$pruebasPasadas}/{$totalPruebas} pruebas superadas exitosamente.\n";
exit($pruebasPasadas === $totalPruebas ? 0 : 1);
