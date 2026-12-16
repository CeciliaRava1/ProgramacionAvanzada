import { useEffect, useState } from 'react';
import { consultarAlertas, type AlertaDeVencimiento } from './alertas.ts';
import { mensajeDeAlerta, type DestinatarioDeAlerta } from './mensaje-de-alerta.ts';

/** US-43 y US-44: muestra los avisos de vencimiento del plan al ingresar y al volver a la pestaña. */
export function AvisosDeVencimiento({ destinatario }: { destinatario: DestinatarioDeAlerta }) {
  const [alertas, setAlertas] = useState<AlertaDeVencimiento[]>([]);
  const [fallo, setFallo] = useState(false);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const controlador = new AbortController();

    async function cargar() {
      try {
        const valor = await consultarAlertas(controlador.signal);

        if (!controlador.signal.aborted) {
          setAlertas(valor);
          setFallo(false);
        }
      } catch {
        if (!controlador.signal.aborted) {
          setFallo(true);
        }
      }
    }

    void cargar();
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

  if (fallo && alertas.length === 0) {
    return <p className="notice muted small">No se pudieron consultar los avisos de vencimiento.</p>;
  }

  if (alertas.length === 0) {
    return null;
  }

  return <ul role="status" aria-label="Avisos de vencimiento" className="notice">
    {alertas.map(alerta =>
      <li key={alerta.id} className={alerta.tipo === 'vencido' ? 'text-danger' : undefined}>{mensajeDeAlerta(alerta, destinatario)}</li>)}
  </ul>;
}
