import { Module, type MiddlewareConsumer, type NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { UsuariosModule } from '../usuarios/usuarios.module.js';
import { RepositorioDeSolicitudes } from '../usuarios/dominio/repositorio-de-solicitudes.js';
import { crearMiddlewareDeSesion } from '../usuarios/presentacion/middleware-de-sesion.js';
import { ConsultarEntrenamientos } from './aplicacion/consultar-entrenamientos.js';
import { ConsultarMetricas } from './aplicacion/consultar-metricas.js';
import { ModificarEntrenamiento } from './aplicacion/modificar-entrenamiento.js';
import { GuardarEjercicioDelEntrenamiento } from './aplicacion/guardar-ejercicio-del-entrenamiento.js';
import { RepositorioDeEntrenamientos } from './dominio/repositorio-de-entrenamientos.js';
import { RepositorioDeEntrenamientosTypeOrm } from './infraestructura/repositorio-de-entrenamientos-typeorm.js';
import { EntrenamientosDeAlumnoController } from './presentacion/entrenamientos-de-alumno.controller.js';
import { MetricasDeAlumnoController } from './presentacion/metricas-de-alumno.controller.js';
import { MisEntrenamientosController } from './presentacion/mis-entrenamientos.controller.js';
import { MisMetricasController } from './presentacion/mis-metricas.controller.js';

const controladores = [MisEntrenamientosController, EntrenamientosDeAlumnoController, MisMetricasController, MetricasDeAlumnoController];

@Module({
  imports: [ConfigModule, UsuariosModule],
  controllers: controladores,
  providers: [
    { provide: RepositorioDeEntrenamientos, inject: [DataSource], useFactory: (baseDeDatos: DataSource) => new RepositorioDeEntrenamientosTypeOrm(baseDeDatos) },
    { provide: GuardarEjercicioDelEntrenamiento, inject: [RepositorioDeEntrenamientos], useFactory: (entrenamientos: RepositorioDeEntrenamientos) => new GuardarEjercicioDelEntrenamiento(entrenamientos) },
    { provide: ModificarEntrenamiento, inject: [RepositorioDeEntrenamientos], useFactory: (entrenamientos: RepositorioDeEntrenamientos) => new ModificarEntrenamiento(entrenamientos) },
    {
      provide: ConsultarEntrenamientos,
      inject: [RepositorioDeEntrenamientos, RepositorioDeSolicitudes],
      useFactory: (entrenamientos: RepositorioDeEntrenamientos, solicitudes: RepositorioDeSolicitudes) => new ConsultarEntrenamientos(entrenamientos, solicitudes),
    },
    {
      provide: ConsultarMetricas,
      inject: [RepositorioDeEntrenamientos, RepositorioDeSolicitudes],
      useFactory: (entrenamientos: RepositorioDeEntrenamientos, solicitudes: RepositorioDeSolicitudes) => new ConsultarMetricas(entrenamientos, solicitudes),
    },
  ],
})
export class EntrenamientosModule implements NestModule {
  constructor(private readonly config: ConfigService, private readonly baseDeDatos: DataSource) {}

  configure(consumidor: MiddlewareConsumer): void {
    consumidor.apply(crearMiddlewareDeSesion(this.config, this.baseDeDatos)).forRoutes(...controladores);
  }
}
