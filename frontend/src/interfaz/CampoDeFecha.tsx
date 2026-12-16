import { useEffect, useState } from 'react';
import { aFechaIso, aFechaVisible, conBarras } from './fecha-visible.ts';

/** Campo de fecha que siempre se escribe DD/MM/AAAA, sin depender del idioma del navegador. Entrega AAAA-MM-DD. */
export function CampoDeFecha({ id, nombre, valor, alCambiar, autocompletado = 'off', invalido, descritoPor }: {
  id: string;
  nombre: string;
  valor: string;
  alCambiar: (valor: string) => void;
  autocompletado?: string;
  invalido?: boolean;
  descritoPor?: string;
}) {
  const [texto, setTexto] = useState(() => aFechaVisible(valor));

  // Si el formulario cambia el valor desde afuera (por ejemplo, al vaciarse), el texto lo acompaña.
  useEffect(() => {
    setTexto((actual) => aFechaIso(actual) === valor ? actual : aFechaVisible(valor));
  }, [valor]);

  return <input
    className="field"
    id={id}
    name={nombre}
    type="text"
    inputMode="numeric"
    placeholder="dd/mm/aaaa"
    maxLength={10}
    autoComplete={autocompletado}
    required
    value={texto}
    onChange={(evento) => {
      const nuevo = conBarras(evento.target.value);
      setTexto(nuevo);
      alCambiar(aFechaIso(nuevo));
    }}
    aria-invalid={invalido}
    aria-describedby={descritoPor}
  />;
}
