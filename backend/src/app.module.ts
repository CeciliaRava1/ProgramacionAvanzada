import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { HealthController } from './health.controller.js';
import { BaseDeDatosModule } from './infraestructura/base-de-datos/base-de-datos.module.js';
import { UsuariosModule } from './usuarios/usuarios.module.js';
import { PlanesModule } from './planes/planes.module.js';
import { EntrenamientosModule } from './entrenamientos/entrenamientos.module.js';
import { AlertasModule } from './alertas/alertas.module.js';

@Module({
  imports: [BaseDeDatosModule, ScheduleModule.forRoot(), UsuariosModule, PlanesModule, EntrenamientosModule, AlertasModule],
  controllers: [HealthController],
})
export class AppModule {}
