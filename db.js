// Base de datos local (IndexedDB) de APP GYM
// Guarda los datos dentro del navegador de este dispositivo.
const BD = {
  abrir() {
    return new Promise((ok, fallo) => {
      const p = indexedDB.open('app-gym', 1);
      p.onupgradeneeded = () => {
        const bd = p.result;
        if (!bd.objectStoreNames.contains('ejercicios')) {
          bd.createObjectStore('ejercicios', { keyPath: 'id', autoIncrement: true });
        }
      };
      p.onsuccess = () => ok(p.result);
      p.onerror = () => fallo(p.error);
    });
  },
  async _op(modo, fn) {
    const bd = await this.abrir();
    return new Promise((ok, fallo) => {
      const t = bd.transaction('ejercicios', modo);
      const r = fn(t.objectStore('ejercicios'));
      t.oncomplete = () => ok(r.result);
      t.onerror = () => fallo(t.error);
    });
  },
  todos() { return this._op('readonly', s => s.getAll()); },
  guardar(ej) { return this._op('readwrite', s => s.put(ej)); },
  borrar(id) { return this._op('readwrite', s => s.delete(id)); },

  // Borra todo lo que hay y lo sustituye por la lista (importar JSON)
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

  // Añade ejercicios nuevos sin tocar los que ya existen (importar CSV)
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
  }
};
