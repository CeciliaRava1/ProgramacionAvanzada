import { DataSource } from 'typeorm';
import type { AlertaGuardada, AlertaNueva } from '../dominio/alerta-de-vencimiento.js';
import type { PlanParaAlertas } from '../dominio/plan-para-alertas.js';
import { RepositorioDeAlertas } from '../dominio/repositorio-de-alertas.js';

export class RepositorioDeAlertasTypeOrm extends RepositorioDeAlertas {
  constructor(private readonly baseDeDatos: DataSource) { super(); }

  buscarPlanesNoEliminados(): Promise<PlanParaAlertas[]> {
    return this.baseDeDatos.query(`
      SELECT p.id, p.alumno_id AS alumnoId, p.entrenador_id AS entrenadorId, p.fecha_de_inicio AS fechaDeInicio
      FROM planes_de_entrenamiento p JOIN usuarios u ON u.id = p.alumno_id
      WHERE p.fecha_baja IS NULL AND p.fecha_de_finalizacion IS NULL AND u.fecha_baja IS NULL
    `);
  }

  async registrar(alertas: readonly AlertaNueva[]): Promise<void> {
    const creadaEn = new Date();
    const filas = alertas.map(() => '(?, ?, ?, ?, ?)').join(', ');
    const valores = alertas.flatMap((alerta) => [alerta.usuarioId, alerta.planId, alerta.alumnoId, alerta.tipo, creadaEn]);
    // La clave única (usuario, plan, tipo) vuelve idempotente la generación; a diferencia de INSERT IGNORE, no oculta otros errores.
    await this.baseDeDatos.query(
      `INSERT INTO alertas_de_vencimiento (usuario_id, plan_id, alumno_id, tipo, creada_en) VALUES ${filas} ON DUPLICATE KEY UPDATE id = id`,
      valores,
    );
  }

  async buscarVigentesDelUsuario(usuarioId: number): Promise<AlertaGuardada[]> {
    const filas: (Omit<AlertaGuardada, 'creadaEn'> & { creadaEn: Date | string })[] = await this.baseDeDatos.query(`
      SELECT a.id, a.tipo, a.plan_id AS planId, p.nombre AS planNombre, p.fecha_de_inicio AS fechaDeInicio,
             al.id AS alumnoId, al.nombre AS alumnoNombre, al.apellido AS alumnoApellido, a.creada_en AS creadaEn
      FROM alertas_de_vencimiento a
      JOIN planes_de_entrenamiento p ON p.id = a.plan_id
      JOIN usuarios al ON al.id = a.alumno_id
      WHERE a.usuario_id = ? AND p.fecha_baja IS NULL AND p.fecha_de_finalizacion IS NULL AND p.fecha_de_inicio IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM planes_de_entrenamiento nuevo
          WHERE nuevo.alumno_id = p.alumno_id AND nuevo.fecha_baja IS NULL AND nuevo.id > p.id
        )
        AND (
          a.usuario_id = a.alumno_id
          OR (p.entrenador_id = a.usuario_id AND al.fecha_baja IS NULL
              AND EXISTS (SELECT 1 FROM vinculaciones v WHERE v.alumno_id = a.alumno_id AND v.entrenador_id = a.usuario_id))
        )
      ORDER BY a.creada_en DESC, a.id DESC
    `, [usuarioId]);
    return filas.map((fila) => ({ ...fila, creadaEn: new Date(fila.creadaEn) }));
  }
}
