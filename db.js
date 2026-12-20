// Base de datos local (IndexedDB) de NEMEA (el nombre interno "app-gym" no se cambia para no perder datos)
// Guarda ejercicios, registros y planes de entrenamiento dentro del navegador de este dispositivo.
const BD = {
  abrir() {
    return new Promise((ok, fallo) => {
      const p = indexedDB.open('app-gym', 5);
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
        if (!bd.objectStoreNames.contains('sesiones')) {
          const ses=bd.createObjectStore('sesiones',{keyPath:'id',autoIncrement:true});
          ses.createIndex('disciplina','disciplina');ses.createIndex('fecha','fecha');
        }
        if (!bd.objectStoreNames.contains('planes')) {
          bd.createObjectStore('planes', { keyPath: 'id', autoIncrement: true });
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

  // Una copia consistente de los cuatro almacenes, tomada en la misma lectura.
  async leerCopia() {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      let t;
      try {
        t = bd.transaction(['ejercicios', 'registros', 'planes', 'sesiones'], 'readonly');
        t.onabort = () => { bd.close(); fallo(t.error || new Error('Lectura cancelada')); };
        const peticiones = ['ejercicios', 'registros', 'planes', 'sesiones'].map(n => t.objectStore(n).getAll());
        t.oncomplete = () => {
          bd.close();
          ok({ ejercicios: peticiones[0].result, registros: peticiones[1].result, planes: peticiones[2].result, sesiones: peticiones[3].result });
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
    if(!Array.isArray(copia.sesiones)) throw new Error('Falta el almacén de sesiones de la copia preparada.');
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      let t, error;
      try {
        t = bd.transaction(['ejercicios', 'registros', 'planes', 'sesiones'], 'readwrite');
        t.oncomplete = () => { bd.close(); ok(); };
        t.onabort = () => { bd.close(); fallo(error || t.error || new Error('Restauración cancelada')); };
        for (const nombre of ['ejercicios', 'registros', 'planes', 'sesiones']) {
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
  guardarPlan(p) { return this._op('planes', 'readwrite', s => s.put(p)); },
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
