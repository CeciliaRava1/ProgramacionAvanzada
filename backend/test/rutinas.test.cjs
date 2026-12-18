const assert = require('node:assert/strict');
const { test } = require('node:test');
const { prepararEntorno } = require('./ayuda-de-planes.cjs');

test('la rutina tiene nombre libre obligatorio, descripción opcional con límites Unicode y los días del plan', async () => {
  const { crearRutina, DatosDeRutinaInvalidosError } = await import('../dist/planes/dominio/rutina.js');
  for (const descripcion of [undefined, null, '', '  \n ']) assert.deepEqual(crearRutina(2, { nombre: ' Empuje / libre ', descripcion }, 3), { planId: 2, nombre: 'Empuje / libre', descripcion: null, diasDeEntrenamiento: 3 });
  assert.equal(crearRutina(2, { nombre: 'Rutina', descripcion: ' Texto\nlibre ' }, 4).descripcion, 'Texto\nlibre');
  assert.equal([...crearRutina(2, { nombre: '\u{10400}'.repeat(200), descripcion: '\u{10400}'.repeat(5000) }, 2).descripcion].length, 5000);
  for (const [nombre, descripcion, campo] of [[' ', null, 'nombre'], ['x'.repeat(201), null, 'nombre'], ['Rutina', 'x'.repeat(5001), 'descripcion']]) {
    assert.throws(() => crearRutina(2, { nombre, descripcion }, 2), (error) => error instanceof DatosDeRutinaInvalidosError && Boolean(error.erroresDeCampo[campo]));
  }
});

test('las reglas de la rutina exigen días elegidos, una sola rutina por plan y ajuste sin ejercicios fuera de los días', async () => {
  const { exigirDiasDelPlan, exigirPlanSinRutina, comprobarAjusteDeDias, PlanSinDiasElegidosError, PlanConRutinaError, EjerciciosFueraDeDiasError } = await import('../dist/planes/dominio/rutina.js');
  assert.equal(exigirDiasDelPlan(4), 4);
  assert.throws(() => exigirDiasDelPlan(null), (error) => error instanceof PlanSinDiasElegidosError && error.message === 'El alumno todavía no eligió sus días.');
  assert.doesNotThrow(() => exigirPlanSinRutina([]));
  assert.throws(() => exigirPlanSinRutina([{ id: 1 }]), (error) => error instanceof PlanConRutinaError && error.message === 'El plan ya tiene una rutina.');
  assert.doesNotThrow(() => comprobarAjusteDeDias(3, null));
  assert.doesNotThrow(() => comprobarAjusteDeDias(3, 3));
  assert.throws(() => comprobarAjusteDeDias(2, 3), (error) => error instanceof EjerciciosFueraDeDiasError && error.message === 'Quitá primero los ejercicios de los días que se eliminan.');
});

test('los casos de uso comprueban el plan autorizado antes de consultar o guardar y proyectan solo datos públicos', async () => {
  const { GestionarRutinas } = await import('../dist/planes/aplicacion/gestionar-rutinas.js');
  const { AccesoAPlanDenegadoError } = await import('../dist/planes/aplicacion/gestionar-planes.js');
  const { PlanNoEncontradoError } = await import('../dist/planes/dominio/plan-de-entrenamiento.js');
  const { RutinaNoEncontradaError, DatosDeRutinaInvalidosError, PlanSinDiasElegidosError, PlanConRutinaError, EjerciciosFueraDeDiasError } = await import('../dist/planes/dominio/rutina.js');
  let permitido = true, existe = true, eliminable = true, dias = 3, maximo = null, rutinasDelPlan = [], accesos = 0, escrituras = 0;
  const guardada = { id: 5, planId: 4, nombre: 'Empuje', descripcion: null, diasDeEntrenamiento: 3 };
  const transaccion = {
    buscarDiasDelPlan: async () => dias,
    buscarRutinas: async () => rutinasDelPlan,
    guardar: async (rutina) => { escrituras++; assert.deepEqual(rutina, { planId: 4, nombre: 'Empuje', descripcion: null, diasDeEntrenamiento: 3 }); return { ...guardada, interno: true }; },
    diaMaximoDeEjercicios: async (id) => { assert.equal(id, 5); return maximo; },
    modificarDias: async (id, nuevos) => { escrituras++; return { ...guardada, id, diasDeEntrenamiento: nuevos, interno: true }; },
  };
  async function acceder(entrenadorId, alumnoId, planId) {
    assert.deepEqual([entrenadorId, alumnoId], [1, 2]);
    if (!permitido) throw new AccesoAPlanDenegadoError('Sin permiso');
    if (planId !== 4) throw new PlanNoEncontradoError();
    return { id: 4 };
  }
  const servicio = new GestionarRutinas({
    buscarPorPlan: async (id) => { assert.equal(id, 4); accesos++; return [{ ...guardada, interno: true }]; },
    modificar: async (id, planId, datos) => { escrituras++; assert.deepEqual([id, planId], [5, 4]); return existe ? { id, planId, ...datos, diasDeEntrenamiento: 3, interno: true } : null; },
    eliminar: async (id, planId) => { escrituras++; assert.deepEqual([id, planId], [5, 4]); return eliminable; },
    conPlan: async (planId, accion) => { assert.equal(planId, 4); accesos++; return accion(transaccion); },
  }, {
    acceder,
    accederParaEditar: acceder,
  });
  assert.deepEqual(await servicio.listar(1, 2, 4), [guardada]);
  assert.deepEqual(await servicio.crear(1, 2, 4, { nombre: ' Empuje ' }), guardada);
  assert.deepEqual(await servicio.modificar(1, 2, 4, 5, { nombre: ' Tirón ', descripcion: ' Espalda ' }), { id: 5, planId: 4, nombre: 'Tirón', descripcion: 'Espalda', diasDeEntrenamiento: 3 });
  await assert.rejects(servicio.listar(1, 2, 9), PlanNoEncontradoError);
  await assert.rejects(servicio.crear(1, 2, 4, { nombre: ' ' }), DatosDeRutinaInvalidosError);
  dias = null;
  await assert.rejects(servicio.crear(1, 2, 4, { nombre: 'Empuje' }), PlanSinDiasElegidosError);
  dias = 3;
  rutinasDelPlan = [guardada];
  await assert.rejects(servicio.crear(1, 2, 4, { nombre: 'Otra' }), PlanConRutinaError);
  assert.deepEqual(await servicio.ajustarDias(1, 2, 4, 5), { ...guardada, diasDeEntrenamiento: 3 });
  dias = 2; maximo = 3;
  await assert.rejects(servicio.ajustarDias(1, 2, 4, 5), EjerciciosFueraDeDiasError);
  maximo = 2;
  assert.deepEqual(await servicio.ajustarDias(1, 2, 4, 5), { ...guardada, diasDeEntrenamiento: 2 });
  await assert.rejects(servicio.ajustarDias(1, 2, 4, 9), RutinaNoEncontradaError);
  assert.equal(await servicio.eliminar(1, 2, 4, 5), undefined);
  eliminable = false;
  await assert.rejects(servicio.eliminar(1, 2, 4, 5), RutinaNoEncontradaError);
  existe = false;
  await assert.rejects(servicio.modificar(1, 2, 4, 5, { nombre: 'Tirón' }), RutinaNoEncontradaError);
  permitido = false;
  const accesosPrevios = accesos, escriturasPrevias = escrituras;
  await assert.rejects(servicio.listar(1, 2, 4), AccesoAPlanDenegadoError);
  await assert.rejects(servicio.crear(1, 2, 4, { nombre: 'Empuje' }), AccesoAPlanDenegadoError);
  await assert.rejects(servicio.ajustarDias(1, 2, 4, 5), AccesoAPlanDenegadoError);
  await assert.rejects(servicio.eliminar(1, 2, 4, 5), AccesoAPlanDenegadoError);
  assert.equal(accesos, accesosPrevios); assert.equal(escrituras, escriturasPrevias);
});

test('el controlador valida formato, expone los conflictos como 409 y no expone errores internos', async () => {
  const { IdentificadorDeRutaPipe } = await import('../dist/comun/pipes/identificador-de-ruta.pipe.js');
  const { ValidarCuerpoPipe } = await import('../dist/comun/pipes/validar-cuerpo.pipe.js');
  const { validarDatosDeRutina } = await import('../dist/planes/presentacion/validators/planificacion.validator.js');
  const { RutinasController } = await import('../dist/planes/presentacion/rutinas.controller.js');
  const { RutinaNoEncontradaError, PlanSinDiasElegidosError, PlanConRutinaError, EjerciciosFueraDeDiasError } = await import('../dist/planes/dominio/rutina.js');
  const idPipe = new IdentificadorDeRutaPipe();
  const rutinaPipe = new ValidarCuerpoPipe(validarDatosDeRutina);
  const llamadas = [];
  const controlador = new RutinasController({
    crear: async (...argumentos) => { llamadas.push(argumentos); },
    modificar: async (...argumentos) => { llamadas.push(argumentos); },
    ajustarDias: async (...argumentos) => { llamadas.push(argumentos); },
    eliminar: async (...argumentos) => { llamadas.push(argumentos); },
    listar: async () => { throw new Error('SQL privado'); },
  });
  const peticion = { session: { usuarioId: 4 } };
  for (const cuerpo of [null, [], {}, { nombre: 3 }, { nombre: 'Rutina', descripcion: 3 }, { nombre: 'Rutina', planId: 9 }]) {
    assert.throws(() => rutinaPipe.transform(cuerpo), (error) => error.getStatus() === 400);
  }
  await controlador.crear(idPipe.transform('2'), idPipe.transform('3'), rutinaPipe.transform({ nombre: 'Rutina' }), peticion);
  await controlador.modificar(idPipe.transform('2'), idPipe.transform('3'), idPipe.transform('5'), rutinaPipe.transform({ nombre: 'Rutina', descripcion: null }), peticion);
  await controlador.ajustarDias(idPipe.transform('2'), idPipe.transform('3'), idPipe.transform('5'), peticion);
  await controlador.eliminar(idPipe.transform('2'), idPipe.transform('3'), idPipe.transform('5'), peticion);
  assert.deepEqual(llamadas, [
    [4, 2, 3, { nombre: 'Rutina', descripcion: undefined }],
    [4, 2, 3, 5, { nombre: 'Rutina', descripcion: null }],
    [4, 2, 3, 5],
    [4, 2, 3, 5],
  ]);
  assert.throws(() => idPipe.transform('x'), (error) => error.getStatus() === 400);
  await assert.rejects(controlador.listar(2, 3, peticion), (error) => error.getStatus() === 500 && !JSON.stringify(error.getResponse()).includes('SQL'));
  await assert.rejects(new RutinasController({ listar: async () => { throw new RutinaNoEncontradaError(); } }).listar(2, 3, peticion), (error) => error.getStatus() === 404);
  for (const error of [new PlanSinDiasElegidosError(), new PlanConRutinaError(), new EjerciciosFueraDeDiasError()]) {
    await assert.rejects(new RutinasController({ ajustarDias: async () => { throw error; }, crear: async () => { throw error; } }).ajustarDias(2, 3, 5, peticion), (e) => e.getStatus() === 409 && e.message === error.message);
  }
  await assert.rejects(new RutinasController({ eliminar: async () => { throw new RutinaNoEncontradaError(); } }).eliminar(2, 3, 5, peticion), (error) => error.getStatus() === 404);
});

test('HTTP y MySQL crean, ajustan y eliminan la rutina dentro del plan del alumno', { timeout: 40000 }, async (t) => {
  const entorno = await prepararEntorno(t);
  const [entrenador, otroEntrenador, alumno, otroAlumno] = await Promise.all(['entrenador', 'entrenador', 'alumno', 'alumno'].map((rol) => entorno.crearCuenta(rol)));
  await entorno.vinculaciones.insert([{ alumnoId: alumno.id, entrenadorId: entrenador.id }, { alumnoId: otroAlumno.id, entrenadorId: otroEntrenador.id }]);
  const cookies = [];
  for (const cuenta of [entrenador, otroEntrenador, alumno]) cookies.push(await entorno.iniciarSesion(cuenta));
  const [cookieDelEntrenador, cookieDelOtro, cookieDelAlumno] = cookies;
  const llamar = entorno.llamar;
  const plan = await (await llamar(`alumnos/${alumno.id}/planes`, 'POST', cookieDelEntrenador, { nombre: 'Plan', objetivo: 'Fuerza' })).json();
  const otroPlan = await (await llamar(`alumnos/${otroAlumno.id}/planes`, 'POST', cookieDelOtro, { nombre: 'Otro plan', objetivo: 'Fuerza' })).json();
  const ruta = `alumnos/${alumno.id}/planes/${plan.id}/rutinas`;

  for (const metodo of ['GET', 'POST']) {
    const cuerpo = metodo === 'POST' ? { nombre: 'Día 1' } : undefined;
    assert.equal((await llamar(ruta, metodo, null, cuerpo)).status, 401);
    assert.equal((await llamar(ruta, metodo, cookieDelAlumno, cuerpo)).status, 403);
    assert.equal((await llamar(ruta, metodo, cookieDelOtro, cuerpo)).status, 403);
  }
  assert.equal((await llamar(ruta, 'POST', cookieDelEntrenador, { nombre: 'Día 1' }, 'http://otro.example')).status, 403);
  assert.equal((await llamar(`alumnos/${alumno.id}/planes/${otroPlan.id}/rutinas`, 'GET', cookieDelEntrenador)).status, 404);
  for (const cuerpo of [{ nombre: ' ' }, { nombre: 'Día 1', planId: otroPlan.id }, { nombre: 'x'.repeat(201) }, { nombre: 'Día 1', descripcion: 'x'.repeat(5001) }]) {
    assert.equal((await llamar(ruta, 'POST', cookieDelEntrenador, cuerpo)).status, 400);
  }
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieDelEntrenador)).json(), []);

  // Sin días elegidos por el alumno no se crea la rutina.
  let respuesta = await llamar(ruta, 'POST', cookieDelEntrenador, { nombre: 'Día 1' });
  assert.equal(respuesta.status, 409);
  assert.equal((await respuesta.json()).message, 'El alumno todavía no eligió sus días.');
  assert.equal((await llamar(`${ruta}/1/ajustar-dias`, 'POST', cookieDelEntrenador)).status, 404);
  assert.equal((await llamar('mi-planificacion/dias-por-semana', 'PUT', cookieDelAlumno, { diasPorSemana: 3 })).status, 204);

  respuesta = await llamar(ruta, 'POST', cookieDelEntrenador, { nombre: ' Día 1 ', descripcion: '  ' });
  assert.equal(respuesta.status, 201);
  const rutina = await respuesta.json();
  assert.deepEqual(rutina, { id: rutina.id, planId: plan.id, nombre: 'Día 1', descripcion: null, diasDeEntrenamiento: 3 });
  respuesta = await llamar(ruta, 'POST', cookieDelEntrenador, { nombre: 'Día 2' });
  assert.equal(respuesta.status, 409);
  assert.equal((await respuesta.json()).message, 'El plan ya tiene una rutina.');

  respuesta = await llamar(`${ruta}/${rutina.id}`, 'PUT', cookieDelEntrenador, { nombre: 'Día 1 editado', descripcion: 'Pecho y hombros' });
  assert.equal(respuesta.status, 200);
  const editada = { ...rutina, nombre: 'Día 1 editado', descripcion: 'Pecho y hombros' };
  assert.deepEqual(await respuesta.json(), editada);
  assert.equal((await llamar(`${ruta}/${rutina.id}`, 'PUT', cookieDelOtro, { nombre: 'x' })).status, 403);
  assert.equal((await llamar(`${ruta}/99999999`, 'PUT', cookieDelEntrenador, { nombre: 'x' })).status, 404);
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieDelEntrenador)).json(), [editada]);

  // El alumno cambia sus días: solo el entrenador del plan ajusta la rutina, y los entrenamientos no se tocan.
  assert.equal((await llamar('mi-planificacion/dias-por-semana', 'PUT', cookieDelAlumno, { diasPorSemana: 5 })).status, 204);
  assert.equal((await llamar(`${ruta}/${rutina.id}/ajustar-dias`, 'POST', cookieDelAlumno)).status, 403);
  assert.equal((await llamar(`${ruta}/${rutina.id}/ajustar-dias`, 'POST', cookieDelOtro)).status, 403);
  assert.equal((await llamar(`${ruta}/${rutina.id}/ajustar-dias`, 'POST', null)).status, 401);
  respuesta = await llamar(`${ruta}/${rutina.id}/ajustar-dias`, 'POST', cookieDelEntrenador);
  assert.equal(respuesta.status, 204);
  assert.equal((await llamar(`${ruta}/99999999/ajustar-dias`, 'POST', cookieDelEntrenador)).status, 404);
  respuesta = await llamar('mi-planificacion', 'GET', cookieDelAlumno);
  assert.equal((await respuesta.json()).rutinas[0].diasDeEntrenamiento, 5);

  // Eliminar la rutina deja el plan sin rutina; el alumno puede crear otra.
  assert.equal((await llamar(`${ruta}/${rutina.id}`, 'DELETE', cookieDelAlumno)).status, 403);
  assert.equal((await llamar(`${ruta}/${rutina.id}`, 'DELETE', cookieDelOtro)).status, 403);
  assert.equal((await llamar(`${ruta}/${rutina.id}`, 'DELETE', null)).status, 401);
  assert.equal((await llamar(`${ruta}/99999999`, 'DELETE', cookieDelEntrenador)).status, 404);
  assert.equal((await llamar(`${ruta}/${rutina.id}`, 'DELETE', cookieDelEntrenador)).status, 204);
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieDelEntrenador)).json(), []);
  respuesta = await llamar(ruta, 'POST', cookieDelEntrenador, { nombre: 'Día nuevo' });
  assert.equal(respuesta.status, 201);
  assert.equal((await respuesta.json()).diasDeEntrenamiento, 5);

  assert.equal((await llamar(`alumnos/${alumno.id}/planes/${plan.id}`, 'DELETE', cookieDelEntrenador)).status, 204);
  assert.equal((await llamar(ruta, 'GET', cookieDelEntrenador)).status, 404);
  assert.equal((await llamar(ruta, 'POST', cookieDelEntrenador, { nombre: 'Día 2' })).status, 404);
});
