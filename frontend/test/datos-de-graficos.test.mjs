import test from 'node:test';
import assert from 'node:assert/strict';
import { anchoDeCumplimiento, barrasDeAsistencia, ejerciciosConEvolucion, fechaCorta, metaComun, puntosDeEvolucion, puntosDeRir } from '../src/entrenamientos/datos-de-graficos.ts';
import { barrasDeAlumnosPorEntrenador } from '../src/administracion/alumnos-por-entrenador.ts';

const ejercicio = (id, evolucionDelPeso) => ({ ejercicioId: id, nombre: 'E' + id, tipoDeMedicion: 'repeticiones', seriesTotales: 1, repeticionesTotales: 1, rirPromedio: null, pesoMaximoKg: null, unaRmEstimadaKg: null, evolucionDelPeso, records: [] });

test('las fechas del eje se muestran como día/mes', () => {
  assert.equal(fechaCorta('2026-12-05'), '05/12');
});

test('la evolución del peso solo ofrece ejercicios con pesos y arma un punto por fecha', () => {
  const conPeso = ejercicio(1, [{ fecha: '2026-12-01', pesoMaximoKg: 40 }, { fecha: '2026-12-08', pesoMaximoKg: 42.5 }]);
  assert.deepEqual(ejerciciosConEvolucion([conPeso, ejercicio(2, [])]).map(e => e.ejercicioId), [1]);
  assert.deepEqual(puntosDeEvolucion(conPeso), [{ etiqueta: '01/12', valor: 40 }, { etiqueta: '08/12', valor: 42.5 }]);
});

test('un entrenamiento sin RIR queda como hueco, no como cero', () => {
  assert.deepEqual(puntosDeRir([{ entrenamientoId: 1, fecha: '2026-12-01', rirPromedio: 2 }, { entrenamientoId: 2, fecha: '2026-12-03', rirPromedio: null }]),
    [{ etiqueta: '01/12', valor: 2 }, { etiqueta: '03/12', valor: null }]);
});

test('la meta de asistencia se dibuja solo si todas las semanas piden los mismos días', () => {
  const barras = barrasDeAsistencia([{ semana: '2026-11-30', diasConEntrenamiento: 2, diasDeRutina: 3 }, { semana: '2026-12-07', diasConEntrenamiento: 3, diasDeRutina: null }]);
  assert.deepEqual(barras[0], { etiqueta: '30/11', dias: 2, meta: 3 });
  assert.equal(metaComun(barras), 3);
  assert.equal(metaComun([...barras, { etiqueta: 'x', dias: 1, meta: 4 }]), null);
  assert.equal(metaComun([]), null);
});

test('la barra de cumplimiento queda entre 0 y 100', () => {
  assert.equal(anchoDeCumplimiento(null), 0);
  assert.equal(anchoDeCumplimiento(66.7), 66.7);
  assert.equal(anchoDeCumplimiento(130), 100);
  assert.equal(anchoDeCumplimiento(-5), 0);
});

test('los entrenadores se ordenan de más a menos alumnos y, si empatan, por nombre', () => {
  const fila = (id, nombre, cantidad) => ({ entrenador: { id, nombre, apellido: 'X' }, cantidad });
  assert.deepEqual(barrasDeAlumnosPorEntrenador([fila(1, 'Zoe', 2), fila(2, 'Ana', 5), fila(3, 'Bruno', 2)]).map(b => b.etiqueta), ['Ana X', 'Bruno X', 'Zoe X']);
});
