import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ErrorDeCuenta, modificarCuenta, type CuentaGestionada, type ErroresDeCampoDeCuenta, type TipoDeCuenta } from './cuentas.ts';
import { obtenerErroresDeDatosDeCuenta } from '../registro/registro-de-usuario.ts';
import { fechaDeHoy } from '../registro/datos-personales.ts';
import { CampoDeFecha } from '../interfaz/CampoDeFecha.tsx';
import { SelectorDeTurnos } from '../entrenadores/SelectorDeTurnos.tsx';
import type { Turno } from '../entrenadores/turnos.ts';
import { Icono } from '../interfaz/Icono.tsx';
import { Aviso } from '../interfaz/Aviso.tsx';
import { datosFaltantesDeLaCuenta, textoDeDatosFaltantes } from './datos-faltantes-de-cuentas.ts';

const camposDeTexto = [
  { nombre: 'nombre', etiqueta: 'Nombre', tipo: 'text' },
  { nombre: 'apellido', etiqueta: 'Apellido', tipo: 'text' },
  { nombre: 'correo', etiqueta: 'Correo electrónico', tipo: 'email' },
  { nombre: 'dni', etiqueta: 'DNI', tipo: 'text' },
  { nombre: 'fechaDeNacimiento', etiqueta: 'Fecha de nacimiento', tipo: 'fecha' },
] as const;

interface DatosDelFormulario {
  nombre: string;
  apellido: string;
  correo: string;
  dni: string;
  fechaDeNacimiento: string;
  horario: Turno[];
}

/** Edita nombre, apellido, correo, DNI, fecha de nacimiento y, en entrenadores, el horario; la contraseña no se toca desde acá. */
export function FormularioDeEdicionDeCuenta({ tipo, cuenta, alGuardar, alCancelar }: {
  tipo: TipoDeCuenta;
  cuenta: CuentaGestionada;
  alGuardar: (cuenta: CuentaGestionada) => void;
  alCancelar: () => void;
}) {
  const esEntrenador = tipo === 'entrenadores';
  const hoy = fechaDeHoy();
  const [formulario, setFormulario] = useState<DatosDelFormulario>({
    nombre: cuenta.nombre,
    apellido: cuenta.apellido,
    correo: cuenta.correo,
    dni: cuenta.dni ?? '',
    fechaDeNacimiento: cuenta.fechaDeNacimiento ?? '',
    horario: cuenta.horario ?? [],
  });
  const [guardando, setGuardando] = useState(false);
  const [erroresDeCampo, setErroresDeCampo] = useState<ErroresDeCampoDeCuenta>({});
  const [mensaje, setMensaje] = useState('');
  const pedido = useRef<AbortController | null>(null);

  useEffect(() => {
    document.getElementById('page-title')?.focus({ preventScroll: true });

    return () => pedido.current?.abort();
  }, []);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (pedido.current) {
      return;
    }

    const datos = esEntrenador ? formulario : { ...formulario, horario: undefined };
    const errores = obtenerErroresDeDatosDeCuenta(datos, hoy);
    setErroresDeCampo(errores);
    setMensaje('');

    if (Object.keys(errores).length > 0) {
      setMensaje('Revisá los campos indicados.');
      const primerInvalido = evento.currentTarget.elements.namedItem(Object.keys(errores)[0]);

      if (primerInvalido instanceof HTMLElement) {
        primerInvalido.focus();
      }

      return;
    }

    const controlador = new AbortController();
    pedido.current = controlador;
    setGuardando(true);

    try {
      const guardada = await modificarCuenta(tipo, cuenta.id, datos, controlador.signal);

      if (!controlador.signal.aborted) {
        alGuardar(guardada);
      }
    } catch (error: unknown) {
      if (!controlador.signal.aborted) {
        setErroresDeCampo(error instanceof ErrorDeCuenta ? error.erroresDeCampo : {});
        setMensaje(error instanceof Error ? error.message : 'No se pudo guardar la cuenta.');
      }
    } finally {
      pedido.current = null;

      if (!controlador.signal.aborted) {
        setGuardando(false);
      }
    }
  }

  return <section aria-labelledby="page-title">
    <button type="button" className="back" onClick={alCancelar} disabled={guardando}>
      <Icono nombre="atras" />
      {esEntrenador ? 'Entrenadores' : 'Alumnos'}
    </button>
    <h1 id="page-title" tabIndex={-1}>{esEntrenador ? 'Editar entrenador' : 'Editar alumno'}</h1>
    {datosFaltantesDeLaCuenta(cuenta).length > 0 &&
      <div className="mt-6">
        <Aviso tono="atencion" titulo={textoDeDatosFaltantes(datosFaltantesDeLaCuenta(cuenta))}>
          <p>Completalos abajo. El DNI es la contraseña del primer ingreso: sin él, la persona no puede entrar por primera vez.</p>
        </Aviso>
      </div>}
    <form className="mt-6 edit-form" onSubmit={enviar} noValidate aria-busy={guardando}>
      <fieldset className="form-fields" disabled={guardando}>
        <legend className="sr-only">Datos de la cuenta</legend>
        {camposDeTexto.map((campo) => <div className="campo-de-formulario min-w-0" key={campo.nombre}>
          <label htmlFor={`edicion-${campo.nombre}`}>{campo.etiqueta}</label>
          {campo.tipo === 'fecha'
            ? <CampoDeFecha
              id={`edicion-${campo.nombre}`}
              nombre={campo.nombre}
              valor={formulario[campo.nombre]}
              alCambiar={(valor) => setFormulario((actual) => ({ ...actual, [campo.nombre]: valor }))}
              invalido={Boolean(erroresDeCampo[campo.nombre])}
              descritoPor={erroresDeCampo[campo.nombre] ? `edicion-error-${campo.nombre}` : undefined}
            />
            : <input
              className="field"
              id={`edicion-${campo.nombre}`}
              name={campo.nombre}
              type={campo.tipo}
              autoComplete="off"
              inputMode={campo.nombre === 'dni' ? 'numeric' : undefined}
              maxLength={campo.nombre === 'dni' ? 8 : undefined}
              required
              value={formulario[campo.nombre]}
              onChange={(evento) => setFormulario((actual) => ({ ...actual, [campo.nombre]: evento.target.value }))}
              aria-invalid={Boolean(erroresDeCampo[campo.nombre])}
              aria-describedby={erroresDeCampo[campo.nombre] ? `edicion-error-${campo.nombre}` : undefined}
            />}
          {erroresDeCampo[campo.nombre] && <p className="field-error" id={`edicion-error-${campo.nombre}`}>{erroresDeCampo[campo.nombre]}</p>}
        </div>)}
        {esEntrenador &&
          <SelectorDeTurnos
            prefijoDeId="edicion-turnos"
            valor={formulario.horario}
            alCambiar={(horario) => setFormulario((actual) => ({ ...actual, horario }))}
            error={erroresDeCampo.horario}
          />}
        <div className="form-actions">
          <button type="button" className="secondary" onClick={alCancelar} disabled={guardando}>Cancelar</button>
          <button type="submit" className="primary" disabled={guardando}>{guardando ? 'Guardando…' : 'Guardar cambios'}</button>
        </div>
      </fieldset>
    </form>
    <p className="notice text-danger empty:hidden" role="alert" aria-atomic="true">{mensaje}</p>
  </section>;
}
