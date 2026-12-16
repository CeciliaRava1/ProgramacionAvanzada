/** Tipos de aviso de vencimiento del plan (US-43, US-44). */
export type TipoDeAlerta = 'por_vencer' | 'vencido';

/** Aviso a guardar: un destinatario (alumno o entrenador) por plan y por tipo. */
export interface AlertaNueva {
  usuarioId: number;
  planId: number;
  alumnoId: number;
  tipo: TipoDeAlerta;
}

/** Aviso guardado del usuario, con los datos del plan y del alumno que se muestran. */
export interface AlertaGuardada {
  id: number;
  tipo: TipoDeAlerta;
  planId: number;
  planNombre: string;
  fechaDeInicio: string;
  alumnoId: number;
  alumnoNombre: string;
  alumnoApellido: string;
  creadaEn: Date;
}

/** Forma en que el usuario ve el aviso. */
export interface AlertaVisible {
  id: number;
  tipo: TipoDeAlerta;
  planId: number;
  planNombre: string;
  vencimiento: string;
  alumno: { id: number; nombre: string; apellido: string };
  creadaEn: string;
}
