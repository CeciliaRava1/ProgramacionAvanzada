const assert = require('node:assert/strict');
const { test } = require('node:test');
const { prepararEntorno } = require('./ayuda-de-planes.cjs');

test('el plan normaliza nombre y objetivo, valida sus límites y nace sin fecha ni días por semana', async () => {
  const { crearPlanDeEntrenamiento, DatosDePlanInvalidosError } = await import('../dist/planes/dominio/plan-de-entrenamiento.js');
  assert.deepEqual(crearPlanDeEntrenamiento(2, 1, { nombre: ' PLAN DE FUERZA ', objetivo: ' Salud\ny bienestar ' }), {
    alumnoId: 2, entrenadorId: 1, nombre: 'PLAN DE FUERZA', objetivo: 'Salud\ny bienestar', fechaDeInicio: null, diasPorSemana: null,
  });
  for (const [nombre, objetivo, campo] of [[' ', 'Salud', 'nombre'], ['x'.repeat(201), 'Salud', 'nombre'], ['Plan', '', 'objetivo'], ['Plan', 'x'.repeat(5001), 'objetivo']]) {
    assert.throws(() => crearPlanDeEntrenamiento(1, 1, { nombre, objetivo }), (error) => error instanceof DatosDePlanInvalidosError && Boolean(error.erroresDeCampo[campo]));
  }
  assert.equal([...crearPlanDeEntrenamiento(1, 1, { nombre: '\u{10400}'.repeat(200), objetivo: 'x'.repeat(5000) }).nombre].length, 200);
});

test('la fecha de inicio es un día real de hoy en adelante y los días por semana van de 2 a 6', async () => {
  const { crearFechaDeInicio, crearDiasPorSemana, DatosDePlanInvalidosError } = await import('../dist/planes/dominio/plan-de-entrenamiento.js');
  assert.equal(crearFechaDeInicio('2026-12-16', '2026-12-16'), '2026-12-16');
  assert.equal(crearFechaDeInicio('2027-01-10', '2026-12-16'), '2027-01-10');
  for (const valor of ['2026-12-15', '2026-02-30', '16/12/2026', 20261216, null, undefined]) {
    assert.throws(() => crearFechaDeInicio(valor, '2026-12-16'), (error) => error instanceof DatosDePlanInvalidosError && error.erroresDeCampo.fechaDeInicio === 'Elegí hoy o una fecha futura.');
  }
  for (const valor of [2, 3, 4, 5, 6]) assert.equal(crearDiasPorSemana(valor), valor);
  for (const valor of [1, 7, 2.5, '3', null, undefined]) {
    assert.throws(() => crearDiasPorSemana(valor), (error) => error instanceof DatosDePlanInvalidosError && error.erroresDeCampo.diasPorSemana === 'Elegí entre 2 y 6 días por semana.');
  }
});

test('los casos de uso autorizan antes de guardar, solo bloquean con plan vigente y no devuelven planes ajenos', async () => {
  const { GestionarPlanes, AccesoAPlanDenegadoError } = await import('../dist/planes/aplicacion/gestionar-planes.js');
  const { PlanYaExisteError } = await import('../dist/planes/dominio/plan-de-entrenamiento.js');
  let vinculacion = { alumnoId: 2, entrenadorId: 1 }, planes = [], escrituras = 0;
  const repositorio = {
    buscarPorAlumno: async (id) => { assert.equal(id, 2); return planes; },
    conAlumno: async (id, accion) => {
      assert.equal(id, 2);
      return accion({
        buscarVinculacion: async () => vinculacion,
        buscarPlanes: async () => planes,
        guardar: async (entrada) => {
          escrituras++;
          const guardado = { ...entrada, id: 10 + escrituras };
          planes = [...planes, { ...guardado, eliminado: false }];
          return guardado;
        },
      });
    },
  };
  const servicio = new GestionarPlanes(repositorio, { buscarVinculacion: async (id) => { assert.equal(id, 2); return vinculacion; } });
  assert.deepEqual(await servicio.crear(1, 2, { nombre: ' Plan ', objetivo: ' Salud ' }), {
    id: 11, alumnoId: 2, entrenadorId: 1, nombre: 'Plan', objetivo: 'Salud', fechaDeInicio: null, vencimiento: null, diasPorSemana: null,
  });
  await assert.rejects(servicio.crear(1, 2, { nombre: 'Otro', objetivo: 'Otro' }), (error) => error instanceof PlanYaExisteError && error.message === 'El alumno ya tiene un plan vigente.');
  assert.equal(escrituras, 1);

  planes = [{ id: 11, alumnoId: 2, entrenadorId: 1, nombre: 'Plan', objetivo: 'Salud', fechaDeInicio: null, diasPorSemana: null, eliminado: true }];
  await servicio.crear(1, 2, { nombre: 'Renovado', objetivo: 'Salud' });
  planes = [{ id: 13, alumnoId: 2, entrenadorId: 1, nombre: 'Vencido', objetivo: 'Salud', fechaDeInicio: '2020-01-01', diasPorSemana: null, eliminado: false }];
  await servicio.crear(1, 2, { nombre: 'Nuevo', objetivo: 'Salud' });
  assert.equal(escrituras, 3);

  planes = [
    { id: 14, alumnoId: 2, entrenadorId: 1, nombre: 'Propio', objetivo: 'Salud', fechaDeInicio: null, diasPorSemana: null, eliminado: false },
    { id: 13, alumnoId: 2, entrenadorId: 9, nombre: 'Anterior', objetivo: 'Salud', fechaDeInicio: null, diasPorSemana: null, eliminado: false },
    { id: 12, alumnoId: 2, entrenadorId: 1, nombre: 'Eliminado', objetivo: 'Salud', fechaDeInicio: null, diasPorSemana: null, eliminado: true },
  ];
  assert.deepEqual((await servicio.listar(1, 2)).map((plan) => plan.id), [14]);
  for (vinculacion of [null, { alumnoId: 2, entrenadorId: 9 }]) {
    await assert.rejects(servicio.listar(1, 2), AccesoAPlanDenegadoError);
    await assert.rejects(servicio.crear(1, 2, { nombre: 'Plan', objetivo: 'Salud' }), AccesoAPlanDenegadoError);
  }
  assert.equal(escrituras, 3);
});

test('editar y eliminar comprueban el dueño del plan antes de escribir y distinguen planes no disponibles', async () => {
  const { GestionarPlanes, AccesoAPlanDenegadoError } = await import('../dist/planes/aplicacion/gestionar-planes.js');
  const { PlanNoEncontradoError, DatosDePlanInvalidosError } = await import('../dist/planes/dominio/plan-de-entrenamiento.js');
  let entrenadorId = 1, disponible = true, propietario = 1, eliminado = false;
  const llamadas = [];
  const repositorio = {
    buscarPorAlumno: async () => [{ id: 3, alumnoId: 2, entrenadorId: propietario, nombre: 'Plan', objetivo: 'Salud', fechaDeInicio: null, diasPorSemana: null, eliminado }],
    modificar: async (...argumentos) => { llamadas.push(['modificar', ...argumentos]); return disponible; },
    eliminar: async (...argumentos) => { llamadas.push(['eliminar', ...argumentos]); return disponible; },
  };
  const servicio = new GestionarPlanes(repositorio, { buscarVinculacion: async () => ({ alumnoId: 2, entrenadorId }) });
  assert.deepEqual(await servicio.modificar(1, 2, 3, { nombre: ' Plan editado ', objetivo: ' Salud ' }), {
    id: 3, alumnoId: 2, entrenadorId: 1, nombre: 'Plan editado', objetivo: 'Salud', fechaDeInicio: null, vencimiento: null, diasPorSemana: null,
  });
  await servicio.eliminar(1, 2, 3);
  assert.deepEqual(llamadas, [['modificar', 3, 2, { nombre: 'Plan editado', objetivo: 'Salud' }], ['eliminar', 3, 2]]);

  entrenadorId = 9;
  await assert.rejects(servicio.modificar(1, 2, 3, { nombre: 'Plan', objetivo: 'Salud' }), AccesoAPlanDenegadoError);
  await assert.rejects(servicio.eliminar(1, 2, 3), AccesoAPlanDenegadoError);
  entrenadorId = 1; propietario = 9;
  await assert.rejects(servicio.modificar(1, 2, 3, { nombre: 'Plan', objetivo: 'Salud' }), AccesoAPlanDenegadoError);
  await assert.rejects(servicio.eliminar(1, 2, 3), AccesoAPlanDenegadoError);
  assert.equal(llamadas.length, 2);

  propietario = 1;
  await assert.rejects(servicio.modificar(1, 2, 3, { nombre: ' ', objetivo: 'Salud' }), DatosDePlanInvalidosError);
  assert.equal(llamadas.length, 2);
  disponible = false;
  await assert.rejects(servicio.modificar(1, 2, 3, { nombre: 'Plan', objetivo: 'Salud' }), PlanNoEncontradoError);
  await assert.rejects(servicio.eliminar(1, 2, 3), PlanNoEncontradoError);
  disponible = true; eliminado = true;
  await assert.rejects(servicio.eliminar(1, 2, 3), PlanNoEncontradoError);
});

test('RN-16: un plan vencido no se edita (ni sus rutinas ni ejercicios), pero se puede consultar y eliminar', async () => {
  const { GestionarPlanes } = await import('../dist/planes/aplicacion/gestionar-planes.js');
  const { GestionarRutinas } = await import('../dist/planes/aplicacion/gestionar-rutinas.js');
  const { PlanVencidoError } = await import('../dist/planes/dominio/plan-de-entrenamiento.js');
  const llamadas = [];
  const repositorio = {
    buscarPorAlumno: async () => [{ id: 3, alumnoId: 2, entrenadorId: 1, nombre: 'Plan', objetivo: 'Salud', fechaDeInicio: '2020-01-01', diasPorSemana: 3, eliminado: false }],
    modificar: async () => { llamadas.push('modificar'); return true; },
    eliminar: async () => { llamadas.push('eliminar'); return true; },
  };
  const planes = new GestionarPlanes(repositorio, { buscarVinculacion: async () => ({ alumnoId: 2, entrenadorId: 1 }) });
  await assert.rejects(planes.modificar(1, 2, 3, { nombre: 'Plan', objetivo: 'Salud' }), PlanVencidoError);
  assert.equal((await planes.acceder(1, 2, 3)).id, 3);
  const rutinas = new GestionarRutinas({
    buscarPorPlan: async () => [], modificar: async () => { llamadas.push('rutina'); return null; }, eliminar: async () => { llamadas.push('rutina'); return true; },
  }, planes);
  assert.deepEqual(await rutinas.listar(1, 2, 3), []);
  await assert.rejects(rutinas.modificar(1, 2, 3, 5, { nombre: 'Rutina', descripcion: null }), PlanVencidoError);
  await assert.rejects(rutinas.eliminar(1, 2, 3, 5), PlanVencidoError);
  await assert.rejects(rutinas.exigirPlanEditable(1, 2, 3), PlanVencidoError);
  await planes.eliminar(1, 2, 3);
  assert.deepEqual(llamadas, ['eliminar']);
});

test('el controlador valida formato, ignora identidades externas y no expone errores internos', async () => {
  const { IdentificadorDeRutaPipe } = await import('../dist/comun/pipes/identificador-de-ruta.pipe.js');
  const { ValidarCuerpoPipe } = await import('../dist/comun/pipes/validar-cuerpo.pipe.js');
  const { validarDatosDePlan } = await import('../dist/planes/presentacion/validators/planificacion.validator.js');
  const { PlanesController } = await import('../dist/planes/presentacion/planes.controller.js');
  const { DatosDePlanInvalidosError, PlanYaExisteError, PlanNoEncontradoError } = await import('../dist/planes/dominio/plan-de-entrenamiento.js');
  const { AccesoAPlanDenegadoError } = await import('../dist/planes/aplicacion/gestionar-planes.js');
  const idPipe = new IdentificadorDeRutaPipe();
  const planPipe = new ValidarCuerpoPipe(validarDatosDePlan);
  const llamadas = [];
  const controlador = new PlanesController({
    crear: async (...argumentos) => { llamadas.push(argumentos); },
    modificar: async (...argumentos) => { llamadas.push(argumentos); },
    eliminar: async (...argumentos) => { llamadas.push(argumentos); },
    listar: async () => { throw new Error('SQL y credenciales'); },
  });
  const peticion = { session: { usuarioId: 4 }, query: { entrenadorId: 9 } };
  for (const id of ['x', '-1', '0', '1.2', '4294967296']) assert.throws(() => idPipe.transform(id), (error) => error.getStatus() === 400);
  for (const cuerpo of [null, [], {}, { nombre: 2, objetivo: 'Salud' }, { nombre: 'Plan', objetivo: null }, { nombre: 'Plan', objetivo: 'Salud', entrenadorId: 9 }]) {
    assert.throws(() => planPipe.transform(cuerpo), (error) => error.getStatus() === 400);
  }
  await controlador.crear(idPipe.transform('2'), planPipe.transform({ nombre: 'Plan', objetivo: 'Salud' }), peticion);
  await controlador.modificar(idPipe.transform('2'), idPipe.transform('3'), planPipe.transform({ nombre: 'Plan', objetivo: 'Salud' }), peticion);
  await controlador.eliminar(idPipe.transform('2'), idPipe.transform('3'), peticion);
  assert.deepEqual(llamadas, [[4, 2, { nombre: 'Plan', objetivo: 'Salud' }], [4, 2, 3, { nombre: 'Plan', objetivo: 'Salud' }], [4, 2, 3]]);
  await assert.rejects(controlador.listar(2, peticion), (error) => error.getStatus() === 500 && !JSON.stringify(error.getResponse()).includes('SQL'));
  for (const [falla, codigo] of [[new AccesoAPlanDenegadoError('Sin permiso'), 403], [new DatosDePlanInvalidosError({ nombre: 'Inválido' }), 400], [new PlanYaExisteError(), 409], [new PlanNoEncontradoError(), 404]]) {
    await assert.rejects(new PlanesController({ listar: async () => { throw falla; } }).listar(2, peticion), (error) => error.getStatus() === codigo);
  }
});

test('HTTP y MySQL crean, editan y eliminan planes, restringen el acceso y permiten renovar tras vencer o eliminar', { timeout: 40000 }, async (t) => {
  const entorno = await prepararEntorno(t);
  const { EsquemaDePlan } = await import('../dist/planes/infraestructura/repositorio-de-planes-typeorm.js');
  const planes = entorno.db.getRepository(EsquemaDePlan);
  const [entrenador, otroEntrenador, alumno, otroAlumno, administrador] = await Promise.all(['entrenador', 'entrenador', 'alumno', 'alumno', 'administrador'].map((rol) => entorno.crearCuenta(rol)));
  await entorno.vinculaciones.insert([{ alumnoId: alumno.id, entrenadorId: entrenador.id }, { alumnoId: otroAlumno.id, entrenadorId: otroEntrenador.id }]);
  const cookies = [];
  for (const cuenta of [entrenador, otroEntrenador, alumno, administrador]) cookies.push(await entorno.iniciarSesion(cuenta));
  const [cookieEntrenador, cookieOtroEntrenador, cookieAlumno, cookieAdministrador] = cookies;
  const llamar = entorno.llamar;
  const ruta = `alumnos/${alumno.id}/planes`, entrada = { nombre: ' PLAN DE FUERZA ', objetivo: ' Salud y bienestar ' };

  for (const metodo of ['GET', 'POST']) {
    const cuerpo = metodo === 'POST' ? entrada : undefined;
    assert.equal((await llamar(ruta, metodo, null, cuerpo)).status, 401);
    for (const cookie of [cookieOtroEntrenador, cookieAlumno, cookieAdministrador]) assert.equal((await llamar(ruta, metodo, cookie, cuerpo)).status, 403);
  }
  assert.equal((await llamar(ruta, 'POST', cookieEntrenador, entrada, 'http://otro.example')).status, 403);
  assert.equal((await llamar('alumnos/4294967295/planes', 'GET', cookieEntrenador)).status, 403);
  for (const cuerpo of [{ ...entrada, alumnoId: otroAlumno.id }, { ...entrada, rutinas: [] }, { ...entrada, entrenadorId: otroEntrenador.id }, { nombre: ' ', objetivo: 'Salud' }, { nombre: 'x'.repeat(201), objetivo: 'Salud' }, { nombre: 'Plan', objetivo: 'x'.repeat(5001) }]) {
    assert.equal((await llamar(ruta, 'POST', cookieEntrenador, cuerpo)).status, 400);
  }
  assert.equal(await planes.countBy({ alumnoId: alumno.id }), 0);
  let respuesta = await llamar(ruta, 'GET', cookieEntrenador);
  assert.equal(respuesta.status, 200); assert.equal(respuesta.headers.get('cache-control'), 'no-store'); assert.deepEqual(await respuesta.json(), []);
  respuesta = await llamar(ruta, 'POST', cookieEntrenador, entrada);
  assert.equal(respuesta.status, 201);
  const guardado = await respuesta.json();
  const vistaInicial = { id: guardado.id, alumnoId: alumno.id, entrenadorId: entrenador.id, nombre: 'PLAN DE FUERZA', objetivo: 'Salud y bienestar', fechaDeInicio: null, vencimiento: null, diasPorSemana: null };
  assert.deepEqual(guardado, vistaInicial);
  assert.equal((await llamar(ruta, 'POST', cookieEntrenador, { nombre: 'No reemplazar', objetivo: 'Otro objetivo' })).status, 409);

  const destino = `${ruta}/${guardado.id}`;
  for (const metodo of ['PUT', 'DELETE']) {
    const cuerpo = metodo === 'PUT' ? { nombre: 'Plan', objetivo: 'Salud' } : undefined;
    assert.equal((await llamar(destino, metodo, null, cuerpo)).status, 401);
    for (const cookie of [cookieOtroEntrenador, cookieAlumno, cookieAdministrador]) assert.equal((await llamar(destino, metodo, cookie, cuerpo)).status, 403);
    assert.equal((await llamar(`alumnos/${otroAlumno.id}/planes/${guardado.id}`, metodo, cookieOtroEntrenador, cuerpo)).status, 404);
  }
  assert.equal((await llamar(destino, 'PUT', cookieEntrenador, { nombre: ' ', objetivo: 'Salud' })).status, 400);
  assert.equal((await llamar(destino, 'PUT', cookieEntrenador, { nombre: 'Plan', objetivo: 'Salud', alumnoId: otroAlumno.id })).status, 400);
  const editado = { ...vistaInicial, nombre: 'Plan editado', objetivo: 'Objetivo editado' };
  respuesta = await llamar(destino, 'PUT', cookieEntrenador, { nombre: ' Plan editado ', objetivo: ' Objetivo editado ' });
  assert.equal(respuesta.status, 200); assert.deepEqual(await respuesta.json(), editado);
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieEntrenador)).json(), [editado]);

  assert.equal((await llamar(destino, 'DELETE', cookieEntrenador)).status, 204);
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieEntrenador)).json(), []);
  const archivado = await planes.createQueryBuilder('plan').withDeleted().addSelect('plan.fechaBaja').where('plan.id = :id', { id: guardado.id }).getOneOrFail();
  assert.equal(archivado.nombre, editado.nombre); assert.ok(archivado.fechaBaja instanceof Date);
  const reemplazos = await Promise.all([llamar(ruta, 'POST', cookieEntrenador, entrada), llamar(ruta, 'POST', cookieEntrenador, entrada)]);
  assert.deepEqual(reemplazos.map((r) => r.status).sort(), [201, 409]);
  const reemplazo = await reemplazos.find((r) => r.status === 201).json();
  assert.notEqual(reemplazo.id, guardado.id);
  assert.equal((await llamar(destino, 'PUT', cookieEntrenador, { nombre: 'No reactivar', objetivo: 'No reactivar' })).status, 404);
  assert.equal((await llamar(destino, 'DELETE', cookieEntrenador)).status, 404);
  assert.deepEqual(await (await llamar(ruta, 'GET', cookieEntrenador)).json(), [reemplazo]);

  // Un plan vencido no bloquea la renovación; el vencido queda como histórico.
  await planes.update({ id: reemplazo.id }, { fechaDeInicio: '2020-01-01' });
  respuesta = await llamar(ruta, 'POST', cookieEntrenador, { nombre: 'Renovacion', objetivo: 'Fuerza' });
  assert.equal(respuesta.status, 201);
  const renovado = await respuesta.json();
  assert.notEqual(renovado.id, reemplazo.id);
  assert.deepEqual((await (await llamar(ruta, 'GET', cookieEntrenador)).json()).map((plan) => plan.id).sort(), [reemplazo.id, renovado.id].sort());

  await entorno.vinculaciones.delete({ alumnoId: alumno.id });
  assert.equal((await llamar(ruta, 'GET', cookieEntrenador)).status, 403);
  assert.equal((await llamar(ruta, 'POST', cookieEntrenador, entrada)).status, 403);
  assert.equal(await planes.countBy({ alumnoId: alumno.id }), 2);
});
