// NEMEA v1.17 — Modelo de clasificación (versión interna 1).
// No escribe en IndexedDB, no modifica copias ni reclasifica históricos.
// Las proyecciones son ensayos de solo lectura; NO son copias JSON para importar.
const NEMEA_MODELO = (() => {
  'use strict';
  const VERSION = 1;
  const F = 'Fuerza', R = 'Resistencia', C = 'Coordinación y agilidad',
    M = 'Flexibilidad y movilidad', V = 'Velocidad y potencia';
  const clasificaciones = {
    [F]: {
      contexto: 'objetivo', tipos: {
        'Fuerza máxima': [], 'Hipertrofia': [], 'Resistencia muscular': [], 'Fuerza isométrica': []
      }
    },
    [R]: {
      contexto: 'disciplina', disciplinas: ['Carrera', 'Piscina', 'Bici'], tipos: {
        'Resistencia aeróbica': [
          'Activación aeróbica (Z1)', 'Continuo extensivo (Z2)', 'Continuo progresivo (Z2→Z4)',
          'Continuo variable (Z1–Z5)', 'Continuo de umbral (Z4)', 'Interválico de umbral (Z2–Z4)'
        ],
        'Potencia aeróbica': ['Intervalos largos (Z4–Z5 · 3–8 min)', 'Intervalos medios (Z4–Z5 · 1–3 min)', 'Intervalos cortos (Z4–Z5 · 15–60 s)'],
        'Resistencia anaeróbica': ['Series largas (45–90 s)', 'Series medias (20–45 s)', 'Series cortas (10–20 s)']
      }
    },
    [C]: { contexto: 'ficha', tipos: { 'Coordinación motriz': [], 'Equilibrio y propiocepción': [], 'Agilidad': [] } },
    [M]: { contexto: 'ficha', tipos: { 'Flexibilidad': [], 'Movilidad': ['Movilidad articular', 'Movilidad dinámica'] } },
    [V]: { contexto: 'ficha', tipos: {
      'Velocidad': ['Velocidad de reacción-aceleración', 'Velocidad con resistencia', 'Velocidad máxima'],
      'Potencia muscular': ['Lanzamientos explosivos', 'Levantamientos explosivos', 'Movimientos balísticos'],
      'Pliometría': ['Tobillo', 'Frenado', 'Propulsión', 'CEA reactivo']
    } }
  };
  const gruposZonas = [...new Set([
    'Bíceps','Espalda alta','Espalda dorsal','Pecho','Hombro','Hombro posterior','Trapecios','Tríceps',
    'Gemelo','Sóleo','Cuádriceps','Isquiotibial','Glúteo','Aductores','Abductores','Grupo mixto pierna','Abdominales',
    'Pie','Tobillo','Rodilla','Cuádriceps','Isquios','Cadera','Espalda','Hombro','Codo','Cuello','Grupo mixto',
    'Tobillo','Pie','Gemelos','Cuádriceps','Abductor','Aductor','Glúteo','Piramidal','Espalda','Bíceps','Tríceps','Hombro','Pecho','Cuello',
    'Mixto general'
  ])];
  const cargas = ['Barra','Mancuerna','Máquina','Polea','Peso corporal','Gomas','Lastre'];
  const objetivosAntiguos = {
    'Hipertrófica': 'Hipertrofia', 'Resistencia': 'Resistencia muscular',
    'Fuerza Máxima': 'Fuerza máxima', 'Isométrico': 'Fuerza isométrica'
  };
  const propio = (o,k) => Object.prototype.hasOwnProperty.call(o,k);
  const objeto = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const idValido = x => Number.isSafeInteger(x) && x > 0;
  function exigir(condicion, mensaje) { if (!condicion) throw new Error(mensaje); }
  function congelar(o) {
    Object.values(o).forEach(v => { if (v && typeof v === 'object') congelar(v); });
    return Object.freeze(o);
  }
  congelar(clasificaciones); Object.freeze(gruposZonas); Object.freeze(cargas);

  // Validación de altas FUTURAS. Fuerza no lleva objetivo fijo y Resistencia no es un ejercicio.
  // Los tipos y subtipos solo pueden proceder de los valores aprobados; no se imponen intensidades.
  function validarClasificacion(bloque, tipo = null, subtipo = null, contexto = 'ficha') {
    if (!propio(clasificaciones, bloque)) return false;
    const def = clasificaciones[bloque];
    if (contexto === 'ficha') {
      if (bloque === R) return false;
      if (bloque === F) return tipo === null && subtipo === null;
    } else if (contexto === 'objetivo') {
      if (bloque !== F && bloque !== R) return false;
    } else return false;
    if (!propio(def.tipos, tipo)) return false;
    const subtipos = def.tipos[tipo];
    return subtipos.length ? subtipos.includes(subtipo) : subtipo === null;
  }

  function validarDisciplina(disciplina,tipo,subtipo) {
    return clasificaciones[R].disciplinas.includes(disciplina) && validarClasificacion(R,tipo,subtipo,'objetivo');
  }

  // Solo datos nuevos explícitos llevan clasificación definitiva. Las antiguas fichas
  // de movilidad no distinguen articular/dinámica, y Pot.-Plio requiere revisión humana.
  function clasificarFicha(e, evidenciaPotPlio = false) {
    exigir(objeto(e), 'Ficha de ejercicio no válida.');
    if (propio(e, 'clasificacionNemea')) {
      const c = e.clasificacionNemea;
      exigir(objeto(c) && c.version === VERSION && propio(c,'tipo') && propio(c,'subtipo'),
        'Clasificación nueva incompatible o incompleta.');
      const completa = validarClasificacion(c.bloque,c.tipo,c.subtipo,'ficha');
      const pendienteAdmitida = c.pendiente === true && typeof c.motivo === 'string' && (
        (e.familia === 'Movilidad' && c.bloque === M && c.tipo === 'Movilidad' && c.subtipo === null) ||
        (e.familia === 'Muscular' && c.bloque === F && c.tipo === null && c.subtipo === null) ||
        (!['Muscular','Movilidad','Flexibilidad'].includes(e.familia) && c.bloque === null && c.tipo === null && c.subtipo === null)
      );
      exigir((completa && (c.pendiente === undefined || c.pendiente === false)) || pendienteAdmitida,
        'Clasificación nueva incompatible o incompleta.');
      return {version:VERSION,bloque:c.bloque,tipo:c.tipo,subtipo:c.subtipo,pendiente:pendienteAdmitida,motivo:pendienteAdmitida?c.motivo:null};
    }
    const base = {version:VERSION,bloque:null,tipo:null,subtipo:null,pendiente:false,motivo:null};
    if (e.familia === 'Muscular') return {...base,bloque:F,pendiente:evidenciaPotPlio,
      motivo:evidenciaPotPlio ? 'Potencia o pliometría histórica: revisar bloque' : null};
    if (e.familia === 'Movilidad') return {...base,bloque:M,tipo:'Movilidad',
      pendiente:true,motivo:'Subtipo de movilidad desconocido'};
    if (e.familia === 'Flexibilidad') return {...base,bloque:M,tipo:'Flexibilidad'};
    return {...base,pendiente:true,motivo:'Familia antigua desconocida'};
  }

  function objetivoAntiguo(categoria, ficha) {
    if (categoria === null || categoria === '') return {tipo:null,subtipo:null,pendiente:false};
    if (ficha.bloque === F && propio(objetivosAntiguos,categoria)) {
      return {tipo:objetivosAntiguos[categoria],subtipo:null,pendiente:false};
    }
    // Conservar la etiqueta en la aparición original; no deducir una capacidad nueva.
    return {tipo:null,subtipo:null,pendiente:true};
  }

  // Lectura estructural estricta, sin completar, eliminar ni normalizar datos.
  // El original íntegro queda en 'origen'. La vista es derivada y se puede regenerar.
  function preparar(entrada) {
    exigir(objeto(entrada), 'Datos no válidos.');
    if (propio(entrada,'versionModelo')) {
      exigir(entrada.versionModelo === VERSION && entrada.clase === 'ensayo-nemea' && objeto(entrada.origen),
        'Versión de modelo no compatible.');
      entrada = entrada.origen;
    }
    const origen = structuredClone(entrada);
    if (propio(origen,'app') || propio(origen,'formato')) {
      exigir(origen.app === 'APP GYM' && Number.isInteger(origen.formato) && origen.formato >= 1 && origen.formato <= 12,
        'Formato de origen no compatible con este ensayo.');
    }
    for (const nombre of ['ejercicios','registros','planes']) {
      exigir(Array.isArray(origen[nombre]), 'Falta la lista de ' + nombre);
      const ids = new Set();
      for (const x of origen[nombre]) {
        exigir(objeto(x) && idValido(x.id) && !ids.has(x.id), 'ID ausente o duplicado en ' + nombre);
        ids.add(x.id);
      }
    }
    const ids = new Set(origen.ejercicios.map(e => e.id));
    const dudosos = new Set();
    for (const reg of origen.registros) {
      exigir(ids.has(reg.ejercicioId), 'Registro huérfano: ' + reg.id);
      if (reg.tipo === 'Potencia' || reg.tipo === 'Pliométrica') dudosos.add(reg.ejercicioId);
    }
    for (const plan of origen.planes) {
      exigir(Array.isArray(plan.semanas), 'Semanas no válidas: ' + plan.id);
      for (const sem of plan.semanas) {
        exigir(objeto(sem) && Array.isArray(sem.dias), 'Días no válidos: ' + plan.id);
        for (const dia of sem.dias) {
          exigir(objeto(dia) && Array.isArray(dia.ejercicios), 'Ejercicios del día no válidos.');
          for (const id of dia.ejercicios) exigir(ids.has(id), 'Ejercicio de plan inexistente: ' + id);
          const cat = dia.categorias === undefined ? {} : dia.categorias;
          exigir(objeto(cat), 'Categorías del día no válidas.');
          for (const [k,v] of Object.entries(cat)) {
            exigir(typeof v === 'string' && dia.ejercicios.some(id => String(id) === k), 'Categoría sin ejercicio asociado.');
            if (v === 'Pot.-Plio') dudosos.add(Number(k));
          }
        }
      }
    }
    const catalogo = origen.ejercicios.map(e => ({ejercicioId:e.id,clasificacion:clasificarFicha(e,dudosos.has(e.id))}));
    const fichas = new Map(catalogo.map(e => [e.ejercicioId,e.clasificacion]));
    const planes = origen.planes.map(p => ({planId:p.id,semanas:p.semanas.map((s,si) => ({
      indice:si,dias:s.dias.map((d,di) => {
        if(p.versionPlan===1 && Array.isArray(d.bloques)) return {indice:di,bloques:structuredClone(d.bloques)};
        const bloques = [];
        d.ejercicios.forEach((id,posicion) => {
          const ficha = fichas.get(id);
          const categoria = d.categorias && propio(d.categorias,String(id)) ? d.categorias[id] : null;
          const objetivo = objetivoAntiguo(categoria,ficha);
          const pendiente = ficha.pendiente || objetivo.pendiente;
          // No juntar apariciones que estaban separadas: se respeta el orden exacto.
          const ultimo = bloques[bloques.length-1];
          if (!ultimo || ultimo.bloque !== ficha.bloque) {
            bloques.push({bloque:ficha.bloque,pendiente,apariciones:[]});
          }
          bloques[bloques.length-1].pendiente ||= pendiente;
          bloques[bloques.length-1].apariciones.push({
            ejercicioId:id,posicion,categoriaOriginal:categoria,
            tipoObjetivo:objetivo.tipo,subtipoObjetivo:objetivo.subtipo,pendiente
          });
        });
        return {indice:di,bloques};
      })
    }))}));
    return {clase:'ensayo-nemea',versionModelo:VERSION,origen,vista:{catalogo,planes}};
  }
  // Conversión aditiva y repetible: no modifica los valores anteriores.
  function migrarCatalogo(entrada) {
    const ensayo = preparar(entrada);
    const cambio = [];
    ensayo.origen.ejercicios.forEach((e,i) => {
      if (!propio(e,'clasificacionNemea')) {
        e.clasificacionNemea = ensayo.vista.catalogo[i].clasificacion;
        cambio.push(e.id);
      }
    });
    preparar(ensayo.origen); // validar también el resultado antes de escribir.
    return {copia:ensayo.origen,cambio};
  }
  // Los bloques son la fuente de verdad; los campos antiguos se mantienen para compatibilidad.
  function bloqueNuevo(bloque) { return {bloque,nombre:'',notas:'',apariciones:[]}; }
  function categoriaActual(a) {
    return Object.keys(objetivosAntiguos).find(k=>objetivosAntiguos[k]===a.tipoObjetivo) || a.categoriaOriginal || null;
  }
  function sincronizarDia(d) {
    d.ejercicios=[]; d.categorias={};
    for (const b of d.bloques) for (const a of b.apariciones) {
      if (!a.ejercicioId) continue;
      d.ejercicios.push(a.ejercicioId);
      const c=categoriaActual(a);
      if(c) d.categorias[a.ejercicioId]=c;
    }
  }
  function validarBloques(p, ids) {
    exigir(p.versionPlan===1,'Versión de plan incompatible.');
    for(const s of p.semanas) for(const d of s.dias) {
      exigir(Array.isArray(d.bloques),'Faltan bloques del día.');
      const flat=[];
      for(const b of d.bloques) {
        exigir(objeto(b) && (propio(clasificaciones,b.bloque)||b.bloque===null) &&
          typeof b.nombre==='string' && typeof b.notas==='string' && Array.isArray(b.apariciones),'Bloque no válido.');
        for(const a of b.apariciones) {
          exigir(objeto(a) && (a.categoriaOriginal===null||typeof a.categoriaOriginal==='string') &&
            typeof a.pendiente==='boolean','Aparición no válida.');
          if(b.bloque===R) {
            exigir(!propio(a,'ejercicioId') && validarDisciplina(a.disciplina,a.tipoObjetivo,a.subtipoObjetivo),'Disciplina no válida.');
          } else {
            exigir(!propio(a,'disciplina') && ids.has(a.ejercicioId),'Ejercicio de bloque inexistente.');
            exigir(a.subtipoObjetivo===null && (a.tipoObjetivo===null || (b.bloque===F && propio(clasificaciones[F].tipos,a.tipoObjetivo))),'Objetivo de bloque no válido.');
            flat.push(a.ejercicioId);
          }
        }
      }
      exigir(JSON.stringify(flat)===JSON.stringify(d.ejercicios),'El orden de bloques y ejercicios no coincide.');
    }
  }
  function migrarPlanes(entrada) {
    const resultado=migrarCatalogo(entrada);
    const ensayo=preparar(resultado.copia);
    const ids=new Set(resultado.copia.ejercicios.map(e=>e.id));
    const cambioPlanes=[];
    resultado.copia.planes.forEach((p,i)=>{
      if(!propio(p,'versionPlan')) {
        p.semanas.forEach((s,si)=>s.dias.forEach((d,di)=>{
          exigir(!propio(d,'bloques'),'Bloques sin versión: no se pueden sobrescribir.');
          d.bloques=ensayo.vista.planes[i].semanas[si].dias[di].bloques.map(b=>({...b,nombre:'',notas:''}));
          if(!d.bloques.length) {
            const inicial=p.tipo==='Muscular'?F:['Movilidad','Flexibilidad'].includes(p.tipo)?M:null;
            if(inicial) d.bloques.push(bloqueNuevo(inicial));
          }
        }));
        p.versionPlan=1; cambioPlanes.push(p.id);
      }
      validarBloques(p,ids);
    });
    return {...resultado,cambioPlanes};
  }
  function familiaCompatible(bloque,tipo) {
    if (bloque === M) return tipo === 'Flexibilidad' ? 'Flexibilidad' : 'Movilidad';
    return 'Muscular';
  }
  return Object.freeze({VERSION,migrarCatalogo,migrarPlanes,bloqueNuevo,sincronizarDia,categoriaActual,familiaCompatible,clasificaciones,gruposZonas,cargas,validarClasificacion,validarDisciplina,clasificarFicha,preparar});
})();
