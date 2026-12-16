import type { CuentaGestionada } from './cuentas.ts';

export type DatoFaltanteDeCuenta = 'dni' | 'fechaDeNacimiento';

const NOMBRES: Record<DatoFaltanteDeCuenta, string> = { dni: 'DNI', fechaDeNacimiento: 'fecha de nacimiento' };

/** Datos personales que le faltan a una cuenta activa (las cuentas creadas antes de pedirlos pueden no tenerlos). */
export function datosFaltantesDeLaCuenta(cuenta: CuentaGestionada): DatoFaltanteDeCuenta[] {
  if (!cuenta.activa) return [];
  return (['dni', 'fechaDeNacimiento'] as const).filter((campo) => !cuenta[campo]);
}

/** "Falta el DNI", "Falta la fecha de nacimiento" o "Faltan el DNI y la fecha de nacimiento". */
export function textoDeDatosFaltantes(faltantes: DatoFaltanteDeCuenta[]): string {
  if (faltantes.length === 0) return '';
  const conArticulo = faltantes.map((campo) => (campo === 'dni' ? 'el ' : 'la ') + NOMBRES[campo]);
  return (faltantes.length === 1 ? 'Falta ' : 'Faltan ') + conArticulo.join(' y ') + '.';
}

/** Cuántas cuentas del listado tienen datos personales incompletos. */
export function contarCuentasIncompletas(cuentas: CuentaGestionada[]): number {
  return cuentas.filter((cuenta) => datosFaltantesDeLaCuenta(cuenta).length > 0).length;
}
