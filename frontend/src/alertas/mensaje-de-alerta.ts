import type { AlertaDeVencimiento } from './alertas.ts';

export type DestinatarioDeAlerta = 'alumno' | 'entrenador';

/** Convierte una fecha YYYY-MM-DD en DD/MM/YYYY sin pasar por la zona horaria. */
export function formatearVencimiento(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');

  return dia + '/' + mes + '/' + anio;
}

/** Texto del aviso de vencimiento según quién lo recibe (US-43 alumno, US-44 entrenador). */
export function mensajeDeAlerta(alerta: AlertaDeVencimiento, destinatario: DestinatarioDeAlerta): string {
  const fecha = formatearVencimiento(alerta.vencimiento);

  if (destinatario === 'alumno') {
    return alerta.tipo === 'por_vencer'
      ? 'Tu plan "' + alerta.planNombre + '" vence el ' + fecha + '. Pedile a tu entrenador que lo renueve.'
      : 'Tu plan "' + alerta.planNombre + '" venció el ' + fecha + '.';
  }

  const alumno = alerta.alumno.nombre + ' ' + alerta.alumno.apellido;

  return alerta.tipo === 'por_vencer'
    ? 'El plan de ' + alumno + ' vence el ' + fecha + '.'
    : 'El plan de ' + alumno + ' venció el ' + fecha + '.';
}
