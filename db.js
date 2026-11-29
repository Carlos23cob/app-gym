// Base de datos local (IndexedDB) de APP GYM
// Guarda ejercicios y registros dentro del navegador de este dispositivo.
const BD = {
  abrir() {
    return new Promise((ok, fallo) => {
      const p = indexedDB.open('app-gym', 2);
      p.onupgradeneeded = () => {
        const bd = p.result;
        if (!bd.objectStoreNames.contains('ejercicios')) {
          bd.createObjectStore('ejercicios', { keyPath: 'id', autoIncrement: true });
        }
        if (!bd.objectStoreNames.contains('registros')) {
          const registros = bd.createObjectStore('registros', { keyPath: 'id', autoIncrement: true });
          registros.createIndex('ejercicioId', 'ejercicioId');
          registros.createIndex('fecha', 'fecha');
        }
      };
      p.onsuccess = () => ok(p.result);
      p.onerror = () => fallo(p.error);
    });
  },
  async _op(almacen, modo, fn) {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      const t = bd.transaction(almacen, modo);
      const r = fn(t.objectStore(almacen));
      t.oncomplete = () => ok(r.result);
      t.onerror = () => fallo(t.error);
      t.onabort = () => fallo(t.error);
    });
  },

  // Ejercicios
  todos() { return this._op('ejercicios', 'readonly', s => s.getAll()); },
  guardar(ej) { return this._op('ejercicios', 'readwrite', s => s.put(ej)); },
  borrar(id) { return this._op('ejercicios', 'readwrite', s => s.delete(id)); },

  async reemplazarTodos(lista) {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      const t = bd.transaction('ejercicios', 'readwrite');
      const s = t.objectStore('ejercicios');
      s.clear();
      lista.forEach(e => s.put(e));
      t.oncomplete = () => ok();
      t.onerror = () => fallo(t.error);
      t.onabort = () => fallo(t.error);
    });
  },

  async anadirVarios(lista) {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      const t = bd.transaction('ejercicios', 'readwrite');
      const s = t.objectStore('ejercicios');
      lista.forEach(e => { const copia = Object.assign({}, e); delete copia.id; s.add(copia); });
      t.oncomplete = () => ok();
      t.onerror = () => fallo(t.error);
      t.onabort = () => fallo(t.error);
    });
  },

  // Registros: cada serie se guarda por separado
  todosRegistros() { return this._op('registros', 'readonly', s => s.getAll()); },
  guardarRegistro(r) { return this._op('registros', 'readwrite', s => s.put(r)); },
  borrarRegistro(id) { return this._op('registros', 'readwrite', s => s.delete(id)); },

  async borrarRegistrosDeEjercicio(ejercicioId) {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      const t = bd.transaction('registros', 'readwrite');
      const indice = t.objectStore('registros').index('ejercicioId');
      const peticion = indice.openCursor(IDBKeyRange.only(ejercicioId));
      peticion.onsuccess = () => {
        const cursor = peticion.result;
        if (cursor) { cursor.delete(); cursor.continue(); }
      };
      t.oncomplete = () => ok();
      t.onerror = () => fallo(t.error);
      t.onabort = () => fallo(t.error);
    });
  },

  async reemplazarTodosRegistros(lista) {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      const t = bd.transaction('registros', 'readwrite');
      const s = t.objectStore('registros');
      s.clear();
      lista.forEach(r => s.put(r));
      t.oncomplete = () => ok();
      t.onerror = () => fallo(t.error);
      t.onabort = () => fallo(t.error);
    });
  }
};
