import type { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Borra los planes anteriores a la fase 2 que quedaron sin entrenador (el alumno no estaba vinculado al migrar).
 * Ningún entrenador puede gestionarlos, así que se eliminan con sus rutinas, ejercicios de rutina y alertas.
 * Un plan con entrenamientos registrados se conserva: los entrenamientos nunca se pierden (RN-12, RN-14).
 * Solo borra datos: corre dentro de una transacción.
 */
const PLANES_A_BORRAR = `
  SELECT p.id FROM planes_de_entrenamiento p
  WHERE p.entrenador_id IS NULL
    AND NOT EXISTS (SELECT 1 FROM entrenamientos e WHERE e.plan_id = p.id)
`;

export class EliminarPlanesSinEntrenador1792900000007 implements MigrationInterface {
  async up(ejecutor: QueryRunner): Promise<void> {
    const filas: { id: number }[] = await ejecutor.query(PLANES_A_BORRAR);
    const ids = filas.map((fila) => Number(fila.id));
    if (ids.length === 0) return;

    await ejecutor.query('DELETE FROM alertas_de_vencimiento WHERE plan_id IN (?)', [ids]);
    await ejecutor.query(
      'DELETE er FROM ejercicios_de_rutina er JOIN rutinas r ON r.id = er.rutina_id WHERE r.plan_id IN (?)',
      [ids],
    );
    await ejecutor.query('DELETE FROM rutinas WHERE plan_id IN (?)', [ids]);
    await ejecutor.query('DELETE FROM planes_de_entrenamiento WHERE id IN (?)', [ids]);
  }

  async down(): Promise<void> {
    throw new Error('Los planes borrados no se pueden recuperar automáticamente.');
  }
}
