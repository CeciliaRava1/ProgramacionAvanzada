const assert = require('node:assert/strict');
const { test } = require('node:test');

const serie = (valores) => ({ repeticiones: null, duracionEnSegundos: null, pesoKg: null, rir: null, ...valores });

async function erroresDe(ejercicios) {
  const { validarSeriesRealizadas } = await import('../dist/entrenamientos/dominio/validar-series-realizadas.js');
  const { DatosDeEntrenamientoInvalidosError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  try {
    validarSeriesRealizadas(ejercicios);
  } catch (error) {
    assert.ok(error instanceof DatosDeEntrenamientoInvalidosError);
    return error.erroresDeCampo;
  }
  return {};
}

test('una serie por repeticiones acepta los límites de RN-11 y rechaza lo que queda afuera', async () => {
  const { validarSeriesRealizadas } = await import('../dist/entrenamientos/dominio/validar-series-realizadas.js');
  assert.deepEqual(validarSeriesRealizadas([{ tipoDeMedicion: 'repeticiones', series: [serie({ repeticiones: 0, pesoKg: 0, rir: 0 }), serie({ repeticiones: 20, pesoKg: 300, rir: 8 })] }]), [[
    { numero: 1, repeticiones: 0, duracionEnSegundos: null, pesoKg: 0, rir: 0 },
    { numero: 2, repeticiones: 20, duracionEnSegundos: null, pesoKg: 300, rir: 8 },
  ]]);
  assert.equal(validarSeriesRealizadas([{ tipoDeMedicion: 'repeticiones', series: [serie({ repeticiones: 10, pesoKg: 62.25, rir: 2 })] }])[0][0].pesoKg, 62.25);
  // El peso es opcional (RN-20): la serie se guarda sin peso.
  assert.equal(validarSeriesRealizadas([{ tipoDeMedicion: 'repeticiones', series: [serie({ repeticiones: 10, rir: 2 })] }])[0][0].pesoKg, null);
  // El RIR es opcional (RN-11).
  assert.equal(validarSeriesRealizadas([{ tipoDeMedicion: 'repeticiones', series: [serie({ repeticiones: 10, pesoKg: 50 })] }])[0][0].rir, null);
  const casos = [
    [{ repeticiones: -1, pesoKg: 50, rir: 2 }, 'repeticiones', 'Ingresá entre 0 y 20 repeticiones.'],
    [{ repeticiones: 21, pesoKg: 50, rir: 2 }, 'repeticiones', 'Ingresá entre 0 y 20 repeticiones.'],
    [{ repeticiones: 10.5, pesoKg: 50, rir: 2 }, 'repeticiones', 'Ingresá entre 0 y 20 repeticiones.'],
    [{ repeticiones: 10, pesoKg: -1, rir: 2 }, 'pesoKg', 'Ingresá un peso entre 0 y 300 kg, con hasta dos decimales, o dejalo vacío.'],
    [{ repeticiones: 10, pesoKg: 301, rir: 2 }, 'pesoKg', 'Ingresá un peso entre 0 y 300 kg, con hasta dos decimales, o dejalo vacío.'],
    [{ repeticiones: 10, pesoKg: 10.123, rir: 2 }, 'pesoKg', 'Ingresá un peso entre 0 y 300 kg, con hasta dos decimales, o dejalo vacío.'],
    [{ repeticiones: 10, pesoKg: 50, rir: 9 }, 'rir', 'Ingresá un RIR entre 0 y 8, o dejalo vacío.'],
    [{ repeticiones: 10, pesoKg: 50, rir: 2, duracionEnSegundos: 30 }, 'duracionEnSegundos', 'Un ejercicio por repeticiones no lleva duración.'],
  ];
  for (const [valores, campo, mensaje] of casos) {
    const errores = await erroresDe([{ tipoDeMedicion: 'repeticiones', series: [serie({ repeticiones: 10, pesoKg: 50, rir: 2 }), serie(valores)] }]);
    assert.deepEqual(errores, { [`ejercicios.0.series.1.${campo}`]: mensaje }, JSON.stringify(valores));
  }
});

test('una serie por duración acepta de 5 a 60 segundos sin peso ni repeticiones (RN-20)', async () => {
  const { validarSeriesRealizadas } = await import('../dist/entrenamientos/dominio/validar-series-realizadas.js');
  assert.deepEqual(validarSeriesRealizadas([{ tipoDeMedicion: 'duracion', series: [serie({ duracionEnSegundos: 5, rir: 0 }), serie({ duracionEnSegundos: 60, rir: 8 })] }]), [[
    { numero: 1, repeticiones: null, duracionEnSegundos: 5, pesoKg: null, rir: 0 },
    { numero: 2, repeticiones: null, duracionEnSegundos: 60, pesoKg: null, rir: 8 },
  ]]);
  for (const duracionEnSegundos of [4, 61]) {
    assert.deepEqual(await erroresDe([{ tipoDeMedicion: 'duracion', series: [serie({ duracionEnSegundos, rir: 2 })] }]), { 'ejercicios.0.series.0.duracionEnSegundos': 'Ingresá una duración entre 5 y 60 segundos.' });
  }
  assert.deepEqual(await erroresDe([{ tipoDeMedicion: 'duracion', series: [serie({ duracionEnSegundos: 30, pesoKg: 0, repeticiones: 10, rir: 2 })] }]), {
    'ejercicios.0.series.0.pesoKg': 'Un ejercicio por duración no lleva peso.',
    'ejercicios.0.series.0.repeticiones': 'Un ejercicio por duración no lleva repeticiones.',
  });
});

test('cada ejercicio lleva de 1 a 5 series y los errores indican el ejercicio y la serie', async () => {
  const valida = serie({ repeticiones: 10, pesoKg: 50, rir: 2 });
  assert.deepEqual(await erroresDe([{ tipoDeMedicion: 'repeticiones', series: [valida] }, { tipoDeMedicion: 'repeticiones', series: [] }]), { 'ejercicios.1.series': 'Registrá entre 1 y 5 series.' });
  assert.deepEqual(await erroresDe([{ tipoDeMedicion: 'repeticiones', series: Array(6).fill(valida) }]), { 'ejercicios.0.series': 'Registrá entre 1 y 5 series.' });
  assert.deepEqual(await erroresDe([{ tipoDeMedicion: 'repeticiones', series: Array(5).fill(valida) }]), {});
});

test('las condiciones de registro siguen el orden de RN-01, RN-08 y RN-11', async () => {
  const { exigirEntrenador, exigirPlanEnCurso, exigirDiaDeRutina, elegirEjercicioDelDia, ordenEnElDia, copiarPrescripcion } = await import('../dist/entrenamientos/dominio/condiciones-de-registro.js');
  const { RegistroNoDisponibleError, DatosDeEntrenamientoInvalidosError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  const hoy = '2026-12-16';
  const conMensaje = (tipo, mensaje) => (error) => error instanceof tipo && error.message === mensaje;
  const conCampos = (campos) => (error) => error instanceof DatosDeEntrenamientoInvalidosError && assert.deepEqual(error.erroresDeCampo, campos) === undefined;

  assert.throws(() => exigirEntrenador(null), conMensaje(RegistroNoDisponibleError, 'Necesitás un entrenador para registrar entrenamientos.'));
  assert.doesNotThrow(() => exigirEntrenador({ alumnoId: 2, entrenadorId: 1 }));

  const plan = (valores) => ({ id: 4, alumnoId: 2, entrenadorId: 1, nombre: 'Plan', objetivo: 'Fuerza', diasPorSemana: 3, eliminado: false, fechaDeInicio: hoy, ...valores });
  assert.throws(() => exigirPlanEnCurso([], hoy), conMensaje(RegistroNoDisponibleError, 'No tenés un plan vigente.'));
  assert.throws(() => exigirPlanEnCurso([plan({ eliminado: true })], hoy), conMensaje(RegistroNoDisponibleError, 'No tenés un plan vigente.'));
  assert.throws(() => exigirPlanEnCurso([plan({ fechaDeInicio: '2026-10-15' })], hoy), conMensaje(RegistroNoDisponibleError, 'No tenés un plan vigente.'));
  assert.throws(() => exigirPlanEnCurso([plan({ fechaDeInicio: null })], hoy), conMensaje(RegistroNoDisponibleError, 'Definí la fecha de inicio de tu plan.'));
  assert.throws(() => exigirPlanEnCurso([plan({ fechaDeInicio: '2026-12-17' })], hoy), conMensaje(RegistroNoDisponibleError, 'El plan todavía no empezó.'));
  assert.equal(exigirPlanEnCurso([plan()], hoy).id, 4);
  assert.equal(exigirPlanEnCurso([plan({ fechaDeInicio: '2026-10-16' })], hoy).id, 4);

  const rutina = { id: 5, planId: 4, nombre: 'Rutina', descripcion: null, diasDeEntrenamiento: 3 };
  assert.throws(() => exigirDiaDeRutina(null, 1), conCampos({ dia: 'Tu plan todavía no tiene una rutina.' }));
  for (const dia of [0, 4, '1', undefined, 1.5]) assert.throws(() => exigirDiaDeRutina(rutina, dia), conCampos({ dia: 'Elegí un día entre 1 y 3.' }));
  assert.equal(exigirDiaDeRutina(rutina, 3), 3);

  const ejercicios = [
    { id: 10, rutinaId: 5, ejercicioId: 100, dia: 1, cantidadDeSeries: 3, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 8, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: 60, descansoEnSegundos: 90, rirRecomendado: 2 },
    { id: 11, rutinaId: 5, ejercicioId: 101, dia: 1, cantidadDeSeries: 2, tipoDeMedicion: 'duracion', repeticionesRecomendadas: null, duracionRecomendadaEnSegundos: 30, pesoRecomendadoKg: null, descansoEnSegundos: 60, rirRecomendado: 3 },
    { id: 12, rutinaId: 5, ejercicioId: 102, dia: 2, cantidadDeSeries: 3, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 10, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: null, descansoEnSegundos: 90, rirRecomendado: 1 },
  ];
  assert.equal(elegirEjercicioDelDia(ejercicios, 1, 11).id, 11);
  for (const id of [12, 99]) assert.throws(() => elegirEjercicioDelDia(ejercicios, 1, id), conCampos({ ejercicioDeRutinaId: 'El ejercicio no pertenece a ese día de la rutina.' }));
  assert.deepEqual(ejercicios.map((ejercicio) => ordenEnElDia(ejercicios, ejercicio)), [1, 2, 1]);
  assert.deepEqual(copiarPrescripcion(ejercicios[0]), { series: 3, repeticiones: 8, duracionEnSegundos: null, pesoKg: 60, rir: 2 });
  assert.deepEqual(copiarPrescripcion(ejercicios[1]), { series: 2, repeticiones: null, duracionEnSegundos: 30, pesoKg: null, rir: 3 });
});

test('la modificación exige un entrenamiento propio con los mismos ejercicios', async () => {
  const { exigirEntrenamientoPropio, emparejarEjercicios } = await import('../dist/entrenamientos/dominio/condiciones-de-modificacion.js');
  const { AccesoAEntrenamientoDenegadoError, EntrenamientoNoEncontradoError, DatosDeEntrenamientoInvalidosError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  const entrenamiento = { id: 7, alumnoId: 2, ejercicios: [{ id: 20 }, { id: 21 }] };
  assert.throws(() => exigirEntrenamientoPropio(null, 2), EntrenamientoNoEncontradoError);
  assert.throws(() => exigirEntrenamientoPropio(entrenamiento, 3), AccesoAEntrenamientoDenegadoError);
  assert.equal(exigirEntrenamientoPropio(entrenamiento, 2), entrenamiento);
  assert.deepEqual(emparejarEjercicios(entrenamiento, [21, 20]).map((ejercicio) => ejercicio.id), [21, 20]);
  for (const ids of [[], [20], [20, 20], [20, 22], [20, 21, 22]]) {
    assert.throws(() => emparejarEjercicios(entrenamiento, ids), (error) => error instanceof DatosDeEntrenamientoInvalidosError && Boolean(error.erroresDeCampo.ejercicios), JSON.stringify(ids));
  }
});

test('la fecha de inicio no cambia cuando el plan ya tiene entrenamientos (US-45)', async () => {
  const { exigirPlanSinEntrenamientos, FechaDeInicioBloqueadaError } = await import('../dist/planes/dominio/plan-de-entrenamiento.js');
  assert.doesNotThrow(() => exigirPlanSinEntrenamientos(false));
  assert.throws(() => exigirPlanSinEntrenamientos(true), (error) => error instanceof FechaDeInicioBloqueadaError && error.message === 'Ya registraste entrenamientos: la fecha de inicio no se puede cambiar.');
});

test('un solo ejercicio se valida con rutas de error sin el prefijo de ejercicios', async () => {
  const { validarSeriesDeUnEjercicio } = await import('../dist/entrenamientos/dominio/validar-series-realizadas.js');
  const { DatosDeEntrenamientoInvalidosError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  assert.deepEqual(validarSeriesDeUnEjercicio({ tipoDeMedicion: 'repeticiones', series: [serie({ repeticiones: 0 })] }),
    [{ numero: 1, repeticiones: 0, duracionEnSegundos: null, pesoKg: null, rir: null }]);
  assert.throws(() => validarSeriesDeUnEjercicio({ tipoDeMedicion: 'repeticiones', series: [] }),
    (error) => error instanceof DatosDeEntrenamientoInvalidosError && assert.deepEqual(error.erroresDeCampo, { series: 'Registrá entre 1 y 5 series.' }) === undefined);
  assert.throws(() => validarSeriesDeUnEjercicio({ tipoDeMedicion: 'repeticiones', series: [serie({ repeticiones: 8, pesoKg: 400 })] }),
    (error) => error instanceof DatosDeEntrenamientoInvalidosError && Boolean(error.erroresDeCampo['series.0.pesoKg']));
});
