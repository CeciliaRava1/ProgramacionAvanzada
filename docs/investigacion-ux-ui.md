# Investigación de UX/UI aplicada a GymHelper

Este documento reúne los principios de usabilidad que guían el rediseño de la interfaz y, para cada uno, el cambio concreto que lo aplica en la aplicación.

Criterio general, alineado con la primera ley de la materia ("cero estética, 100 % UX"): **no se cambia la paleta de colores**. El trabajo se concentra en que el usuario entienda dónde está, qué le falta y qué hacer después, y en que los datos se lean sin esfuerzo.

## 1. Fuentes

| Fuente | Qué aporta |
|---|---|
| [10 heurísticas de usabilidad, Nielsen Norman Group](https://www.nngroup.com/articles/ten-usability-heuristics/) | Marco general para evaluar la interfaz. |
| [WCAG 2.2, W3C](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/) y [resumen de WebAIM](https://webaim.org/standards/wcag/wcag22) | Accesibilidad: tamaño mínimo de los objetivos táctiles, foco visible, color no como único indicador. |
| [Componente "Error message", GOV.UK Design System](https://design-system.service.gov.uk/components/error-message) y [Writing for user interfaces, GOV.UK](https://gov.uk/service-manual/design/writing-for-user-interfaces) | Cómo redactar mensajes de error y textos de ayuda. |
| [Empty states in complex applications, NN/g](https://nngroup.com/articles/empty-state-interface-design) | Qué mostrar cuando todavía no hay datos. |
| [Laws of UX](https://lawsofux.com/) | Ley de Fitts, ley de Hick, ley de Jakob y ley de proximidad. |
| [Choosing chart types, NN/g](https://www.nngroup.com/articles/choosing-chart-types/) | Qué gráfico usar según lo que se quiere mostrar. |

## 2. Principios y cómo se aplican

### 2.1 Visibilidad del estado del sistema (Nielsen 1)

El usuario siempre debe saber qué está pasando y qué resultado tuvo su última acción.

- Cada consulta muestra "Consultando…" mientras carga, y un error con botón **Reintentar** si falla.
- Después de guardar, se confirma con un mensaje en el lugar de la acción ("Fecha de inicio guardada").
- **Aplicación nueva:** un panel de **avisos de datos faltantes** al entrar, que le dice a cada rol qué le falta completar (ver 2.6).

### 2.2 Lenguaje del usuario (Nielsen 2)

Se usan palabras del gimnasio, no términos internos: "días por semana", "repeticiones en reserva (RIR)", "plan vencido". Las fechas se escriben `dd/mm/aaaa`, como se usan en Argentina, sin depender del idioma del navegador.

### 2.3 Control y libertad (Nielsen 3)

- Toda acción destructiva (eliminar una rutina, finalizar una vinculación, dar de baja una cuenta) pide confirmación en un diálogo que se puede cancelar.
- Los formularios de edición tienen siempre **Cancelar** junto a **Guardar**.

### 2.4 Consistencia (Nielsen 4, ley de Jakob)

Los usuarios esperan que la aplicación se comporte como otras que ya conocen.

- **Un solo sistema de espaciado:** una escala de múltiplos de 4 px (4, 8, 12, 16, 24, 32) usada en todas las pantallas, en lugar de valores sueltos.
- **Una sola jerarquía de botones:** primario (la acción principal, una por pantalla), secundario y de texto.
- **Mismo lugar para lo mismo:** el título arriba, los avisos debajo del título y las acciones al final del formulario.

### 2.5 Prevención de errores (Nielsen 5) y mensajes de error (Nielsen 9, GOV.UK)

- Se valida en el frontend **y** en el backend (regla de la materia). El frontend evita el viaje al servidor y el backend es la garantía final.
- Los mensajes dicen qué pasó y cómo arreglarlo, con los valores permitidos: "Ingresá entre 0 y 20 repeticiones", y no "Valor inválido".
- No se repite en el error lo que ya dice la ayuda del campo.
- El error se muestra junto al campo, el campo se marca con `aria-invalid` y el foco va al primer campo con error.
- El color nunca es el único indicador: el error siempre tiene texto.

### 2.6 Reconocer antes que recordar (Nielsen 6) y estados vacíos (NN/g)

Un estado vacío es una oportunidad para explicar el sistema y llevar al usuario a la próxima tarea. No debe decir solo "No hay datos".

- **Avisos de datos faltantes por rol**, cada uno con un enlace a la pantalla donde se completa:
  - **Alumno:** no tiene entrenador, no eligió los días por semana, no definió la fecha de inicio, su plan no tiene rutina.
  - **Entrenador:** alumnos sin plan, planes sin rutina, días de la rutina sin ejercicios.
  - **Administrador:** cuentas sin DNI o sin fecha de nacimiento.
- Las métricas vacías explican cómo se generan: "Registrá tu primer entrenamiento para ver tu progreso", con un botón que lleva al registro.
- En el inicio de sesión se aclara que la contraseña del primer ingreso es el DNI.

### 2.7 Diseño minimalista (Nielsen 8) y ley de Hick

Cuantas más opciones hay a la vista, más tarda el usuario en decidir.

- Una acción primaria por pantalla.
- Los datos secundarios (por ejemplo, la tabla con los valores exactos de un gráfico) quedan a un clic, en "Ver como tabla".

### 2.8 Proximidad (Gestalt)

Los elementos cercanos se perciben como un grupo.

- Cada etiqueta queda pegada a su campo y bien separada del campo siguiente.
- Los grupos de campos (por ejemplo, las series de un ejercicio) llevan más separación entre grupo y grupo que dentro del grupo.

### 2.9 Accesibilidad y ley de Fitts (WCAG 2.2)

- **Objetivos táctiles de al menos 24 × 24 px** (criterio 2.5.8, nivel AA). Los botones principales usan 44 px de alto, porque se usan desde el celular en el gimnasio.
- **El foco nunca queda tapado** por otro contenido (criterio 2.4.11) y siempre es visible.
- Las acciones principales quedan cerca de donde termina la tarea, al final del formulario.

## 3. Gráficos de métricas

Según NN/g, en la gran mayoría de los casos alcanza con barras, líneas o dispersión. Las barras se comprenden mucho mejor que las tortas, y para mostrar una tendencia en el tiempo conviene la línea, con un marcador en cada dato registrado.

| Métrica | Pregunta que responde | Forma elegida |
|---|---|---|
| Evolución del peso por ejercicio | ¿Estoy levantando más? | Línea con marcadores, una por ejercicio |
| RIR por entrenamiento | ¿Qué tan cerca del fallo entreno? | Línea con marcadores |
| Asistencia semanal | ¿Cumplo los días que elegí? | Barras por semana con una línea de referencia en el objetivo |
| Cumplimiento del plan | ¿Cuánto de lo prescrito hice? | Número grande y barra de progreso hasta 100 % |
| Alumnos por entrenador (administrador) | ¿Cómo se reparten los alumnos? | Barras horizontales, ordenadas de mayor a menor |
| Series, repeticiones y RIR promedio | Resumen general | Números destacados, sin gráfico |

Reglas que se respetan en todos los gráficos:

- **Un solo eje vertical por gráfico.** Dos medidas de distinta escala van en dos gráficos.
- **Tooltip** al pasar el mouse o tocar un punto, con fecha y valor exacto.
- **Alternativa en tabla** ("Ver como tabla"), para lectores de pantalla y para quien necesite el número exacto.
- **El color no es el único código:** cada serie tiene nombre en la leyenda o en el propio gráfico.
- **Colores de la paleta actual**, validados para que se distingan en modo claro y oscuro.

## 4. Estructura del código (reglas de la materia)

- **Un componente por responsabilidad, cada uno en su archivo**, dentro del módulo al que pertenece. Por ejemplo, `entrenamientos/GraficoDeEvolucionDelPeso.tsx` y `entrenamientos/GraficoDeAsistenciaSemanal.tsx`.
- **Nombres sin "Y"** (principio de responsabilidad única): un componente calcula o muestra, no las dos cosas. La preparación de los datos para el gráfico va en funciones puras con sus tests (`datos-de-graficos.ts`), y el componente solo dibuja.
- **Los datos vienen del backend**: los gráficos y avisos usan las respuestas reales de la API, sin valores fijos en los componentes.
- **Props** para pasar los datos de un componente a otro, por ejemplo de `MetricasDeEntrenamiento` a cada gráfico.
