# ESTADO de APP GYM

- Versión: v1.2.1 (caché app-gym-v14)
- Hecho: base visual y PWA, ejercicios con familias, registros de series (repeticiones o segundos), planes con tipo, semanas, días y notas, categoría de cada ejercicio por día, radar pentagonal del plan, copias de datos.
- Familias de ejercicio: Muscular (14 grupos + tipo de carga), Movilidad (8 zonas), Flexibilidad (11 zonas).
- Tipos de serie Muscular (14): Calent. (8-12), Aprox. (3-5), Hpf.RIR.3/2/1/0 (8-12), Fuerza Max. (3-5), Prueb.F.Max. (1), Resist. (15-20), Isométrico, Potencia, Pliométrica, Fallo (8-15), Drop-set. Movilidad: Calentamiento, Descarga. Flexibilidad: Flexibilidad.
- Tiempo: Flexibilidad y series Isométrico se registran en segundos. El resto, en repeticiones.
- Tipo de plan: Muscular, Movilidad o Flexibilidad (etiqueta). Notas por semana (vista del plan) y por día (dentro del día).
- Categoría del ejercicio en el día (solo ejercicios Muscular): Pot.-Plio, Isométrico, Resistencia, Hipertrófica, Fuerza Máxima. Por defecto "Sin categoría" (no cuenta en el radar). Se guarda en dia.categorias { idEjercicio: categoría }.
- Radar del plan (al final de la vista del plan): pentágono con los 5 grupos; la escala llega hasta el grupo con más ejercicios; cada aparición de un ejercicio en un día cuenta una vez. Lista con número y porcentaje de cada categoría, aviso de ejercicios sin categoría y contador de ejercicios de Movilidad y Flexibilidad. Calentamiento y aproximación no entran.
- JSON (formato 7) incluye ejercicios con familia, registros, planes con tipo, notas y categorías.
- Estadísticas por ejercicio (v1.2.1): gráfica única con dos líneas (peso verde, repeticiones o segundos azul; ambos ejes con escala ajustada, pueden salir decimales en el eje), un punto por día con el valor más alto. Filtro por grupo de tipo de serie (Hipertrofia = Hpf.RIR+Fallo+Drop-set; Resistencia; Fuerza máxima = Aprox.+Fuerza Max.+Prueb.F.Max.; Isométrico; Potencia y pliométrica; Calentamiento; Movilidad; Flexibilidad) y de fechas. Se ve en la ficha del ejercicio y, con el botón "Ver gráficas", dentro de cada ejercicio de un día del plan.
- Plan de versiones pendientes:
  - v1.3: PDF del plan (con notas, categorías y radar).
  - v1.4: PDF por ejercicio con gráficas.
