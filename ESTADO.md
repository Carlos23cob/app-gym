# ESTADO de APP GYM

- Versión: v0.6 (caché app-gym-v7)
- Hecho: base visual y PWA, ejercicios, registros de series, planes de entrenamiento con semanas y días, copias de datos.
- Plan = Entrenamiento con nombre > Semanas (1-12) > Días (1-7 por semana, distinto en cada semana) > Ejercicios ordenados.
- Cada día tiene un tipo: Full body, Empuje, Tirón, Pierna, Torso.
- Se pueden editar el número de semanas y de días de un plan ya creado (avisa si se quitan días con ejercicios).
- Tipos de serie: Calent., Aprox., Hpf.RIR.3, Hpf.RIR.2, Hpf.RIR.1, Hpf.RIR.0, Fuerza Max., Isométrico, Potencia, Fallo, Drop-set.
- JSON (formato 4) incluye ejercicios, registros y planes. Importar JSON sustituye los datos actuales, con aviso.
- Los entrenamientos sueltos de prueba de la v0.5 se descartan al actualizar. Ejercicios y registros se conservan.
- Pendiente (v0.7): registrar series desde un día del plan y ver el último registro de cada ejercicio dentro del día. Después: gráficas, volumen, mejores marcas, sincronización.
