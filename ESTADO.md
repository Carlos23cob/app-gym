# ESTADO de APP GYM

- Versión: v0.5.1 (caché app-gym-v6)
- Hecho: base visual y PWA, ejercicios, registros de series, entrenamientos por semana y día, copias de datos.
- Tipos de serie: Calent., Aprox., Hpf.RIR.3, Hpf.RIR.2, Hpf.RIR.1, Hpf.RIR.0, Fuerza Max., Isométrico, Potencia, Fallo, Drop-set.
- Tipos de entrenamiento: Full body, Empuje, Tirón, Pierna, Torso. Semanas 1-6, días 1-7.
- Entrenamientos: crear, editar, duplicar, borrar, añadir/quitar/reordenar ejercicios.
- v0.5.1: el service worker busca primero la versión nueva en internet; se corrigen los saltos de línea de los avisos; la base de datos cierra conexiones para que la actualización no se bloquee.
- JSON incluye ejercicios, registros y entrenamientos. Importar JSON sustituye los datos actuales, con aviso.
- Pendiente (v0.6): registrar desde un entrenamiento, último registro dentro del entrenamiento. Después: gráficas, volumen, mejores marcas, sincronización.
