# ESTADO de APP GYM

- Versión: v0.8 (caché app-gym-v9)
- Hecho: base visual y PWA, ejercicios, registros de series, planes con semanas y días, registro de series desde cada día del plan, copias de datos.
- Tipos de serie (con rango de repeticiones orientativo entre paréntesis): Calent. (8-12), Aprox. (3-5), Hpf.RIR.3 (8-12), Hpf.RIR.2 (8-12), Hpf.RIR.1 (8-12), Hpf.RIR.0 (8-12), Fuerza Max. (3-5), Prueb.F.Max. (1), Isométrico, Potencia, Fallo (8-15), Drop-set.
- Al abrir la app, los registros guardados con los nombres antiguos (por ejemplo "Hpf.RIR.2") se renombran solos a los nuevos. Importar copias JSON antiguas también los actualiza.
- Plan = Entrenamiento > Semanas (1-12) > Días (1-7 por semana) > Ejercicios. Cada día tiene tipo (Full body, Empuje, Tirón, Pierna, Torso).
- Los registros son del ejercicio (no del día): se ven igual desde Ejercicios y desde cualquier plan.
- JSON (formato 4) incluye ejercicios, registros y planes. Importar JSON sustituye los datos actuales, con aviso.
- Pendiente: gráficas, volumen, mejores marcas, filtros por fecha, sincronización.
