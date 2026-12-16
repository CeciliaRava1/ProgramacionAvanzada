import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ErrorDeRegistro, obtenerErroresDeDatosDeCuenta, registrarUsuario,
  type DatosDeCuentaEntrada, type ErroresDeRegistro, type TipoDeCuentaARegistrar,
} from './registro-de-usuario.ts';
import { fechaDeHoy } from './datos-personales.ts';
import { CampoDeFecha } from '../interfaz/CampoDeFecha.tsx';
import { SelectorDeTurnos } from '../entrenadores/SelectorDeTurnos.tsx';

const formularioVacio: DatosDeCuentaEntrada = { nombre: '', apellido: '', correo: '', dni: '', fechaDeNacimiento: '', horario: [] };
const campos = [
  { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text', autocompletado: 'given-name' },
  { nombre: 'apellido', etiqueta: 'Apellido', tipo: 'text', autocompletado: 'family-name' },
  { nombre: 'correo', etiqueta: 'Correo electrónico', tipo: 'email', autocompletado: 'email' },
  { nombre: 'dni', etiqueta: 'DNI', tipo: 'text', autocompletado: 'off' },
  { nombre: 'fechaDeNacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'fecha', autocompletado: 'bday' },
] as const;

/** Alta de cuentas: solo la usa el administrador, para alumnos y entrenadores. */
export function FormularioDeRegistro({ tipoDeCuenta = 'alumno', alCrear, alCancelar }: {
  tipoDeCuenta?: TipoDeCuentaARegistrar;
  alCrear?: () => void;
  alCancelar?: () => void;
}) {
  const esEntrenador = tipoDeCuenta === 'entrenador';
  const [formulario, setFormulario] = useState<DatosDeCuentaEntrada>(formularioVacio);
  const [estado, setEstado] = useState<'reposo' | 'enviando' | 'exito' | 'error'>('reposo');
  const [erroresDeCampo, setErroresDeCampo] = useState<ErroresDeRegistro>({});
  const [mensaje, setMensaje] = useState('');
  const pedido = useRef<AbortController | null>(null);
  const hoy = fechaDeHoy();

  useEffect(() => () => pedido.current?.abort(), []);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (pedido.current) {
      return;
    }

    const errores = obtenerErroresDeDatosDeCuenta(esEntrenador ? formulario : { ...formulario, horario: undefined }, hoy);
    setErroresDeCampo(errores);
    setMensaje('');

    if (Object.keys(errores).length > 0) {
      setEstado('error');
      setMensaje('Revisá los campos indicados.');
      const primerInvalido = evento.currentTarget.elements.namedItem(Object.keys(errores)[0]);

      if (primerInvalido instanceof HTMLElement) {
        primerInvalido.focus();
      }

      return;
    }

    const controlador = new AbortController();
    pedido.current = controlador;
    setEstado('enviando');

    try {
      await registrarUsuario(formulario, controlador.signal, tipoDeCuenta);

      if (!controlador.signal.aborted) {
        setFormulario(formularioVacio);
        setEstado('exito');
        setMensaje((esEntrenador ? 'La cuenta de entrenador fue creada.' : 'La cuenta de alumno fue creada.') +
          ' Ingresa con su correo y su DNI como contraseña, y en el primer ingreso elige una nueva.');
        alCrear?.();
      }
    } catch (error: unknown) {
      if (!controlador.signal.aborted) {
        setEstado('error');
        setErroresDeCampo(error instanceof ErrorDeRegistro ? error.erroresDeCampo : {});
        setMensaje(error instanceof ErrorDeRegistro ? error.message : 'No se pudo registrar la cuenta.');
      }
    } finally {
      pedido.current = null;
    }
  }

  return (
    <section aria-labelledby="titulo-de-registro">
      <h1 id="titulo-de-registro" tabIndex={-1}>{esEntrenador ? 'Crear entrenador' : 'Crear alumno'}</h1>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {esEntrenador ? 'Ingresá los datos de la nueva cuenta.' : 'Ingresá los datos de la cuenta del alumno.'}
      </p>
      <form className="mt-6 edit-form" onSubmit={enviar} noValidate aria-busy={estado === 'enviando'}>
        <fieldset className="form-fields" disabled={estado === 'enviando'}>
          <legend className="sr-only">Datos de la cuenta</legend>
          {campos.map((campo) => (
            <div
              className="campo-de-formulario min-w-0"
              key={campo.nombre}
            >
              <label htmlFor={`registro-${campo.nombre}`}>{campo.etiqueta}</label>
              {campo.tipo === 'fecha'
                ? <CampoDeFecha
                  id={`registro-${campo.nombre}`}
                  nombre={campo.nombre}
                  autocompletado={campo.autocompletado}
                  valor={formulario[campo.nombre]}
                  alCambiar={(valor) => setFormulario((actual) => ({ ...actual, [campo.nombre]: valor }))}
                  invalido={Boolean(erroresDeCampo[campo.nombre])}
                  descritoPor={erroresDeCampo[campo.nombre] ? `error-${campo.nombre}` : undefined}
                />
                : <input
                  className="field"
                  id={`registro-${campo.nombre}`}
                  name={campo.nombre}
                  type={campo.tipo}
                  autoComplete={campo.autocompletado}
                  inputMode={campo.nombre === 'dni' ? 'numeric' : undefined}
                  maxLength={campo.nombre === 'dni' ? 8 : undefined}
                  required
                  value={formulario[campo.nombre]}
                  onChange={(evento) => setFormulario((actual) => ({ ...actual, [campo.nombre]: evento.target.value }))}
                  aria-invalid={Boolean(erroresDeCampo[campo.nombre])}
                  aria-describedby={[
                    campo.nombre === 'dni' ? 'ayuda-de-dni' : '',
                    erroresDeCampo[campo.nombre] ? `error-${campo.nombre}` : '',
                  ].filter(Boolean).join(' ') || undefined}
                />}
              {campo.nombre === 'dni' && <p className="field-hint" id="ayuda-de-dni">Entre 7 y 8 dígitos, sin puntos. Es la contraseña del primer ingreso.</p>}
              {erroresDeCampo[campo.nombre] && <p className="field-error" id={`error-${campo.nombre}`}>{erroresDeCampo[campo.nombre]}</p>}
            </div>
          ))}
          {esEntrenador &&
            <div className="campo-de-formulario min-w-0">
              <SelectorDeTurnos
                prefijoDeId="registro-horario"
                valor={formulario.horario ?? []}
                alCambiar={(horario) => setFormulario((actual) => ({ ...actual, horario }))}
                error={erroresDeCampo.horario}
              />
            </div>}
        </fieldset>
        <div className="form-actions">
          {alCancelar && <button type="button" className="secondary" onClick={alCancelar} disabled={estado === 'enviando'}>Cancelar</button>}
          <button className="primary" type="submit" disabled={estado === 'enviando'}>
            {estado === 'enviando' ? 'Creando cuenta…' : esEntrenador ? 'Crear cuenta de entrenador' : 'Crear cuenta de alumno'}
          </button>
        </div>
      </form>
      <p
        className={`mensaje-del-formulario mensaje-del-formulario--${estado} mt-4 text-sm empty:mt-0 ${estado === 'error' ? 'text-danger' : estado === 'exito' ? 'text-success' : 'text-muted'}`}
        role={estado === 'error' ? 'alert' : 'status'}
        aria-atomic="true"
      >
        {mensaje}
      </p>
    </section>
  );
}
