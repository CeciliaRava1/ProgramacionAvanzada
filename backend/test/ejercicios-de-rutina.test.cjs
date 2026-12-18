const assert = require('node:assert/strict');
const { test } = require('node:test');
const { prepararEntorno, crearEjercicioDePrueba } = require('./ayuda-de-planes.cjs');

test('las indicaciones por repeticiones validan series, repeticiones, peso, descanso y RIR', async () => {
  const { validarEjercicioDeRutina, DatosDeEjercicioDeRutinaInvalidosError } = await import('../dist/planes/dominio/ejercicio-de-rutina.js');
  const base = { dia: 2, cantidadDeSeries: 3, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 10, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: 42.5, descansoEnSegundos: 90, rirRecomendado: 2 };
  assert.deepEqual(validarEjercicioDeRutina(base, 3), base);
  assert.deepEqual(validarEjercicioDeRutina({ ...base, pesoRecomendadoKg: null, repeticionesRecomendadas: 0 }, 3), { ...base, pesoRecomendadoKg: null, repeticionesRecomendadas: 0 });
  // El RIR es opcional (RN-10).
  assert.equal(validarEjercicioDeRutina({ ...base, rirRecomendado: null }, 3).rirRecomendado, null);
  assert.equal(validarEjercicioDeRutina({ ...base, pesoRecomendadoKg: 300, cantidadDeSeries: 5, repeticionesRecomendadas: 20, rirRecomendado: 8, descansoEnSegundos: 300 }, 3).pesoRecomendadoKg, 300);
  for (const [campo, valor] of [
    ['cantidadDeSeries', 0], ['cantidadDeSeries', 6], ['cantidadDeSeries', 1.5],
    ['repeticionesRecomendadas', -1], ['repeticionesRecomendadas', 21], ['repeticionesRecomendadas', null],
    ['duracionRecomendadaEnSegundos', 10],
    ['pesoRecomendadoKg', -1], ['pesoRecomendadoKg', 300.5], ['pesoRecomendadoKg', 1.234],
    ['descansoEnSegundos', 29], ['descansoEnSegundos', 301], ['descansoEnSegundos', null],
    ['rirRecomendado', 9], ['rirRecomendado', 1.5], ['rirRecomendado', -1],
    ['tipoDeMedicion', 'peso'], ['dia', 0], ['dia', 4], ['dia', 1.5], ['dia', null], ['dia', '2'],
  ]) {
    assert.throws(() => validarEjercicioDeRutina({ ...base, [campo]: valor }, 3), (error) => error instanceof DatosDeEjercicioDeRutinaInvalidosError && Boolean(error.erroresDeCampo[campo]), `${campo}=${valor}`);
  }
});

test('las indicaciones por duración validan segundos, RIR y descanso, sin repeticiones ni peso', async () => {
  const { validarEjercicioDeRutina, DatosDeEjercicioDeRutinaInvalidosError } = await import('../dist/planes/dominio/ejercicio-de-rutina.js');
  const base = { dia: 1, cantidadDeSeries: 2, tipoDeMedicion: 'duracion', repeticionesRecomendadas: null, duracionRecomendadaEnSegundos: 45, pesoRecomendadoKg: null, descansoEnSegundos: 60, rirRecomendado: 1 };
  assert.deepEqual(validarEjercicioDeRutina(base, 3), base);
  assert.equal(validarEjercicioDeRutina({ ...base, duracionRecomendadaEnSegundos: 5 }, 3).duracionRecomendadaEnSegundos, 5);
  assert.equal(validarEjercicioDeRutina({ ...base, duracionRecomendadaEnSegundos: 60 }, 3).duracionRecomendadaEnSegundos, 60);
  for (const [campo, valor] of [
    ['duracionRecomendadaEnSegundos', 4], ['duracionRecomendadaEnSegundos', 61], ['duracionRecomendadaEnSegundos', null],
    ['repeticionesRecomendadas', 10], ['pesoRecomendadoKg', 20],
    ['descansoEnSegundos', 20], ['rirRecomendado', 9], ['cantidadDeSeries', 0], ['dia', 5],
  ]) {
    assert.throws(() => validarEjercicioDeRutina({ ...base, [campo]: valor }, 3), (error) => error instanceof DatosDeEjercicioDeRutinaInvalidosError && Boolean(error.erroresDeCampo[campo]), `${campo}=${valor}`);
  }
});

test('agregar, modificar y eliminar ejercicios autoriza la rutina antes de escribir y exige un ejercicio del catálogo', async () => {
  const { GestionarEjerciciosDeRutina } = await import('../dist/planes/aplicacion/gestionar-ejercicios-de-rutina.js');
  const { RutinaNoEncontradaError } = await import('../dist/planes/dominio/rutina.js');
  const { EjercicioNoEncontradoError } = await import('../dist/planes/dominio/ejercicio.js');
  const { DatosDeEjercicioDeRutinaInvalidosError } = await import('../dist/planes/dominio/ejercicio-de-rutina.js');
  let rutinasDelPlan = [{ id: 7, diasDeEntrenamiento: 3 }], escrituras = 0, existeElEjercicio = true, modificable = true, eliminable = true;
  const datos = { dia: 2, cantidadDeSeries: 3, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 10, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: null, descansoEnSegundos: 90, rirRecomendado: 2 };
  const servicio = new GestionarEjerciciosDeRutina({
    listar: async (id) => { assert.equal(id, 7); return []; },
    guardar: async (rutinaId, ejercicioId, validados) => { escrituras++; assert.deepEqual([rutinaId, ejercicioId, validados], [7, 5, datos]); return { id: 1 }; },
    modificar: async () => { escrituras++; return modificable ? { id: 1 } : null; },
    eliminar: async (rutinaId, id) => { escrituras++; assert.deepEqual([rutinaId, id], [7, 1]); return eliminable; },
  }, { buscarPorId: async () => existeElEjercicio ? { id: 5 } : null }, { listar: async () => rutinasDelPlan, exigirPlanEditable: async () => {} });
  assert.deepEqual(await servicio.listar(1, 2, 3, 7), []);
  assert.deepEqual(await servicio.agregar(1, 2, 3, 7, 5, datos), { id: 1 });
  assert.deepEqual(await servicio.modificar(1, 2, 3, 7, 1, datos), { id: 1 });
  assert.equal(await servicio.eliminar(1, 2, 3, 7, 1), undefined);
  await assert.rejects(servicio.agregar(1, 2, 3, 7, 5, { ...datos, cantidadDeSeries: 0 }), DatosDeEjercicioDeRutinaInvalidosError);
  existeElEjercicio = false;
  await assert.rejects(servicio.agregar(1, 2, 3, 7, 5, datos), EjercicioNoEncontradoError);
  modificable = false;
  await assert.rejects(servicio.modificar(1, 2, 3, 7, 1, datos), EjercicioNoEncontradoError);
  eliminable = false;
  await assert.rejects(servicio.eliminar(1, 2, 3, 7, 1), EjercicioNoEncontradoError);
  rutinasDelPlan = [];
  const previas = escrituras;
  await assert.rejects(servicio.agregar(1, 2, 3, 7, 5, datos), RutinaNoEncontradaError);
  await assert.rejects(servicio.listar(1, 2, 3, 7), RutinaNoEncontradaError);
  await assert.rejects(servicio.eliminar(1, 2, 3, 7, 1), RutinaNoEncontradaError);
  assert.equal(escrituras, previas);
});

test('el controlador valida las indicaciones, acepta el tipo de medición y no expone errores internos', async () => {
  const { ValidarCuerpoPipe } = await import('../dist/comun/pipes/validar-cuerpo.pipe.js');
  const { validarDatosDeEjercicioDeRutina } = await import('../dist/planes/presentacion/validators/planificacion.validator.js');
  const { EjerciciosDeRutinaController } = await import('../dist/planes/presentacion/ejercicios-de-rutina.controller.js');
  const crearPipe = new ValidarCuerpoPipe((cuerpo) => validarDatosDeEjercicioDeRutina(cuerpo, true));
  const modificarPipe = new ValidarCuerpoPipe((cuerpo) => validarDatosDeEjercicioDeRutina(cuerpo, false));
  const llamadas = [];
  const controlador = new EjerciciosDeRutinaController({
    agregar: async (...argumentos) => { llamadas.push(argumentos); },
    modificar: async (...argumentos) => { llamadas.push(argumentos); },
    eliminar: async (...argumentos) => { llamadas.push(argumentos); },
    listar: async () => { throw new Error('SQL privado'); },
  });
  const peticion = { session: { usuarioId: 4 } }, parametros = { alumnoId: '2', planId: '3', rutinaId: '7' };
  const valido = { ejercicioId: 5, dia: 1, cantidadDeSeries: 3, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 10, descansoEnSegundos: 60, rirRecomendado: 2 };
  for (const cuerpo of [null, [], {}, { ...valido, ejercicioId: 'x' }, { ...valido, cantidadDeSeries: '3' }, { ...valido, pesoRecomendadoKg: '40' }, { ...valido, tipoDeMedicion: 4 }, { ...valido, duracionRecomendadaEnSegundos: '30' }, { ...valido, rutinaId: 9 }]) {
    assert.throws(() => crearPipe.transform(cuerpo), (error) => error.getStatus() === 400);
  }
  await controlador.agregar(parametros, crearPipe.transform({ ...valido, tipoDeMedicion: 'duracion', repeticionesRecomendadas: null, duracionRecomendadaEnSegundos: 30 }), peticion);
  const modificacion = { dia: 1, cantidadDeSeries: 4, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 8, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: null, descansoEnSegundos: 60, rirRecomendado: 2 };
  await controlador.modificar({ ...parametros, id: '8' }, modificarPipe.transform(modificacion), peticion);
  await controlador.eliminar({ ...parametros, id: '8' }, peticion);
  assert.deepEqual(llamadas[0].slice(0, 5), [4, 2, 3, 7, 5]);
  assert.deepEqual(llamadas[0][5], { dia: 1, cantidadDeSeries: 3, tipoDeMedicion: 'duracion', repeticionesRecomendadas: null, duracionRecomendadaEnSegundos: 30, pesoRecomendadoKg: null, descansoEnSegundos: 60, rirRecomendado: 2, ejercicioId: 5 });
  assert.deepEqual(llamadas[1], [4, 2, 3, 7, 8, { dia: 1, cantidadDeSeries: 4, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 8, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: null, descansoEnSegundos: 60, rirRecomendado: 2 }]);
  assert.deepEqual(llamadas[2], [4, 2, 3, 7, 8]);
  assert.throws(() => controlador.modificar({ ...parametros, id: '0' }, modificarPipe.transform(modificacion), peticion), (error) => error.getStatus() === 400);
  assert.throws(() => controlador.eliminar({ ...parametros, id: '0' }, peticion), (error) => error.getStatus() === 400);
  await assert.rejects(controlador.listar(parametros, peticion), (error) => error.getStatus() === 500 && !JSON.stringify(error.getResponse()).includes('SQL'));
});

test('HTTP y MySQL agregan ejercicios por día, validan el día contra la rutina y el alumno ve su planificación', { timeout: 40000 }, async (t) => {
  const entorno = await prepararEntorno(t);
  const [entrenador, otroEntrenador, alumno, otroAlumno] = await Promise.all(['entrenador', 'entrenador', 'alumno', 'alumno'].map((rol) => entorno.crearCuenta(rol)));
  await entorno.vinculaciones.insert([{ alumnoId: alumno.id, entrenadorId: entrenador.id }, { alumnoId: otroAlumno.id, entrenadorId: otroEntrenador.id }]);
  const ejercicio = await crearEjercicioDePrueba(entorno);
  const cookies = [];
  for (const cuenta of [entrenador, otroEntrenador, alumno, otroAlumno]) cookies.push(await entorno.iniciarSesion(cuenta));
  const [cookieEntrenador, cookieOtroEntrenador, cookieAlumno, cookieOtroAlumno] = cookies;
  const llamar = entorno.llamar;

  // Un alumno sin plan ve una planificación vacía.
  let respuesta = await llamar('mi-planificacion', 'GET', cookieAlumno);
  assert.equal(respuesta.status, 200); assert.deepEqual(await respuesta.json(), { plan: null, rutinas: [] });
  assert.equal((await llamar('mi-planificacion', 'GET', null)).status, 401);
  assert.equal((await llamar('mi-planificacion', 'GET', cookieEntrenador)).status, 403);

  const plan = await (await llamar(`alumnos/${alumno.id}/planes`, 'POST', cookieEntrenador, { nombre: 'Plan', objetivo: 'Fuerza' })).json();
  assert.equal((await llamar('mi-planificacion/dias-por-semana', 'PUT', cookieAlumno, { diasPorSemana: 3 })).status, 204);
  const rutina = await (await llamar(`alumnos/${alumno.id}/planes/${plan.id}/rutinas`, 'POST', cookieEntrenador, { nombre: 'Día 1' })).json();
  assert.equal(rutina.diasDeEntrenamiento, 3);
  const ruta = `alumnos/${alumno.id}/planes/${plan.id}/rutinas/${rutina.id}/ejercicios`;
  const entrada = { ejercicioId: ejercicio.id, dia: 1, cantidadDeSeries: 4, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 8, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: 60.5, descansoEnSegundos: 90, rirRecomendado: 2 };
  const entradaPorTiempo = { ejercicioId: ejercicio.id, dia: 2, cantidadDeSeries: 3, tipoDeMedicion: 'duracion', repeticionesRecomendadas: null, duracionRecomendadaEnSegundos: 30, pesoRecomendadoKg: null, descansoEnSegundos: 60, rirRecomendado: 3 };

  for (const metodo of ['GET', 'POST']) {
    const cuerpo = metodo === 'POST' ? entrada : undefined;
    assert.equal((await llamar(ruta, metodo, null, cuerpo)).status, 401);
    assert.equal((await llamar(ruta, metodo, cookieAlumno, cuerpo)).status, 403);
    assert.equal((await llamar(ruta, metodo, cookieOtroEntrenador, cuerpo)).status, 403);
  }
  assert.equal((await llamar(ruta, 'POST', cookieEntrenador, { ...entrada, ejercicioId: 4294967295 })).status, 404);
  assert.equal((await llamar(ruta, 'POST', cookieEntrenador, { ...entrada, cantidadDeSeries: 0 })).status, 400);
  assert.equal((await llamar(ruta, 'POST', cookieEntrenador, { ...entradaPorTiempo, pesoRecomendadoKg: 20 })).status, 400);
  assert.equal((await llamar(ruta, 'POST', cookieEntrenador, { ...entradaPorTiempo, repeticionesRecomendadas: 10 })).status, 400);
  assert.equal((await llamar(ruta, 'POST', cookieEntrenador, { ...entrada, descansoEnSegundos: undefined, rirRecomendado: undefined })).status, 400);
  // El día es obligatorio y debe existir en la rutina (1 a 3 días).
  for (const dia of [undefined, 0, 4, '1']) {
    respuesta = await llamar(ruta, 'POST', cookieEntrenador, { ...entrada, dia });
    assert.equal(respuesta.status, 400);
    assert.ok((await respuesta.json()).erroresDeCampo.dia);
  }
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieEntrenador)).json(), []);

  respuesta = await llamar(ruta, 'POST', cookieEntrenador, entrada);
  assert.equal(respuesta.status, 201);
  const agregado = await respuesta.json();
  assert.deepEqual(agregado, {
    id: agregado.id, rutinaId: rutina.id, ejercicioId: ejercicio.id, dia: 1, cantidadDeSeries: 4, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 8,
    duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: 60.5, descansoEnSegundos: 90, rirRecomendado: 2,
    ejercicio: { id: ejercicio.id, nombre: 'Sentadilla de prueba', parteDelCuerpo: 'Piernas', equipamiento: 'Barra', musculoObjetivo: 'Cuádriceps', instrucciones: 'Instrucciones de prueba.' },
  });
  respuesta = await llamar(ruta, 'POST', cookieEntrenador, entradaPorTiempo);
  assert.equal(respuesta.status, 201);
  const porTiempo = await respuesta.json();
  assert.equal(porTiempo.tipoDeMedicion, 'duracion'); assert.equal(porTiempo.repeticionesRecomendadas, null);
  assert.equal(porTiempo.duracionRecomendadaEnSegundos, 30); assert.equal(porTiempo.pesoRecomendadoKg, null); assert.equal(porTiempo.dia, 2);

  const modificacion = { dia: 3, cantidadDeSeries: 5, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 6, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: null, descansoEnSegundos: 60, rirRecomendado: 1 };
  respuesta = await llamar(`${ruta}/${agregado.id}`, 'PUT', cookieEntrenador, modificacion);
  assert.equal(respuesta.status, 200);
  const modificado = await respuesta.json();
  assert.equal(modificado.dia, 3); assert.equal(modificado.cantidadDeSeries, 5); assert.equal(modificado.repeticionesRecomendadas, 6); assert.equal(modificado.pesoRecomendadoKg, null); assert.equal(modificado.descansoEnSegundos, 60);
  assert.equal((await llamar(`${ruta}/${agregado.id}`, 'PUT', cookieOtroEntrenador, modificacion)).status, 403);
  assert.equal((await llamar(`${ruta}/99999999`, 'PUT', cookieEntrenador, modificacion)).status, 404);
  assert.equal((await llamar(`${ruta}/${porTiempo.id}`, 'PUT', cookieEntrenador, { ...modificacion, dia: 4, tipoDeMedicion: 'duracion', repeticionesRecomendadas: null })).status, 400);

  // El alumno ve su plan, sus rutinas y los ejercicios con su día y su tipo de medición, sin datos internos.
  respuesta = await llamar('mi-planificacion', 'GET', cookieAlumno);
  assert.deepEqual(await respuesta.json(), { plan: { id: plan.id, alumnoId: alumno.id, entrenadorId: entrenador.id, nombre: 'Plan', objetivo: 'Fuerza', fechaDeInicio: null, vencimiento: null, diasPorSemana: 3 }, rutinas: [{ id: rutina.id, planId: plan.id, nombre: 'Día 1', descripcion: null, diasDeEntrenamiento: 3 }] });
  respuesta = await llamar(`mi-planificacion/rutinas/${rutina.id}`, 'GET', cookieAlumno);
  const detalle = await respuesta.json();
  assert.equal(respuesta.status, 200);
  assert.deepEqual(detalle.rutina, { id: rutina.id, planId: plan.id, nombre: 'Día 1', descripcion: null, diasDeEntrenamiento: 3 });
  assert.deepEqual(detalle.ejercicios.map((elemento) => [elemento.id, elemento.ejercicio.nombre, elemento.dia, elemento.tipoDeMedicion, elemento.repeticionesRecomendadas, elemento.duracionRecomendadaEnSegundos]), [
    [agregado.id, 'Sentadilla de prueba', 3, 'repeticiones', 6, null],
    [porTiempo.id, 'Sentadilla de prueba', 2, 'duracion', null, 30],
  ]);
  assert.equal((await llamar(`mi-planificacion/rutinas/${rutina.id}`, 'GET', cookieOtroAlumno)).status, 404);
  assert.equal((await llamar('mi-planificacion/rutinas/0', 'GET', cookieAlumno)).status, 400);

  // Quitar un ejercicio de la rutina: solo el entrenador del alumno puede hacerlo.
  assert.equal((await llamar(`${ruta}/${porTiempo.id}`, 'DELETE', null)).status, 401);
  assert.equal((await llamar(`${ruta}/${porTiempo.id}`, 'DELETE', cookieAlumno)).status, 403);
  assert.equal((await llamar(`${ruta}/${porTiempo.id}`, 'DELETE', cookieOtroEntrenador)).status, 403);
  assert.equal((await llamar(`${ruta}/99999999`, 'DELETE', cookieEntrenador)).status, 404);
  assert.equal((await llamar(`${ruta}/${porTiempo.id}`, 'DELETE', cookieEntrenador)).status, 204);
  assert.equal((await llamar(`${ruta}/${porTiempo.id}`, 'DELETE', cookieEntrenador)).status, 404);
  assert.deepEqual((await (await llamar(ruta, 'GET', cookieEntrenador)).json()).map((elemento) => elemento.id), [agregado.id]);
  assert.deepEqual((await (await llamar(`mi-planificacion/rutinas/${rutina.id}`, 'GET', cookieAlumno)).json()).ejercicios.map((elemento) => elemento.id), [agregado.id]);

  // Bajar los días con un ejercicio en el día 3 queda bloqueado; al moverlo al día 1 se ajusta la rutina.
  assert.equal((await llamar('mi-planificacion/dias-por-semana', 'PUT', cookieAlumno, { diasPorSemana: 2 })).status, 204);
  respuesta = await llamar(`alumnos/${alumno.id}/planes/${plan.id}/rutinas/${rutina.id}/ajustar-dias`, 'POST', cookieEntrenador);
  assert.equal(respuesta.status, 409);
  assert.equal((await respuesta.json()).message, 'Quitá primero los ejercicios de los días que se eliminan.');
  assert.equal((await llamar(`${ruta}/${agregado.id}`, 'PUT', cookieEntrenador, { ...modificacion, dia: 1 })).status, 200);
  respuesta = await llamar(`alumnos/${alumno.id}/planes/${plan.id}/rutinas/${rutina.id}/ajustar-dias`, 'POST', cookieEntrenador);
  assert.equal(respuesta.status, 204);
  assert.equal((await (await llamar('mi-planificacion', 'GET', cookieAlumno)).json()).rutinas[0].diasDeEntrenamiento, 2);
  assert.equal((await llamar(`${ruta}`, 'POST', cookieEntrenador, { ...entrada, dia: 3 })).status, 400);

  // Eliminar la rutina quita también sus ejercicios; el plan y la planificación del alumno siguen.
  assert.equal((await llamar(`alumnos/${alumno.id}/planes/${plan.id}/rutinas/${rutina.id}`, 'DELETE', cookieEntrenador)).status, 204);
  assert.deepEqual(await (await llamar('mi-planificacion', 'GET', cookieAlumno)).json(), { plan: { id: plan.id, alumnoId: alumno.id, entrenadorId: entrenador.id, nombre: 'Plan', objetivo: 'Fuerza', fechaDeInicio: null, vencimiento: null, diasPorSemana: 2 }, rutinas: [] });
  assert.equal((await llamar(`mi-planificacion/rutinas/${rutina.id}`, 'GET', cookieAlumno)).status, 404);

  // Eliminar el plan retira la planificación del alumno.
  assert.equal((await llamar(`alumnos/${alumno.id}/planes/${plan.id}`, 'DELETE', cookieEntrenador)).status, 204);
  assert.deepEqual(await (await llamar('mi-planificacion', 'GET', cookieAlumno)).json(), { plan: null, rutinas: [] });
});
