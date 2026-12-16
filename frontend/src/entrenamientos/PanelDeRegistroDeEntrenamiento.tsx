import { useEffect, useState } from 'react';
import { consultarPlanificacion, consultarRutinaDelAlumno, ErrorDePlanificacion } from '../planes/planificacion-del-alumno.ts';
import { Icono } from '../interfaz/Icono.tsx';
import { FormularioDeEntrenamiento } from './FormularioDeEntrenamiento.tsx';
import { borradoresDelDia } from './borradores-de-entrenamiento.ts';
import { registrarEntrenamiento } from './entrenamientos.ts';
import { construirCuerpoDeRegistro, type BorradorDeEjercicio } from './series-realizadas.ts';

/** US-37: carga los ejercicios de un día de la rutina y registra lo que el alumno hizo. */
export function PanelDeRegistroDeEntrenamiento({ alumnoId, rutinaId, dia, alVolver, alRegistrar, alCambiarOcupado }: {
  alumnoId: number;
  rutinaId: number;
  dia: number;
  alVolver: () => void;
  alRegistrar: () => void;
  alCambiarOcupado: (ocupado: boolean) => void;
}) {
  const [ejercicios, setEjercicios] = useState<BorradorDeEjercicio[] | null>(null);
  const [nombreDeRutina, setNombreDeRutina] = useState('');
  const [cargando, setCargando] = useState(true),
    [error, setError] = useState(''),
    [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);
    setError('');
    setEjercicios(null);

    async function cargar() {
      try {
        const planificacion = await consultarPlanificacion(alumnoId, controlador.signal);

        if (!planificacion.plan || !planificacion.rutinas.some(rutina => rutina.id === rutinaId)) {
          throw new ErrorDePlanificacion('La rutina ya no está disponible.', 404);
        }

        const detalle = await consultarRutinaDelAlumno(rutinaId, planificacion.plan.id, controlador.signal);
        const delDia = borradoresDelDia(detalle.ejercicios, dia);

        if (delDia.length === 0) {
          throw new ErrorDePlanificacion('Este día de la rutina no tiene ejercicios para registrar.', 404);
        }

        if (!controlador.signal.aborted) {
          setNombreDeRutina(detalle.rutina.nombre);
          setEjercicios(delDia);
        }
      } catch (falla: unknown) {
        if (!controlador.signal.aborted) {
          setError(falla instanceof Error ? falla.message : 'No se pudo consultar tu rutina. Intentá nuevamente.');
        }
      } finally {
        if (!controlador.signal.aborted) {
          setCargando(false);
        }
      }
    }

    void cargar();

    return () => controlador.abort();
  }, [alumnoId, rutinaId, dia, intento]);

  async function guardar(borradores: BorradorDeEjercicio[], senal: AbortSignal) {
    await registrarEntrenamiento(construirCuerpoDeRegistro(dia, borradores), senal);

    if (!senal.aborted) {
      alRegistrar();
    }
  }

  return <section aria-label="Registrar entrenamiento" className="planificacion-del-alumno" aria-busy={cargando}>
    <button type="button" className="back" onClick={alVolver}><Icono nombre="atras" />Rutina</button>
    <header className="page-head">
      <div>
        <h1 id="page-title" tabIndex={-1}>Registrar entrenamiento</h1>
        <p className="context">{nombreDeRutina ? nombreDeRutina + ' · ' : ''}Día {dia}</p>
      </div>
    </header>
    {cargando && <p role="status" className="notice muted">Consultando la rutina…</p>}
    {error &&
      <div className="notice">
        <p role="alert" className="text-danger">{error}</p>
        <button type="button" className="secondary" disabled={cargando} onClick={() => setIntento(valor => valor + 1)}>Reintentar</button>
      </div>}
    {!cargando && !error && ejercicios &&
      <>
        <p className="field-hint">Destildá “Lo hice” en los ejercicios que no hiciste. Los campos ya traen lo que indicó tu entrenador: cambiá solo lo que hiciste distinto.</p>
        <FormularioDeEntrenamiento
          ejerciciosIniciales={ejercicios}
          permitirOmitir
          textoDeGuardar="Guardar entrenamiento"
          alGuardar={guardar}
          alCancelar={alVolver}
          alCambiarOcupado={alCambiarOcupado}
        />
      </>}
  </section>;
}
