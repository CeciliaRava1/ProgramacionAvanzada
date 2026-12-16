export type TipoDeMedicion = 'repeticiones' | 'duracion';

export type CampoDePrescripcion =
  | 'cantidadDeSeries'
  | 'repeticionesRecomendadas'
  | 'duracionRecomendadaEnSegundos'
  | 'pesoRecomendadoKg'
  | 'rirRecomendado'
  | 'descansoEnSegundos';

export interface LimiteDeCampo {
  minimo: number;
  maximo: number;
  decimales: number;
  opcional: boolean;
}

// RN-10 y RN-20: cada tipo de medición usa solo sus campos. El peso y el RIR son opcionales; el peso solo existe por repeticiones.
export const CAMPOS_POR_TIPO: Record<TipoDeMedicion, CampoDePrescripcion[]> = {
  repeticiones: ['cantidadDeSeries', 'repeticionesRecomendadas', 'pesoRecomendadoKg', 'rirRecomendado', 'descansoEnSegundos'],
  duracion: ['cantidadDeSeries', 'duracionRecomendadaEnSegundos', 'rirRecomendado', 'descansoEnSegundos'],
};

export const LIMITES: Record<CampoDePrescripcion, LimiteDeCampo> = {
  cantidadDeSeries: { minimo: 1, maximo: 5, decimales: 0, opcional: false },
  repeticionesRecomendadas: { minimo: 0, maximo: 20, decimales: 0, opcional: false },
  duracionRecomendadaEnSegundos: { minimo: 5, maximo: 60, decimales: 0, opcional: false },
  pesoRecomendadoKg: { minimo: 0, maximo: 300, decimales: 2, opcional: true },
  rirRecomendado: { minimo: 0, maximo: 8, decimales: 0, opcional: true },
  descansoEnSegundos: { minimo: 30, maximo: 300, decimales: 0, opcional: false },
};

export const TIPOS_DE_MEDICION: TipoDeMedicion[] = ['repeticiones', 'duracion'];
