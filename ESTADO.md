# ESTADO de APP GYM

- Versión: v1.0 (caché app-gym-v11)
- Hecho: base visual y PWA, ejercicios con familias, registros de series (con repeticiones o segundos), planes con tipo, semanas, días y notas, registro de series desde cada día del plan, copias de datos.
- Familias de ejercicio: Muscular (14 grupos + tipo de carga), Movilidad (8 zonas), Flexibilidad (11 zonas).
- Tipos de serie Muscular (14): Calent. (8-12), Aprox. (3-5), Hpf.RIR.3/2/1/0 (8-12), Fuerza Max. (3-5), Prueb.F.Max. (1), Resist. (15-20), Isométrico, Potencia, Pliométrica, Fallo (8-15), Drop-set. Movilidad: Calentamiento, Descarga. Flexibilidad: Flexibilidad.
- Tiempo: los ejercicios de Flexibilidad y las series Isométrico se registran en segundos (campo "Tiempo en segundos") en lugar de repeticiones. Flexibilidad no pide peso. El resto usa repeticiones.
- Tipo de plan: Muscular, Movilidad o Flexibilidad (solo etiqueta; el plan admite cualquier ejercicio). Los planes anteriores pasan a Muscular.
- Notas: cada semana tiene su cuadro de notas en la vista del plan y cada día tiene su cuadro de notas dentro del día. Se guardan al salir del cuadro de texto.
- Plan = Entrenamiento > Semanas (1-12) > Días (1-7 por semana) > Ejercicios. Cada día tiene tipo (Full body, Empuje, Tirón, Pierna, Torso).
- JSON (formato 6) incluye ejercicios con familia, registros (con segundos) y planes (con tipo y notas). CSV de registros incluye la columna segundos.
- Plan de versiones pendientes:
  - v1.1: categoría del ejercicio dentro del día (Pot.-Plio, Isométrico, Resistencia, Hipertrófica, Fuerza Máxima), radar pentagonal del plan y contador de movilidad/flexibilidad.
  - v1.2: estadísticas por ejercicio y gráficas lineales (repeticiones o segundos).
  - v1.3: PDF del plan.
  - v1.4: PDF por ejercicio con gráficas.
