const { test } = require('node:test');
const assert = require('node:assert/strict');

test('IdentificadorDeRutaPipe acepta enteros positivos y rechaza entradas inválidas', async () => {
  const { IdentificadorDeRutaPipe } = await import('../dist/comun/pipes/identificador-de-ruta.pipe.js');
  const pipe = new IdentificadorDeRutaPipe();

  assert.equal(pipe.transform('1'), 1);
  assert.equal(pipe.transform('4294967295'), 4294967295);
  assert.equal(pipe.transform(15), 15);

  for (const invalido of ['0', '-1', 'abc', '1.5', '4294967296', '', null, undefined]) {
    assert.throws(() => pipe.transform(invalido), (error) => error.getStatus() === 400);
  }
});

test('ValidarCuerpoPipe ejecuta el validador de usuarios y rechaza campos extra', async () => {
  const { ValidarCuerpoPipe } = await import('../dist/comun/pipes/validar-cuerpo.pipe.js');
  const {
    validarInicioDeSesion,
    validarRegistroDeUsuario,
    validarEnviarSolicitudDeEntrenador,
    validarSolicitarRecuperacion,
    validarRestablecerContrasena,
    validarCambioDeContrasena,
  } = await import('../dist/usuarios/presentacion/validators/usuario.validator.js');

  const loginPipe = new ValidarCuerpoPipe(validarInicioDeSesion);
  assert.deepEqual(loginPipe.transform({ correo: 'a@b.test', contrasena: 'secret' }), {
    correo: 'a@b.test',
    contrasena: 'secret',
  });
  assert.throws(() => loginPipe.transform({ correo: 'a@b.test', contrasena: 'secret', extra: true }), (e) => e.getStatus() === 400);

  const registroValido = {
    nombre: 'Ana',
    apellido: 'Perez',
    correo: 'ana@test.com',
    dni: '12345678',
    fechaDeNacimiento: '2000-01-01',
  };
  assert.deepEqual(validarRegistroDeUsuario(registroValido, 'alumno'), registroValido);
  assert.throws(() => validarRegistroDeUsuario({ ...registroValido, rol: 'administrador' }, 'alumno'), (e) => e.getStatus() === 400);
  assert.deepEqual(validarEnviarSolicitudDeEntrenador({ entrenadorId: 7 }), { entrenadorId: 7 });
  assert.throws(() => validarEnviarSolicitudDeEntrenador({ entrenadorId: '7' }), (e) => e.getStatus() === 400);
  assert.deepEqual(validarSolicitarRecuperacion({ correo: 'ana@test.com' }), { correo: 'ana@test.com' });
  assert.deepEqual(validarRestablecerContrasena({ token: 'abc', contrasena: 'NuevaPassword1' }), { token: 'abc', contrasena: 'NuevaPassword1' });
  assert.deepEqual(validarCambioDeContrasena({ contrasenaActual: '123', contrasenaNueva: '456' }), { contrasenaActual: '123', contrasenaNueva: '456' });
});

test('Validadores de planificación y entrenamientos devuelven DTOs tipados y rechazan entradas inválidas', async () => {
  const {
    validarDatosDePlan,
    validarDatosDeRutina,
    validarFechaDeInicioDto,
    validarDiasPorSemanaDto,
  } = await import('../dist/planes/presentacion/validators/planificacion.validator.js');
  const {
    validarGuardarEjercicioDto,
    validarDatosDeModificacion,
  } = await import('../dist/entrenamientos/presentacion/validators/entrenamiento.validator.js');

  assert.deepEqual(validarDatosDePlan({ nombre: 'Hipertrofia', objetivo: 'Ganar fuerza' }), {
    nombre: 'Hipertrofia',
    objetivo: 'Ganar fuerza',
  });
  assert.deepEqual(validarDatosDeRutina({ nombre: 'Día A' }), { nombre: 'Día A', descripcion: undefined });
  assert.deepEqual(validarFechaDeInicioDto({ fechaDeInicio: '2026-12-20' }), { fechaDeInicio: '2026-12-20' });
  assert.throws(() => validarFechaDeInicioDto({ fechaDeInicio: '2026-12-20', extra: 1 }), (e) => e.getStatus() === 400);
  assert.deepEqual(validarDiasPorSemanaDto({ diasPorSemana: 4 }), { diasPorSemana: 4 });
  assert.deepEqual(validarDiasPorSemanaDto({}), { diasPorSemana: undefined });
  assert.throws(() => validarDiasPorSemanaDto({ diasPorSemana: 4, extra: 1 }), (e) => e.getStatus() === 400);

  assert.deepEqual(
    validarGuardarEjercicioDto({ series: [{ repeticiones: 10, pesoKg: 50, rir: 2 }] }),
    { series: [{ repeticiones: 10, duracionEnSegundos: null, pesoKg: 50, rir: 2 }] },
  );
  assert.deepEqual(
    validarDatosDeModificacion({ ejercicios: [{ ejercicioDeEntrenamientoId: 3, series: [{ duracionEnSegundos: 30 }] }] }),
    { ejercicios: [{ ejercicioDeEntrenamientoId: 3, series: [{ repeticiones: null, duracionEnSegundos: 30, pesoKg: null, rir: null }] }] },
  );
});
