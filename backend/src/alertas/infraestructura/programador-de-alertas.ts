import { Inject, Injectable, Logger, type OnApplicationBootstrap } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { GenerarAlertasDeVencimiento } from '../aplicacion/generar-alertas-de-vencimiento.js';

/** Dispara la generación de avisos al arrancar y una vez por día (00:05, hora del servidor). */
@Injectable()
export class ProgramadorDeAlertas implements OnApplicationBootstrap {
  private readonly registro = new Logger(ProgramadorDeAlertas.name);

  constructor(@Inject(GenerarAlertasDeVencimiento) private readonly generacion: GenerarAlertasDeVencimiento) {}

  /** Si el servidor estuvo apagado a la hora programada, los avisos del día se generan igual al iniciar. */
  onApplicationBootstrap(): Promise<void> {
    return this.generar();
  }

  @Cron('5 0 * * *', { name: 'alertas-de-vencimiento' })
  generarCadaDia(): Promise<void> {
    return this.generar();
  }

  /** Un error se registra y no detiene la aplicación; la próxima ejecución vuelve a intentarlo. */
  private async generar(): Promise<void> {
    try {
      await this.generacion.ejecutar();
    } catch (error: unknown) {
      this.registro.error('No se pudieron generar las alertas de vencimiento.', error instanceof Error ? error.stack : String(error));
    }
  }
}
