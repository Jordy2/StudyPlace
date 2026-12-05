<?php

namespace App\Contratos;

/** Contrato unificado de repositorio de reservas (compuesto por interfaces segregadas). */
interface ReservaRepositorioInterface extends
  TransaccionInterface,
  ReservaBloqueoInterface,
  ReservaLecturaRepositorioInterface,
  ReservaEscrituraRepositorioInterface {
}
