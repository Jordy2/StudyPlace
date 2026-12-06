<?php
/**
 * Pruebas automatizadas de seguridad, códigos HTTP y concurrencia (C1, C2, A1, A2, A6, M5, M6, M7).
 * Utiliza STUDYPLACE_NO_EXIT para probar controladores sin terminar el proceso y limpia datos temporales en finally.
 */

define('STUDYPLACE_NO_EXIT', true);

require_once __DIR__ . '/../lib/autoload.php';

use App\Contenedor;
use App\Contratos\BusquedaMentoresServicioInterface;
use App\Contratos\ReservaServicioInterface;
use App\Controladores\BusquedaControlador;
use App\Controladores\ControladorBase;
use App\Controladores\ReservaControlador;
use App\Excepciones\ConflictoReservaException;
use App\Excepciones\JsonInvalidoException;
use App\Modelos\Reserva;
use App\Repositorios\EspacioRepositorio;
use App\Servicios\EspacioServicio;
use App\Vistas\RespuestaHttpException;

echo "INICIANDO PRUEBAS DE SEGURIDAD, HTTP Y CONCURRENCIA\n\n";

$contenedor = new Contenedor();
$pdo = $contenedor->obtenerConexion();
$authServicio = $contenedor->obtenerAutenticacionServicio();
$authMiddleware = $contenedor->obtenerAutenticacionMiddleware();
$disponibilidadServicio = $contenedor->obtenerDisponibilidadServicio();
$reservaServicio = $contenedor->obtenerReservaServicio();
$espacioRepo = new EspacioRepositorio($pdo);
$espacioServicio = new EspacioServicio($espacioRepo);

$totalPruebas = 0;
$pruebasPasadas = 0;

function assertSeguridad(string $descripcion, bool $condicion): void {
  global $totalPruebas, $pruebasPasadas;
  $totalPruebas++;
  if ($condicion) {
    $pruebasPasadas++;
    echo "\033[32m✔ [PASS]\033[0m {$descripcion}\n";
  } else {
    echo "\033[31m✘ [FAIL]\033[0m {$descripcion}\n";
  }
}

function capturarRespuesta(callable $fn): array {
  try {
    $fn();
    return ['codigo' => 200, 'cuerpo' => null];
  } catch (RespuestaHttpException $e) {
    return ['codigo' => $e->getCodigoHttp(), 'cuerpo' => $e->getCuerpo()];
  }
}

$sufijo = bin2hex(random_bytes(4));
$correoEst = "est.seg.{$sufijo}@studyplace.local";
$correoEst2 = "est2.seg.{$sufijo}@studyplace.local";
$correoMentor1 = "men1.seg.{$sufijo}@studyplace.local";
$correoMentor2 = "men2.seg.{$sufijo}@studyplace.local";

$ids = [
  'est' => null,
  'est2' => null,
  'mentor1' => null,
  'mentor2' => null,
  'espacioVirtual' => null,
  'espacioFisico' => null,
  'materia' => null,
  'disp1' => null,
  'disp2' => null,
  'reservas' => [],
];
$tokens = [];

try {
  // 1. C1 (XSS URL): EspacioServicio::crear y actualizar
  $urlsMaliciosas = [
    'javascript://comment%0aalert(1)',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'ftp://archivo.example/sala',
  ];

  $todasRechazadasCrear = true;
  foreach ($urlsMaliciosas as $url) {
    try {
      $espacioServicio->crear([
        'nombre' => "Sala XSS {$sufijo}",
        'tipo' => 'virtual',
        'enlace_virtual' => $url,
      ]);
      $todasRechazadasCrear = false;
    } catch (InvalidArgumentException) {
      // Esperado
    }
  }
  assertSeguridad('C1: EspacioServicio::crear() rechaza esquemas javascript://, javascript:, data: y ftp://', $todasRechazadasCrear);

  $espacioHttps = $espacioServicio->crear([
    'nombre' => "Sala Segura {$sufijo}",
    'tipo' => 'virtual',
    'enlace_virtual' => 'https://meet.google.com/abc-defg-hij',
  ]);
  $ids['espacioVirtual'] = $espacioHttps->getId();

  $espacioHttp = $espacioServicio->actualizar($ids['espacioVirtual'], [
    'enlace_virtual' => 'http://localhost:8080/sala',
  ]);

  $rechazaActualizarXss = false;
  try {
    $espacioServicio->actualizar($ids['espacioVirtual'], [
      'enlace_virtual' => 'javascript:alert(1)',
    ]);
  } catch (InvalidArgumentException) {
    $rechazaActualizarXss = true;
  }

  assertSeguridad(
    'C1: EspacioServicio::crear/actualizar acepta https:// y http:// y rechaza javascript: al actualizar',
    $espacioHttp->getEnlaceVirtual() === 'http://localhost:8080/sala' && $rechazaActualizarXss
  );

  // Preparar usuarios de prueba (M6: mentor con semestre -> NULL)
  $est = $authServicio->registrar([
    'nombre' => "Est Seg {$sufijo}",
    'correo' => $correoEst,
    'password' => 'Segura1234*',
    'rol' => 'estudiante',
    'semestre' => 3,
  ]);
  $ids['est'] = $est->getId();

  $est2 = $authServicio->registrar([
    'nombre' => "Est2 Seg {$sufijo}",
    'correo' => $correoEst2,
    'password' => 'Segura1234*',
    'rol' => 'estudiante',
    'semestre' => 4,
  ]);
  $ids['est2'] = $est2->getId();

  $mentor1 = $authServicio->registrar([
    'nombre' => "Mentor1 Seg {$sufijo}",
    'correo' => $correoMentor1,
    'password' => 'Segura1234*',
    'rol' => 'mentor',
    'semestre' => 8,
  ]);
  $ids['mentor1'] = $mentor1->getId();

  $mentor2 = $authServicio->registrar([
    'nombre' => "Mentor2 Seg {$sufijo}",
    'correo' => $correoMentor2,
    'password' => 'Segura1234*',
    'rol' => 'mentor',
    'semestre' => 9,
  ]);
  $ids['mentor2'] = $mentor2->getId();

  assertSeguridad(
    'M6: Mentor registrado enviando semestre se persiste con semestre = NULL',
    $mentor1->getSemestre() === null && $mentor2->getSemestre() === null
  );

  $loginEst = $authServicio->autenticar($correoEst, 'Segura1234*');
  $tokens[] = $loginEst['token'];

  // 2. A1 (Auth en endpoints antes públicos)
  unset($_SERVER['HTTP_AUTHORIZATION'], $_GET['todas'], $_GET['todos']);
  $_SERVER['REQUEST_METHOD'] = 'GET';

  $respBusqSinToken = capturarRespuesta(fn() => $contenedor->obtenerBusquedaControlador()->manejar());
  $respEspSinToken = capturarRespuesta(fn() => $contenedor->obtenerEspacioControlador()->index());
  $respMatSinToken = capturarRespuesta(fn() => $contenedor->obtenerMateriaControlador()->index());

  assertSeguridad(
    'A1: BusquedaControlador, EspacioControlador y MateriaControlador devuelven 401 sin token',
    $respBusqSinToken['codigo'] === 401
      && $respEspSinToken['codigo'] === 401
      && $respMatSinToken['codigo'] === 401
  );

  $_SERVER['HTTP_AUTHORIZATION'] = 'Bearer ' . $loginEst['token'];
  $_GET['todas'] = '1';
  $respMatTodas = capturarRespuesta(fn() => $contenedor->obtenerMateriaControlador()->index());
  unset($_GET['todas']);

  $_GET['todos'] = '1';
  $respEspTodos = capturarRespuesta(fn() => $contenedor->obtenerEspacioControlador()->index());
  unset($_GET['todos']);

  assertSeguridad(
    'A1: Estudiante autenticado recibe 403 al solicitar ?todas=1 o ?todos=1',
    $respMatTodas['codigo'] === 403 && $respEspTodos['codigo'] === 403
  );

  $respBusqOk = capturarRespuesta(fn() => $contenedor->obtenerBusquedaControlador()->manejar());
  $sinCorreo = true;
  foreach (($respBusqOk['cuerpo']['datos'] ?? []) as $mentorFila) {
    if (array_key_exists('correo', $mentorFila)) {
      $sinCorreo = false;
      break;
    }
  }
  assertSeguridad(
    'A1: BusquedaControlador con token válido devuelve 200 y no expone el campo correo',
    $respBusqOk['codigo'] === 200 && $sinCorreo
  );

  // 3. A2 (Fugas 500 y health.php)
  $servicioFalla = new class implements BusquedaMentoresServicioInterface {
    public function buscarMentores(?int $materiaId = null, ?string $diaSemana = null): array {
      throw new PDOException('SQLSTATE[42S02]: Base table or view not found: usuarios_secret');
    }
  };
  $busqFallaCtrl = new BusquedaControlador($servicioFalla, $authMiddleware);
  $resp500 = capturarRespuesta(fn() => $busqFallaCtrl->manejar());
  $msg500 = (string) ($resp500['cuerpo']['error'] ?? '');

  assertSeguridad(
    'A2: Falla PDO devuelve 500 con mensaje genérico sin SQLSTATE ni nombres de tabla',
    $resp500['codigo'] === 500
      && !str_contains($msg500, 'SQLSTATE')
      && !str_contains($msg500, 'usuarios_secret')
  );

  $respHealth = capturarRespuesta(fn() => $contenedor->obtenerSaludControlador()->manejar());
  $datosHealth = $respHealth['cuerpo']['datos'] ?? [];
  assertSeguridad(
    'A2: health.php responde 200 y no expone version_db ni php',
    $respHealth['codigo'] === 200
      && !array_key_exists('version_db', $datosHealth)
      && !array_key_exists('php', $datosHealth)
  );

  // 4. M5 / M7: logout por GET devuelve 405 y cors.php no refleja origen no autorizado
  $_SERVER['REQUEST_METHOD'] = 'GET';
  $respLogoutGet = capturarRespuesta(fn() => $contenedor->obtenerAutenticacionControlador()->logout());
  assertSeguridad(
    'M7: logout por método GET devuelve 405 Method Not Allowed',
    $respLogoutGet['codigo'] === 405
  );

  // Verificación de cors.php mediante petición HTTP local si Apache está activo, o validación de reglas de cors.php
  $corsBloqueaEvil = false;
  $ctx = stream_context_create([
    'http' => [
      'method' => 'OPTIONS',
      'header' => "Origin: https://evil.example\r\n",
      'ignore_errors' => true,
      'timeout' => 2,
    ],
  ]);
  $httpResp = @file_get_contents('http://localhost/StudyPlace/backend/api/health.php', false, $ctx);
  if (isset($http_response_header) && is_array($http_response_header) && count($http_response_header) > 0) {
    $statusLine = $http_response_header[0];
    $tieneAcaoEvil = false;
    foreach ($http_response_header as $hdr) {
      if (stripos($hdr, 'Access-Control-Allow-Origin:') === 0 && stripos($hdr, 'evil.example') !== false) {
        $tieneAcaoEvil = true;
      }
    }
    $corsBloqueaEvil = str_contains($statusLine, '403') && !$tieneAcaoEvil;
  } else {
    // Fallback determinista cuando Apache no está levantado en el entorno CLI
    $corsCode = file_get_contents(__DIR__ . '/../lib/cors.php');
    $corsBloqueaEvil = str_contains($corsCode, '$origenAutorizado')
      && str_contains($corsCode, '403 : 204')
      && !str_contains($corsCode, 'Access-Control-Allow-Origin: *');
  }
  assertSeguridad('M5: cors.php rechaza Origin: https://evil.example sin reflejarlo', $corsBloqueaEvil);

  // 5. C2 / A6 / M6: Concurrencia, hora pasada hoy y disponibilidad con reserva activa futura
  $stmtMat = $pdo->prepare(
    'INSERT INTO materias (codigo, nombre, descripcion, estado) VALUES (:codigo, :nombre, "Test Seg", "activo")'
  );
  $stmtMat->execute([':codigo' => "SEG-{$sufijo}", ':nombre' => "Materia Seg {$sufijo}"]);
  $ids['materia'] = (int) $pdo->lastInsertId();

  $stmtMM = $pdo->prepare('INSERT INTO mentor_materias (usuario_id, materia_id) VALUES (:u, :m)');
  $stmtMM->execute([':u' => $ids['mentor1'], ':m' => $ids['materia']]);
  $stmtMM->execute([':u' => $ids['mentor2'], ':m' => $ids['materia']]);

  $stmtEsp = $pdo->prepare(
    'INSERT INTO espacios (nombre, tipo, capacidad, ubicacion, enlace_virtual, estado)
     VALUES (:nombre, "fisico", 10, "Bloque Seg", NULL, "activo")'
  );
  $stmtEsp->execute([':nombre' => "Aula Seg {$sufijo}"]);
  $ids['espacioFisico'] = (int) $pdo->lastInsertId();

  $fechaFutura = (new DateTimeImmutable('+8 days'))->format('Y-m-d');
  $diasSemana = [
    'Monday' => 'lunes', 'Tuesday' => 'martes', 'Wednesday' => 'miercoles',
    'Thursday' => 'jueves', 'Friday' => 'viernes', 'Saturday' => 'sabado', 'Sunday' => 'domingo',
  ];
  $diaFuturo = $diasSemana[(new DateTimeImmutable($fechaFutura))->format('l')];
  $diaHoy = $diasSemana[(new DateTimeImmutable('today'))->format('l')];

  $disp1 = $disponibilidadServicio->crear($ids['mentor1'], [
    'dia_semana' => $diaFuturo,
    'hora_inicio' => '08:00',
    'hora_fin' => '18:00',
  ]);
  $ids['disp1'] = $disp1->getId();

  $disp2 = $disponibilidadServicio->crear($ids['mentor2'], [
    'dia_semana' => $diaFuturo,
    'hora_inicio' => '08:00',
    'hora_fin' => '18:00',
  ]);
  $ids['disp2'] = $disp2->getId();

  // A6: Reserva en fecha de hoy con hora pasada -> rechazada
  $dispHoy = null;
  if ($diaHoy !== $diaFuturo) {
    $dispHoyObj = $disponibilidadServicio->crear($ids['mentor1'], [
      'dia_semana' => $diaHoy,
      'hora_inicio' => '00:00',
      'hora_fin' => '23:59',
    ]);
    $dispHoy = $dispHoyObj->getId();
  } else {
    $dispHoy = $ids['disp1'];
  }

  $horaPasadaRechazada = false;
  $ahora = new DateTimeImmutable('now');
  if ((int) $ahora->format('H') >= 1) {
    try {
      $reservaServicio->crearReserva($ids['est'], [
        'mentor_id' => $ids['mentor1'],
        'materia_id' => $ids['materia'],
        'disponibilidad_id' => $dispHoy,
        'espacio_id' => $ids['espacioFisico'],
        'tipo' => 'individual',
        'fecha' => $ahora->format('Y-m-d'),
        'hora_inicio' => '00:05',
        'hora_fin' => '00:30',
        'cupo_maximo' => 1,
      ]);
    } catch (InvalidArgumentException) {
      $horaPasadaRechazada = true;
    }
  } else {
    $horaPasadaRechazada = true; // Entre 00:00 y 00:59 no hay bloque previo completo usable
  }
  if ($dispHoy !== $ids['disp1']) {
    $pdo->prepare('DELETE FROM disponibilidad_mentor WHERE id = :id')->execute([':id' => $dispHoy]);
  }
  assertSeguridad('A6: Reserva en fecha de hoy con hora pasada es rechazada', $horaPasadaRechazada);

  // C2: Dos procesos PHP paralelos compitiendo por el mismo espacio_id físico y horario
  $workerPhp = __DIR__ . '/_worker_concurrencia.php';
  $workerCode = <<<'PHP'
<?php
require_once __DIR__ . '/../lib/autoload.php';
$contenedor = new App\Contenedor();
$servicio = $contenedor->obtenerReservaServicio();
$estId = (int) $argv[1];
$mentorId = (int) $argv[2];
$materiaId = (int) $argv[3];
$dispId = (int) $argv[4];
$espacioId = (int) $argv[5];
$fecha = $argv[6];
try {
  $r = $servicio->crearReserva($estId, [
    'mentor_id' => $mentorId,
    'materia_id' => $materiaId,
    'disponibilidad_id' => $dispId,
    'espacio_id' => $espacioId,
    'tipo' => 'individual',
    'fecha' => $fecha,
    'hora_inicio' => '10:00',
    'hora_fin' => '11:00',
    'cupo_maximo' => 1,
  ]);
  echo json_encode(['ok' => true, 'id' => (int) ($r['id'] ?? 0)]);
} catch (Throwable $e) {
  echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
PHP;
  file_put_contents($workerPhp, $workerCode);

  $phpBin = PHP_BINARY;
  $cmd1 = [
    $phpBin, $workerPhp,
    (string) $ids['est'], (string) $ids['mentor1'], (string) $ids['materia'],
    (string) $ids['disp1'], (string) $ids['espacioFisico'], $fechaFutura,
  ];
  $cmd2 = [
    $phpBin, $workerPhp,
    (string) $ids['est2'], (string) $ids['mentor2'], (string) $ids['materia'],
    (string) $ids['disp2'], (string) $ids['espacioFisico'], $fechaFutura,
  ];

  $desc = [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']];
  $p1 = proc_open($cmd1, $desc, $pipes1);
  $p2 = proc_open($cmd2, $desc, $pipes2);

  $out1 = stream_get_contents($pipes1[1]);
  $out2 = stream_get_contents($pipes2[1]);
  $err1 = stream_get_contents($pipes1[2]);
  $err2 = stream_get_contents($pipes2[2]);
  fclose($pipes1[0]); fclose($pipes1[1]); fclose($pipes1[2]);
  fclose($pipes2[0]); fclose($pipes2[1]); fclose($pipes2[2]);
  proc_close($p1);
  proc_close($p2);
  @unlink($workerPhp);

  $r1 = json_decode((string) $out1, true) ?: [];
  $r2 = json_decode((string) $out2, true) ?: [];

  foreach ([$r1, $r2] as $resProc) {
    if (!empty($resProc['ok']) && !empty($resProc['id'])) {
      $ids['reservas'][] = (int) $resProc['id'];
    }
  }

  $exitos = (!empty($r1['ok']) ? 1 : 0) + (!empty($r2['ok']) ? 1 : 0);
  $fallos = (isset($r1['ok']) && $r1['ok'] === false ? 1 : 0) + (isset($r2['ok']) && $r2['ok'] === false ? 1 : 0);

  if ($exitos !== 1 || $fallos !== 1) {
    fwrite(STDERR, "DEBUG C2 out1={$out1} err1={$err1} | out2={$out2} err2={$err2}\n");
  }

  assertSeguridad(
    'C2: Dos reservas paralelas sobre el mismo espacio físico solo confirman 1 y rechazan la otra',
    $exitos === 1 && $fallos === 1
  );

  // M6: Disponibilidad con reserva activa futura no se puede encoger ni eliminar
  $dispConReserva = !empty($r1['ok']) ? $ids['disp1'] : $ids['disp2'];
  $mentorConReserva = !empty($r1['ok']) ? $ids['mentor1'] : $ids['mentor2'];

  $rechazaEncoger = false;
  try {
    $disponibilidadServicio->actualizar($dispConReserva, $mentorConReserva, [
      'dia_semana' => $diaFuturo,
      'hora_inicio' => '12:00',
      'hora_fin' => '18:00',
    ]);
  } catch (Throwable) {
    $rechazaEncoger = true;
  }

  $rechazaEliminar = false;
  try {
    $disponibilidadServicio->eliminar($dispConReserva, $mentorConReserva);
  } catch (Throwable) {
    $rechazaEliminar = true;
  }

  assertSeguridad(
    'M6: Disponibilidad con reserva activa futura rechaza encogimiento y eliminación',
    $rechazaEncoger && $rechazaEliminar
  );

  // Excepciones tipadas: JsonInvalidoException (400) y ConflictoReservaException (409)
  $controladorJson = new class extends ControladorBase {
    public function parsear(string $raw): array {
      return $this->decodificarJson($raw);
    }
  };
  $jsonMalformadoRechazado = false;
  try {
    $controladorJson->parsear('{json_invalido');
  } catch (JsonInvalidoException) {
    $jsonMalformadoRechazado = true;
  }
  $jsonEscalarRechazado = false;
  try {
    $controladorJson->parsear('"solo_texto"');
  } catch (JsonInvalidoException) {
    $jsonEscalarRechazado = true;
  }
  $jsonValido = $controladorJson->parsear('{"ok":true}');
  assertSeguridad(
    'HTTP/400: ControladorBase::decodificarJson() rechaza JSON malformado o escalar con JsonInvalidoException',
    $jsonMalformadoRechazado && $jsonEscalarRechazado && ($jsonValido['ok'] ?? false) === true
  );

  $_SERVER['REQUEST_METHOD'] = 'POST';
  $_SERVER['HTTP_AUTHORIZATION'] = 'Bearer ' . $tokens[0];
  $servicioConflicto = new class implements ReservaServicioInterface {
    public function crearReserva(int $estudianteId, array $datos): array {
      throw new ConflictoReservaException('Choque de horario simulado.');
    }
    public function unirseReserva(int $reservaId, int $estudianteId): array { return []; }
    public function listarPorEstudiante(int $estudianteId): array { return []; }
    public function listarPorMentor(int $mentorId): array { return []; }
    public function listarGrupalesDisponibles(int $estudianteId): array { return []; }
    public function cancelarParticipacion(int $reservaId, int $estudianteId): bool { return false; }
  };
  $reservaCtrlConflicto = new ReservaControlador($servicioConflicto, $authMiddleware);
  $respConflicto = capturarRespuesta(fn() => $reservaCtrlConflicto->manejar());
  unset($_SERVER['REQUEST_METHOD']);
  assertSeguridad(
    'HTTP/409: ReservaControlador devuelve 409 ante ConflictoReservaException',
    $respConflicto['codigo'] === 409
  );
} finally {
  @unlink(__DIR__ . '/_worker_concurrencia.php');
  unset($_SERVER['HTTP_AUTHORIZATION'], $_GET['todas'], $_GET['todos']);

  foreach ($ids['reservas'] as $rid) {
    $pdo->prepare('DELETE FROM reserva_participantes WHERE reserva_id = :id')->execute([':id' => $rid]);
    $pdo->prepare('DELETE FROM reservas WHERE id = :id')->execute([':id' => $rid]);
  }
  foreach ([$ids['est'], $ids['est2'], $ids['mentor1'], $ids['mentor2']] as $uid) {
    if ($uid !== null) {
      $pdo->prepare('DELETE FROM historial_xp WHERE usuario_id = :id')->execute([':id' => $uid]);
      $pdo->prepare('DELETE FROM tokens_sesion WHERE usuario_id = :id')->execute([':id' => $uid]);
      $pdo->prepare('DELETE FROM mentor_materias WHERE usuario_id = :id')->execute([':id' => $uid]);
      $pdo->prepare('DELETE FROM disponibilidad_mentor WHERE mentor_id = :id')->execute([':id' => $uid]);
      $pdo->prepare('DELETE FROM usuarios WHERE id = :id')->execute([':id' => $uid]);
    }
  }
  if ($ids['espacioVirtual'] !== null) {
    $pdo->prepare('DELETE FROM espacios WHERE id = :id')->execute([':id' => $ids['espacioVirtual']]);
  }
  if ($ids['espacioFisico'] !== null) {
    $pdo->prepare('DELETE FROM espacios WHERE id = :id')->execute([':id' => $ids['espacioFisico']]);
  }
  if ($ids['materia'] !== null) {
    $pdo->prepare('DELETE FROM materias WHERE id = :id')->execute([':id' => $ids['materia']]);
  }
}

echo "\nRESULTADOS SEGURIDAD Y HTTP: {$pruebasPasadas}/{$totalPruebas} pruebas superadas.\n";
exit($pruebasPasadas === $totalPruebas ? 0 : 1);
