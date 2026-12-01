# ESTADO de NEMEA (antes APP GYM)

- Versión: v1.5 (caché app-gym-v19)
- Hecho: base visual y PWA, ejercicios con familias, registros de series (repeticiones o segundos), planes con tipo, semanas, días y notas, categoría de cada ejercicio por día, radar pentagonal del plan, copias de datos.
- Familias de ejercicio: Muscular (14 grupos + tipo de carga), Movilidad (8 zonas), Flexibilidad (11 zonas).
- Tipos de serie Muscular (14): Calent. (8-12), Aprox. (3-5), Hpf.RIR.3/2/1/0 (8-12), Fuerza Max. (3-5), Prueb.F.Max. (1), Resist. (15-20), Isométrico, Potencia, Pliométrica, Fallo (8-15), Drop-set. Movilidad: Calentamiento, Descarga. Flexibilidad: Flexibilidad.
- Tiempo: Flexibilidad y series Isométrico se registran en segundos. El resto, en repeticiones.
- Tipo de plan: Muscular, Movilidad o Flexibilidad (etiqueta). Notas por semana (vista del plan) y por día (dentro del día).
- Categoría del ejercicio en el día (solo ejercicios Muscular): Pot.-Plio, Isométrico, Resistencia, Hipertrófica, Fuerza Máxima. Por defecto "Sin categoría" (no cuenta en el radar). Se guarda en dia.categorias { idEjercicio: categoría }.
- Radar del plan (al final de la vista del plan): pentágono con los 5 grupos; la escala llega hasta el grupo con más ejercicios; cada aparición de un ejercicio en un día cuenta una vez. Lista con número y porcentaje de cada categoría, aviso de ejercicios sin categoría y contador de ejercicios de Movilidad y Flexibilidad. Calentamiento y aproximación no entran.
- JSON (formato 7) incluye ejercicios con familia, registros, planes con tipo, notas y categorías.
- Estadísticas por ejercicio (v1.2.1): gráfica de dos líneas (peso y repeticiones o segundos), un punto por día con el valor más alto. Filtro por tipo de serie agrupado (Hipertrofia = Hpf.RIR+Fallo+Drop-set; Resistencia; Fuerza máxima = Aprox.+Fuerza Max.+Prueb.F.Max.; Isométrico; Potencia y pliométrica; Calentamiento; Movilidad; Flexibilidad) y por fechas. Visible en la ficha y con "Ver gráficas" dentro de cada día del plan.
- PDF del plan (v1.3.1) y PDF del ejercicio (v1.4): PDF creado por la propia app (sin imprimir), funciona en cualquier navegador. El del ejercicio lleva una gráfica por tipo de serie (sin Calentamiento), mejores marcas e historial completo. Cabecera con NEMEA y el león.
- Nombre y marca (v1.5): la app se llama NEMEA (león de Nemea). Cabecera: texto NEMEA seguido de la imagen del león (icons/leon.png, blanco sobre transparente). Icono instalable: palabra NEMEA blanca sobre fondo negro (icon-192, icon-512, icon-maskable-512). Manifest con name/short_name NEMEA.
- Tema (v1.5): fondos negros y grises iguales; acento ROJO (#ef4444 texto/líneas, #dc2626 botones principales con texto blanco); texto blanco. Gráficas: peso en rojo y repeticiones/segundos en blanco. Radar y PDF con la misma paleta.
- Nombres internos que NO se cambian (para no perder datos ni romper copias): base de datos IndexedDB "app-gym", identificador "APP GYM" dentro de las copias JSON, y la carpeta/URL de GitHub app-gym. Archivos descargados: nemea-*.
- Nota: el color de "Borrar" (#f87171) es rojo claro y se parece al acento.
- Plan de versiones pendientes:
  - Sin más versiones planificadas. Ideas: modo "Entrenar hoy", rellenar con la serie anterior, recordatorio de copia JSON, récords/1RM. Sincronización móvil-PC: se hace a mano con JSON.
