import { useCallback, useEffect, useState } from 'react';
import { consultarPlanificacion, consultarRutinaDelAlumno, ErrorDePlanificacion } from '../planes/planificacion-del-alumno.ts';
import { hoyComoFecha } from '../planes/fechas-del-plan.ts';
import { Icono } from '../interfaz/Icono.tsx';
import { EjercicioParaRegistrar, type EstadoDelEjercicio } from './EjercicioParaRegistrar.tsx';
import { borradoresDelDia, conLoGuardado, ejerciciosGuardados, entrenamientoDeHoy } from './borradores-de-entrenamiento.ts';
import { consultarMisEntrenamientos } from './entrenamientos.ts';
import type { BorradorDeEjercicio } from './series-realizadas.ts';

/** US-37: el alumno registra el día ejercicio por ejercicio; cada uno se guarda por separado y se puede volver más tarde. */
export function PanelDeRegistroDeEntrenamiento({ alumnoId, rutinaId, dia, alVolver, alRegistrar, alCambiarOcupado }: {
  alumnoId: number;
  rutinaId: number;
  dia: number;
  alVolver: () => void;
  alRegistrar: () => void;
  alCambiarOcupado: (ocupado: boolean) => void;
}) {
  const [ejercicios, setEjercicios] = useState<BorradorDeEjercicio[] | null>(null);
  const [guardadosAlAbrir, setGuardadosAlAbrir] = useState<Set<number>>(new Set());
  const [estados, setEstados] = useState<Record<number, EstadoDelEjercicio>>({});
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

        const [detalle, registrados] = await Promise.all([
          consultarRutinaDelAlumno(rutinaId, planificacion.plan.id, controlador.signal),
          consultarMisEntrenamientos(controlador.signal),
        ]);
        const delDia = borradoresDelDia(detalle.ejercicios, dia);

        if (delDia.length === 0) {
          throw new ErrorDePlanificacion('Este día de la rutina no tiene ejercicios para registrar.', 404);
        }

        // Lo que ya se guardó hoy en este día se muestra con sus valores, para seguir donde quedó.
        const deHoy = entrenamientoDeHoy(registrados, planificacion.plan.id, dia, hoyComoFecha());

        if (!controlador.signal.aborted) {
          setNombreDeRutina(detalle.rutina.nombre);
          setGuardadosAlAbrir(ejerciciosGuardados(deHoy));
          setEjercicios(conLoGuardado(delDia, deHoy));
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

  const cambiarEstado = useCallback((id: number, estado: EstadoDelEjercicio) => setEstados(valor => valor[id] === estado ? valor : { ...valor, [id]: estado }), []);
  const valores = Object.values(estados);
  const guardados = valores.filter(estado => estado === 'guardado' || estado === 'con-cambios').length;
  const pendientes = valores.filter(estado => estado === 'con-cambios').length;
  const guardando = valores.includes('guardando');

  useEffect(() => alCambiarOcupado(guardando), [alCambiarOcupado, guardando]);
  useEffect(() => () => alCambiarOcupado(false), [alCambiarOcupado]);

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
        <p className="field-hint">
          Guardá cada ejercicio cuando lo termines; podés salir y seguir más tarde. Los campos ya traen lo que indicó tu entrenador y el peso es opcional.
        </p>
        <p role="status" className="row-meta">{guardados} de {ejercicios.length} ejercicios guardados</p>
        <ul className="list ejercicios-para-registrar" aria-label="Ejercicios del día">
          {ejercicios.map((ejercicio, indice) => <li key={ejercicio.id}>
            <EjercicioParaRegistrar
              indice={indice}
              dia={dia}
              inicial={ejercicio}
              yaGuardado={guardadosAlAbrir.has(ejercicio.id)}
              alCambiarEstado={cambiarEstado}
            />
          </li>)}
        </ul>
        {pendientes > 0 && <p role="status" className="notice row-meta falta">Hay ejercicios con cambios sin guardar.</p>}
        <div className="form-actions en-linea">
          <button type="button" className="primary" disabled={guardando || guardados === 0} onClick={alRegistrar}>Terminar entrenamiento</button>
        </div>
      </>}
  </section>;
}
