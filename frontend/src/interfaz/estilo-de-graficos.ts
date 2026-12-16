import type { CSSProperties } from 'react';

/** El tooltip de Recharts usa estilos en línea: se toman los colores del tema para que respete claro y oscuro. */
export const estiloDelTooltip: CSSProperties = {
  background: 'var(--color-panel)',
  border: '1px solid var(--color-edge)',
  borderRadius: 8,
  color: 'var(--color-body)',
  fontSize: 14,
};

export const ALTO_DEL_GRAFICO = 240;
