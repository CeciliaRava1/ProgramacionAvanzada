const assert = require('node:assert/strict');
const { test } = require('node:test');

// Pruebas puras: no necesitan MySQL.

test('sumarDias cruza meses y años en ambos sentidos', async () => {
  const { sumarDias } = await import('../dist/planes/dominio/fecha-calendario.js');
  assert.equal(sumarDias('2027-02-16', -7), '2027-02-09');
  assert.equal(sumarDias('2027-03-03', -7), '2027-02-24');
  assert.equal(sumarDias('2027-01-03', -7), '2026-12-27');
  assert.equal(sumarDias('2026-12-28', 7), '2027-01-04');
});

test('la estrategia "por vencer" aplica desde 7 días antes hasta el día del vencimiento', async () => {
  const { AlertaPorVencer } = await import('../dist/alertas/dominio/alerta-por-vencer.js');
  const estrategia = new AlertaPorVencer();
  assert.equal(estrategia.tipo, 'por_vencer');
  const vencimiento = '2027-01-03';
  assert.equal(estrategia.debeGenerarse(vencimiento, '2026-12-26'), false);
  assert.equal(estrategia.debeGenerarse(vencimiento, '2026-12-27'), true);
  assert.equal(estrategia.debeGenerarse(vencimiento, '2027-01-01'), true);
  assert.equal(estrategia.debeGenerarse(vencimiento, '2027-01-03'), true);
  assert.equal(estrategia.debeGenerarse(vencimiento, '2027-01-04'), false);
});

test('la estrategia "vencido" aplica recién el día después del vencimiento', async () => {
  const { AlertaDePlanVencido } = await import('../dist/alertas/dominio/alerta-de-plan-vencido.js');
  const estrategia = new AlertaDePlanVencido();
  assert.equal(estrategia.tipo, 'vencido');
  assert.equal(estrategia.debeGenerarse('2027-01-03', '2027-01-03'), false);
  assert.equal(estrategia.debeGenerarse('2027-01-03', '2027-01-04'), true);
  assert.equal(estrategia.debeGenerarse('2027-01-03', '2028-05-01'), true);
});

test('solo cuenta el plan no eliminado más reciente de cada alumno, y si tiene fecha de inicio', async () => {
  const { elegirPlanesParaAlertas } = await import('../dist/alertas/dominio/plan-para-alertas.js');
  const planes = [
    { id: 1, alumnoId: 10, entrenadorId: 1, fechaDeInicio: '2026-10-01' },
    { id: 4, alumnoId: 10, entrenadorId: 1, fechaDeInicio: '2026-12-01' },
    { id: 2, alumnoId: 20, entrenadorId: 1, fechaDeInicio: '2026-10-01' },
    { id: 5, alumnoId: 20, entrenadorId: 1, fechaDeInicio: null },
    { id: 3, alumnoId: 30, entrenadorId: null, fechaDeInicio: '2026-10-20' },
  ];
  assert.deepEqual(elegirPlanesParaAlertas(planes).map((plan) => plan.id).sort(), [3, 4]);
  assert.deepEqual(elegirPlanesParaAlertas([]), []);
});

test('filtrar alertas visibles oculta "por vencer" cuando el mismo plan ya tiene "vencido"', async () => {
  const { filtrarAlertasVisibles } = await import('../dist/alertas/dominio/filtrar-alertas-visibles.js');
  const alertas = [{ id: 3, tipo: 'vencido', planId: 1 }, { id: 2, tipo: 'por_vencer', planId: 2 }, { id: 1, tipo: 'por_vencer', planId: 1 }];
  assert.deepEqual(filtrarAlertasVisibles(alertas).map((alerta) => alerta.id), [3, 2]);
});

/** Repositorio en memoria con la misma clave única que la tabla: (usuario, plan, tipo). */
function crearRepositorioEnMemoria(planes) {
  const guardadas = new Map();
  return {
    guardadas,
    buscarPlanesNoEliminados: async () => planes,
    registrar: async (alertas) => {
      for (const alerta of alertas) {
        const clave = `${alerta.usuarioId}-${alerta.planId}-${alerta.tipo}`;
        if (!guardadas.has(clave)) guardadas.set(clave, alerta);
      }
    },
  };
}

test('el generador crea avisos para el alumno y su entrenador vinculado, sin duplicarlos', async () => {
  const { GenerarAlertasDeVencimiento } = await import('../dist/alertas/aplicacion/generar-alertas-de-vencimiento.js');
  const { AlertaPorVencer } = await import('../dist/alertas/dominio/alerta-por-vencer.js');
  const { AlertaDePlanVencido } = await import('../dist/alertas/dominio/alerta-de-plan-vencido.js');
  // Con inicio 2026-10-23 el plan vence el 2026-12-23: el 2026-12-16 está a 7 días.
  const planes = [
    { id: 1, alumnoId: 10, entrenadorId: 100, fechaDeInicio: '2026-10-23' }, // por vencer, entrenador vinculado
    { id: 2, alumnoId: 20, entrenadorId: 100, fechaDeInicio: '2026-10-23' }, // por vencer, entrenador ya no vinculado
    { id: 3, alumnoId: 30, entrenadorId: null, fechaDeInicio: '2026-10-23' }, // por vencer, plan sin entrenador
    { id: 4, alumnoId: 40, entrenadorId: 100, fechaDeInicio: '2026-10-24' }, // vence en 8 días: sin aviso
    { id: 5, alumnoId: 50, entrenadorId: 100, fechaDeInicio: '2026-10-23' }, // renovado por el plan 6
    { id: 6, alumnoId: 50, entrenadorId: 100, fechaDeInicio: null },
    { id: 7, alumnoId: 60, entrenadorId: 100, fechaDeInicio: '2026-10-15' }, // vencido el 2026-12-15
  ];
  const vinculaciones = [
    { alumnoId: 10, entrenadorId: 100 }, { alumnoId: 20, entrenadorId: 200 }, { alumnoId: 50, entrenadorId: 100 }, { alumnoId: 60, entrenadorId: 100 },
  ];
  const repositorio = crearRepositorioEnMemoria(planes);
  let hoy = '2026-12-16';
  const generador = new GenerarAlertasDeVencimiento(repositorio, { buscarVinculacionesActivas: async () => vinculaciones },
    [new AlertaPorVencer(), new AlertaDePlanVencido()], () => hoy);

  assert.equal(await generador.ejecutar(), 6);
  const claves = () => [...repositorio.guardadas.keys()].sort();
  assert.deepEqual(claves(), ['10-1-por_vencer', '100-1-por_vencer', '100-7-vencido', '20-2-por_vencer', '30-3-por_vencer', '60-7-vencido']);
  assert.deepEqual(repositorio.guardadas.get('100-1-por_vencer'), { usuarioId: 100, planId: 1, alumnoId: 10, tipo: 'por_vencer' });

  // Correr otra vez el mismo día no duplica.
  await generador.ejecutar();
  assert.equal(repositorio.guardadas.size, 6);

  // Al vencer se suma el aviso de vencido; el de "por vencer" sigue guardado.
  hoy = '2026-12-24';
  await generador.ejecutar();
  assert.ok(repositorio.guardadas.has('10-1-vencido') && repositorio.guardadas.has('100-1-vencido') && repositorio.guardadas.has('10-1-por_vencer'));
  assert.ok(repositorio.guardadas.has('40-4-por_vencer'));
  assert.ok(!claves().some((clave) => clave.includes('-5-') || clave.includes('-6-')));
});

test('el generador usa solo las estrategias que recibe (abierto/cerrado)', async () => {
  const { GenerarAlertasDeVencimiento } = await import('../dist/alertas/aplicacion/generar-alertas-de-vencimiento.js');
  const repositorio = crearRepositorioEnMemoria([{ id: 1, alumnoId: 10, entrenadorId: null, fechaDeInicio: '2026-10-23' }]);
  const siempre = { tipo: 'otro', debeGenerarse: () => true };
  const nunca = { tipo: 'vencido', debeGenerarse: () => false };
  const generador = new GenerarAlertasDeVencimiento(repositorio, { buscarVinculacionesActivas: async () => [] }, [siempre, nunca], () => '2026-12-16');
  assert.equal(await generador.ejecutar(), 1);
  assert.deepEqual([...repositorio.guardadas.keys()], ['10-1-otro']);
  assert.equal(await new GenerarAlertasDeVencimiento(repositorio, { buscarVinculacionesActivas: async () => [] }, [], () => '2026-12-16').ejecutar(), 0);
});

test('consultar alertas calcula el vencimiento y arma la respuesta', async () => {
  const { ConsultarAlertas } = await import('../dist/alertas/aplicacion/consultar-alertas.js');
  const fila = { planId: 1, planNombre: 'Plan', fechaDeInicio: '2026-10-23', alumnoId: 10, alumnoNombre: 'Ana', alumnoApellido: 'Paz' };
  const consulta = new ConsultarAlertas({
    buscarVigentesDelUsuario: async (usuarioId) => {
      assert.equal(usuarioId, 10);
      return [
        { ...fila, id: 2, tipo: 'vencido', creadaEn: new Date('2026-12-24T03:05:00.000Z') },
        { ...fila, id: 1, tipo: 'por_vencer', creadaEn: new Date('2026-12-16T03:05:00.000Z') },
      ];
    },
  });
  assert.deepEqual(await consulta.delUsuario(10), {
    alertas: [{ id: 2, tipo: 'vencido', planId: 1, planNombre: 'Plan', vencimiento: '2026-12-23', alumno: { id: 10, nombre: 'Ana', apellido: 'Paz' }, creadaEn: '2026-12-24T03:05:00.000Z' }],
  });
});

test('el programador registra el error y no detiene la aplicación', async () => {
  const { ProgramadorDeAlertas } = await import('../dist/alertas/infraestructura/programador-de-alertas.js');
  let llamadas = 0;
  const programador = new ProgramadorDeAlertas({ ejecutar: async () => { llamadas += 1; throw new Error('sin base'); } });
  programador.registro.error = () => {};
  await programador.onApplicationBootstrap();
  await programador.generarCadaDia();
  assert.equal(llamadas, 2);
});

// ---------------------------------------------------------------------------------------------
// Integración HTTP + MySQL: REQUIERE MySQL con las migraciones aplicadas (npm run bd:migrar).
// ---------------------------------------------------------------------------------------------

test('HTTP y MySQL [requiere MySQL]: generan, muestran y ocultan los avisos de vencimiento', { timeout: 60000 }, async (t) => {
  const { prepararEntorno } = require('./ayuda-de-planes.cjs');
  const { hoyDelServidor, sumarDias, sumarMeses } = await import('../dist/planes/dominio/fecha-calendario.js');
  const { GenerarAlertasDeVencimiento } = await import('../dist/alertas/aplicacion/generar-alertas-de-vencimiento.js');
  const { calcularVencimiento } = await import('../dist/planes/dominio/vigencia-del-plan.js');
  const entorno = await prepararEntorno(t);
  const [entrenador, otroEntrenador, alumno, lejano] = await Promise.all(['entrenador', 'entrenador', 'alumno', 'alumno'].map((rol) => entorno.crearCuenta(rol)));
  await entorno.vinculaciones.insert([{ alumnoId: alumno.id, entrenadorId: entrenador.id }, { alumnoId: lejano.id, entrenadorId: entrenador.id }]);
  const cookies = [];
  for (const cuenta of [entrenador, otroEntrenador, alumno, lejano]) cookies.push(await entorno.iniciarSesion(cuenta));
  const [cookieEntrenador, cookieOtroEntrenador, cookieAlumno, cookieLejano] = cookies;
  const llamar = entorno.llamar;
  const alertasDe = async (cookie) => (await (await llamar('alertas', 'GET', cookie)).json()).alertas;
  const generar = () => entorno.app.get(GenerarAlertasDeVencimiento).ejecutar();
  const hoy = hoyDelServidor();
  // Fecha de inicio para que el plan venza en esa cantidad de días (o hasta 3 antes, si el mes es más corto);
  // se escribe directo porque la API exige hoy o una fecha futura.
  const inicioQueVenceEn = (dias) => sumarMeses(sumarDias(hoy, dias), -2);

  // Acceso por sesión y rol.
  assert.equal((await llamar('alertas', 'GET', null)).status, 401);

  const plan = await (await llamar(`alumnos/${alumno.id}/planes`, 'POST', cookieEntrenador, { nombre: 'Plan por vencer', objetivo: 'Fuerza' })).json();
  const planLejano = await (await llamar(`alumnos/${lejano.id}/planes`, 'POST', cookieEntrenador, { nombre: 'Plan lejano', objetivo: 'Fuerza' })).json();
  await entorno.db.query('UPDATE planes_de_entrenamiento SET fecha_de_inicio = ? WHERE id = ?', [inicioQueVenceEn(7), plan.id]);
  await entorno.db.query('UPDATE planes_de_entrenamiento SET fecha_de_inicio = ? WHERE id = ?', [inicioQueVenceEn(20), planLejano.id]);
  await generar();
  await generar();

  // US-43 y US-44: aviso para el alumno y para el entrenador, con el nombre del alumno.
  const [delAlumno] = await alertasDe(cookieAlumno);
  assert.equal((await alertasDe(cookieAlumno)).length, 1);
  assert.deepEqual({ ...delAlumno, id: 0, creadaEn: '' }, {
    id: 0, tipo: 'por_vencer', planId: plan.id, planNombre: 'Plan por vencer', vencimiento: calcularVencimiento(inicioQueVenceEn(7)),
    alumno: { id: alumno.id, nombre: alumno.nombre, apellido: alumno.apellido }, creadaEn: '',
  });
  assert.ok(!Number.isNaN(Date.parse(delAlumno.creadaEn)));
  const delEntrenador = await alertasDe(cookieEntrenador);
  assert.deepEqual(delEntrenador.map((alerta) => [alerta.tipo, alerta.planId, alerta.alumno.id]), [['por_vencer', plan.id, alumno.id]]);
  // "Sin aviso": plan que vence en más de 7 días y entrenador sin planes por vencer.
  assert.deepEqual(await alertasDe(cookieLejano), []);
  assert.deepEqual(await alertasDe(cookieOtroEntrenador), []);

  // "Nuevo aviso al vencer": el de vencido reemplaza al de por vencer.
  await entorno.db.query('UPDATE planes_de_entrenamiento SET fecha_de_inicio = ? WHERE id = ?', [inicioQueVenceEn(-1), plan.id]);
  await generar();
  assert.deepEqual((await alertasDe(cookieAlumno)).map((alerta) => alerta.tipo), ['vencido']);
  assert.deepEqual((await alertasDe(cookieEntrenador)).map((alerta) => alerta.tipo), ['vencido']);

  // Si se termina la vinculación, el entrenador deja de ver el aviso; el alumno lo conserva.
  await entorno.vinculaciones.delete({ alumnoId: alumno.id });
  assert.deepEqual(await alertasDe(cookieEntrenador), []);
  assert.equal((await alertasDe(cookieAlumno)).length, 1);
  await entorno.vinculaciones.insert({ alumnoId: alumno.id, entrenadorId: entrenador.id });

  // "Renovación del plan": con un plan nuevo los avisos dejan de mostrarse.
  assert.equal((await llamar(`alumnos/${alumno.id}/planes`, 'POST', cookieEntrenador, { nombre: 'Plan renovado', objetivo: 'Fuerza' })).status, 201);
  await generar();
  assert.deepEqual(await alertasDe(cookieAlumno), []);
  assert.deepEqual(await alertasDe(cookieEntrenador), []);
});
