<?php

namespace App;

use App\Config\Conexion;
use App\Contratos\AuditoriaRepositorioInterface;
use App\Contratos\AuditoriaServicioInterface;
use App\Contratos\AutenticacionServicioInterface;
use App\Contratos\BusquedaMentoresServicioInterface;
use App\Contratos\DisponibilidadRepositorioInterface;
use App\Contratos\DisponibilidadServicioInterface;
use App\Contratos\EspacioRepositorioInterface;
use App\Contratos\EspacioServicioInterface;
use App\Contratos\GamificacionRepositorioInterface;
use App\Contratos\GamificacionServicioInterface;
use App\Contratos\GestionUsuariosServicioInterface;
use App\Contratos\MateriaRepositorioInterface;
use App\Contratos\MateriaServicioInterface;
use App\Contratos\MentorMateriaRepositorioInterface;
use App\Contratos\PerfilServicioInterface;
use App\Contratos\ReservaRepositorioInterface;
use App\Contratos\ReservaServicioInterface;
use App\Contratos\SaludRepositorioInterface;
use App\Contratos\SaludServicioInterface;
use App\Contratos\SolicitudServicioInterface;
use App\Contratos\TokenRepositorioInterface;
use App\Contratos\UsuarioRepositorioInterface;
use App\Controladores\AuditoriaControlador;
use App\Controladores\AutenticacionControlador;
use App\Controladores\BusquedaControlador;
use App\Controladores\DisponibilidadControlador;
use App\Controladores\EspacioControlador;
use App\Controladores\GamificacionControlador;
use App\Controladores\MateriaControlador;
use App\Controladores\PerfilControlador;
use App\Controladores\ReservaControlador;
use App\Controladores\SaludControlador;
use App\Controladores\SolicitudControlador;
use App\Controladores\UsuarioAdminControlador;
use App\Middleware\AutenticacionMiddleware;
use App\Repositorios\AuditoriaRepositorio;
use App\Repositorios\DisponibilidadRepositorio;
use App\Repositorios\EspacioRepositorio;
use App\Repositorios\GamificacionRepositorio;
use App\Repositorios\MateriaRepositorio;
use App\Repositorios\MentorMateriaRepositorio;
use App\Repositorios\ReservaRepositorio;
use App\Repositorios\SaludRepositorio;
use App\Repositorios\TokenRepositorio;
use App\Repositorios\UsuarioRepositorio;
use App\Servicios\AuditoriaServicio;
use App\Servicios\AutenticacionServicio;
use App\Servicios\BusquedaMentoresServicio;
use App\Servicios\DisponibilidadServicio;
use App\Servicios\EspacioServicio;
use App\Servicios\GamificacionServicio;
use App\Servicios\GestionUsuariosServicio;
use App\Servicios\MateriaServicio;
use App\Servicios\PerfilServicio;
use App\Servicios\ReservaServicio;
use App\Servicios\SaludServicio;
use App\Servicios\SolicitudServicio;
use App\Validadores\ValidadorChoquesHorario;
use App\Validadores\ValidadorCupoReserva;
use App\Validadores\ValidadorDatosReserva;
use App\Validadores\ValidadorDisponibilidadReserva;
use App\Validadores\ValidadorEspacioReserva;
use App\Validadores\ValidadorEstadoParticipacionReserva;
use App\Validadores\ValidadorMateriaMentor;
use PDO;

/**
 * Contenedor de inyección de dependencias (Composition Root) con instancias únicas por petición.
 */
class Contenedor {
  private ?PDO $pdo = null;
  private array $instancias = [];

  /** Permite inyectar una instancia PDO externa (por ejemplo en pruebas automatizadas). */
  public function __construct(?PDO $pdo = null) {
    $this->pdo = $pdo;
  }

  private function resolver(string $clave, callable $fabrica): mixed {
    if (!array_key_exists($clave, $this->instancias)) {
      $this->instancias[$clave] = $fabrica();
    }

    return $this->instancias[$clave];
  }

  public function obtenerConexion(): PDO {
    if ($this->pdo === null) {
      $this->pdo = Conexion::obtenerConexion();
    }

    return $this->pdo;
  }

  public function obtenerSaludRepositorio(): SaludRepositorioInterface {
    return $this->resolver('saludRepo', fn() => new SaludRepositorio($this->obtenerConexion()));
  }

  public function obtenerSaludServicio(): SaludServicioInterface {
    return $this->resolver('saludServicio', fn() => new SaludServicio($this->obtenerSaludRepositorio()));
  }

  public function obtenerSaludControlador(): SaludControlador {
    return $this->resolver('saludControlador', fn() => new SaludControlador($this->obtenerSaludServicio()));
  }

  public function obtenerUsuarioRepositorio(): UsuarioRepositorioInterface {
    return $this->resolver('usuarioRepo', fn() => new UsuarioRepositorio($this->obtenerConexion()));
  }

  public function obtenerTokenRepositorio(): TokenRepositorioInterface {
    return $this->resolver('tokenRepo', fn() => new TokenRepositorio($this->obtenerConexion()));
  }

  public function obtenerAutenticacionServicio(): AutenticacionServicioInterface {
    return $this->resolver('authServicio', fn() => new AutenticacionServicio(
      $this->obtenerUsuarioRepositorio(),
      $this->obtenerTokenRepositorio()
    ));
  }

  public function obtenerAutenticacionMiddleware(): AutenticacionMiddleware {
    return $this->resolver('authMiddleware', fn() => new AutenticacionMiddleware(
      $this->obtenerAutenticacionServicio()
    ));
  }

  public function obtenerAutenticacionControlador(): AutenticacionControlador {
    return $this->resolver('authControlador', fn() => new AutenticacionControlador(
      $this->obtenerAutenticacionServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  public function obtenerMateriaRepositorio(): MateriaRepositorioInterface {
    return $this->resolver('materiaRepo', fn() => new MateriaRepositorio($this->obtenerConexion()));
  }

  public function obtenerMateriaServicio(): MateriaServicioInterface {
    return $this->resolver('materiaServicio', fn() => new MateriaServicio(
      $this->obtenerMateriaRepositorio()
    ));
  }

  public function obtenerMateriaControlador(): MateriaControlador {
    return $this->resolver('materiaControlador', fn() => new MateriaControlador(
      $this->obtenerMateriaServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  public function obtenerEspacioRepositorio(): EspacioRepositorioInterface {
    return $this->resolver('espacioRepo', fn() => new EspacioRepositorio($this->obtenerConexion()));
  }

  public function obtenerEspacioServicio(): EspacioServicioInterface {
    return $this->resolver('espacioServicio', fn() => new EspacioServicio(
      $this->obtenerEspacioRepositorio()
    ));
  }

  public function obtenerEspacioControlador(): EspacioControlador {
    return $this->resolver('espacioControlador', fn() => new EspacioControlador(
      $this->obtenerEspacioServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  public function obtenerMentorMateriaRepositorio(): MentorMateriaRepositorioInterface {
    return $this->resolver('mentorMateriaRepo', fn() => new MentorMateriaRepositorio($this->obtenerConexion()));
  }

  public function obtenerPerfilServicio(): PerfilServicioInterface {
    return $this->resolver('perfilServicio', fn() => new PerfilServicio(
      $this->obtenerUsuarioRepositorio(),
      $this->obtenerMentorMateriaRepositorio(),
      $this->obtenerMateriaRepositorio(),
      $this->obtenerGamificacionServicio()
    ));
  }

  public function obtenerPerfilControlador(): PerfilControlador {
    return $this->resolver('perfilControlador', fn() => new PerfilControlador(
      $this->obtenerPerfilServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  public function obtenerDisponibilidadRepositorio(): DisponibilidadRepositorioInterface {
    return $this->resolver('disponibilidadRepo', fn() => new DisponibilidadRepositorio($this->obtenerConexion()));
  }

  public function obtenerDisponibilidadServicio(): DisponibilidadServicioInterface {
    return $this->resolver('disponibilidadServicio', fn() => new DisponibilidadServicio(
      $this->obtenerDisponibilidadRepositorio(),
      $this->obtenerGamificacionServicio(),
      $this->obtenerReservaRepositorio()
    ));
  }

  public function obtenerDisponibilidadControlador(): DisponibilidadControlador {
    return $this->resolver('disponibilidadControlador', fn() => new DisponibilidadControlador(
      $this->obtenerDisponibilidadServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  public function obtenerBusquedaMentoresServicio(): BusquedaMentoresServicioInterface {
    return $this->resolver('busquedaMentoresServicio', fn() => new BusquedaMentoresServicio(
      $this->obtenerDisponibilidadRepositorio(),
      $this->obtenerMateriaRepositorio()
    ));
  }

  public function obtenerBusquedaControlador(): BusquedaControlador {
    return $this->resolver('busquedaControlador', fn() => new BusquedaControlador(
      $this->obtenerBusquedaMentoresServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  public function obtenerGamificacionRepositorio(): GamificacionRepositorioInterface {
    return $this->resolver('gamificacionRepo', fn() => new GamificacionRepositorio($this->obtenerConexion()));
  }

  public function obtenerGamificacionServicio(): GamificacionServicioInterface {
    return $this->resolver('gamificacionServicio', fn() => new GamificacionServicio(
      $this->obtenerGamificacionRepositorio()
    ));
  }

  public function obtenerGamificacionControlador(): GamificacionControlador {
    return $this->resolver('gamificacionControlador', fn() => new GamificacionControlador(
      $this->obtenerGamificacionServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  public function obtenerAuditoriaRepositorio(): AuditoriaRepositorioInterface {
    return $this->resolver('auditoriaRepo', fn() => new AuditoriaRepositorio($this->obtenerConexion()));
  }

  public function obtenerAuditoriaServicio(): AuditoriaServicioInterface {
    return $this->resolver('auditoriaServicio', fn() => new AuditoriaServicio(
      $this->obtenerAuditoriaRepositorio()
    ));
  }

  public function obtenerGestionUsuariosServicio(): GestionUsuariosServicioInterface {
    return $this->resolver('gestionUsuariosServicio', fn() => new GestionUsuariosServicio(
      $this->obtenerUsuarioRepositorio(),
      $this->obtenerTokenRepositorio(),
      $this->obtenerAuditoriaServicio()
    ));
  }

  public function obtenerUsuarioAdminControlador(): UsuarioAdminControlador {
    return $this->resolver('usuarioAdminControlador', fn() => new UsuarioAdminControlador(
      $this->obtenerGestionUsuariosServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  public function obtenerAuditoriaControlador(): AuditoriaControlador {
    return $this->resolver('auditoriaControlador', fn() => new AuditoriaControlador(
      $this->obtenerAuditoriaServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  public function obtenerReservaRepositorio(): ReservaRepositorioInterface {
    return $this->resolver('reservaRepo', fn() => new ReservaRepositorio($this->obtenerConexion()));
  }

  /** Resuelve la cadena de validadores de reserva en orden: formato, disponibilidad, materia, espacio, choques y cupo. */
  public function obtenerReservaServicio(): ReservaServicioInterface {
    return $this->resolver('reservaServicio', function () {
      $reservaRepo = $this->obtenerReservaRepositorio();
      $validadores = [
        new ValidadorDatosReserva(),
        new ValidadorDisponibilidadReserva($this->obtenerUsuarioRepositorio()),
        new ValidadorMateriaMentor(
          $this->obtenerMateriaRepositorio(),
          $this->obtenerMentorMateriaRepositorio()
        ),
        new ValidadorEspacioReserva(
          $this->obtenerEspacioRepositorio(),
          $reservaRepo
        ),
        new ValidadorChoquesHorario($reservaRepo),
        new ValidadorEstadoParticipacionReserva(),
        new ValidadorCupoReserva(),
      ];

      return new ReservaServicio(
        $reservaRepo,
        $validadores,
        $this->obtenerGamificacionServicio()
      );
    });
  }

  public function obtenerReservaControlador(): ReservaControlador {
    return $this->resolver('reservaControlador', fn() => new ReservaControlador(
      $this->obtenerReservaServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }

  /** Servicio de gestión de solicitudes (M7): reutiliza el repositorio de reservas del M6. */
  public function obtenerSolicitudServicio(): SolicitudServicioInterface {
    return $this->resolver('solicitudServicio', fn() => new SolicitudServicio(
      $this->obtenerReservaRepositorio()
    ));
  }

  public function obtenerSolicitudControlador(): SolicitudControlador {
    return $this->resolver('solicitudControlador', fn() => new SolicitudControlador(
      $this->obtenerSolicitudServicio(),
      $this->obtenerAutenticacionMiddleware()
    ));
  }
}
