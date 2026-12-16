import type { ReactNode } from 'react';

export type TonoDeAviso = 'informacion' | 'atencion';

/**
 * Aviso en línea, visible mientras la situación siga: explica qué falta y ofrece el paso siguiente.
 * A diferencia de AvisoFlotante, no desaparece solo. El tono lo marca el borde y el título, nunca solo el color.
 */
export function Aviso({ tono = 'informacion', titulo, children, accion }: {
  tono?: TonoDeAviso;
  titulo: string;
  children?: ReactNode;
  accion?: ReactNode;
}) {
  return <div className={'aviso aviso-' + tono}>
    <p className="titulo-del-aviso">{tono === 'atencion' && <span className="sr-only">Atención: </span>}{titulo}</p>
    {children && <div className="texto-del-aviso">{children}</div>}
    {accion && <div className="accion-del-aviso">{accion}</div>}
  </div>;
}
