const assert = require('node:assert/strict');
const { test } = require('node:test');
const { prepararEntorno, crearEjercicioDePrueba } = require('./ayuda-de-planes.cjs');

const HOY = '2026-12-16';
const ejercicioDeRutina = { id: 10, rutinaId: 5, ejercicioId: 100, dia: 1, cantidadDeSeries: 3, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 8, duracionRecomendadaEnSegundos: null, pesoRecomendadoKg: 60, descansoEnSegundos: 90, rirRecomendado: 2 };
const guardado = {
  id: 7, alumnoId: 2, planId: 4, planNombre: 'Plan', entrenadorDelPlanId: 1, planDiasPorSemana: 3, dia: 1, fecha: HOY,
  ejercicios: [{ id: 20, ejercicioId: 100, nombre: 'Sentadilla', tipoDeMedicion: 'repeticiones', prescripcion: { series: 3, repeticiones: 8, duracionEnSegundos: null, pesoKg: 60, rir: 2 }, series: [{ numero: 1, repeticiones: 8, duracionEnSegundos: null, pesoKg: 60, rir: 2 }] }],
};
const vista = (entrenamiento) => { const { alumnoId, entrenadorDelPlanId, planDiasPorSemana, ...resto } = entrenamiento; return resto; };

test('registrar revisa vinculación, plan, día y ejercicios bajo el bloqueo del alumno y guarda la prescripción copiada', async () => {
  const { RegistrarEntrenamiento } = await import('../dist/entrenamientos/aplicacion/registrar-entrenamiento.js');
  const { RegistroNoDisponibleError, DatosDeEntrenamientoInvalidosError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  let vinculacion = { alumnoId: 2, entrenadorId: 1 }, planes = [{ id: 4, fechaDeInicio: HOY, eliminado: false }], rutina = { id: 5, planId: 4, diasDeEntrenamiento: 3 };
  const registrados = [];
  const servicio = new RegistrarEntrenamiento({
    conAlumno: async (alumnoId, accion) => {
      assert.equal(alumnoId, 2);
      return accion({
        buscarVinculacion: async () => vinculacion,
        buscarPlanes: async () => planes,
        buscarRutina: async (planId) => { assert.equal(planId, 4); return rutina; },
        buscarEjerciciosDeRutina: async (rutinaId) => { assert.equal(rutinaId, 5); return [ejercicioDeRutina]; },
        registrar: async (entrenamiento) => { registrados.push(entrenamiento); return 7; },
      });
    },
    buscarPorId: async (id) => { assert.equal(id, 7); return guardado; },
  }, () => HOY);
  const datos = { dia: 1, ejercicios: [{ ejercicioDeRutinaId: 10, series: [{ repeticiones: 8, duracionEnSegundos: null, pesoKg: 60, rir: 2 }] }] };

  assert.deepEqual(await servicio.ejecutar(2, datos), vista(guardado));
  assert.deepEqual(registrados, [{
    alumnoId: 2, planId: 4, dia: 1, fecha: HOY,
    ejercicios: [{ ejercicioId: 100, orden: 1, tipoDeMedicion: 'repeticiones', prescripcion: { series: 3, repeticiones: 8, duracionEnSegundos: null, pesoKg: 60, rir: 2 }, series: [{ numero: 1, repeticiones: 8, duracionEnSegundos: null, pesoKg: 60, rir: 2 }] }],
  }]);

  await assert.rejects(servicio.ejecutar(2, { ...datos, dia: 4 }), (error) => error instanceof DatosDeEntrenamientoInvalidosError && Boolean(error.erroresDeCampo.dia));
  await assert.rejects(servicio.ejecutar(2, { dia: 1, ejercicios: [{ ejercicioDeRutinaId: 10, series: [{ repeticiones: 21, duracionEnSegundos: null, pesoKg: 60, rir: 2 }] }] }),
    (error) => error instanceof DatosDeEntrenamientoInvalidosError && Boolean(error.erroresDeCampo['ejercicios.0.series.0.repeticiones']));
  rutina = null;
  await assert.rejects(servicio.ejecutar(2, datos), (error) => error instanceof DatosDeEntrenamientoInvalidosError && error.erroresDeCampo.dia === 'Tu plan todavía no tiene una rutina.');
  planes = [{ id: 4, fechaDeInicio: '2026-12-17', eliminado: false }];
  await assert.rejects(servicio.ejecutar(2, datos), (error) => error instanceof RegistroNoDisponibleError && error.message === 'El plan todavía no empezó.');
  vinculacion = null;
  await assert.rejects(servicio.ejecutar(2, datos), (error) => error instanceof RegistroNoDisponibleError && error.message === 'Necesitás un entrenador para registrar entrenamientos.');
  assert.equal(registrados.length, 1);
});

test('modificar exige un entrenamiento propio, los mismos ejercicios y valores válidos', async () => {
  const { ModificarEntrenamiento } = await import('../dist/entrenamientos/aplicacion/modificar-entrenamiento.js');
  const { AccesoAEntrenamientoDenegadoError, EntrenamientoNoEncontradoError, DatosDeEntrenamientoInvalidosError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  const reemplazos = [];
  const servicio = new ModificarEntrenamiento({
    buscarPorId: async (id) => (id === 7 ? guardado : null),
    reemplazarSeries: async (id, series) => { reemplazos.push([id, [...series]]); },
  });
  const series = [{ repeticiones: 10, duracionEnSegundos: null, pesoKg: 62.5, rir: 1 }];
  assert.deepEqual(await servicio.ejecutar(2, 7, { ejercicios: [{ ejercicioDeEntrenamientoId: 20, series }] }), vista(guardado));
  assert.deepEqual(reemplazos, [[7, [[20, [{ numero: 1, repeticiones: 10, duracionEnSegundos: null, pesoKg: 62.5, rir: 1 }]]]]]);
  await assert.rejects(servicio.ejecutar(2, 8, { ejercicios: [] }), EntrenamientoNoEncontradoError);
  await assert.rejects(servicio.ejecutar(3, 7, { ejercicios: [{ ejercicioDeEntrenamientoId: 20, series }] }), AccesoAEntrenamientoDenegadoError);
  await assert.rejects(servicio.ejecutar(2, 7, { ejercicios: [{ ejercicioDeEntrenamientoId: 21, series }] }), DatosDeEntrenamientoInvalidosError);
  await assert.rejects(servicio.ejecutar(2, 7, { ejercicios: [{ ejercicioDeEntrenamientoId: 20, series: [{ ...series[0], rir: 9 }] }] }), DatosDeEntrenamientoInvalidosError);
  assert.equal(reemplazos.length, 1);
});

test('el entrenador vinculado ve solo los entrenamientos de los planes que creó; el alumno ve todos', async () => {
  const { ConsultarEntrenamientos } = await import('../dist/entrenamientos/aplicacion/consultar-entrenamientos.js');
  const { AccesoAEntrenamientoDenegadoError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  const anterior = { ...guardado, id: 6, planId: 3, entrenadorDelPlanId: 9 };
  let vinculacion = { alumnoId: 2, entrenadorId: 1 };
  const servicio = new ConsultarEntrenamientos({ buscarPorAlumno: async (alumnoId) => { assert.equal(alumnoId, 2); return [guardado, anterior]; } }, { buscarVinculacion: async () => vinculacion });
  assert.deepEqual(await servicio.delAlumno(2), { entrenamientos: [vista(guardado), vista(anterior)] });
  assert.deepEqual(await servicio.paraEntrenador(1, 2), { entrenamientos: [vista(guardado)] });
  await assert.rejects(servicio.paraEntrenador(9, 2), AccesoAEntrenamientoDenegadoError);
  vinculacion = null;
  await assert.rejects(servicio.paraEntrenador(1, 2), AccesoAEntrenamientoDenegadoError);
});

test('el controlador valida la forma del cuerpo y traduce los errores sin exponer detalles internos', async () => {
  const { MisEntrenamientosController } = await import('../dist/entrenamientos/presentacion/mis-entrenamientos.controller.js');
  const { RegistroNoDisponibleError, EntrenamientoNoEncontradoError, AccesoAEntrenamientoDenegadoError, DatosDeEntrenamientoInvalidosError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  const llamadas = [];
  const crear = (falla) => new MisEntrenamientosController(
    { ejecutar: async (...argumentos) => { if (falla) throw falla; llamadas.push(argumentos); } },
    { ejecutar: async (...argumentos) => { if (falla) throw falla; llamadas.push(argumentos); } },
    { delAlumno: async () => { if (falla) throw falla; return { entrenamientos: [] }; } },
  );
  const controlador = crear();
  const peticion = { session: { usuarioId: 2 } };
  const serie = { repeticiones: 8, pesoKg: 60, rir: 2 };
  for (const cuerpo of [null, [], { dia: 1 }, { dia: 1, ejercicios: {} }, { dia: 1, ejercicios: [], otro: 1 }, { dia: 1, ejercicios: [{ ejercicioDeRutinaId: 'x', series: [] }] },
    { dia: 1, ejercicios: [{ ejercicioDeRutinaId: 1, series: {} }] }, { dia: 1, ejercicios: [{ ejercicioDeRutinaId: 1, series: [{ ...serie, rir: '2' }] }] },
    { dia: 1, ejercicios: [{ ejercicioDeRutinaId: 1, series: [{ ...serie, extra: 1 }] }] }]) {
    assert.throws(() => controlador.registrar(cuerpo, peticion), (error) => error.getStatus() === 400, JSON.stringify(cuerpo));
  }
  await controlador.registrar({ dia: 2, ejercicios: [{ ejercicioDeRutinaId: 10, series: [serie] }] }, peticion);
  await controlador.modificar('7', { ejercicios: [{ ejercicioDeEntrenamientoId: 20, series: [{ duracionEnSegundos: 30, rir: 1 }] }] }, peticion);
  assert.deepEqual(llamadas, [
    [2, { dia: 2, ejercicios: [{ ejercicioDeRutinaId: 10, series: [{ repeticiones: 8, duracionEnSegundos: null, pesoKg: 60, rir: 2 }] }] }],
    [2, 7, { ejercicios: [{ ejercicioDeEntrenamientoId: 20, series: [{ repeticiones: null, duracionEnSegundos: 30, pesoKg: null, rir: 1 }] }] }],
  ]);
  assert.throws(() => controlador.modificar('x', { ejercicios: [] }, peticion), (error) => error.getStatus() === 400);
  assert.throws(() => controlador.modificar('7', { dia: 1, ejercicios: [] }, peticion), (error) => error.getStatus() === 400);
  const casos = [
    [new RegistroNoDisponibleError('No tenés un plan vigente.'), 409],
    [new EntrenamientoNoEncontradoError(), 404],
    [new AccesoAEntrenamientoDenegadoError('Sin permiso'), 403],
    [new DatosDeEntrenamientoInvalidosError({ dia: 'Elegí un día entre 1 y 3.' }), 400],
    [new Error('SQL privado'), 500],
  ];
  for (const [falla, codigo] of casos) {
    await assert.rejects(crear(falla).listar(peticion), (error) => error.getStatus() === codigo && !JSON.stringify(error.getResponse()).includes('SQL'));
  }
  await assert.rejects(crear(new DatosDeEntrenamientoInvalidosError({ dia: 'Elegí un día entre 1 y 3.' })).registrar({ dia: 9, ejercicios: [] }, peticion),
    (error) => error.getStatus() === 400 && error.getResponse().erroresDeCampo.dia === 'Elegí un día entre 1 y 3.');
});

test('HTTP y MySQL registran, modifican y consultan entrenamientos con las reglas del plan', { timeout: 60000 }, async (t) => {
  const { hoyDelServidor } = await import('../dist/planes/dominio/fecha-calendario.js');
  const entorno = await prepararEntorno(t);
  const [entrenador, otroEntrenador, alumno, otroAlumno, sinEntrenador] = await Promise.all(['entrenador', 'entrenador', 'alumno', 'alumno', 'alumno'].map((rol) => entorno.crearCuenta(rol)));
  await entorno.vinculaciones.insert([{ alumnoId: alumno.id, entrenadorId: entrenador.id }, { alumnoId: otroAlumno.id, entrenadorId: otroEntrenador.id }]);
  const ejercicio = await crearEjercicioDePrueba(entorno, { nombre: 'Sentadilla de entrenamiento' });
  const plancha = await crearEjercicioDePrueba(entorno, { nombre: 'Plancha de entrenamiento' });
  const cookies = [];
  for (const cuenta of [entrenador, otroEntrenador, alumno, otroAlumno, sinEntrenador]) cookies.push(await entorno.iniciarSesion(cuenta));
  const [cookieEntrenador, cookieOtroEntrenador, cookieAlumno, cookieOtroAlumno, cookieSinEntrenador] = cookies;
  const llamar = entorno.llamar;
  const ruta = 'mi-planificacion/entrenamientos';
  const hoy = hoyDelServidor();
  const fechaDeManana = hoyDelServidor(new Date(Date.now() + 86_400_000));
  const registrarCon = async (cookie, cuerpo) => { const respuesta = await llamar(ruta, 'POST', cookie, cuerpo); return { status: respuesta.status, cuerpo: await respuesta.json() }; };
  const esperarConflicto = async (cookie, mensaje) => {
    const { status, cuerpo } = await registrarCon(cookie, { dia: 1, ejercicios: [{ ejercicioDeRutinaId: 1, series: [{ repeticiones: 8, pesoKg: 60, rir: 2 }] }] });
    assert.equal(status, 409); assert.equal(cuerpo.message, mensaje);
  };

  // Acceso por rol y sesión.
  assert.equal((await llamar(ruta, 'GET', null)).status, 401);
  assert.equal((await llamar(ruta, 'GET', cookieEntrenador)).status, 403);
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieAlumno)).json(), { entrenamientos: [] });

  // RN-01 y RN-08, en orden.
  await esperarConflicto(cookieSinEntrenador, 'Necesitás un entrenador para registrar entrenamientos.');
  await esperarConflicto(cookieAlumno, 'No tenés un plan vigente.');
  const plan = await (await llamar(`alumnos/${alumno.id}/planes`, 'POST', cookieEntrenador, { nombre: 'Plan de fuerza', objetivo: 'Fuerza' })).json();
  await esperarConflicto(cookieAlumno, 'Definí la fecha de inicio de tu plan.');
  assert.equal((await llamar('mi-planificacion/fecha-de-inicio', 'PUT', cookieAlumno, { fechaDeInicio: fechaDeManana })).status, 204);
  await esperarConflicto(cookieAlumno, 'El plan todavía no empezó.');
  assert.equal((await llamar('mi-planificacion/fecha-de-inicio', 'PUT', cookieAlumno, { fechaDeInicio: hoy })).status, 204);

  // Sin rutina, el día no existe.
  assert.equal((await llamar('mi-planificacion/dias-por-semana', 'PUT', cookieAlumno, { diasPorSemana: 3 })).status, 204);
  let resultado = await registrarCon(cookieAlumno, { dia: 1, ejercicios: [{ ejercicioDeRutinaId: 1, series: [{ repeticiones: 8, pesoKg: 60, rir: 2 }] }] });
  assert.equal(resultado.status, 400); assert.equal(resultado.cuerpo.erroresDeCampo.dia, 'Tu plan todavía no tiene una rutina.');

  const rutina = await (await llamar(`alumnos/${alumno.id}/planes/${plan.id}/rutinas`, 'POST', cookieEntrenador, { nombre: 'Rutina' })).json();
  const rutaDeEjercicios = `alumnos/${alumno.id}/planes/${plan.id}/rutinas/${rutina.id}/ejercicios`;
  const agregar = async (datos) => (await llamar(rutaDeEjercicios, 'POST', cookieEntrenador, datos)).json();
  const porRepeticiones = await agregar({ ejercicioId: ejercicio.id, dia: 1, cantidadDeSeries: 2, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 8, pesoRecomendadoKg: 60, descansoEnSegundos: 90, rirRecomendado: 2 });
  const porTiempo = await agregar({ ejercicioId: plancha.id, dia: 1, cantidadDeSeries: 1, tipoDeMedicion: 'duracion', duracionRecomendadaEnSegundos: 30, descansoEnSegundos: 60, rirRecomendado: 3 });
  const deOtroDia = await agregar({ ejercicioId: ejercicio.id, dia: 2, cantidadDeSeries: 3, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 10, pesoRecomendadoKg: null, descansoEnSegundos: 90, rirRecomendado: 1 });

  // Validaciones del día, de los ejercicios y de los valores.
  const valida = { repeticiones: 8, pesoKg: 60, rir: 2 };
  for (const [cuerpo, campo] of [
    [{ dia: 4, ejercicios: [{ ejercicioDeRutinaId: porRepeticiones.id, series: [valida] }] }, 'dia'],
    [{ dia: '1', ejercicios: [{ ejercicioDeRutinaId: porRepeticiones.id, series: [valida] }] }, 'dia'],
    [{ dia: 1, ejercicios: [] }, 'ejercicios'],
    [{ dia: 1, ejercicios: [{ ejercicioDeRutinaId: deOtroDia.id, series: [valida] }] }, 'ejercicios.0.ejercicioDeRutinaId'],
    [{ dia: 1, ejercicios: [{ ejercicioDeRutinaId: porRepeticiones.id, series: [valida] }, { ejercicioDeRutinaId: porRepeticiones.id, series: [valida] }] }, 'ejercicios.1.ejercicioDeRutinaId'],
    [{ dia: 1, ejercicios: [{ ejercicioDeRutinaId: porRepeticiones.id, series: [{ ...valida, repeticiones: 21 }] }] }, 'ejercicios.0.series.0.repeticiones'],
    [{ dia: 1, ejercicios: [{ ejercicioDeRutinaId: porRepeticiones.id, series: [{ ...valida, pesoKg: 301 }] }] }, 'ejercicios.0.series.0.pesoKg'],
    [{ dia: 1, ejercicios: [{ ejercicioDeRutinaId: porRepeticiones.id, series: Array(6).fill(valida) }] }, 'ejercicios.0.series'],
    [{ dia: 1, ejercicios: [{ ejercicioDeRutinaId: porTiempo.id, series: [{ duracionEnSegundos: 61, rir: 2 }] }] }, 'ejercicios.0.series.0.duracionEnSegundos'],
    [{ dia: 1, ejercicios: [{ ejercicioDeRutinaId: porTiempo.id, series: [{ duracionEnSegundos: 30, pesoKg: 5, rir: 2 }] }] }, 'ejercicios.0.series.0.pesoKg'],
  ]) {
    resultado = await registrarCon(cookieAlumno, cuerpo);
    assert.equal(resultado.status, 400, JSON.stringify(cuerpo));
    assert.ok(resultado.cuerpo.erroresDeCampo[campo], `${campo}: ${JSON.stringify(resultado.cuerpo)}`);
  }
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieAlumno)).json(), { entrenamientos: [] });

  // Registro correcto, con la prescripción copiada de la rutina.
  resultado = await registrarCon(cookieAlumno, { dia: 1, ejercicios: [
    { ejercicioDeRutinaId: porTiempo.id, series: [{ duracionEnSegundos: 5, rir: 0 }] },
    { ejercicioDeRutinaId: porRepeticiones.id, series: [{ repeticiones: 4, pesoKg: 0, rir: 0 }, { repeticiones: 20, pesoKg: 300, rir: 8 }] },
  ] });
  assert.equal(resultado.status, 201);
  const primero = resultado.cuerpo;
  assert.deepEqual(primero, {
    id: primero.id, planId: plan.id, planNombre: 'Plan de fuerza', dia: 1, fecha: hoy,
    ejercicios: [
      { id: primero.ejercicios[0].id, ejercicioId: plancha.id, nombre: 'Plancha de entrenamiento', tipoDeMedicion: 'duracion', prescripcion: { series: 1, repeticiones: null, duracionEnSegundos: 30, pesoKg: null, rir: 3 }, series: [{ numero: 1, repeticiones: null, duracionEnSegundos: 5, pesoKg: null, rir: 0 }] },
      { id: primero.ejercicios[1].id, ejercicioId: ejercicio.id, nombre: 'Sentadilla de entrenamiento', tipoDeMedicion: 'repeticiones', prescripcion: { series: 2, repeticiones: 8, duracionEnSegundos: null, pesoKg: 60, rir: 2 }, series: [
        { numero: 1, repeticiones: 4, duracionEnSegundos: null, pesoKg: 0, rir: 0 }, { numero: 2, repeticiones: 20, duracionEnSegundos: null, pesoKg: 300, rir: 8 },
      ] },
    ],
  });
  // RN-12: otro entrenamiento del mismo día también se guarda.
  resultado = await registrarCon(cookieAlumno, { dia: 1, ejercicios: [{ ejercicioDeRutinaId: porRepeticiones.id, series: [{ repeticiones: 10, pesoKg: 62.5, rir: 2 }] }] });
  assert.equal(resultado.status, 201);
  const segundo = resultado.cuerpo;

  // US-45: con entrenamientos registrados la fecha de inicio ya no cambia.
  let respuesta = await llamar('mi-planificacion/fecha-de-inicio', 'PUT', cookieAlumno, { fechaDeInicio: fechaDeManana });
  assert.equal(respuesta.status, 409);
  assert.equal((await respuesta.json()).message, 'Ya registraste entrenamientos: la fecha de inicio no se puede cambiar.');

  // El historial muestra del más reciente al más antiguo.
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieAlumno)).json(), { entrenamientos: [segundo, primero] });

  // Modificación: propia, con los mismos ejercicios y valores válidos.
  const rutaDelSegundo = `${ruta}/${segundo.id}`;
  const cambio = { ejercicios: [{ ejercicioDeEntrenamientoId: segundo.ejercicios[0].id, series: [{ repeticiones: 12, pesoKg: 65, rir: 1 }, { repeticiones: 10, pesoKg: 65, rir: 0 }] }] };
  assert.equal((await llamar(rutaDelSegundo, 'PUT', null, cambio)).status, 401);
  assert.equal((await llamar(rutaDelSegundo, 'PUT', cookieEntrenador, cambio)).status, 403);
  assert.equal((await llamar(rutaDelSegundo, 'PUT', cookieOtroAlumno, cambio)).status, 403);
  assert.equal((await llamar(`${ruta}/4294967295`, 'PUT', cookieAlumno, cambio)).status, 404);
  assert.equal((await llamar(rutaDelSegundo, 'PUT', cookieAlumno, { ejercicios: [{ ejercicioDeEntrenamientoId: primero.ejercicios[0].id, series: [{ duracionEnSegundos: 30, rir: 1 }] }] })).status, 400);
  assert.equal((await llamar(rutaDelSegundo, 'PUT', cookieAlumno, { ejercicios: [{ ...cambio.ejercicios[0], series: [{ repeticiones: 12, pesoKg: 65, rir: 9 }] }] })).status, 400);
  respuesta = await llamar(rutaDelSegundo, 'PUT', cookieAlumno, cambio);
  assert.equal(respuesta.status, 200);
  const modificado = { ...segundo, ejercicios: [{ ...segundo.ejercicios[0], series: [{ numero: 1, repeticiones: 12, duracionEnSegundos: null, pesoKg: 65, rir: 1 }, { numero: 2, repeticiones: 10, duracionEnSegundos: null, pesoKg: 65, rir: 0 }] }] };
  assert.deepEqual(await respuesta.json(), modificado);
  const [{ modificado_en: modificadoEn }] = await entorno.db.query('SELECT modificado_en FROM entrenamientos WHERE id = ?', [segundo.id]);
  assert.ok(modificadoEn);
  // RN-12: no existe una ruta para eliminar.
  assert.equal((await llamar(rutaDelSegundo, 'DELETE', cookieAlumno)).status, 404);

  // US-41: solo el entrenador vinculado consulta, y ve los entrenamientos de sus planes.
  const rutaDelEntrenador = `alumnos/${alumno.id}/entrenamientos`;
  assert.equal((await llamar(rutaDelEntrenador, 'GET', null)).status, 401);
  assert.equal((await llamar(rutaDelEntrenador, 'GET', cookieAlumno)).status, 403);
  assert.equal((await llamar(rutaDelEntrenador, 'GET', cookieOtroEntrenador)).status, 403);
  assert.equal((await llamar('alumnos/x/entrenamientos', 'GET', cookieEntrenador)).status, 400);
  assert.deepEqual(await (await llamar(rutaDelEntrenador, 'GET', cookieEntrenador)).json(), { entrenamientos: [modificado, primero] });

  // Con el plan eliminado, el historial y la modificación siguen disponibles, pero no se registran nuevos.
  assert.equal((await llamar(`alumnos/${alumno.id}/planes/${plan.id}`, 'DELETE', cookieEntrenador)).status, 204);
  await esperarConflicto(cookieAlumno, 'No tenés un plan vigente.');
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieAlumno)).json(), { entrenamientos: [modificado, primero] });
  assert.equal((await llamar(rutaDelSegundo, 'PUT', cookieAlumno, cambio)).status, 200);

  // Un entrenador nuevo no hereda el historial de planes que no creó; el alumno conserva todo (RN-18).
  await entorno.vinculaciones.delete({ alumnoId: alumno.id });
  assert.equal((await llamar(rutaDelEntrenador, 'GET', cookieEntrenador)).status, 403);
  await entorno.vinculaciones.insert({ alumnoId: alumno.id, entrenadorId: otroEntrenador.id });
  assert.deepEqual(await (await llamar(rutaDelEntrenador, 'GET', cookieOtroEntrenador)).json(), { entrenamientos: [] });
  assert.equal((await llamar(ruta, 'GET', cookieAlumno)).status, 200);
  assert.equal((await (await llamar(ruta, 'GET', cookieAlumno)).json()).entrenamientos.length, 2);
});

test('las métricas del alumno usan todos sus entrenamientos; las del entrenador vinculado, solo los de sus planes', async () => {
  const { ConsultarMetricas } = await import('../dist/entrenamientos/aplicacion/consultar-metricas.js');
  const { AccesoAEntrenamientoDenegadoError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  const anterior = { ...guardado, id: 6, planId: 3, entrenadorDelPlanId: 9, fecha: '2026-12-01', ejercicios: [{ ...guardado.ejercicios[0], series: [{ numero: 1, repeticiones: 10, duracionEnSegundos: null, pesoKg: 80, rir: 0 }] }] };
  let vinculacion = { alumnoId: 2, entrenadorId: 1 };
  const servicio = new ConsultarMetricas({ buscarPorAlumno: async (alumnoId) => { assert.equal(alumnoId, 2); return [guardado, anterior]; } }, { buscarVinculacion: async () => vinculacion });
  const delAlumno = await servicio.delAlumno(2);
  assert.equal(delAlumno.hayDatos, true);
  assert.equal(delAlumno.seriesTotales, 2);
  assert.equal(delAlumno.porEjercicio[0].pesoMaximoKg, 80);
  const delEntrenador = await servicio.paraEntrenador(1, 2);
  assert.equal(delEntrenador.seriesTotales, 1);
  assert.equal(delEntrenador.porEjercicio[0].pesoMaximoKg, 60);
  assert.deepEqual(delEntrenador.asistenciaSemanal, [{ semana: '2026-12-14', diasConEntrenamiento: 1, diasDeRutina: 3 }]);
  await assert.rejects(servicio.paraEntrenador(9, 2), (error) => error instanceof AccesoAEntrenamientoDenegadoError && error.message === 'No tenés permiso para ver las métricas de este alumno.');
  vinculacion = null;
  await assert.rejects(servicio.paraEntrenador(1, 2), AccesoAEntrenamientoDenegadoError);
});

test('los controladores de métricas validan el identificador y traducen los errores', async () => {
  const { MisMetricasController } = await import('../dist/entrenamientos/presentacion/mis-metricas.controller.js');
  const { MetricasDeAlumnoController } = await import('../dist/entrenamientos/presentacion/metricas-de-alumno.controller.js');
  const { AccesoAEntrenamientoDenegadoError } = await import('../dist/entrenamientos/dominio/entrenamiento.js');
  const vacias = { hayDatos: false };
  const llamadas = [];
  const consulta = (falla) => ({
    delAlumno: async (...argumentos) => { if (falla) throw falla; llamadas.push(['alumno', ...argumentos]); return vacias; },
    paraEntrenador: async (...argumentos) => { if (falla) throw falla; llamadas.push(['entrenador', ...argumentos]); return vacias; },
  });
  const peticion = { session: { usuarioId: 1 } };
  assert.equal(await new MisMetricasController(consulta()).consultar(peticion), vacias);
  assert.equal(await new MetricasDeAlumnoController(consulta()).consultar('2', peticion), vacias);
  assert.deepEqual(llamadas, [['alumno', 1], ['entrenador', 1, 2]]);
  await assert.rejects(new MetricasDeAlumnoController(consulta()).consultar('x', peticion), (error) => error.getStatus() === 400);
  await assert.rejects(new MetricasDeAlumnoController(consulta(new AccesoAEntrenamientoDenegadoError('Sin permiso'))).consultar('2', peticion), (error) => error.getStatus() === 403);
  await assert.rejects(new MisMetricasController(consulta(new Error('SQL privado'))).consultar(peticion),
    (error) => error.getStatus() === 500 && !JSON.stringify(error.getResponse()).includes('SQL'));
});

test('HTTP y MySQL calculan las métricas del alumno y del entrenador vinculado', { timeout: 60000 }, async (t) => {
  const { hoyDelServidor } = await import('../dist/planes/dominio/fecha-calendario.js');
  const { lunesDeLaSemana } = await import('../dist/entrenamientos/dominio/asistencia-semanal.js');
  const entorno = await prepararEntorno(t);
  const [entrenador, otroEntrenador, alumno] = await Promise.all(['entrenador', 'entrenador', 'alumno'].map((rol) => entorno.crearCuenta(rol)));
  await entorno.vinculaciones.insert({ alumnoId: alumno.id, entrenadorId: entrenador.id });
  const ejercicio = await crearEjercicioDePrueba(entorno, { nombre: 'Sentadilla de métricas' });
  const plancha = await crearEjercicioDePrueba(entorno, { nombre: 'Plancha de métricas' });
  const [cookieEntrenador, cookieOtroEntrenador, cookieAlumno] = [await entorno.iniciarSesion(entrenador), await entorno.iniciarSesion(otroEntrenador), await entorno.iniciarSesion(alumno)];
  const llamar = entorno.llamar;
  const hoy = hoyDelServidor();
  const rutaDelAlumno = 'mi-planificacion/metricas';
  const rutaDelEntrenador = `alumnos/${alumno.id}/metricas`;
  const sinDatos = { hayDatos: false, seriesTotales: 0, repeticionesTotales: 0, rirPromedio: null, cumplimientoPorcentaje: null, porEjercicio: [], porEntrenamiento: [], asistenciaSemanal: [] };

  // Acceso por rol, sesión y vinculación.
  assert.equal((await llamar(rutaDelAlumno, 'GET', null)).status, 401);
  assert.equal((await llamar(rutaDelAlumno, 'GET', cookieEntrenador)).status, 403);
  assert.equal((await llamar(rutaDelEntrenador, 'GET', null)).status, 401);
  assert.equal((await llamar(rutaDelEntrenador, 'GET', cookieAlumno)).status, 403);
  assert.equal((await llamar(rutaDelEntrenador, 'GET', cookieOtroEntrenador)).status, 403);
  assert.equal((await llamar('alumnos/x/metricas', 'GET', cookieEntrenador)).status, 400);

  // US-40: sin entrenamientos no hay métricas.
  assert.deepEqual(await (await llamar(rutaDelAlumno, 'GET', cookieAlumno)).json(), sinDatos);
  assert.deepEqual(await (await llamar(rutaDelEntrenador, 'GET', cookieEntrenador)).json(), sinDatos);

  const plan = await (await llamar(`alumnos/${alumno.id}/planes`, 'POST', cookieEntrenador, { nombre: 'Plan de métricas', objetivo: 'Fuerza' })).json();
  assert.equal((await llamar('mi-planificacion/fecha-de-inicio', 'PUT', cookieAlumno, { fechaDeInicio: hoy })).status, 204);
  assert.equal((await llamar('mi-planificacion/dias-por-semana', 'PUT', cookieAlumno, { diasPorSemana: 3 })).status, 204);
  const rutina = await (await llamar(`alumnos/${alumno.id}/planes/${plan.id}/rutinas`, 'POST', cookieEntrenador, { nombre: 'Rutina' })).json();
  const rutaDeEjercicios = `alumnos/${alumno.id}/planes/${plan.id}/rutinas/${rutina.id}/ejercicios`;
  const agregar = async (datos) => (await llamar(rutaDeEjercicios, 'POST', cookieEntrenador, datos)).json();
  const porRepeticiones = await agregar({ ejercicioId: ejercicio.id, dia: 1, cantidadDeSeries: 2, tipoDeMedicion: 'repeticiones', repeticionesRecomendadas: 8, pesoRecomendadoKg: 60, descansoEnSegundos: 90, rirRecomendado: 2 });
  const porTiempo = await agregar({ ejercicioId: plancha.id, dia: 1, cantidadDeSeries: 1, tipoDeMedicion: 'duracion', duracionRecomendadaEnSegundos: 30, descansoEnSegundos: 60, rirRecomendado: 3 });
  const registrar = async (ejercicios) => {
    const respuesta = await llamar('mi-planificacion/entrenamientos', 'POST', cookieAlumno, { dia: 1, ejercicios });
    assert.equal(respuesta.status, 201);
    return respuesta.json();
  };
  const primero = await registrar([
    { ejercicioDeRutinaId: porRepeticiones.id, series: [{ repeticiones: 8, pesoKg: 60, rir: 2 }, { repeticiones: 6, pesoKg: 60, rir: 1 }] },
    { ejercicioDeRutinaId: porTiempo.id, series: [{ duracionEnSegundos: 45, rir: 3 }] },
  ]);
  const segundo = await registrar([{ ejercicioDeRutinaId: porRepeticiones.id, series: [{ repeticiones: 10, pesoKg: 62.5, rir: 0 }] }]);

  const esperadas = {
    hayDatos: true, seriesTotales: 4, repeticionesTotales: 24, rirPromedio: 1.5,
    // (mín(14, 16) + mín(45 s, 30 s) + mín(10, 16)) / (16 + 30 s + 16) = 54 / 62 = 87,10 %: lo hecho de más no compensa.
    cumplimientoPorcentaje: 87.1,
    porEjercicio: [
      { ejercicioId: plancha.id, nombre: 'Plancha de métricas', tipoDeMedicion: 'duracion', seriesTotales: 1, repeticionesTotales: null, rirPromedio: 3, pesoMaximoKg: null, unaRmEstimadaKg: null, evolucionDelPeso: [], records: [] },
      {
        ejercicioId: ejercicio.id, nombre: 'Sentadilla de métricas', tipoDeMedicion: 'repeticiones', seriesTotales: 3, repeticionesTotales: 24, rirPromedio: 1,
        pesoMaximoKg: 62.5, unaRmEstimadaKg: 83.33, evolucionDelPeso: [{ fecha: hoy, pesoMaximoKg: 62.5 }],
        records: [{ fecha: hoy, tipo: 'peso', valor: 60 }, { fecha: hoy, tipo: 'unaRm', valor: 76 }, { fecha: hoy, tipo: 'peso', valor: 62.5 }, { fecha: hoy, tipo: 'unaRm', valor: 83.33 }],
      },
    ],
    porEntrenamiento: [{ entrenamientoId: primero.id, fecha: hoy, rirPromedio: 2 }, { entrenamientoId: segundo.id, fecha: hoy, rirPromedio: 0 }],
    // RN-13: dos entrenamientos el mismo día cuentan como un día de asistencia.
    asistenciaSemanal: [{ semana: lunesDeLaSemana(hoy), diasConEntrenamiento: 1, diasDeRutina: 3 }],
  };
  assert.deepEqual(await (await llamar(rutaDelAlumno, 'GET', cookieAlumno)).json(), esperadas);
  // US-42: el entrenador vinculado ve las mismas métricas.
  assert.deepEqual(await (await llamar(rutaDelEntrenador, 'GET', cookieEntrenador)).json(), esperadas);

  // US-38: las métricas reflejan la modificación.
  assert.equal((await llamar(`mi-planificacion/entrenamientos/${segundo.id}`, 'PUT', cookieAlumno, { ejercicios: [{ ejercicioDeEntrenamientoId: segundo.ejercicios[0].id, series: [{ repeticiones: 10, pesoKg: 70, rir: 0 }] }] })).status, 200);
  const modificadas = await (await llamar(rutaDelAlumno, 'GET', cookieAlumno)).json();
  assert.equal(modificadas.porEjercicio[1].pesoMaximoKg, 70);
  assert.equal(modificadas.porEjercicio[1].unaRmEstimadaKg, 93.33);

  // Un entrenador nuevo no ve métricas de planes que no creó; el alumno las conserva (RN-18).
  await entorno.vinculaciones.delete({ alumnoId: alumno.id });
  assert.equal((await llamar(rutaDelEntrenador, 'GET', cookieEntrenador)).status, 403);
  await entorno.vinculaciones.insert({ alumnoId: alumno.id, entrenadorId: otroEntrenador.id });
  assert.deepEqual(await (await llamar(rutaDelEntrenador, 'GET', cookieOtroEntrenador)).json(), sinDatos);
  assert.equal((await (await llamar(rutaDelAlumno, 'GET', cookieAlumno)).json()).hayDatos, true);
});
