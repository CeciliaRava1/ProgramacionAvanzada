import { useEffect, useState } from 'react';
import { consultarRutinaDelHistorial, ErrorDePlanificacion, type VistaDeRutinaDelAlumno } from './planificacion-del-alumno.ts';
import { resumenDeEjercicioDeRutina } from './ejercicios-de-rutina.ts';
import { GruposDeEjerciciosPorDia } from './GruposDeEjerciciosPorDia.tsx';

/** Ejercicios de una rutina de un plan anterior, agrupados por día y sin acciones (RN-18, solo lectura). */
export function RutinaDelHistorial({ rutinaId, planId }: { rutinaId: number; planId: number }) {
  const [detalle, setDetalle] = useState<VistaDeRutinaDelAlumno | null>(null);
  const [error, setError] = useState(''),
    [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();
    setDetalle(null);
    setError('');

    consultarRutinaDelHistorial(rutinaId, planId, controlador.signal).then(
      valor => {
        if (!controlador.signal.aborted) {
          setDetalle(valor);
        }
      },
      falla => {
        if (!controlador.signal.aborted) {
          setError(falla instanceof ErrorDePlanificacion ? falla.message : 'No se pudo consultar la rutina. Intentá nuevamente.');
        }
      },
    );

    return () => controlador.abort();
  }, [rutinaId, planId, intento]);

  if (error) {
    return <div className="notice">
      <p role="alert" className="text-danger">{error}</p>
      <button type="button" className="secondary" onClick={() => setIntento(valor => valor + 1)}>Reintentar</button>
    </div>;
  }

  if (!detalle) {
    return <p role="status" className="notice muted">Consultando rutina…</p>;
  }

  return <div className="rutina-del-historial">
    {detalle.rutina.descripcion && <p className="descripcion-de-la-rutina">{detalle.rutina.descripcion}</p>}
    <GruposDeEjerciciosPorDia
      diasDeEntrenamiento={detalle.rutina.diasDeEntrenamiento}
      ejercicios={detalle.ejercicios}
      textoDelDiaVacio="Este día no tenía ejercicios cargados."
      renderizar={elemento => <article className="ejercicio-del-alumno">
        <h4 className="row-title">{elemento.ejercicio.nombre}</h4>
        <p className="row-meta">{elemento.ejercicio.parteDelCuerpo} · {elemento.ejercicio.musculoObjetivo} · {elemento.ejercicio.equipamiento}</p>
        <p className="resumen-del-ejercicio-del-alumno">{resumenDeEjercicioDeRutina(elemento)}</p>
      </article>}
    />
  </div>;
}
