import { useEffect, useState } from 'react';
import { obtenerAlumnosAsignados, type AlumnoAsignado } from './alumnos-asignados.ts';
import { alumnosQueNecesitanAlEntrenador, consultarDatosFaltantesDeAlumnos, textosDeDatosFaltantes, type DatosFaltantesDelAlumno } from './datos-faltantes-de-alumnos.ts';
import type { NavegarEntrenador } from './navegacion-del-entrenador.ts';
import { AvisosDeVencimiento } from '../alertas/AvisosDeVencimiento.tsx';
import { Aviso } from '../interfaz/Aviso.tsx';
import { Icono } from '../interfaz/Icono.tsx';

interface PendienteDelEntrenador {
  alumno: AlumnoAsignado;
  textos: string[];
}

/** Inicio del entrenador: avisos de vencimiento, alumnos que lo necesitan y accesos a sus pantallas. */
export function InicioDelEntrenador({ nombre, alNavegar }: { nombre: string; alNavegar: NavegarEntrenador }) {
  const [pendientes, setPendientes] = useState<PendienteDelEntrenador[]>([]);

  useEffect(() => {
    const controlador = new AbortController();
    // El aviso es una ayuda: si falla la consulta, el inicio sigue funcionando sin él.
    Promise.all([obtenerAlumnosAsignados(controlador.signal), consultarDatosFaltantesDeAlumnos(controlador.signal)])
      .then(([alumnos, faltantes]) => {
        if (!controlador.signal.aborted) setPendientes(unirPendientes(alumnos, alumnosQueNecesitanAlEntrenador(faltantes)));
      })
      .catch(() => undefined);
    return () => controlador.abort();
  }, []);

  return <>
    <header className="page-head"><h1 id="page-title" tabIndex={-1}>Hola, {nombre}</h1></header>
    <AvisosDeVencimiento destinatario="entrenador" />
    {pendientes.length > 0 &&
      <Aviso
        tono="atencion"
        titulo={pendientes.length === 1 ? '1 alumno necesita que completes su plan' : `${pendientes.length} alumnos necesitan que completes su plan`}
      >
        <ul className="pendientes-del-entrenador">
          {pendientes.map(({ alumno, textos }) =>
            <li key={alumno.id}>
              <button type="button" className="text-button" onClick={() => alNavegar({ pantalla: 'alumno', alumnoId: alumno.id })}>
                {alumno.nombre} {alumno.apellido}
              </button>
              <span className="row-meta">{textos.join(' · ')}</span>
            </li>)}
        </ul>
      </Aviso>}
    <div className="enlaces-de-inicio">
      <button type="button" className="fila-de-rutina" onClick={() => alNavegar({ pantalla: 'alumnos' })}>
        <span className="row-copy">
          <span className="row-title">Mis alumnos</span>
          <span className="row-meta">Planes y rutinas</span>
        </span>
        <Icono nombre="flecha" />
      </button>
      <button type="button" className="fila-de-rutina" onClick={() => alNavegar({ pantalla: 'solicitudes' })}>
        <span className="row-copy">
          <span className="row-title">Solicitudes</span>
          <span className="row-meta">Vinculación con alumnos</span>
        </span>
        <Icono nombre="flecha" />
      </button>
    </div>
  </>;
}

/** Cruza los faltantes con los nombres; solo muestra lo que el entrenador puede resolver. */
function unirPendientes(alumnos: AlumnoAsignado[], faltantes: DatosFaltantesDelAlumno[]): PendienteDelEntrenador[] {
  return faltantes.flatMap(dato => {
    const alumno = alumnos.find(candidato => candidato.id === dato.alumnoId);
    if (!alumno) return [];
    const textos = textosDeDatosFaltantes(dato).filter(texto => texto.delEntrenador).map(texto => texto.texto);
    return [{ alumno, textos }];
  });
}
