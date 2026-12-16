const assert = require('node:assert/strict');
const { test } = require('node:test');

test('el dominio detecta lo que le falta al plan, en el orden en que conviene resolverlo', async () => {
  const { detectarDatosFaltantes } = await import('../dist/planes/dominio/datos-faltantes-del-plan.js');
  const completo = { fechaDeInicio: '2026-12-01', diasPorSemana: 3 };
  assert.deepEqual(detectarDatosFaltantes({ plan: null, planVencido: false, rutina: null }), { faltantes: ['sin_plan'], diasSinEjercicios: [] });
  assert.deepEqual(detectarDatosFaltantes({ plan: null, planVencido: true, rutina: null }), { faltantes: ['plan_vencido'], diasSinEjercicios: [] });
  assert.deepEqual(detectarDatosFaltantes({ plan: { fechaDeInicio: null, diasPorSemana: null }, planVencido: false, rutina: null }),
    { faltantes: ['sin_dias_por_semana', 'sin_fecha_de_inicio', 'sin_rutina'], diasSinEjercicios: [] });
  assert.deepEqual(detectarDatosFaltantes({ plan: completo, planVencido: false, rutina: { diasDeEntrenamiento: 3, diasConEjercicios: [1, 1, 3] } }),
    { faltantes: ['dias_sin_ejercicios'], diasSinEjercicios: [2] });
  assert.deepEqual(detectarDatosFaltantes({ plan: completo, planVencido: false, rutina: { diasDeEntrenamiento: 2, diasConEjercicios: [2, 1] } }),
    { faltantes: [], diasSinEjercicios: [] });
});

test('el caso de uso arma los avisos de cada alumno vinculado con su plan vigente y su rutina', async () => {
  const { ConsultarDatosFaltantesDeAlumnos } = await import('../dist/planes/aplicacion/consultar-datos-faltantes-de-alumnos.js');
  const planes = {
    1: [],
    2: [{ id: 20, fechaDeInicio: '2026-01-01', diasPorSemana: 3, eliminado: false }],
    3: [{ id: 30, fechaDeInicio: '2026-12-10', diasPorSemana: 2, eliminado: false }],
  };
  const consultas = [];
  const caso = new ConsultarDatosFaltantesDeAlumnos(
    { buscarAlumnosAsignados: async (entrenadorId) => { consultas.push(entrenadorId); return [1, 2, 3].map((id) => ({ id, nombre: 'A', apellido: 'B' })); } },
    { buscarPorAlumno: async (alumnoId) => planes[alumnoId] },
    { buscarPorPlan: async (planId) => (planId === 30 ? [{ id: 300, planId, nombre: 'R', descripcion: null, diasDeEntrenamiento: 2 }] : []) },
    { listar: async () => [{ dia: 1 }] },
    () => '2026-12-16',
  );
  assert.deepEqual(await caso.ejecutar(9), [
    { alumnoId: 1, faltantes: ['sin_plan'], diasSinEjercicios: [] },
    { alumnoId: 2, faltantes: ['plan_vencido'], diasSinEjercicios: [] },
    { alumnoId: 3, faltantes: ['dias_sin_ejercicios'], diasSinEjercicios: [2] },
  ]);
  assert.deepEqual(consultas, [9]);
});

test('HTTP y MySQL informan al entrenador qué le falta a cada alumno, y solo de sus alumnos', { timeout: 40000 }, async (t) => {
  const { prepararEntorno } = require('./ayuda-de-planes.cjs');
  const entorno = await prepararEntorno(t);
  const [entrenador, otroEntrenador, conPlan, sinPlan, ajeno] = await Promise.all(['entrenador', 'entrenador', 'alumno', 'alumno', 'alumno'].map((rol) => entorno.crearCuenta(rol)));
  await entorno.vinculaciones.insert([
    { alumnoId: conPlan.id, entrenadorId: entrenador.id }, { alumnoId: sinPlan.id, entrenadorId: entrenador.id }, { alumnoId: ajeno.id, entrenadorId: otroEntrenador.id },
  ]);
  const cookieEntrenador = await entorno.iniciarSesion(entrenador);
  const cookieAlumno = await entorno.iniciarSesion(conPlan);
  const llamar = entorno.llamar;

  assert.equal((await llamar('alumnos/datos-faltantes')).status, 401);
  assert.equal((await llamar('alumnos/datos-faltantes', 'GET', cookieAlumno)).status, 403);
  assert.equal((await llamar(`alumnos/${conPlan.id}/planes`, 'POST', cookieEntrenador, { nombre: 'Plan', objetivo: 'Fuerza' })).status, 201);

  const respuesta = await llamar('alumnos/datos-faltantes', 'GET', cookieEntrenador);
  assert.equal(respuesta.status, 200);
  const porAlumno = Object.fromEntries((await respuesta.json()).map((elemento) => [elemento.alumnoId, elemento]));
  assert.deepEqual(Object.keys(porAlumno).map(Number).sort(), [conPlan.id, sinPlan.id].sort());
  assert.deepEqual(porAlumno[conPlan.id].faltantes, ['sin_dias_por_semana', 'sin_fecha_de_inicio', 'sin_rutina']);
  assert.deepEqual(porAlumno[sinPlan.id].faltantes, ['sin_plan']);
});
