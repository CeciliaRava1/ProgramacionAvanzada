import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { RepositorioDeSolicitudes } from '../usuarios/dominio/repositorio-de-solicitudes.js';
import { crearMiddlewareDeSesion } from '../usuarios/presentacion/middleware-de-sesion.js';
import { ConsultarAlertas } from './aplicacion/consultar-alertas.js';
import { GenerarAlertasDeVencimiento } from './aplicacion/generar-alertas-de-vencimiento.js';
import { AlertaDePlanVencido } from './dominio/alerta-de-plan-vencido.js';
import { AlertaPorVencer } from './dominio/alerta-por-vencer.js';
import { RepositorioDeAlertas } from './dominio/repositorio-de-alertas.js';
import { ProgramadorDeAlertas } from './infraestructura/programador-de-alertas.js';
import { RepositorioDeAlertasTypeOrm } from './infraestructura/repositorio-de-alertas-typeorm.js';
import { AlertasController } from './presentacion/alertas.controller.js';

@Module({
  imports: [ConfigModule, UsuariosModule],
  controllers: [AlertasController],
  providers: [
    { provide: RepositorioDeAlertas, inject: [DataSource], useFactory: (baseDeDatos: DataSource) => new RepositorioDeAlertasTypeOrm(baseDeDatos) },
    {
      provide: GenerarAlertasDeVencimiento,
      inject: [RepositorioDeAlertas, RepositorioDeSolicitudes],
      // Para un tipo de aviso nuevo alcanza con sumar su estrategia a esta lista.
      useFactory: (alertas: RepositorioDeAlertas, solicitudes: RepositorioDeSolicitudes) =>
        new GenerarAlertasDeVencimiento(alertas, solicitudes, [new AlertaPorVencer(), new AlertaDePlanVencido()]),
    },
    { provide: ConsultarAlertas, inject: [RepositorioDeAlertas], useFactory: (alertas: RepositorioDeAlertas) => new ConsultarAlertas(alertas) },
    ProgramadorDeAlertas,
  ],
})
export class AlertasModule implements NestModule {
  constructor(private readonly config: ConfigService, private readonly baseDeDatos: DataSource) {}

  configure(consumidor: MiddlewareConsumer): void {
    consumidor.apply(crearMiddlewareDeSesion(this.config, this.baseDeDatos)).forRoutes(AlertasController);
  }
}
