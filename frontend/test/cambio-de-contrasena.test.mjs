import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  cambiarContrasena, ErrorDeCambioDeContrasena, errorDeNuevaContrasena, obtenerErroresDeCambioDeContrasena,
} from '../src/autenticacion/cambio-de-contrasena.ts';

test('la contraseña nueva tiene entre 8 y 128 caracteres y no admite espacios', () => {
  for (const contrasena of ['Clave123', 'ñ'.repeat(8), 'a'.repeat(128)]) {
    assert.equal(errorDeNuevaContrasena(contrasena), null, contrasena);
  }
  for (const contrasena of ['Clave12', '', ' Clave123', 'Clave123 ', 'Clave 123', 'Clave\t123']) {
    assert.ok(errorDeNuevaContrasena(contrasena), contrasena);
  }
  assert.match(errorDeNuevaContrasena('a'.repeat(129)), /demasiado larga/);
});

test('la validación de formulario exige la contraseña actual y revisa la nueva', () => {
  assert.deepEqual(obtenerErroresDeCambioDeContrasena({ contrasenaActual: 'Vieja1234', contrasenaNueva: 'Nueva1234' }), {});
  assert.deepEqual(
    Object.keys(obtenerErroresDeCambioDeContrasena({ contrasenaActual: '', contrasenaNueva: 'corta' })),
    ['contrasenaActual', 'contrasenaNueva'],
  );
});

test('envía la contraseña actual y la nueva, y acepta el 204 como cambio guardado', async (t) => {
  const simulacion = t.mock.method(globalThis, 'fetch', async () => new Response(null, { status: 204 }));
  await cambiarContrasena({ contrasenaActual: 'Vieja1234', contrasenaNueva: 'Nueva1234' }, t.signal);
  const [url, opciones] = simulacion.mock.calls[0].arguments;
  assert.equal(url, 'http://127.0.0.1:3000/usuarios/sesion/contrasena');
  assert.equal(opciones.method, 'POST');
  assert.equal(opciones.credentials, 'include');
  assert.deepEqual(JSON.parse(opciones.body), { contrasenaActual: 'Vieja1234', contrasenaNueva: 'Nueva1234' });
});

test('muestra solo los errores de campo conocidos del servidor', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({
    message: 'Detalle interno',
    erroresDeCampo: { contrasenaActual: 'La contraseña actual es incorrecta.', otroCampo: 'No mostrar.' },
  }, { status: 400 }));
  await assert.rejects(cambiarContrasena({ contrasenaActual: 'Mal12345', contrasenaNueva: 'Nueva1234' }, t.signal), (error) => {
    assert.ok(error instanceof ErrorDeCambioDeContrasena);
    assert.deepEqual(error.erroresDeCampo, { contrasenaActual: 'La contraseña actual es incorrecta.' });
    return true;
  });
});

test('distingue sesión vencida y falla del servidor sin exponer detalles internos', async (t) => {
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL y credenciales' }, { status: 401 }));
  await assert.rejects(cambiarContrasena({ contrasenaActual: 'Vieja1234', contrasenaNueva: 'Nueva1234' }, t.signal), /sesión venció/);
  t.mock.method(globalThis, 'fetch', async () => Response.json({ message: 'SQL y credenciales' }, { status: 500 }));
  await assert.rejects(cambiarContrasena({ contrasenaActual: 'Vieja1234', contrasenaNueva: 'Nueva1234' }, t.signal), (error) => !error.message.includes('SQL'));
  t.mock.method(globalThis, 'fetch', async () => { throw new TypeError('Sin conexión'); });
  await assert.rejects(cambiarContrasena({ contrasenaActual: 'Vieja1234', contrasenaNueva: 'Nueva1234' }, t.signal), /No se pudo confirmar el cambio/);
});
