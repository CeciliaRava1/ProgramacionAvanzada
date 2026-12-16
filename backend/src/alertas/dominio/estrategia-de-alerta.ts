import type { TipoDeAlerta } from './alerta-de-vencimiento.js';

/**
 * Patrón Strategy: cada tipo de aviso decide por sí mismo cuándo corresponde.
 * Un tipo nuevo se agrega con otra implementación, sin cambiar el generador (abierto/cerrado).
 */
export interface EstrategiaDeAlerta {
  readonly tipo: TipoDeAlerta;
  /** Fechas en formato YYYY-MM-DD. */
  debeGenerarse(vencimiento: string, hoy: string): boolean;
}
