import { useState, type FormEvent } from 'react';
import { Icono } from '../interfaz/Icono.tsx';
import {
  formatearTiempoDeDescanso, interpretarTiempoDeDescanso, obtenerErroresDeEjercicioDeRutina,
  type Ejercicio, type EjercicioDeRutina, type DatosDeEjercicioDeRutina, type ErroresDeEjercicioDeRutina,
} from './ejercicios-de-rutina.ts';
import { CAMPOS_POR_TIPO, LIMITES, type CampoDePrescripcion, type TipoDeMedicion } from './limites-de-prescripcion.ts';
import { opcionesDeDia, validarDiaDeRutina } from './dias-de-rutina.ts';

type Campo = CampoDePrescripcion;
const ETIQUETAS: Record<Campo, string> = {
  cantidadDeSeries: 'Series',
  repeticionesRecomendadas: 'Repeticiones',
  duracionRecomendadaEnSegundos: 'Duración (segundos)',
  pesoRecomendadoKg: 'Peso (kg)',
  descansoEnSegundos: 'Descanso entre series',
  rirRecomendado: 'RIR',
};
const AYUDAS: Partial<Record<Campo, string>> = {
  duracionRecomendadaEnSegundos: 'Segundos',
  descansoEnSegundos: 'Minutos:segundos',
  rirRecomendado: 'Repeticiones en reserva',
};
const OPCIONES_DE_TIPO: { valor: TipoDeMedicion; etiqueta: string }[] = [
  { valor: 'repeticiones', etiqueta: 'Por repeticiones' },
  { valor: 'duracion', etiqueta: 'Por tiempo' },
];

const textoOpcional = (valor: number | null | undefined) => valor == null ? '' : String(valor);

export function EditorDeEjercicioDeRutina({ ejercicio, elemento, diasDeEntrenamiento, guardando, bloqueado, error, alVolver, alGuardar }: {
  ejercicio: Ejercicio;
  elemento?: EjercicioDeRutina;
  diasDeEntrenamiento: number;
  guardando: boolean;
  bloqueado: boolean;
  error: string;
  alVolver: () => void;
  alGuardar: (datos: DatosDeEjercicioDeRutina) => Promise<void>;
}) {
  const [dia, setDia] = useState<number>(elemento?.dia ?? 1);
  const [tipo, setTipo] = useState<TipoDeMedicion>(elemento?.tipoDeMedicion ?? 'repeticiones');
  const [datos, setDatos] = useState<Record<Campo, string>>({
    cantidadDeSeries: textoOpcional(elemento?.cantidadDeSeries),
    repeticionesRecomendadas: textoOpcional(elemento?.repeticionesRecomendadas),
    duracionRecomendadaEnSegundos: textoOpcional(elemento?.duracionRecomendadaEnSegundos),
    pesoRecomendadoKg: textoOpcional(elemento?.pesoRecomendadoKg).replace('.', ','),
    descansoEnSegundos: elemento?.descansoEnSegundos == null ? '' : formatearTiempoDeDescanso(elemento.descansoEnSegundos),
    rirRecomendado: textoOpcional(elemento?.rirRecomendado),
  });
  const [errores, setErrores] = useState<ErroresDeEjercicioDeRutina>({});

  function interpretarDatos(): DatosDeEjercicioDeRutina {
    const numero = (valor: string) => valor.trim() ? Number(valor.replace(',', '.')) : NaN;
    const porRepeticiones = tipo === 'repeticiones';

    return {
      dia,
      tipoDeMedicion: tipo,
      cantidadDeSeries: numero(datos.cantidadDeSeries),
      repeticionesRecomendadas: porRepeticiones ? numero(datos.repeticionesRecomendadas) : null,
      duracionRecomendadaEnSegundos: porRepeticiones ? null : numero(datos.duracionRecomendadaEnSegundos),
      pesoRecomendadoKg: porRepeticiones && datos.pesoRecomendadoKg.trim() ? numero(datos.pesoRecomendadoKg) : null,
      descansoEnSegundos: datos.descansoEnSegundos.trim() ? interpretarTiempoDeDescanso(datos.descansoEnSegundos) : null,
      rirRecomendado: datos.rirRecomendado.trim() ? numero(datos.rirRecomendado) : null,
    };
  }

  function erroresDeCampo(valores: DatosDeEjercicioDeRutina) {
    const invalidos = obtenerErroresDeEjercicioDeRutina(valores);
    const errorDeDia = validarDiaDeRutina(valores.dia, diasDeEntrenamiento);

    if (errorDeDia) {
      invalidos.dia = errorDeDia;
    }

    if (Number.isNaN(valores.descansoEnSegundos)) {
      invalidos.descansoEnSegundos = 'Usá minutos:segundos, por ejemplo 1:30.';
    }

    return invalidos;
  }

  function cambiarTipo(nuevo: TipoDeMedicion) {
    setTipo(nuevo);
    setErrores({});
  }

  function ajustar(campo: Campo, direccion: number) {
    if (guardando || bloqueado) {
      return;
    }

    const valores = interpretarDatos(),
      invalidos = erroresDeCampo(valores);

    if (datos[campo].trim() && invalidos[campo]) {
      setErrores({ [campo]: invalidos[campo] });
      document.getElementById('ejercicio-' + campo)?.focus();

      return;
    }

    const { minimo, maximo } = LIMITES[campo];
    const actual = datos[campo].trim() ? valores[campo] ?? 0 : 0;
    const paso = campo === 'descansoEnSegundos' ? 15 : 1;
    const siguiente = Math.max(minimo, Math.min(maximo, Math.round((actual + direccion * paso) * 100) / 100));
    setDatos(valor => ({ ...valor, [campo]: campo === 'descansoEnSegundos' ? formatearTiempoDeDescanso(siguiente) : String(siguiente).replace('.', ',') }));
    setErrores(valor => ({ ...valor, [campo]: undefined }));
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault();

    if (guardando || bloqueado) {
      return;
    }

    const interpretados = interpretarDatos(),
      invalidos = erroresDeCampo(interpretados);
    setErrores(invalidos);

    if (Object.keys(invalidos).length) {
      document.getElementById('ejercicio-' + Object.keys(invalidos)[0])?.focus();

      return;
    }

    await alGuardar(interpretados);
  }

  return <section aria-label="Indicaciones del ejercicio">
    <p className="muted small">{ejercicio.parteDelCuerpo} · {ejercicio.musculoObjetivo} · {ejercicio.equipamiento}</p>
    <details className="descripcion-del-ejercicio">
      <summary><Icono nombre="flecha" />Cómo se realiza</summary>
      <p>{ejercicio.instrucciones}</p>
    </details>
    <form onSubmit={enviar} noValidate className="edit-form" aria-busy={guardando}>
      <fieldset disabled={guardando || bloqueado}>
        <legend className="sr-only">Indicaciones</legend>
        <p className="ayuda-de-obligatorios">* Series y {tipo === 'repeticiones' ? 'repeticiones' : 'duración'} obligatorias.</p>
        <div className="campo-del-ejercicio">
          <label htmlFor="ejercicio-dia">Día de la rutina <span aria-hidden="true">*</span></label>
          <select
            id="ejercicio-dia"
            name="dia"
            required
            className="field"
            value={dia}
            onChange={evento => {
              setDia(Number(evento.target.value));
              setErrores(valor => ({ ...valor, dia: undefined }));
            }}
            aria-invalid={Boolean(errores.dia)}
            aria-describedby={errores.dia ? 'ejercicio-dia-error' : undefined}
          >
            {opcionesDeDia(diasDeEntrenamiento).map(opcion => <option key={opcion} value={opcion}>Día {opcion}</option>)}
          </select>
          {errores.dia && <p id="ejercicio-dia-error" className="field-error">{errores.dia}</p>}
        </div>
        <fieldset className="tipo-de-medicion">
          <legend>Se mide</legend>
          <div className="opciones-de-casillas">
            {OPCIONES_DE_TIPO.map(opcion => <label key={opcion.valor} className="opcion-de-casilla">
              <input
                type="radio"
                name="tipoDeMedicion"
                value={opcion.valor}
                checked={tipo === opcion.valor}
                onChange={() => cambiarTipo(opcion.valor)}
              />
              {opcion.etiqueta}
            </label>)}
          </div>
        </fieldset>
        <div className="campos-del-ejercicio">
          {CAMPOS_POR_TIPO[tipo].map(campo => {
            const obligatorio = !LIMITES[campo].opcional;
            const etiqueta = ETIQUETAS[campo];
            const ayuda = AYUDAS[campo];
            const esDescanso = campo === 'descansoEnSegundos';

            return <div
              key={campo}
              className={'campo-del-ejercicio' + (esDescanso ? ' descanso' : campo === 'rirRecomendado' ? ' rir' : '')}
            >
              <label htmlFor={'ejercicio-' + campo}>
                {etiqueta}
                {obligatorio && <span aria-hidden="true"> *</span>}
              </label>
              <div className="selector-numerico">
                <button
                  type="button"
                  onClick={() => ajustar(campo, -1)}
                  aria-label={esDescanso ? 'Restar 15 segundos de descanso' : 'Disminuir ' + etiqueta}
                >
                  {esDescanso ? '−15 s' : '−'}
                </button>
                <input
                  id={'ejercicio-' + campo}
                  name={campo}
                  required={obligatorio}
                  placeholder="—"
                  type="text"
                  inputMode={esDescanso ? 'text' : campo === 'pesoRecomendadoKg' ? 'decimal' : 'numeric'}
                  value={datos[campo]}
                  onChange={evento => {
                    setDatos(valor => ({ ...valor, [campo]: evento.target.value }));
                    setErrores(valor => ({ ...valor, [campo]: undefined }));
                  }}
                  aria-invalid={Boolean(errores[campo])}
                  aria-describedby={[ayuda ? 'ejercicio-' + campo + '-ayuda' : '', errores[campo] ? 'ejercicio-' + campo + '-error' : ''].filter(Boolean).join(' ') || undefined}
                />
                <button
                  type="button"
                  onClick={() => ajustar(campo, 1)}
                  aria-label={esDescanso ? 'Agregar 15 segundos de descanso' : 'Aumentar ' + etiqueta}
                >
                  {esDescanso ? '+15 s' : '+'}
                </button>
              </div>
              {ayuda && <p id={'ejercicio-' + campo + '-ayuda'} className="field-hint">{ayuda}</p>}
              {errores[campo] && <p id={'ejercicio-' + campo + '-error'} className="field-error">{errores[campo]}</p>}
            </div>;
          })}
        </div>
      </fieldset>
      {error && <p role="alert" className="notice text-danger">{error}</p>}
      <div className="form-actions">
        <button type="button" className="secondary" disabled={guardando} onClick={alVolver}>Cancelar</button>
        <button type="submit" className="primary" disabled={guardando || bloqueado}>
          {guardando ? 'Guardando…' : elemento ? 'Guardar indicaciones' : 'Agregar a la rutina'}
        </button>
      </div>
    </form>
  </section>;
}
