import { useCallback, useEffect, useState } from 'react';
import { obtenerAlumnosAsignados, type AlumnoAsignado } from './alumnos-asignados.ts';
import { PanelDeSolicitudes } from './PanelDeSolicitudes.tsx';
import { PanelDePlanDelAlumno } from '../planes/PanelDePlanDelAlumno.tsx';
import { MetricasDelAlumnoVinculado } from './MetricasDelAlumnoVinculado.tsx';
import type { RutaDelEntrenador, NavegarEntrenador } from './navegacion-del-entrenador.ts';
import { Icono } from '../interfaz/Icono.tsx';
import { consultarDatosFaltantesDeAlumnos, textosDeDatosFaltantes, type DatosFaltantesDelAlumno } from './datos-faltantes-de-alumnos.ts';

export function PanelDeAlumnosDelEntrenador({ ruta, alNavegar, alCambiarOcupado }: {
  ruta: RutaDelEntrenador;
  alNavegar: NavegarEntrenador;
  alCambiarOcupado: (ocupado: boolean) => void;
}) {
  const [alumnos, setAlumnos] = useState<AlumnoAsignado[] | null>(null);
  const [cargando, setCargando] = useState(true),
    [error, setError] = useState(''),
    [intento, setIntento] = useState(0);
  const [cantidadDeSolicitudes, setCantidadDeSolicitudes] = useState<number | null>(null);
  const [faltantes, setFaltantes] = useState<Map<number, DatosFaltantesDelAlumno>>(new Map());
  const alAceptar = useCallback(() => setIntento(valor => valor + 1), []);
  const alFinalizarVinculacion = useCallback(() => {
    alNavegar({ pantalla: 'alumnos' });
    setIntento(valor => valor + 1);
  }, [alNavegar]);
  useEffect(() => {
    const controlador = new AbortController();
    setCargando(true);
    setError('');
    // Los avisos son un complemento: si fallan, la lista se muestra igual, sin ellos.
    consultarDatosFaltantesDeAlumnos(controlador.signal).then(
      valor => {
        if (!controlador.signal.aborted) {
          setFaltantes(new Map(valor.map(dato => [dato.alumnoId, dato])));
        }
      },
      () => {
        if (!controlador.signal.aborted) {
          setFaltantes(new Map());
        }
      },
    );
    obtenerAlumnosAsignados(controlador.signal).then(
      valor => {
        if (!controlador.signal.aborted) {
          setAlumnos(valor);
        }
      },
      motivo => {
        if (!controlador.signal.aborted) {
          setAlumnos(null);
          setError(motivo instanceof Error ? motivo.message : 'No se pudo consultar el listado de alumnos.');
        }
      },
    ).finally(() => {
      if (!controlador.signal.aborted) {
        setCargando(false);
      }
    });
    const retomar = () => {
      if (document.visibilityState === 'visible') {
        setIntento(valor => valor + 1);
      }
    };
    document.addEventListener('visibilitychange', retomar);

    return () => {
      controlador.abort();
      document.removeEventListener('visibilitychange', retomar);
    };
  }, [intento]);

  const seleccionado = alumnos?.find(alumno => alumno.id === ruta.alumnoId);

  if (ruta.alumnoId !== undefined) {
    if (seleccionado && ruta.pantalla === 'metricas-del-alumno') {
      return <MetricasDelAlumnoVinculado
        key={seleccionado.id}
        alumno={seleccionado}
        alVolver={() => alNavegar({ pantalla: 'alumnos' })}
        alVerPlan={() => alNavegar({ pantalla: 'alumno', alumnoId: seleccionado.id })}
      />;
    }

    if (seleccionado) {
      return <PanelDePlanDelAlumno
        key={seleccionado.id}
        alumno={seleccionado}
        ruta={ruta}
        alNavegar={alNavegar}
        alCambiarOcupado={alCambiarOcupado}
        alFinalizarVinculacion={alFinalizarVinculacion}
      />;
    }

    return <>
      <button type="button" className="back" onClick={() => alNavegar({ pantalla: 'alumnos' })}><Icono nombre="atras" />Alumnos</button>
      <h1 id="page-title" tabIndex={-1}>Alumno</h1>
      {cargando
        ? <p role="status" className="notice muted">Consultando alumno…</p>
        : <p role="alert" className="notice text-danger">{error || 'Este alumno no está disponible entre tus alumnos vinculados.'}</p>}
      {error && <button type="button" className="secondary" onClick={alAceptar}>Reintentar</button>}
    </>;
  }

  return <section>
    <header className="page-head"><h1 id="page-title" tabIndex={-1}>Mis alumnos</h1></header>
    <nav aria-label="Alumnos y solicitudes" className="pestanas">
      <button
        type="button"
        aria-current={ruta.pantalla === 'alumnos' ? 'page' : undefined}
        onClick={() => alNavegar({ pantalla: 'alumnos' })}
      >Alumnos{alumnos && <span className="badge">{alumnos.length}</span>}</button>
      <button
        type="button"
        aria-current={ruta.pantalla === 'solicitudes' ? 'page' : undefined}
        onClick={() => alNavegar({ pantalla: 'solicitudes' })}
      >Solicitudes{cantidadDeSolicitudes !== null && <span className="badge">{cantidadDeSolicitudes}</span>}</button>
    </nav>
    <div hidden={ruta.pantalla !== 'solicitudes'}>
      <PanelDeSolicitudes alAceptar={alAceptar} alCambiarCantidad={setCantidadDeSolicitudes} alCambiarOcupado={alCambiarOcupado} />
    </div>
    <section hidden={ruta.pantalla !== 'alumnos'} aria-label="Alumnos vinculados" aria-busy={cargando}>
      {cargando && <p className="notice muted" role="status">Consultando alumnos…</p>}
      {error &&
        <div className="notice">
          <p className="text-danger" role="alert">{error}</p>
          <button type="button" className="secondary" disabled={cargando} onClick={alAceptar}>Reintentar</button>
        </div>}
      {!cargando && alumnos?.length === 0 &&
        <div className="empty">
          <h2>Todavía no tenés alumnos vinculados</h2>
          <p>Cuando un alumno te elija, su solicitud aparece en Solicitudes. Al aceptarla, vas a poder armarle el plan.</p>
          <button type="button" className="secondary" onClick={() => alNavegar({ pantalla: 'solicitudes' })}>Ver solicitudes</button>
        </div>}
      {alumnos &&
        <ul className="list" aria-label="Alumnos vinculados">
          {alumnos.map(alumno => <li key={alumno.id}>
            <button
              type="button"
              className="fila-de-persona"
              onClick={() => alNavegar({ pantalla: 'alumno', alumnoId: alumno.id })}
            >
              <span className="iniciales" aria-hidden="true">
                {alumno.nombre.slice(0, 1)}
                {alumno.apellido.slice(0, 1)}
              </span>
              <span className="row-copy">
                <span className="row-title">{alumno.nombre} {alumno.apellido}</span>
                {faltantes.has(alumno.id) &&
                  (faltantes.get(alumno.id)!.faltantes.length === 0
                    ? <span className="row-meta">Plan y rutina al día</span>
                    : textosDeDatosFaltantes(faltantes.get(alumno.id)!).map(({ texto, delEntrenador }) =>
                      <span key={texto} className={'row-meta' + (delEntrenador ? ' falta' : '')}>{texto}</span>))}
              </span>
              <Icono nombre="flecha" />
            </button>
            <button type="button" className="secondary atajo-de-metricas" onClick={() => alNavegar({ pantalla: 'metricas-del-alumno', alumnoId: alumno.id })}>
              Ver métricas de {alumno.nombre}
            </button>
          </li>)}
        </ul>}
    </section>
  </section>;
}
