<?php
/**
 * Pruebas de integración real sobre MySQL para ReservaRepositorio y MentorMateriaRepositorio (B4).
 * Crea datos temporales aislados y los limpia en el bloque finally sin alterar registros previos.
 */

require_once __DIR__ . '/../lib/autoload.php';

use App\Contenedor;
use App\Modelos\Reserva;
use App\Repositorios\MentorMateriaRepositorio;
use App\Repositorios\ReservaRepositorio;

echo "INICIANDO PRUEBAS DE INTEGRACIÓN REAL DE REPOSITORIOS (MySQL)\n\n";

$contenedor = new Contenedor();
$pdo = $contenedor->obtenerConexion();
$reservaRepo = new ReservaRepositorio($pdo);
$mentorMateriaRepo = new MentorMateriaRepositorio($pdo);

$totalPruebas = 0;
$pruebasPasadas = 0;

function assertIntegracion(string $descripcion, bool $condicion): void {
  global $totalPruebas, $pruebasPasadas;
  $totalPruebas++;
  if ($condicion) {
    $pruebasPasadas++;
    echo "\033[32m✔ [PASS]\033[0m {$descripcion}\n";
  } else {
    echo "\033[31m✘ [FAIL]\033[0m {$descripcion}\n";
  }
}

$sufijo = bin2hex(random_bytes(4));
$ids = [
  'mentor' => null,
  'estudiante1' => null,
  'estudiante2' => null,
  'materiaActiva1' => null,
  'materiaActiva2' => null,
  'materiaInactiva' => null,
  'espacio' => null,
  'disponibilidad' => null,
  'reserva1' => null,
  'reserva2' => null,
];

try {
  $hash = password_hash('ClaveTest123*', PASSWORD_BCRYPT);

  $stmtUser = $pdo->prepare(
    'INSERT INTO usuarios (nombre, correo, password_hash, rol, semestre, estado)
     VALUES (:nombre, :correo, :hash, :rol, :semestre, "activo")'
  );

  $stmtUser->execute([
    ':nombre' => "Mentor Repo {$sufijo}",
    ':correo' => "mentor.repo.{$sufijo}@studyplace.local",
    ':hash' => $hash,
    ':rol' => 'mentor',
    ':semestre' => null,
  ]);
  $ids['mentor'] = (int) $pdo->lastInsertId();

  $stmtUser->execute([
    ':nombre' => "Est1 Repo {$sufijo}",
    ':correo' => "est1.repo.{$sufijo}@studyplace.local",
    ':hash' => $hash,
    ':rol' => 'estudiante',
    ':semestre' => 4,
  ]);
  $ids['estudiante1'] = (int) $pdo->lastInsertId();

  $stmtUser->execute([
    ':nombre' => "Est2 Repo {$sufijo}",
    ':correo' => "est2.repo.{$sufijo}@studyplace.local",
    ':hash' => $hash,
    ':rol' => 'estudiante',
    ':semestre' => 5,
  ]);
  $ids['estudiante2'] = (int) $pdo->lastInsertId();

  $stmtMat = $pdo->prepare(
    'INSERT INTO materias (codigo, nombre, descripcion, estado)
     VALUES (:codigo, :nombre, :desc, :estado)'
  );
  $stmtMat->execute([
    ':codigo' => "INT1-{$sufijo}",
    ':nombre' => "Materia Activa 1 {$sufijo}",
    ':desc' => 'Prueba integración',
    ':estado' => 'activo',
  ]);
  $ids['materiaActiva1'] = (int) $pdo->lastInsertId();

  $stmtMat->execute([
    ':codigo' => "INT2-{$sufijo}",
    ':nombre' => "Materia Activa 2 {$sufijo}",
    ':desc' => 'Prueba integración',
    ':estado' => 'activo',
  ]);
  $ids['materiaActiva2'] = (int) $pdo->lastInsertId();

  $stmtMat->execute([
    ':codigo' => "INT3-{$sufijo}",
    ':nombre' => "Materia Inactiva {$sufijo}",
    ':desc' => 'Prueba integración',
    ':estado' => 'inactivo',
  ]);
  $ids['materiaInactiva'] = (int) $pdo->lastInsertId();

  $stmtEsp = $pdo->prepare(
    'INSERT INTO espacios (nombre, tipo, capacidad, ubicacion, enlace_virtual, estado)
     VALUES (:nombre, "fisico", 5, "Bloque Test", NULL, "activo")'
  );
  $stmtEsp->execute([':nombre' => "Aula Repo {$sufijo}"]);
  $ids['espacio'] = (int) $pdo->lastInsertId();

  $fechaFutura = (new DateTimeImmutable('+10 days'))->format('Y-m-d');
  $diasSemana = [
    'Monday' => 'lunes',
    'Tuesday' => 'martes',
    'Wednesday' => 'miercoles',
    'Thursday' => 'jueves',
    'Friday' => 'viernes',
    'Saturday' => 'sabado',
    'Sunday' => 'domingo',
  ];
  $diaSemana = $diasSemana[(new DateTimeImmutable($fechaFutura))->format('l')];

  $stmtDisp = $pdo->prepare(
    'INSERT INTO disponibilidad_mentor (mentor_id, dia_semana, hora_inicio, hora_fin, estado)
     VALUES (:mentor, :dia, "08:00:00", "14:00:00", "activo")'
  );
  $stmtDisp->execute([
    ':mentor' => $ids['mentor'],
    ':dia' => $diaSemana,
  ]);
  $ids['disponibilidad'] = (int) $pdo->lastInsertId();

  // 1. Bloqueos pesimistas dentro de transacción real
  $reservaRepo->iniciarTransaccion();
  $dispBloqueada = $reservaRepo->bloquearDisponibilidad($ids['disponibilidad']);
  $espBloqueado = $reservaRepo->bloquearEspacio($ids['espacio']);
  $reservaRepo->bloquearUsuarios([$ids['estudiante1'], $ids['mentor'], $ids['mentor']]);
  $reservaRepo->confirmarTransaccion();

  assertIntegracion(
    'ReservaRepositorio: bloquearDisponibilidad(), bloquearEspacio() y bloquearUsuarios() operan dentro de transacción',
    $dispBloqueada !== null && (int) $dispBloqueada['id'] === $ids['disponibilidad']
      && $espBloqueado !== null && (int) $espBloqueado['id'] === $ids['espacio']
  );

  // 2. Creación de reserva grupal (cupo 2) de 09:00:00 a 10:00:00 y participante inicial
  $reserva1 = $reservaRepo->crear(new Reserva(
    null,
    $ids['mentor'],
    $ids['materiaActiva1'],
    $ids['disponibilidad'],
    $ids['espacio'],
    $ids['estudiante1'],
    'grupal',
    $fechaFutura,
    '09:00:00',
    '10:00:00',
    2,
    'pendiente'
  ));
  $ids['reserva1'] = $reserva1->getId();
  $reservaRepo->agregarParticipante($ids['reserva1'], $ids['estudiante1']);

  assertIntegracion(
    'ReservaRepositorio: intervalo adyacente (10:00-11:00 tras 09:00-10:00) NO produce choque para mentor, estudiante ni espacio',
    !$reservaRepo->existeChoqueMentor($ids['mentor'], $fechaFutura, '10:00:00', '11:00:00')
      && !$reservaRepo->existeChoqueEstudiante($ids['estudiante1'], $fechaFutura, '10:00:00', '11:00:00')
      && !$reservaRepo->existeChoqueEspacio($ids['espacio'], $fechaFutura, '10:00:00', '11:00:00')
  );

  assertIntegracion(
    'ReservaRepositorio: solapamiento parcial (09:30-10:30) SÍ detecta choque en mentor, estudiante y espacio',
    $reservaRepo->existeChoqueMentor($ids['mentor'], $fechaFutura, '09:30:00', '10:30:00')
      && $reservaRepo->existeChoqueEstudiante($ids['estudiante1'], $fechaFutura, '09:30:00', '10:30:00')
      && $reservaRepo->existeChoqueEspacio($ids['espacio'], $fechaFutura, '09:30:00', '10:30:00')
  );

  // 3. listarGrupalesDisponibles() antes y después de llenar el cupo + reactivación tras cancelación
  $disponiblesAntes = $reservaRepo->listarGrupalesDisponibles($ids['estudiante2'], $fechaFutura);
  $idsAntes = array_map(static fn(array $r): int => (int) $r['id'], $disponiblesAntes);
  assertIntegracion(
    'ReservaRepositorio: listarGrupalesDisponibles() incluye grupal con cupo disponible',
    in_array($ids['reserva1'], $idsAntes, true)
  );

  $reservaRepo->agregarParticipante($ids['reserva1'], $ids['estudiante2']);
  $disponiblesLlena = $reservaRepo->listarGrupalesDisponibles($ids['estudiante2'], $fechaFutura);
  $idsLlena = array_map(static fn(array $r): int => (int) $r['id'], $disponiblesLlena);
  assertIntegracion(
    'ReservaRepositorio: listarGrupalesDisponibles() excluye reserva grupal cuando alcanza cupo_maximo (HAVING participantes < cupo_maximo)',
    !in_array($ids['reserva1'], $idsLlena, true) && $reservaRepo->contarParticipantes($ids['reserva1']) === 2
  );

  $cancelado = $reservaRepo->cancelarParticipacion($ids['reserva1'], $ids['estudiante2']);
  $reactivado = $reservaRepo->agregarParticipante($ids['reserva1'], $ids['estudiante2']);
  assertIntegracion(
    'ReservaRepositorio: cancelarParticipacion() + agregarParticipante() reactiva fila cancelada (ON DUPLICATE KEY UPDATE)',
    $cancelado && $reactivado
      && $reservaRepo->esParticipanteActivo($ids['reserva1'], $ids['estudiante2'])
      && $reservaRepo->contarParticipantes($ids['reserva1']) === 2
  );

  // 4. MentorMateriaRepositorio sobre MySQL real
  $mentorMateriaRepo->sincronizarMateriasMentor($ids['mentor'], [
    $ids['materiaActiva1'],
    $ids['materiaInactiva'],
  ]);
  $materiasTrasAlta = $mentorMateriaRepo->obtenerMateriasPorMentor($ids['mentor']);
  $idsActivosAlta = array_map(static fn($m): int => (int) $m->getId(), $materiasTrasAlta);

  assertIntegracion(
    'MentorMateriaRepositorio: alta atómica y obtenerMateriasPorMentor() excluye materias con estado inactivo',
    $idsActivosAlta === [$ids['materiaActiva1']]
      && count($mentorMateriaRepo->obtenerIdsMateriasPorMentor($ids['mentor'])) === 2
  );

  $mentorMateriaRepo->sincronizarMateriasMentor($ids['mentor'], [$ids['materiaActiva2']]);
  $materiasReemplazo = $mentorMateriaRepo->obtenerIdsMateriasPorMentor($ids['mentor']);
  assertIntegracion(
    'MentorMateriaRepositorio: reemplazo parcial sustituye materias previas atómicamente',
    $materiasReemplazo === [$ids['materiaActiva2']]
  );

  $mentorMateriaRepo->sincronizarMateriasMentor($ids['mentor'], []);
  assertIntegracion(
    'MentorMateriaRepositorio: vaciado completo elimina todas las asignaciones del mentor',
    $mentorMateriaRepo->obtenerIdsMateriasPorMentor($ids['mentor']) === []
  );
} finally {
  if ($pdo->inTransaction()) {
    $pdo->rollBack();
  }

  $limpiarPorId = static function (PDO $pdo, string $tabla, ?int $id): void {
    if ($id !== null) {
      $stmt = $pdo->prepare("DELETE FROM {$tabla} WHERE id = :id");
      $stmt->execute([':id' => $id]);
    }
  };

  if ($ids['reserva1'] !== null) {
    $pdo->prepare('DELETE FROM reserva_participantes WHERE reserva_id = :id')
      ->execute([':id' => $ids['reserva1']]);
    $limpiarPorId($pdo, 'reservas', $ids['reserva1']);
  }
  if ($ids['mentor'] !== null) {
    $pdo->prepare('DELETE FROM mentor_materias WHERE usuario_id = :id')
      ->execute([':id' => $ids['mentor']]);
  }
  $limpiarPorId($pdo, 'disponibilidad_mentor', $ids['disponibilidad']);
  $limpiarPorId($pdo, 'espacios', $ids['espacio']);
  $limpiarPorId($pdo, 'materias', $ids['materiaActiva1']);
  $limpiarPorId($pdo, 'materias', $ids['materiaActiva2']);
  $limpiarPorId($pdo, 'materias', $ids['materiaInactiva']);
  $limpiarPorId($pdo, 'usuarios', $ids['estudiante2']);
  $limpiarPorId($pdo, 'usuarios', $ids['estudiante1']);
  $limpiarPorId($pdo, 'usuarios', $ids['mentor']);
}

echo "\nRESULTADOS INTEGRACIÓN REPOSITORIOS: {$pruebasPasadas}/{$totalPruebas} pruebas superadas.\n";
exit($pruebasPasadas === $totalPruebas ? 0 : 1);
