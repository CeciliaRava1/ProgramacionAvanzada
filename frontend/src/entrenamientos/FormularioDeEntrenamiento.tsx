import { useEffect, useRef, useState, type FormEvent } from 'react';
import { EjercicioDelFormulario } from './EjercicioDelFormulario.tsx';
import { ErrorDeEntrenamiento } from './entrenamientos.ts';
import { reubicarErroresDeCampo, serieVacia, validarEntrenamiento, type BorradorDeEjercicio, type CampoDeSerie } from './series-realizadas.ts';

/** Formulario de series realizadas; registrar y modificar comparten la carga, cambian el envío. */
export function FormularioDeEntrenamiento({ ejerciciosIniciales, permitirOmitir, textoDeGuardar, alGuardar, alCancelar, alCambiarOcupado }: {
  ejerciciosIniciales: BorradorDeEjercicio[];
  permitirOmitir: boolean;
  textoDeGuardar: string;
  alGuardar: (ejercicios: BorradorDeEjercicio[], senal: AbortSignal) => Promise<void>;
  alCancelar: () => void;
  alCambiarOcupado: (ocupado: boolean) => void;
}) {
  const [ejercicios, setEjercicios] = useState(ejerciciosIniciales);
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState(''),
    [guardando, setGuardando] = useState(false);
  const operacion = useRef<AbortController | null>(null);
  useEffect(() => () => {
    operacion.current?.abort();
    alCambiarOcupado(false);
  }, [alCambiarOcupado]);

  function actualizar(indice: number, cambio: (ejercicio: BorradorDeEjercicio) => BorradorDeEjercicio) {
    setEjercicios(valor => valor.map((ejercicio, posicion) => posicion === indice ? cambio(ejercicio) : ejercicio));
  }

  function cambiarSerie(indice: number, numero: number, campo: CampoDeSerie, texto: string) {
    actualizar(indice, ejercicio => ({
      ...ejercicio,
      series: ejercicio.series.map((serie, posicion) => posicion === numero ? { ...serie, [campo]: texto } : serie),
    }));
    setErrores(valor => {
      const { [`ejercicios.${indice}.series.${numero}.${campo}`]: _descartado, ...resto } = valor;
      return resto;
    });
  }

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (operacion.current) {
      return;
    }

    const encontrados = validarEntrenamiento(ejercicios);
    setErrores(encontrados);
    setMensaje(Object.keys(encontrados).length ? 'Revisá los datos marcados.' : '');

    if (Object.keys(encontrados).length) {
      return;
    }

    const controlador = new AbortController();
    operacion.current = controlador;
    setGuardando(true);
    alCambiarOcupado(true);

    try {
      await alGuardar(ejercicios, controlador.signal);
    } catch (falla: unknown) {
      if (!controlador.signal.aborted) {
        const error = falla instanceof ErrorDeEntrenamiento ? falla : new ErrorDeEntrenamiento('No se pudo guardar el entrenamiento. Intentá nuevamente.');
        setErrores(reubicarErroresDeCampo(error.campos, ejercicios));
        setMensaje(error.campos.dia ?? error.campos.ejercicios ?? error.message);
      }
    } finally {
      operacion.current = null;

      if (!controlador.signal.aborted) {
        setGuardando(false);
        alCambiarOcupado(false);
      }
    }
  }

  return <form onSubmit={enviar} noValidate className="edit-form" aria-busy={guardando}>
    <fieldset disabled={guardando} className="form-fields">
      <legend className="sr-only">Series realizadas</legend>
      <ul className="list" aria-label="Ejercicios del entrenamiento">
        {ejercicios.map((ejercicio, indice) => <li key={ejercicio.id}>
          <EjercicioDelFormulario
            indice={indice}
            ejercicio={ejercicio}
            permitirOmitir={permitirOmitir}
            errores={errores}
            alCambiarIncluido={incluido => actualizar(indice, valor => ({ ...valor, incluido }))}
            alCambiarSerie={(numero, campo, texto) => cambiarSerie(indice, numero, campo, texto)}
            alAgregarSerie={() => actualizar(indice, valor => ({ ...valor, series: [...valor.series, serieVacia()] }))}
            alQuitarSerie={() => actualizar(indice, valor => ({ ...valor, series: valor.series.slice(0, -1) }))}
          />
        </li>)}
      </ul>
    </fieldset>
    {mensaje && <p role="alert" className="notice text-danger">{mensaje}</p>}
    <div className="form-actions">
      <button type="button" className="secondary" disabled={guardando} onClick={alCancelar}>Cancelar</button>
      <button type="submit" className="primary" disabled={guardando}>{guardando ? 'Guardando…' : textoDeGuardar}</button>
    </div>
  </form>;
}
