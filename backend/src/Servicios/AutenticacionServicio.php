<?php

namespace App\Servicios;

use App\Contratos\AutenticacionServicioInterface;
use App\Contratos\TokenRepositorioInterface;
use App\Contratos\UsuarioRepositorioInterface;
use App\Excepciones\ContrasenaIncorrectaException;
use App\Excepciones\CuentaBloqueadaException;
use App\Excepciones\UsuarioNoExistenteException;
use App\Modelos\Usuario;
use DomainException;
use InvalidArgumentException;
use PDOException;

/**
 * Servicio de autenticación desacoplada por tokens Bearer y registro público (RF1, RF2, RF16, RNF10).
 */
class AutenticacionServicio implements AutenticacionServicioInterface {
  private const MAX_INTENTOS_FALLIDOS = 3;

  private UsuarioRepositorioInterface $usuarioRepo;
  private TokenRepositorioInterface $tokenRepo;
  private int $horasExpiracion;

  public function __construct(
    UsuarioRepositorioInterface $usuarioRepo,
    TokenRepositorioInterface $tokenRepo,
    int $horasExpiracion = 24
  ) {
    $this->usuarioRepo = $usuarioRepo;
    $this->tokenRepo = $tokenRepo;
    $this->horasExpiracion = $horasExpiracion;
  }

  /**
   * Registra un nuevo estudiante o mentor; el rol administrador queda excluido por RF16.
   *
   * @param array<string, mixed> $datos
   * @throws InvalidArgumentException Si las entradas o unicidad de correo fallan.
   */
  public function registrar(array $datos): Usuario {
    $nombre = trim((string)($datos['nombre'] ?? ''));
    $correo = mb_strtolower(trim((string)($datos['correo'] ?? '')));
    $password = (string)($datos['password'] ?? '');
    $rol = trim((string)($datos['rol'] ?? ''));

    if ($nombre === '' || mb_strlen($nombre) > 100) {
      throw new InvalidArgumentException('El nombre es obligatorio y no puede exceder los 100 caracteres.');
    }

    if ($correo === '' || mb_strlen($correo) > 150 || !filter_var($correo, FILTER_VALIDATE_EMAIL)) {
      throw new InvalidArgumentException('El correo electrónico no es válido.');
    }

    if ($this->usuarioRepo->existeCorreo($correo)) {
      throw new InvalidArgumentException('El correo electrónico ya se encuentra registrado.');
    }

    $rolesPermitidos = ['estudiante', 'mentor'];
    if (!in_array($rol, $rolesPermitidos, true)) {
      throw new InvalidArgumentException('El rol seleccionado no es válido para registro público.');
    }

    $semestre = null;
    if ($rol === 'estudiante') {
      $semestreRaw = $datos['semestre'] ?? null;
      $semestreVal = ($semestreRaw !== null && $semestreRaw !== '')
        ? filter_var($semestreRaw, FILTER_VALIDATE_INT)
        : false;
      if ($semestreVal === false || $semestreVal < 1 || $semestreVal > 12) {
        throw new InvalidArgumentException('El semestre debe ser un número entero entre 1 y 12.');
      }
      $semestre = $semestreVal;
    }

    if (strlen($password) < 8) {
      throw new InvalidArgumentException('La contraseña debe tener al menos 8 caracteres.');
    }

    $passwordHash = password_hash($password, PASSWORD_DEFAULT);

    $nuevoUsuario = new Usuario(
      null,
      $nombre,
      $correo,
      $passwordHash,
      $rol,
      $semestre,
      'activo'
    );

    try {
      return $this->usuarioRepo->crear($nuevoUsuario);
    } catch (PDOException $e) {
      if ((string)$e->getCode() === '23000') {
        throw new InvalidArgumentException('El correo electrónico ya se encuentra registrado.');
      }
      throw $e;
    }
  }

  /**
   * Autentica credenciales, controla intentos fallidos (máx. 3), purga tokens vencidos y emite un token Bearer.
   *
   * @return array{token: string, expira_en: string, usuario: array<string, mixed>}
   * @throws InvalidArgumentException|UsuarioNoExistenteException|ContrasenaIncorrectaException|CuentaBloqueadaException|DomainException
   */
  public function autenticar(string $correo, string $password): array {
    $correo = mb_strtolower(trim($correo));

    if ($correo === '' || $password === '') {
      throw new InvalidArgumentException('El correo y la contraseña son obligatorios.');
    }

    $usuario = $this->usuarioRepo->buscarPorCorreo($correo);

    if (!$usuario) {
      throw new UsuarioNoExistenteException($correo);
    }

    if ($usuario->esEliminado()) {
      throw new DomainException('Su cuenta ha sido dada de baja.');
    }

    if ($usuario->esSuspendido()) {
      $motivo = $usuario->getIntentosFallidos() >= self::MAX_INTENTOS_FALLIDOS
        ? 'Su cuenta está suspendida por superar 3 intentos fallidos de inicio de sesión. Contacte al administrador.'
        : 'Su cuenta se encuentra suspendida. Contacte al administrador.';
      throw new CuentaBloqueadaException($motivo);
    }

    if (!$usuario->esActivo()) {
      throw new DomainException('Su cuenta no está activa.');
    }

    if (!password_verify($password, $usuario->getPasswordHash())) {
      $intentos = $usuario->getIntentosFallidos() + 1;
      $bloquear = $intentos >= self::MAX_INTENTOS_FALLIDOS;
      $this->usuarioRepo->registrarIntentoFallido((int)$usuario->getId(), $intentos, $bloquear);

      if ($bloquear) {
        throw new CuentaBloqueadaException(
          'Su cuenta ha sido suspendida tras superar 3 intentos fallidos de inicio de sesión.'
        );
      }

      throw new ContrasenaIncorrectaException(self::MAX_INTENTOS_FALLIDOS - $intentos);
    }

    if ($usuario->getIntentosFallidos() > 0) {
      $this->usuarioRepo->reiniciarIntentosFallidos((int)$usuario->getId());
    }

    $token = bin2hex(random_bytes(32));
    $expiraEn = date('Y-m-d H:i:s', time() + ($this->horasExpiracion * 3600));

    $this->tokenRepo->eliminarTokensExpiradosDeUsuario((int)$usuario->getId());
    $this->tokenRepo->crearToken((int)$usuario->getId(), $token, $expiraEn);

    return [
      'token' => $token,
      'expira_en' => $expiraEn,
      'usuario' => $usuario->toArray(),
    ];
  }

  public function cerrarSesion(string $token): bool {
    $token = trim($token);
    if ($token === '') {
      return false;
    }

    return $this->tokenRepo->eliminarToken($token);
  }

  public function validarToken(string $token): ?Usuario {
    $token = trim($token);
    if ($token === '') {
      return null;
    }

    $tokenSesion = $this->tokenRepo->buscarToken($token);
    if (!$tokenSesion) {
      return null;
    }

    if ($tokenSesion->haExpirado()) {
      $this->tokenRepo->eliminarToken($token);
      return null;
    }

    $usuario = $this->usuarioRepo->buscarPorId($tokenSesion->getUsuarioId());
    if (!$usuario || !$usuario->esActivo()) {
      return null;
    }

    return $usuario;
  }
}
