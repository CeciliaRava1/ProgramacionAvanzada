import type { DatosDeModificacion, SerieIngresada } from '../../dominio/entrenamiento.js';

export type SerieDeEntrenamientoDto = SerieIngresada;

export interface GuardarEjercicioDto {
  series: SerieDeEntrenamientoDto[];
}

export type ModificarEntrenamientoDto = DatosDeModificacion;
