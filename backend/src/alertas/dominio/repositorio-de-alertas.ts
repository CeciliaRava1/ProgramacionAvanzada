import type { AlertaGuardada, AlertaNueva } from './alerta-de-vencimiento.js';
import type { PlanParaAlertas } from './plan-para-alertas.js';

export abstract class RepositorioDeAlertas {
  /** Planes no eliminados de alumnos activos. */
  abstract buscarPlanesNoEliminados(): Promise<PlanParaAlertas[]>;
  /** Guarda los avisos; si uno ya existe (mismo usuario, plan y tipo) no lo repite. */
  abstract registrar(alertas: readonly AlertaNueva[]): Promise<void>;
  /**
   * Avisos del usuario cuyo plan sigue siendo el más reciente no eliminado del alumno; los de entrenador,
   * además, solo del plan que creó y con el alumno todavía vinculado. Del más reciente al más antiguo.
   */
  abstract buscarVigentesDelUsuario(usuarioId: number): Promise<AlertaGuardada[]>;
}
