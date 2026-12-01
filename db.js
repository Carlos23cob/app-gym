// Base de datos local (IndexedDB) de NEMEA (el nombre interno "app-gym" no se cambia para no perder datos)
// Guarda ejercicios, registros y planes de entrenamiento dentro del navegador de este dispositivo.
const BD = {
  abrir() {
    return new Promise((ok, fallo) => {
      const p = indexedDB.open('app-gym', 4);
      p.onupgradeneeded = () => {
        const bd = p.result;
        if (!bd.objectStoreNames.contains('ejercicios')) {
          bd.createObjectStore('ejercicios', { keyPath: 'id', autoIncrement: true });
        }
        if (!bd.objectStoreNames.contains('registros')) {
          const reg = bd.createObjectStore('registros', { keyPath: 'id', autoIncrement: true });
          reg.createIndex('ejercicioId', 'ejercicioId');
          reg.createIndex('fecha', 'fecha');
        }
        if (!bd.objectStoreNames.contains('planes')) {
          bd.createObjectStore('planes', { keyPath: 'id', autoIncrement: true });
        }
        if (bd.objectStoreNames.contains('entrenamientos')) {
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
        }));
        cursor.update(plan);
        cursor.continue();
      };
    });
  }
};
