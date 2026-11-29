// Base de datos local (IndexedDB) de APP GYM
// Guarda ejercicios, registros y entrenamientos dentro del navegador de este dispositivo.
const BD = {
  abrir() {
    return new Promise((ok, fallo) => {
      const p = indexedDB.open('app-gym', 3);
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
        if (!bd.objectStoreNames.contains('entrenamientos')) {
          bd.createObjectStore('entrenamientos', { keyPath: 'id', autoIncrement: true });
        }
      };
      p.onblocked = () => alert('Cierra las otras pestañas o ventanas de APP GYM y recarga la página.');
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

  // Entrenamientos
  todosEntrenamientos() { return this._op('entrenamientos', 'readonly', s => s.getAll()); },
  guardarEntreno(e) { return this._op('entrenamientos', 'readwrite', s => s.put(e)); },
  borrarEntreno(id) { return this._op('entrenamientos', 'readwrite', s => s.delete(id)); },
  reemplazarTodosEntrenamientos(lista) { return this._multi('entrenamientos', s => { s.clear(); lista.forEach(e => s.put(e)); }); },
  quitarEjercicioDeEntrenamientos(ejercicioId) {
    return this._multi('entrenamientos', s => {
      const peticion = s.openCursor();
      peticion.onsuccess = () => {
        const cursor = peticion.result;
        if (!cursor) return;
        const e = cursor.value;
        if (Array.isArray(e.ejercicios) && e.ejercicios.includes(ejercicioId)) {
          e.ejercicios = e.ejercicios.filter(id => id !== ejercicioId);
          cursor.update(e);
        }
        cursor.continue();
      };
    });
  }
};
