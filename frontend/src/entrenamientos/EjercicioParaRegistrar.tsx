import { useEffect, useRef, useState, type FormEvent } from 'react';
import { EjercicioDelFormulario } from './EjercicioDelFormulario.tsx';
import { ErrorDeEntrenamiento, guardarEjercicioDelDia } from './entrenamientos.ts';
import {
  conPrefijoDeEjercicio, construirCuerpoDeEjercicio, serieVacia, validarEjercicio, type BorradorDeEjercicio, type CampoDeSerie,
} from './series-realizadas.ts';

export type EstadoDelEjercicio = 'sin-guardar' | 'guardando' | 'guardado' | 'con-cambios';

const TEXTO_DEL_ESTADO: Record<EstadoDelEjercicio, string> = {
  'sin-guardar': 'Sin guardar',
  guardando: 'Guardando…',
  guardado: 'Guardado',
  'con-cambios': 'Tenés cambios sin guardar',
};

/** US-37: un ejercicio del día con sus series y su propio botón de guardar. */
export function EjercicioParaRegistrar({ indice, dia, inicial, yaGuardado, alCambiarEstado }: {
  indice: number;
  dia: number;
  inicial: BorradorDeEjercicio;
  yaGuardado: boolean;
  alCambiarEstado: (id: number, estado: EstadoDelEjercicio) => void;
}) {
  const [ejercicio, setEjercicio] = useState(inicial);
  const [estado, setEstado] = useState<EstadoDelEjercicio>(yaGuardado ? 'guardado' : 'sin-guardar');
  const [errores, setErrores] = useState<Record<string, string>>({});
  const [mensaje, setMensaje] = useState('');
  const operacion = useRef<AbortController | null>(null);

  useEffect(() => alCambiarEstado(inicial.id, estado), [alCambiarEstado, inicial.id, estado]);
  useEffect(() => () => operacion.current?.abort(), []);

  function cambiar(cambio: (valor: BorradorDeEjercicio) => BorradorDeEjercicio) {
    setEjercicio(cambio);
    setEstado(valor => valor === 'guardado' || valor === 'con-cambios' ? 'con-cambios' : 'sin-guardar');
  }

  function cambiarSerie(numero: number, campo: CampoDeSerie, texto: string) {
    cambiar(valor => ({ ...valor, series: valor.series.map((serie, posicion) => posicion === numero ? { ...serie, [campo]: texto } : serie) }));
    setErrores(valor => {
      const { [`ejercicios.${indice}.series.${numero}.${campo}`]: _descartado, ...resto } = valor;
      return resto;
    });
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();

    if (operacion.current) {
      return;
    }

    const encontrados = conPrefijoDeEjercicio(validarEjercicio(ejercicio), indice);
    setErrores(encontrados);
    setMensaje(Object.keys(encontrados).length ? 'Revisá los datos marcados.' : '');

    if (Object.keys(encontrados).length) {
      return;
    }

    const anterior = estado;
    const controlador = new AbortController();
    operacion.current = controlador;
    setEstado('guardando');

    try {
      await guardarEjercicioDelDia(dia, ejercicio.id, construirCuerpoDeEjercicio(ejercicio), controlador.signal);

      if (!controlador.signal.aborted) {
        setEstado('guardado');
      }
    } catch (falla: unknown) {
      if (!controlador.signal.aborted) {
        const error = falla instanceof ErrorDeEntrenamiento ? falla : new ErrorDeEntrenamiento('No se pudo guardar el ejercicio. Intentá nuevamente.');
        // El servidor devuelve 'series.0.pesoKg'; el formulario las marca con el índice de este ejercicio.
        const { dia: errorDeDia, ejercicioDeRutinaId: errorDeEjercicio, ...deSeries } = error.campos;
        setErrores(conPrefijoDeEjercicio(deSeries, indice));
        setMensaje(errorDeDia ?? errorDeEjercicio ?? error.message);
        setEstado(anterior === 'guardado' ? 'con-cambios' : anterior);
      }
    } finally {
      operacion.current = null;
    }
  }

  const guardando = estado === 'guardando';

  return <form onSubmit={guardar} noValidate className="ejercicio-para-registrar" aria-busy={guardando}>
    <fieldset disabled={guardando} className="form-fields">
      <legend className="sr-only">{ejercicio.nombre}</legend>
      <EjercicioDelFormulario
        indice={indice}
        ejercicio={ejercicio}
        errores={errores}
        alCambiarSerie={cambiarSerie}
        alAgregarSerie={() => cambiar(valor => ({ ...valor, series: [...valor.series, serieVacia()] }))}
        alQuitarSerie={() => cambiar(valor => ({ ...valor, series: valor.series.slice(0, -1) }))}
      />
    </fieldset>
    {mensaje && <p role="alert" className="field-error">{mensaje}</p>}
    <div className="guardado-del-ejercicio">
      <p role="status" className={'row-meta' + (estado === 'guardado' ? ' text-brand' : estado === 'con-cambios' ? ' falta' : '')}>
        {TEXTO_DEL_ESTADO[estado]}
      </p>
      <button type="submit" className={estado === 'guardado' ? 'secondary' : 'primary'} disabled={guardando || estado === 'guardado'}>
        {guardando ? 'Guardando…' : estado === 'sin-guardar' ? 'Guardar ejercicio' : estado === 'con-cambios' ? 'Guardar cambios' : 'Guardado'}
      </button>
    </div>
  </form>;
}
