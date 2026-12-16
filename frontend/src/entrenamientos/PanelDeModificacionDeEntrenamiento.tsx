import { useEffect, useState } from 'react';
import { Icono } from '../interfaz/Icono.tsx';
import { formatearFecha } from '../planes/fechas-del-plan.ts';
import { FormularioDeEntrenamiento } from './FormularioDeEntrenamiento.tsx';
import { borradoresDelEntrenamiento } from './borradores-de-entrenamiento.ts';
import { consultarMisEntrenamientos, ErrorDeEntrenamiento, modificarEntrenamiento, type Entrenamiento } from './entrenamientos.ts';
import { construirCuerpoDeModificacion, type BorradorDeEjercicio } from './series-realizadas.ts';

/** US-38: corrige los valores de las series de un entrenamiento propio; el día y los ejercicios no cambian. */
export function PanelDeModificacionDeEntrenamiento({ entrenamientoId, alVolver, alModificar, alCambiarOcupado }: {
  entrenamientoId: number;
  alVolver: () => void;
  alModificar: () => void;
  alCambiarOcupado: (ocupado: boolean) => void;
}) {
  const [entrenamiento, setEntrenamiento] = useState<Entrenamiento | null>(null);
  const [cargando, setCargando] = useState(true),
    [error, setError] = useState(''),
    [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);
    setError('');
    setEntrenamiento(null);

    consultarMisEntrenamientos(controlador.signal).then(
      valor => {
        if (controlador.signal.aborted) {
          return;
        }

        const encontrado = valor.find(elemento => elemento.id === entrenamientoId);

        if (encontrado) {
          setEntrenamiento(encontrado);
        } else {
          setError('El entrenamiento ya no está disponible.');
        }
      },
      falla => {
        if (!controlador.signal.aborted) {
          setError(falla instanceof ErrorDeEntrenamiento ? falla.message : 'No se pudo consultar el entrenamiento.');
        }
      },
    ).finally(() => {
      if (!controlador.signal.aborted) {
        setCargando(false);
      }
    });

    return () => controlador.abort();
  }, [entrenamientoId, intento]);

  async function guardar(borradores: BorradorDeEjercicio[], senal: AbortSignal) {
    await modificarEntrenamiento(entrenamientoId, construirCuerpoDeModificacion(borradores), senal);

    if (!senal.aborted) {
      alModificar();
    }
  }

  return <section aria-label="Editar entrenamiento" className="planificacion-del-alumno" aria-busy={cargando}>
    <button type="button" className="back" onClick={alVolver}><Icono nombre="atras" />Mis entrenamientos</button>
    <header className="page-head">
      <div>
        <h1 id="page-title" tabIndex={-1}>Editar entrenamiento</h1>
        {entrenamiento && <p className="context">{formatearFecha(entrenamiento.fecha)} · {entrenamiento.planNombre} · Día {entrenamiento.dia}</p>}
      </div>
    </header>
    {cargando && <p role="status" className="notice muted">Consultando el entrenamiento…</p>}
    {error &&
      <div className="notice">
        <p role="alert" className="text-danger">{error}</p>
        <button type="button" className="secondary" disabled={cargando} onClick={() => setIntento(valor => valor + 1)}>Reintentar</button>
      </div>}
    {!cargando && !error && entrenamiento &&
      <FormularioDeEntrenamiento
        key={entrenamiento.id}
        ejerciciosIniciales={borradoresDelEntrenamiento(entrenamiento)}
        permitirOmitir={false}
        textoDeGuardar="Guardar cambios"
        alGuardar={guardar}
        alCancelar={alVolver}
        alCambiarOcupado={alCambiarOcupado}
      />}
  </section>;
}
