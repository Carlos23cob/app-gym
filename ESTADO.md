# ESTADO de APP GYM

- Versión: v0.9 (caché app-gym-v10)
- Hecho: base visual y PWA, ejercicios con familias, registros de series, planes con semanas y días, registro de series desde cada día del plan, copias de datos.
- Familias de ejercicio: Muscular (14 grupos + tipo de carga), Movilidad (zonas: tobillo, rodilla, cadera, espalda, hombro, codo, cuello, grupo mixto), Flexibilidad (zonas: gemelos, cuádriceps, abductor, aductor, glúteo, espalda, bíceps, tríceps, hombro, pecho, cuello).
- Tipos de serie Muscular (14): Calent. (8-12), Aprox. (3-5), Hpf.RIR.3/2/1/0 (8-12), Fuerza Max. (3-5), Prueb.F.Max. (1), Resist. (15-20), Isométrico, Potencia, Pliométrica, Fallo (8-15), Drop-set.
- Tipos de serie Movilidad: Calentamiento, Descarga. Flexibilidad: Flexibilidad.
- Los ejercicios anteriores a la v0.9 pasan solos a Muscular. Los registros guardados no cambian.
- Plan = Entrenamiento > Semanas (1-12) > Días (1-7 por semana) > Ejercicios. Cada día tiene tipo (Full body, Empuje, Tirón, Pierna, Torso).
- JSON (formato 5) incluye ejercicios con familia, registros y planes. CSV de ejercicios incluye la columna familia.
- Plan de versiones:
  - v1.0: campo Tiempo (segundos) en series (Flexibilidad e Isométrico), tipo de plan (Muscular/Movilidad/Flexibilidad), notas por semana y por día.
  - v1.1: categoría del ejercicio dentro del día (Pot.-Plio, Isométrico, Resistencia, Hipertrófica, Fuerza Máxima), radar pentagonal del plan y contador de movilidad/flexibilidad.
  - v1.2: estadísticas por ejercicio y gráficas lineales (repeticiones o segundos).
  - v1.3: PDF del plan.
  - v1.4: PDF por ejercicio con gráficas.
- Limitación actual (hasta v1.0): los ejercicios de Flexibilidad e Isométrico se registran con repeticiones (puedes poner 1) porque aún no existe el campo de segundos.
