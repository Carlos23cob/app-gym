// Configuración persistente v1.26: solo preferencias reales de NEMEA.
// Permisos del navegador, temporizadores en marcha y avisos pospuestos son locales/transitorios.
const RECORDATORIO_DEFECTO=Object.freeze({activo:false,modo:'semanal',diaSemana:6,diaMes:1,hora:'10:00',activadoEn:0,notificadoT:0});
function configuracionDefecto(){return {version:1,recordatorio:{...RECORDATORIO_DEFECTO},ultimaCopia:0};}
const fechaConfigValida=v=>Number.isSafeInteger(v)&&v>=0&&v<=8640000000000000;
function validarConfiguraciones(c){
  const r=c?.recordatorio;
  if(!c||typeof c!=='object'||Array.isArray(c)||c.version!==1||!r||typeof r!=='object'||Array.isArray(r)||
    typeof r.activo!=='boolean'||!['semanal','mensual'].includes(r.modo)||!Number.isInteger(r.diaSemana)||r.diaSemana<0||r.diaSemana>6||
    !Number.isInteger(r.diaMes)||r.diaMes<1||r.diaMes>31||typeof r.hora!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(r.hora)||
    !fechaConfigValida(r.activadoEn)||!fechaConfigValida(r.notificadoT)||!fechaConfigValida(c.ultimaCopia))throw new Error('Configuración del recordatorio no válida.');
  return c;
}
function configuracionLegada(){
  const c=configuracionDefecto();
  try{
    const r=JSON.parse(localStorage.getItem('nemea-recordatorio')||'{}');
    // Recuperar cada valor válido de la configuración antigua, sin copiar otras claves del navegador.
    for(const k of Object.keys(c.recordatorio)){
      if(!r||!Object.hasOwn(r,k))continue;
      const candidato={...c,recordatorio:{...c.recordatorio,[k]:r[k]}};
      try{validarConfiguraciones(candidato);c.recordatorio[k]=r[k];}catch(_){}
    }
    const fecha=Number(localStorage.getItem('nemea-ultima-copia')||0);if(fechaConfigValida(fecha))c.ultimaCopia=fecha;
  }catch(_){}
  return c;
}

// Base de datos local (IndexedDB) de NEMEA (el nombre interno "app-gym" no se cambia para no perder datos)
// Guarda ejercicios, registros y planes de entrenamiento dentro del navegador de este dispositivo.
const BD = {
  abrir() {
    return new Promise((ok, fallo) => {
      const p = indexedDB.open('app-gym', 7);
      p.onupgradeneeded = evento => {
        const bd = p.result;
        if (!bd.objectStoreNames.contains('ejercicios')) {
          bd.createObjectStore('ejercicios', { keyPath: 'id', autoIncrement: true });
        }
        if (!bd.objectStoreNames.contains('registros')) {
          const reg = bd.createObjectStore('registros', { keyPath: 'id', autoIncrement: true });
          reg.createIndex('ejercicioId', 'ejercicioId');
          reg.createIndex('fecha', 'fecha');
        }
        if (!bd.objectStoreNames.contains('documentos')) {
          const docs=bd.createObjectStore('documentos',{keyPath:'id',autoIncrement:true});
          docs.createIndex('sha256','sha256',{unique:true});
        }
        if (!bd.objectStoreNames.contains('sesiones')) {
          const ses=bd.createObjectStore('sesiones',{keyPath:'id',autoIncrement:true});
          ses.createIndex('disciplina','disciplina');ses.createIndex('fecha','fecha');
        }
        if (!bd.objectStoreNames.contains('planes')) {
          bd.createObjectStore('planes', { keyPath: 'id', autoIncrement: true });
        }
        if (!bd.objectStoreNames.contains('configuraciones')) {
          const almacen=bd.createObjectStore('configuraciones',{keyPath:'id'});
          almacen.add({id:'preferencias',valor:configuracionLegada()});
        }
        if (evento.oldVersion<4 && bd.objectStoreNames.contains('entrenamientos')) {
          bd.deleteObjectStore('entrenamientos');
        }
      };
      p.onblocked = () => alert('Cierra las otras pestañas o ventanas de NEMEA y recarga la página.');
      p.onsuccess = () => {
        const bd = p.result;
        bd.onversionchange = () => bd.close();
        ok(bd);
      };
      p.onerror = () => fallo(p.error);
    });
  },
  async _op(almacen, modo, fn) {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      const t = bd.transaction(almacen, modo);
      const r = fn(t.objectStore(almacen));
      t.oncomplete = () => { bd.close(); ok(r.result); };
      t.onerror = () => { bd.close(); fallo(t.error); };
      t.onabort = () => { bd.close(); fallo(t.error); };
    });
  },
  async _multi(almacen, fn) {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      const t = bd.transaction(almacen, 'readwrite');
      fn(t.objectStore(almacen));
      t.oncomplete = () => { bd.close(); ok(); };
      t.onerror = () => { bd.close(); fallo(t.error); };
      t.onabort = () => { bd.close(); fallo(t.error); };
    });
  },

  // Una copia consistente de los seis almacenes, tomada en la misma lectura.
  async leerCopia() {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      let t;
      try {
        t = bd.transaction(['ejercicios', 'registros', 'planes', 'sesiones', 'documentos','configuraciones'], 'readonly');
        t.onabort = () => { bd.close(); fallo(t.error || new Error('Lectura cancelada')); };
        const peticiones = ['ejercicios', 'registros', 'planes', 'sesiones', 'documentos'].map(n => t.objectStore(n).getAll());
        const preferencias=t.objectStore('configuraciones').get('preferencias');
        t.oncomplete = () => {
          bd.close();
          ok({ configuraciones:preferencias.result?.valor||configuracionDefecto(), ejercicios: peticiones[0].result, registros: peticiones[1].result, planes: peticiones[2].result, sesiones: peticiones[3].result, documentos: peticiones[4].result });
        };
      } catch (e) { if (t) try { t.abort(); } catch (_) {} bd.close(); fallo(e); }
    });
  },

  // Ensayo de la futura estructura: lectura coherente y proyección en memoria.
  // No se llama al iniciar ni guardar; no cambia ninguna fila de la base real.
  async leerModelo() {
    return NEMEA_MODELO.preparar(await this.leerCopia());
  },

  // Migración aditiva en una sola transacción: leer los tres almacenes y
  // escribir únicamente las fichas aún no migradas. Ante un fallo, abortar.
  async migrarCatalogo() {
    const bd = await this.abrir();
    return new Promise((ok,fallo) => {
      let t, error, resultado;
      try {
        t = bd.transaction(['ejercicios','registros','planes'],'readwrite');
        t.onabort = () => { bd.close(); fallo(error || t.error || new Error('Migración cancelada')); };
        t.oncomplete = () => { bd.close(); ok(resultado); };
        const nombres = ['ejercicios','registros','planes'];
        const datos = {}; let faltan = nombres.length;
        nombres.forEach(n => {
          const r = t.objectStore(n).getAll();
          r.onsuccess = () => {
            datos[n] = r.result;
            if (--faltan !== 0) return;
            try {
              resultado = NEMEA_MODELO.migrarPlanes(datos);
              const ids = new Set(resultado.cambio);
              resultado.copia.ejercicios.filter(e=>ids.has(e.id)).forEach(e=>t.objectStore('ejercicios').put(e));
              const planesIds = new Set(resultado.cambioPlanes);
              resultado.copia.planes.filter(p=>planesIds.has(p.id)).forEach(p=>t.objectStore('planes').put(p));
            } catch (e) { error=e; t.abort(); }
          };
        });
      } catch (e) { error=e; if(t){try{t.abort();}catch(_){bd.close();fallo(e);}}else{bd.close();fallo(e);} }
    });
  },

  // Restauración atómica: todos los borrados y escrituras pertenecen a UNA transacción.
  // Una petición fallida provoca su aborto automático; no se cancela el evento error.
  async restaurarCopia(copia) {
    if(!Array.isArray(copia.sesiones)||!Array.isArray(copia.documentos)) throw new Error('Faltan sesiones o documentos en la copia preparada.');
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      let t, error;
      try {
        t = bd.transaction(['ejercicios', 'registros', 'planes', 'sesiones', 'documentos','configuraciones'], 'readwrite');
        t.oncomplete = () => { bd.close(); ok(); };
        t.onabort = () => { bd.close(); fallo(error || t.error || new Error('Restauración cancelada')); };
        if(Object.hasOwn(copia,'configuraciones'))t.objectStore('configuraciones').put({id:'preferencias',valor:validarConfiguraciones(copia.configuraciones)});
        for (const nombre of ['ejercicios', 'registros', 'planes', 'sesiones', 'documentos']) {
          const almacen = t.objectStore(nombre);
          almacen.clear();
          // add, no put: un ID duplicado no debe sobrescribir silenciosamente otro.
          for (const elemento of copia[nombre]) almacen.add(elemento);
        }
      } catch (e) {
        error = e;
        if (t) {
          try { t.abort(); } catch (_) { bd.close(); fallo(e); }
        } else { bd.close(); fallo(e); }
      }
    });
  },

  async leerConfiguraciones(){
    const fila=await this._op('configuraciones','readonly',s=>s.get('preferencias'));
    return validarConfiguraciones(fila?.valor||configuracionDefecto());
  },
  // Cambios parciales compuestos sobre el último estado, dentro de una transacción.
  async actualizarConfiguraciones(cambiar){
    const bd=await this.abrir();
    return new Promise((ok,fallo)=>{
      let t,error,resultado;
      try{
        t=bd.transaction('configuraciones','readwrite');const a=t.objectStore('configuraciones');
        t.oncomplete=()=>{bd.close();ok(resultado);};
        t.onabort=()=>{bd.close();fallo(error||t.error||new Error('Configuración no guardada.'));};
        const r=a.get('preferencias');
        r.onsuccess=()=>{try{resultado=validarConfiguraciones(cambiar(r.result?.valor||configuracionDefecto()));a.put({id:'preferencias',valor:resultado});}catch(e){error=e;t.abort();}};
      }catch(e){error=e;if(t)try{t.abort();}catch(_){bd.close();fallo(e);}else{bd.close();fallo(e);}}
    });
  },

  todosDocumentos() { return this._op('documentos','readonly',s=>s.getAll()); },
  // Leer ambos almacenes y aplicar una mutación atómica; no se guarda un vínculo huérfano.
  async cambiarDocumentos(tipo, datos={}) {
    const bd=await this.abrir();
    return new Promise((ok,fallo)=>{
      let t,error,resultado;
      try{
        t=bd.transaction(['documentos','planes'],'readwrite');
        t.oncomplete=()=>{bd.close();ok(resultado);};
        t.onabort=()=>{bd.close();fallo(error||t.error||new Error('Operación cancelada.'));};
        const ds=t.objectStore('documentos'),ps=t.objectStore('planes');
        const rd=ds.getAll(),rp=ps.getAll();let faltan=2;
        const ejecutar=()=>{
          if(--faltan)return;
          try{
            const docs=rd.result,planes=rp.result;
            const p=datos.destino?planes.find(p=>p.id===datos.destino.planId):null;
            const destino=datos.destino?(datos.destino.b===undefined?p:p?.semanas[datos.destino.s]?.dias[datos.destino.d]?.bloques[datos.destino.b]):null;
            if(datos.destino&&!destino)throw new Error('El plan o bloque ya no existe.');
            const asociar=id=>{
              if(destino){destino.pdfIds=[...new Set([...(destino.pdfIds||[]),id])];ps.put(p);}
              resultado=id;
            };
            if(tipo==='subir'){
              const existente=docs.find(d=>d.sha256===datos.doc.sha256);
              if(existente) asociar(existente.id);
              else{const r=ds.add(datos.doc);r.onsuccess=()=>{try{asociar(r.result);}catch(e){error=e;t.abort();}};}
            }else if(tipo==='asociar'){
              if(!docs.some(d=>d.id===datos.id))throw new Error('El documento ya no existe.');
              asociar(datos.id);
            }else if(tipo==='quitar'){
              destino.pdfIds=(destino.pdfIds||[]).filter(id=>id!==datos.id);ps.put(p);
            }else if(tipo==='renombrar'){
              const doc=docs.find(d=>d.id===datos.id);if(!doc)throw new Error('Documento no encontrado.');
              doc.nombre=datos.nombre;ds.put(doc);
            }else if(tipo==='borrar'){
              const doc=docs.find(d=>d.id===datos.id);if(!doc)throw new Error('Documento no encontrado.');
              for(const plan of planes){
                let cambio=false;
                for(const obj of [plan,...plan.semanas.flatMap(s=>s.dias.flatMap(d=>d.bloques||[]))]){
                  if(obj.pdfIds?.includes(datos.id)){obj.pdfIds=obj.pdfIds.filter(id=>id!==datos.id);cambio=true;}
                }
                if(cambio)ps.put(plan);
              }
              ds.delete(datos.id);
            }else throw new Error('Operación desconocida.');
          }catch(e){error=e;t.abort();}
        };
        rd.onsuccess=rp.onsuccess=ejecutar;
      }catch(e){error=e;if(t){try{t.abort();}catch(_){bd.close();fallo(e);}}else{bd.close();fallo(e);}}
    });
  },

  // Sesiones globales, independientes de las series.
  todasSesiones() { return this._op('sesiones', 'readonly', s => s.getAll()); },
  guardarSesion(sesion) { return this._op('sesiones', 'readwrite', s => s.put(sesion)); },
  borrarSesion(id) { return this._op('sesiones', 'readwrite', s => s.delete(id)); },

  // Ejercicios
  todos() { return this._op('ejercicios', 'readonly', s => s.getAll()); },
  guardar(ej) { return this._op('ejercicios', 'readwrite', s => s.put(ej)); },
  borrar(id) { return this._op('ejercicios', 'readwrite', s => s.delete(id)); },
  reemplazarTodos(lista) { return this._multi('ejercicios', s => { s.clear(); lista.forEach(e => s.put(e)); }); },
  anadirVarios(lista) {
    return this._multi('ejercicios', s => lista.forEach(e => { const c = Object.assign({}, e); delete c.id; s.add(c); }));
  },

  // Registros (una serie = un registro)
  todosRegistros() { return this._op('registros', 'readonly', s => s.getAll()); },
  guardarRegistro(r) { return this._op('registros', 'readwrite', s => s.put(r)); },
  borrarRegistro(id) { return this._op('registros', 'readwrite', s => s.delete(id)); },
  reemplazarTodosRegistros(lista) { return this._multi('registros', s => { s.clear(); lista.forEach(r => s.put(r)); }); },
  borrarRegistrosDeEjercicio(ejercicioId) {
    return this._multi('registros', s => {
      const peticion = s.index('ejercicioId').openCursor(IDBKeyRange.only(ejercicioId));
      peticion.onsuccess = () => {
        const cursor = peticion.result;
        if (cursor) { cursor.delete(); cursor.continue(); }
      };
    });
  },

  // Planes: { id, nombre, tipo, notas, semanas: [ { notas, dias: [ { tipo, notas, ejercicios: [ids], categorias: { id: categoría } } ] } ] }
  todosPlanes() { return this._op('planes', 'readonly', s => s.getAll()); },
  async guardarPlan(p) {
    const bd=await this.abrir();
    return new Promise((ok,fallo)=>{
      const t=bd.transaction(['planes','documentos'],'readwrite');let error,id;
      t.oncomplete=()=>{bd.close();ok(id);};
      t.onabort=()=>{bd.close();fallo(error||t.error||new Error('Plan no guardado.'));};
      const r=t.objectStore('documentos').getAllKeys();
      r.onsuccess=()=>{
        try{
          validarEnlacesPdf([p],new Set(r.result));
          const g=t.objectStore('planes').put(p);g.onsuccess=()=>{id=g.result;};
        }catch(e){error=e;t.abort();}
      };
    });
  },
  borrarPlan(id) { return this._op('planes', 'readwrite', s => s.delete(id)); },
  reemplazarTodosPlanes(lista) { return this._multi('planes', s => { s.clear(); lista.forEach(p => s.put(p)); }); },
  quitarEjercicioDePlanes(ejercicioId) {
    return this._multi('planes', s => {
      const peticion = s.openCursor();
      peticion.onsuccess = () => {
        const cursor = peticion.result;
        if (!cursor) return;
        const plan = cursor.value;
        (plan.semanas || []).forEach(sem => (sem.dias || []).forEach(dia => {
          dia.ejercicios = (dia.ejercicios || []).filter(id => id !== ejercicioId);
          if (dia.categorias) delete dia.categorias[ejercicioId];
          if(dia.bloques) dia.bloques.forEach(b=>{b.apariciones=b.apariciones.filter(a=>a.ejercicioId!==ejercicioId);});
        }));
        cursor.update(plan);
        cursor.continue();
      };
    });
  }
};
