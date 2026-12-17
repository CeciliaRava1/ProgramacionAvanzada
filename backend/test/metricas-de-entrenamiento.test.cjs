const assert = require('node:assert/strict');
const { test } = require('node:test');

const cargar = () => import('../dist/entrenamientos/dominio/calcular-metricas.js');
const serie = (repeticiones, pesoKg, rir) => ({ numero: 1, repeticiones, duracionEnSegundos: null, pesoKg, rir });
const serieDeTiempo = (duracionEnSegundos, rir) => ({ numero: 1, repeticiones: null, duracionEnSegundos, pesoKg: null, rir });
const porRepeticiones = (ejercicioId, nombre, series, repeticiones, lista) => ({
  id: ejercicioId * 10, ejercicioId, nombre, tipoDeMedicion: 'repeticiones',
  prescripcion: { series, repeticiones, duracionEnSegundos: null, pesoKg: null, rir: 2 }, series: lista,
});
const porTiempo = (ejercicioId, nombre, series, duracionEnSegundos, lista) => ({
  id: ejercicioId * 10, ejercicioId, nombre, tipoDeMedicion: 'duracion',
  prescripcion: { series, repeticiones: null, duracionEnSegundos, pesoKg: null, rir: 3 }, series: lista,
});
const entrenamiento = (id, fecha, planDiasPorSemana, ejercicios) => ({ id, fecha, planDiasPorSemana, ejercicios });

// 2026-12-07 y 2026-12-14 son lunes; 2026-12-20 es domingo.
const entrenamientos = [
  entrenamiento(5, '2026-12-20', 4, [porRepeticiones(100, 'Sentadilla', 3, 8, [serie(8, 60, 2)])]),
  entrenamiento(4, '2026-12-14', null, [porRepeticiones(150, 'Press de banca', 2, 10, [serie(10, 40, 2), serie(10, 40, 2)])]),
  entrenamiento(3, '2026-12-09', 3, [porRepeticiones(100, 'Sentadilla', 3, 8, [serie(5, 70, 3)])]),
  entrenamiento(2, '2026-12-09', 3, [porRepeticiones(100, 'Sentadilla', 3, 8, [serie(10, 62.5, 1), serie(8, 65, 0)])]),
  entrenamiento(1, '2026-12-07', 3, [
    porRepeticiones(100, 'Sentadilla', 3, 8, [serie(8, 60, 2), serie(8, 60, 2), serie(6, 60, 1)]),
    porTiempo(200, 'Plancha', 2, 30, [serieDeTiempo(30, 3), serieDeTiempo(20, 4)]),
  ]),
];

test('sin entrenamientos las métricas quedan en cero, nulas o vacías', async () => {
  const { calcularMetricas } = await cargar();
  assert.deepEqual(calcularMetricas([]), {
    hayDatos: false, seriesTotales: 0, repeticionesTotales: 0, rirPromedio: null, cumplimientoPorcentaje: null,
    porEjercicio: [], porEntrenamiento: [], asistenciaSemanal: [],
  });
});

test('calcula los totales, el RIR promedio y el cumplimiento con lo realizado sobre lo prescrito', async () => {
  const { calcularMetricas } = await cargar();
  const metricas = calcularMetricas(entrenamientos);
  assert.equal(metricas.hayDatos, true);
  // Las series por tiempo cuentan en series totales y RIR, no en repeticiones (RN-20).
  assert.equal(metricas.seriesTotales, 11);
  assert.equal(metricas.repeticionesTotales, 73);
  assert.equal(metricas.rirPromedio, 2);
  // (22 + 50 s + 18 + 5 + 20 + 8) / (24 + 60 s + 24 + 24 + 20 + 24) = 69,886 %.
  assert.equal(metricas.cumplimientoPorcentaje, 69.9);
  assert.deepEqual(metricas.porEntrenamiento, [
    { entrenamientoId: 1, fecha: '2026-12-07', rirPromedio: 2.4 },
    { entrenamientoId: 2, fecha: '2026-12-09', rirPromedio: 0.5 },
    { entrenamientoId: 3, fecha: '2026-12-09', rirPromedio: 3 },
    { entrenamientoId: 4, fecha: '2026-12-14', rirPromedio: 2 },
    { entrenamientoId: 5, fecha: '2026-12-20', rirPromedio: 2 },
  ]);
});

test('por ejercicio: peso máximo, 1RM de Epley, evolución por fecha y récords en orden cronológico', async () => {
  const { calcularMetricas } = await cargar();
  const [plancha, press, sentadilla] = calcularMetricas(entrenamientos).porEjercicio;
  assert.deepEqual(plancha, {
    ejercicioId: 200, nombre: 'Plancha', tipoDeMedicion: 'duracion', seriesTotales: 2, repeticionesTotales: null, rirPromedio: 3.5,
    pesoMaximoKg: null, unaRmEstimadaKg: null, evolucionDelPeso: [], records: [],
  });
  assert.deepEqual(press, {
    ejercicioId: 150, nombre: 'Press de banca', tipoDeMedicion: 'repeticiones', seriesTotales: 2, repeticionesTotales: 20, rirPromedio: 2,
    pesoMaximoKg: 40, unaRmEstimadaKg: 53.33, evolucionDelPeso: [{ fecha: '2026-12-14', pesoMaximoKg: 40 }],
    records: [{ fecha: '2026-12-14', tipo: 'peso', valor: 40 }, { fecha: '2026-12-14', tipo: 'unaRm', valor: 53.33 }],
  });
  assert.deepEqual(sentadilla, {
    ejercicioId: 100, nombre: 'Sentadilla', tipoDeMedicion: 'repeticiones', seriesTotales: 7, repeticionesTotales: 53, rirPromedio: 1.6,
    // 62,5 × (1 + 10 / 30) = 83,33 supera a 70 × (1 + 5 / 30) = 81,67.
    pesoMaximoKg: 70, unaRmEstimadaKg: 83.33,
    evolucionDelPeso: [{ fecha: '2026-12-07', pesoMaximoKg: 60 }, { fecha: '2026-12-09', pesoMaximoKg: 70 }, { fecha: '2026-12-20', pesoMaximoKg: 60 }],
    records: [
      { fecha: '2026-12-07', tipo: 'peso', valor: 60 }, { fecha: '2026-12-07', tipo: 'unaRm', valor: 76 },
      { fecha: '2026-12-09', tipo: 'peso', valor: 65 }, { fecha: '2026-12-09', tipo: 'unaRm', valor: 83.33 },
      { fecha: '2026-12-09', tipo: 'peso', valor: 70 },
    ],
  });
});

test('Epley redondea a dos decimales y el primer registro con 0 kg es récord', async () => {
  const { estimarUnaRm, calcularMetricasPorEjercicio } = await import('../dist/entrenamientos/dominio/metricas-por-ejercicio.js');
  assert.equal(estimarUnaRm(100, 10), 133.33);
  assert.equal(estimarUnaRm(60, 8), 76);
  assert.equal(estimarUnaRm(0, 12), 0);
  // Puente de cadera: empieza sin carga, repite sin carga (no es récord) y después agrega 5 kg (nuevo récord).
  const [puente] = calcularMetricasPorEjercicio([
    entrenamiento(1, '2026-12-07', 3, [porRepeticiones(300, 'Puente de cadera', 2, 8, [serie(8, 0, 2), serie(7, 0, 1)])]),
    entrenamiento(2, '2026-12-09', 3, [porRepeticiones(300, 'Puente de cadera', 2, 8, [serie(8, 0, 2)])]),
    entrenamiento(3, '2026-12-11', 3, [porRepeticiones(300, 'Puente de cadera', 2, 8, [serie(8, 5, 2)])]),
  ]);
  assert.equal(puente.pesoMaximoKg, 5);
  assert.deepEqual(puente.evolucionDelPeso, [
    { fecha: '2026-12-07', pesoMaximoKg: 0 }, { fecha: '2026-12-09', pesoMaximoKg: 0 }, { fecha: '2026-12-11', pesoMaximoKg: 5 },
  ]);
  assert.deepEqual(puente.records, [
    { fecha: '2026-12-07', tipo: 'peso', valor: 0 }, { fecha: '2026-12-07', tipo: 'unaRm', valor: 0 },
    { fecha: '2026-12-11', tipo: 'peso', valor: 5 }, { fecha: '2026-12-11', tipo: 'unaRm', valor: 6.33 },
  ]);
});

test('un ejercicio medido por repeticiones en un plan y por tiempo en otro se informa por separado', async () => {
  const { calcularMetricas } = await cargar();
  const metricas = calcularMetricas([
    entrenamiento(1, '2026-12-07', 3, [porRepeticiones(100, 'Sentadilla', 1, 10, [serie(10, 50, 2)])]),
    entrenamiento(2, '2026-12-08', 3, [porTiempo(100, 'Sentadilla', 1, 30, [serieDeTiempo(45, 1)])]),
  ]);
  assert.deepEqual(metricas.porEjercicio.map(({ tipoDeMedicion, seriesTotales, repeticionesTotales, pesoMaximoKg }) => [tipoDeMedicion, seriesTotales, repeticionesTotales, pesoMaximoKg]),
    [['duracion', 1, null, null], ['repeticiones', 1, 10, 50]]);
  assert.equal(metricas.repeticionesTotales, 10);
  // (10 + mín(45 s, 30 s)) / (10 + 30 s): hacer de más no supera el 100 %.
  assert.equal(metricas.cumplimientoPorcentaje, 100);
});

test('el cumplimiento es nulo si no hay nada prescrito', async () => {
  const { calcularCumplimiento } = await import('../dist/entrenamientos/dominio/cumplimiento-del-plan.js');
  assert.equal(calcularCumplimiento([]), null);
  assert.equal(calcularCumplimiento([entrenamiento(1, '2026-12-07', 3, [porRepeticiones(100, 'Sentadilla', 3, null, [serie(8, 60, 2)])])]), null);
  // 2 / 3 = 66,666 %.
  assert.equal(calcularCumplimiento([entrenamiento(1, '2026-12-07', 3, [porRepeticiones(100, 'Sentadilla', 3, 4, [serie(4, 60, 2), serie(4, 60, 2)])])]), 66.7);
});

test('métrica 7: los ejercicios del día que no se registraron suman a lo prescrito con cero realizado', async () => {
  const { calcularCumplimiento, prescritoSinRegistrar } = await import('../dist/entrenamientos/dominio/cumplimiento-del-plan.js');
  const rutina = [
    { id: 10, planId: 4, dia: 1, tipoDeMedicion: 'repeticiones', cantidadDeSeries: 3, repeticionesRecomendadas: 10, duracionRecomendadaEnSegundos: null },
    { id: 11, planId: 4, dia: 1, tipoDeMedicion: 'duracion', cantidadDeSeries: 2, repeticionesRecomendadas: null, duracionRecomendadaEnSegundos: 30 },
    { id: 12, planId: 4, dia: 2, tipoDeMedicion: 'repeticiones', cantidadDeSeries: 3, repeticionesRecomendadas: 10, duracionRecomendadaEnSegundos: null },
    { id: 13, planId: 9, dia: 1, tipoDeMedicion: 'repeticiones', cantidadDeSeries: 5, repeticionesRecomendadas: 5, duracionRecomendadaEnSegundos: null },
  ];
  const registrado = { ejercicioDeRutinaId: 10 };
  // Del día 1 del plan 4 se registró el 10: falta el 11 (2 × 30 s). Los otros días y planes no cuentan.
  assert.equal(prescritoSinRegistrar([{ planId: 4, dia: 1, ejercicios: [registrado] }], rutina), 60);
  // Un registro anterior al guardado por ejercicio no dice de qué ejercicio salió: no suma faltantes.
  assert.equal(prescritoSinRegistrar([{ planId: 4, dia: 1, ejercicios: [{ ejercicioDeRutinaId: null }] }], rutina), 0);
  // 8 + 8 realizado de 2 × 8 prescrito, más 16 sin registrar: 16 / 32 = 50 %.
  assert.equal(calcularCumplimiento([entrenamiento(1, '2026-12-07', 3, [porRepeticiones(100, 'Sentadilla', 2, 8, [serie(8, 60, 2), serie(8, 60, 2)])])], 16), 50);
});

test('la asistencia agrupa días distintos por semana de lunes a domingo y toma los días del plan', async () => {
  const { calcularAsistenciaSemanal, lunesDeLaSemana } = await import('../dist/entrenamientos/dominio/asistencia-semanal.js');
  assert.equal(lunesDeLaSemana('2026-12-14'), '2026-12-14');
  assert.equal(lunesDeLaSemana('2026-12-20'), '2026-12-14');
  assert.equal(lunesDeLaSemana('2027-01-01'), '2026-12-28');
  assert.equal(lunesDeLaSemana('2026-03-01'), '2026-02-23');
  // RN-13: dos entrenamientos el mismo día cuentan como un día; con varios planes en la semana se toma el mayor.
  assert.deepEqual(calcularAsistenciaSemanal(entrenamientos), [
    { semana: '2026-12-07', diasConEntrenamiento: 2, diasDeRutina: 3 },
    { semana: '2026-12-14', diasConEntrenamiento: 2, diasDeRutina: 4 },
  ]);
  assert.deepEqual(calcularAsistenciaSemanal([entrenamiento(1, '2027-01-01', null, []), entrenamiento(2, '2026-12-28', null, [])]), [
    { semana: '2026-12-28', diasConEntrenamiento: 2, diasDeRutina: null },
  ]);
});

test('métrica 8: las semanas sin entrenamientos hasta hoy aparecen con 0 días', async () => {
  const { calcularAsistenciaSemanal } = await import('../dist/entrenamientos/dominio/asistencia-semanal.js');
  assert.deepEqual(calcularAsistenciaSemanal([entrenamiento(1, '2026-11-30', 3, []), entrenamiento(2, '2026-12-16', null, [])], '2026-12-24'), [
    { semana: '2026-11-30', diasConEntrenamiento: 1, diasDeRutina: 3 },
    { semana: '2026-12-07', diasConEntrenamiento: 0, diasDeRutina: 3 },
    { semana: '2026-12-14', diasConEntrenamiento: 1, diasDeRutina: null },
    { semana: '2026-12-21', diasConEntrenamiento: 0, diasDeRutina: 3 },
  ]);
  assert.deepEqual(calcularAsistenciaSemanal([], '2026-12-24'), []);
});

test('los promedios y porcentajes se redondean a un decimal y los kilos a dos', async () => {
  const { redondear, promediar } = await import('../dist/entrenamientos/dominio/metricas.js');
  assert.equal(promediar([1, 2, 2]), 1.7);
  assert.equal(promediar([]), null);
  assert.equal(redondear(1.005, 2), 1.01);
  assert.equal(redondear(83.3333, 2), 83.33);
  assert.equal(redondear(69.8863, 1), 69.9);
});

test('una serie sin RIR no cuenta en el promedio y una de 0 repeticiones no cuenta como peso levantado', async () => {
  const { calcularMetricas } = await cargar();
  const metricas = calcularMetricas([
    entrenamiento(1, '2026-12-07', 3, [porRepeticiones(100, 'Sentadilla', 3, 8, [serie(8, 60, 2), serie(8, 60, null), serie(0, 80, 4)])]),
  ]);
  // RIR: (2 + 4) / 2; la serie sin RIR no baja el promedio.
  assert.equal(metricas.rirPromedio, 3);
  assert.equal(metricas.porEntrenamiento[0].rirPromedio, 3);
  const [sentadilla] = metricas.porEjercicio;
  assert.equal(sentadilla.repeticionesTotales, 16);
  assert.equal(sentadilla.seriesTotales, 3);
  // Los 80 kg con 0 repeticiones no se levantaron: el máximo y los récords siguen en 60 kg.
  assert.equal(sentadilla.pesoMaximoKg, 60);
  assert.deepEqual(sentadilla.evolucionDelPeso, [{ fecha: '2026-12-07', pesoMaximoKg: 60 }]);
  assert.ok(sentadilla.records.every((record) => record.tipo !== 'peso' || record.valor === 60));
  // Cumplimiento: 16 de 24 repeticiones prescritas.
  assert.equal(metricas.cumplimientoPorcentaje, 66.7);
});
