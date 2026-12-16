import { calcularVencimiento } from '../../planes/dominio/vigencia-del-plan.js';
import type { AlertaVisible } from '../dominio/alerta-de-vencimiento.js';
import { filtrarAlertasVisibles } from '../dominio/filtrar-alertas-visibles.js';
import { RepositorioDeAlertas } from '../dominio/repositorio-de-alertas.js';

/** US-43 y US-44: avisos que el usuario ve al ingresar, hasta que se renueve el plan. */
export class ConsultarAlertas {
  constructor(private readonly alertas: RepositorioDeAlertas) {}

  async delUsuario(usuarioId: number): Promise<{ alertas: AlertaVisible[] }> {
    const guardadas = filtrarAlertasVisibles(await this.alertas.buscarVigentesDelUsuario(usuarioId));
    return {
      alertas: guardadas.map((alerta) => ({
        id: alerta.id,
        tipo: alerta.tipo,
        planId: alerta.planId,
        planNombre: alerta.planNombre,
        vencimiento: calcularVencimiento(alerta.fechaDeInicio),
        alumno: { id: alerta.alumnoId, nombre: alerta.alumnoNombre, apellido: alerta.alumnoApellido },
        creadaEn: alerta.creadaEn.toISOString(),
      })),
    };
  }
}
