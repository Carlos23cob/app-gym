# ESTADO de APP GYM

- Versión: v0.7 (caché app-gym-v8)
- Hecho: base visual y PWA, ejercicios, registros de series, planes con semanas y días, registro de series desde cada día del plan, copias de datos.
- Plan = Entrenamiento con nombre > Semanas (1-12) > Días (1-7 por semana) > Ejercicios ordenados. Cada día tiene tipo (Full body, Empuje, Tirón, Pierna, Torso).
- Desde un día: cada ejercicio muestra su último registro y el botón "Registrar series" abre la ficha del ejercicio para añadir, editar y borrar series.
- Los registros son del ejercicio (no del día): se ven igual desde la pestaña Ejercicios y desde cualquier plan.
- Tipos de serie: Calent., Aprox., Hpf.RIR.3, Hpf.RIR.2, Hpf.RIR.1, Hpf.RIR.0, Fuerza Max., Isométrico, Potencia, Fallo, Drop-set.
- JSON (formato 4) incluye ejercicios, registros y planes. Importar JSON sustituye los datos actuales, con aviso.
- Pendiente: gráficas, volumen, mejores marcas, filtros por fecha, sincronización.
