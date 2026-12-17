import assert from 'node:assert/strict';
import { test } from 'node:test';
import { obtenerErroresDeDatosDeCuenta, registrarUsuario } from '../src/registro/registro-de-usuario.ts';

const FECHA_DE_REFERENCIA = '2026-12-16';
const entrada = { nombre: 'Nombre', apellido: 'Apellido', correo: 'alumno@example.test', dni: '12345678', fechaDeNacimiento: '1990-05-10' };
const creada = { id: 1, nombre: 'Nombre', apellido: 'Apellido', correo: entrada.correo, rol: 'alumno' };

test('valida campos obligatorios, límites, formato, DNI y fecha antes del envío', () => {
  assert.deepEqual(obtenerErroresDeDatosDeCuenta(entrada, FECHA_DE_REFERENCIA), {});
  assert.deepEqual(
    Object.keys(obtenerErroresDeDatosDeCuenta({ nombre: ' ', apellido: 'a'.repeat(101), correo: 'incorrecto', dni: '1', fechaDeNacimiento: '' }, FECHA_DE_REFERENCIA)),
    ['nombre', 'apellido', 'correo', 'dni', 'fechaDeNacimiento'],
  );
  assert.ok(obtenerErroresDeDatosDeCuenta({ ...entrada, correo: 'a\0@example.test' }, FECHA_DE_REFERENCIA).correo);
});

test('el DNI tiene 7 u 8 dígitos y rechaza letras y puntos; ignora espacios de los extremos', () => {
  for (const dni of ['1234567', '12345678', ' 12345678 ']) {
    assert.equal(obtenerErroresDeDatosDeCuenta({ ...entrada, dni }, FECHA_DE_REFERENCIA).dni, undefined);
  }
  for (const dni of ['123456', '123456789', '12.345.678', '1234567A', '']) {
    assert.ok(obtenerErroresDeDatosDeCuenta({ ...entrada, dni }, FECHA_DE_REFERENCIA).dni, dni);
  }
});

test('la fecha de nacimiento no puede ser futura, anterior a 1900 ni inexistente', () => {
  for (const fechaDeNacimiento of ['2026-12-16', '1900-01-01', '2000-02-29']) {
    assert.equal(obtenerErroresDeDatosDeCuenta({ ...entrada, fechaDeNacimiento }, FECHA_DE_REFERENCIA).fechaDeNacimiento, undefined);
  }
  for (const fechaDeNacimiento of ['2026-12-17', '1899-12-31', '2001-02-29', '1990-13-01', '10/05/1990', '', '1990-5-1']) {
    assert.ok(obtenerErroresDeDatosDeCuenta({ ...entrada, fechaDeNacimiento }, FECHA_DE_REFERENCIA).fechaDeNacimiento, fechaDeNacimiento);
  }
});

test('envía únicamente los campos aprobados y acepta una cuenta de alumno', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => Response.json(creada, { status: 201 }));
  await registrarUsuario({ ...entrada, rol: 'administrador', contrasena: 'Clave123' }, t.signal);
  const [url, opciones] = simulacion.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/alumnos');
  assert.equal(opciones.method, 'POST');
  assert.equal(opciones.credentials, 'include');
  assert.deepEqual(JSON.parse(opciones.body), entrada);
});

test('muestra el duplicado y los errores de validación asociados a campos', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({}, { status: 409 }));
  await assert.rejects(registrarUsuario(entrada, t.signal), (error) => Boolean(error.erroresDeCampo.correo));
  t.mock.method(globalThis, 'fetch', async () => Response.json({ erroresDeCampo: { dni: 'DNI inválido.', correo: 'Correo inválido.', rol: 'No mostrar.' } }, { status: 400 }));
  await assert.rejects(registrarUsuario(entrada, t.signal), (error) => {
    assert.deepEqual(error.erroresDeCampo, { dni: 'DNI inválido.', correo: 'Correo inválido.' });
    return true;
  });
});

test('un fallo del servidor no muestra sus detalles internos', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL y credenciales' }, { status: 500 }));
  await assert.rejects(registrarUsuario(entrada, t.signal), (error) => !error.message.includes('SQL'));
});

test('rechaza respuestas de éxito incompletas o con credenciales', async (t) => {
  for (const cuerpo of [null, {}, { ...creada, id: '1' }, { ...creada, rol: 'administrador' }, { ...creada, hashDeContrasena: 'hash' }, { ...creada, contrasena: 'secreto' }]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json(cuerpo, { status: 201 }));
    await assert.rejects(registrarUsuario(entrada, t.signal), /respuesta del servidor no es válida/);
  }
});

test('no confirma un registro si la respuesta no es JSON o hay un error de red', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => new Response('HTML', { status: 201 }));
  await assert.rejects(registrarUsuario(entrada, t.signal), /no es válida/);
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Sin conexión'); });
  await assert.rejects(registrarUsuario(entrada, t.signal), /No se pudo confirmar el registro/);
});

test('el alta de entrenadores envía la sesión y solo los campos acordados', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => Response.json({ ...creada, rol: 'entrenador' }, { status: 201 }));
  await registrarUsuario({ ...entrada, rol: 'administrador' }, t.signal, 'entrenador');
  const [url, opciones] = simulacion.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/entrenadores');
  assert.equal(opciones.credentials, 'include');
  assert.equal(opciones.method, 'POST');
  assert.deepEqual(JSON.parse(opciones.body), entrada);
});

test('distingue sesión vencida, falta de permisos y respuestas con otro rol', async (t) => {
  for (const [estado, mensaje] of [[401, /sesión venció/], [403, /No tenés permiso para crear cuentas/]]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'Detalles internos' }, { status: estado }));
    await assert.rejects(registrarUsuario(entrada, t.signal, 'entrenador'), mensaje);
    await assert.rejects(registrarUsuario(entrada, t.signal, 'alumno'), mensaje);
  }
  for (const cuerpo of [creada, { ...creada, rol: 'administrador' }, { ...creada, rol: 'entrenador', hashDeContrasena: 'hash' }]) {
    t.mock.method(globalThis, 'fetch', async () => Response.json(cuerpo, { status: 201 }));
    await assert.rejects(registrarUsuario(entrada, t.signal, 'entrenador'), /respuesta del servidor no es válida/);
  }
});

test('el horario es opcional y se envía únicamente al crear entrenadores', async (t) => {
  for (const horario of [undefined, [], ['manana'], ['manana', 'tarde', 'noche'], ['noche', 'manana']]) {
    assert.equal(obtenerErroresDeDatosDeCuenta({ ...entrada, horario }, FECHA_DE_REFERENCIA).horario, undefined);
  }
  for (const horario of ['Tarde', ['madrugada'], ['manana', 'manana'], [1], null]) {
    assert.ok(obtenerErroresDeDatosDeCuenta({ ...entrada, horario }, FECHA_DE_REFERENCIA).horario);
  }
  const entrenador = { ...creada, rol: 'entrenador' };
  const simulacion = t.mock.method(globalThis, 'fetch', async () => Response.json(entrenador, { status: 201 }));
  await registrarUsuario({ ...entrada, horario: ['noche', 'manana'] }, t.signal, 'entrenador');
  assert.deepEqual(JSON.parse(simulacion.mock.calls[0].arguments[1].body).horario, ['manana', 'noche']);
  t.mock.method(globalThis, 'fetch', async () => Response.json(creada, { status: 201 }));
  await registrarUsuario({ ...entrada, horario: ['tarde'] }, t.signal, 'alumno');
  const ultimoPedido = globalThis.fetch.mock.calls[0].arguments[1];
  assert.equal('horario' in JSON.parse(ultimoPedido.body), false);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ erroresDeCampo: { horario: 'Horario inválido.' } }, { status: 400 }));
  await assert.rejects(registrarUsuario(entrada, t.signal, 'entrenador'), (error) => error.erroresDeCampo.horario === 'Horario inválido.');
});
