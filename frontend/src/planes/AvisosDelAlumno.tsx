import { Aviso } from '../interfaz/Aviso.tsx';
import type { AvisoDelAlumno } from './avisos-del-alumno.ts';

/** Lleva el foco al campo que hay que completar, para no tener que buscarlo en la pantalla. */
function irAlCampo(id: string) {
  const campo = document.getElementById(id);
  campo?.scrollIntoView({ block: 'center' });
  campo?.focus();
}

function accionDelAviso({ destino }: AvisoDelAlumno, alIrAEntrenadores: () => void) {
  if (destino?.tipo === 'entrenadores') {
    return <button type="button" className="primary" onClick={alIrAEntrenadores}>Ver entrenadores</button>;
  }

  if (destino?.tipo === 'campo') {
    return <button type="button" className="secondary" onClick={() => irAlCampo(destino.id)}>{destino.etiqueta}</button>;
  }

  return undefined;
}

/** Lista de lo que le falta al alumno para entrenar, cada aviso con su paso siguiente. */
export function AvisosDelAlumno({ avisos, alIrAEntrenadores }: {
  avisos: AvisoDelAlumno[];
  alIrAEntrenadores: () => void;
}) {
  if (avisos.length === 0) {
    return null;
  }

  return <div className="avisos" aria-label="Para empezar a entrenar">
    {avisos.map(aviso => <Aviso
      key={aviso.clave}
      tono={aviso.destino ? 'atencion' : 'informacion'}
      titulo={aviso.titulo}
      accion={accionDelAviso(aviso, alIrAEntrenadores)}
    >
      <p>{aviso.texto}</p>
    </Aviso>)}
  </div>;
}
