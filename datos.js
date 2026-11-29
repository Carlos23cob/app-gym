// APP GYM v0.4 - Exportar e importar datos (JSON, CSV y PDF)
const norm = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

function fechaHoy() { return new Date().toLocaleDateString('sv-SE'); }

function mensaje(texto, error) {
  const m = $('mensaje-datos');
  m.textContent = texto;
  m.className = 'mensaje' + (error ? ' error' : '');
}

function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nombre;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

$('btn-datos').onclick = () => { mensaje(''); $('modal-datos').classList.remove('oculto'); };
$('btn-cerrar-datos').onclick = () => $('modal-datos').classList.add('oculto');

// ---------- JSON ----------
$('btn-exp-json').onclick = async () => {
  const ejercicios = await BD.todos();
  const registros = await BD.todosRegistros();
  const copia = {
    app: 'APP GYM',
    formato: 2,
    fecha: new Date().toISOString(),
    ejercicios,
    registros
  };
  descargar('app-gym-copia-' + fechaHoy() + '.json', JSON.stringify(copia, null, 2), 'application/json');
  mensaje('Copia exportada: ' + ejercicios.length + ' ejercicios y ' + registros.length + ' series.\nBusca el archivo en Descargas.');
};

$('btn-imp-json').onclick = () => $('archivo-json').click();
$('archivo-json').onchange = async ev => {
  const archivo = ev.target.files[0];
  ev.target.value = '';
  if (!archivo) return;
  try {
    const datos = JSON.parse(await archivo.text());
    if (datos.app !== 'APP GYM' || !Array.isArray(datos.ejercicios)) throw new Error('formato');

    const ejercicios = datos.ejercicios
      .filter(e => e && typeof e.nombre === 'string' && e.nombre.trim())
      .map(e => {
        const o = { nombre: e.nombre.trim(), grupo: String(e.grupo || ''), carga: String(e.carga || ''), notas: String(e.notas || '') };
        if (Number.isInteger(e.id)) o.id = e.id;
        return o;
      });

    const registros = Array.isArray(datos.registros) ? datos.registros.filter(r => r && Number.isInteger(r.ejercicioId)) : [];

    const ok = confirm('ATENCIÓN: importar esta copia BORRARÁ los ejercicios y registros actuales de este dispositivo.\n\nSe importarán ' + ejercicios.length + ' ejercicios y ' + registros.length + ' series.\n\n¿Continuar?');
    if (!ok) { mensaje('Importación cancelada. No se ha cambiado nada.'); return; }

    await BD.reemplazarTodos(ejercicios);
    await BD.reemplazarTodosRegistros(registros);
    await cargar();
    mensaje('Copia importada: ' + ejercicios.length + ' ejercicios y ' + registros.length + ' series.');
  } catch (e) {
    mensaje('El archivo no es una copia válida de APP GYM. No se ha cambiado nada.', true);
  }
};

// ---------- CSV ----------
function celdaCSV(v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }

$('btn-exp-csv').onclick = async () => {
  const lista = (await BD.todos()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const filas = [['nombre', 'grupo', 'carga', 'notas']];
  lista.forEach(e => filas.push([e.nombre, e.grupo, e.carga, e.notas || '']));
  const texto = '\ufeff' + filas.map(f => f.map(celdaCSV).join(';')).join('\r\n');
  descargar('app-gym-ejercicios-' + fechaHoy() + '.csv', texto, 'text/csv;charset=utf-8');
  mensaje('CSV de ejercicios exportado: ' + lista.length + ' ejercicios.');
};

$('btn-exp-csv-registros').onclick = async () => {
  const ejercicios = await BD.todos();
  const registros = (await BD.todosRegistros()).sort((a, b) => b.fecha.localeCompare(a.fecha) || a.serie - b.serie);
  if (!registros.length) { mensaje('Todavía no hay registros para exportar.', true); return; }

  const nombreEjercicio = new Map(ejercicios.map(e => [e.id, e.nombre]));
  const filas = [['fecha', 'ejercicio', 'serie', 'peso_kg', 'repeticiones', 'tipo_serie', 'notas']];
  registros.forEach(r => filas.push([
    r.fecha,
    nombreEjercicio.get(r.ejercicioId) || 'Ejercicio borrado',
    r.serie,
    r.peso === null || r.peso === undefined ? '' : r.peso,
    r.reps,
    r.tipo,
    r.notas || ''
  ]));

  const texto = '\ufeff' + filas.map(f => f.map(celdaCSV).join(';')).join('\r\n');
  descargar('app-gym-registros-' + fechaHoy() + '.csv', texto, 'text/csv;charset=utf-8');
  mensaje('CSV de registros exportado: ' + registros.length + ' series.');
};

function leerCSV(texto) {
  texto = texto.replace(/^\ufeff/, '');
  const primera = texto.split(/\r?\n/)[0] || '';
  const sep = (primera.match(/;/g) || []).length >= (primera.match(/,/g) || []).length ? ';' : ',';
  const filas = []; let fila = [], campo = '', entre = false;
  for (let i = 0; i < texto.length; i++) {
    const c = texto[i];
    if (entre) {
      if (c === '"') { if (texto[i + 1] === '"') { campo += '"'; i++; } else entre = false; }
      else campo += c;
    } else if (c === '"') entre = true;
    else if (c === sep) { fila.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && texto[i + 1] === '\n') i++;
      fila.push(campo); filas.push(fila); fila = []; campo = '';
    } else campo += c;
  }
  if (campo !== '' || fila.length) { fila.push(campo); filas.push(fila); }
  return filas.filter(f => f.some(x => x.trim() !== ''));
}

$('btn-imp-csv').onclick = () => $('archivo-csv').click();
$('archivo-csv').onchange = async ev => {
  const archivo = ev.target.files[0];
  ev.target.value = '';
  if (!archivo) return;
  try {
    const filas = leerCSV(await archivo.text());
    if (filas.length < 2) throw new Error('vacío');
    const cab = filas[0].map(norm);
    const col = (...nombres) => cab.findIndex(c => nombres.includes(c));
    const iN = col('nombre'), iG = col('grupo', 'grupo muscular'), iC = col('carga', 'tipo de carga'), iT = col('notas');
    if (iN < 0 || iG < 0 || iC < 0) throw new Error('columnas');

    const grupos = new Map(GRUPOS.map(g => [norm(g), g]));
    const cargas = new Map(CARGAS.map(c => [norm(c), c]));
    const existentes = new Set(ejercicios.map(e => norm(e.nombre)));
    const nuevos = []; let repetidos = 0, invalidos = 0;

    filas.slice(1).forEach(f => {
      const nombre = (f[iN] || '').trim();
      const grupo = grupos.get(norm(f[iG]));
      const carga = cargas.get(norm(f[iC]));
      if (!nombre || !grupo || !carga) { invalidos++; return; }
      if (existentes.has(norm(nombre))) { repetidos++; return; }
      existentes.add(norm(nombre));
      nuevos.push({ nombre, grupo, carga, notas: iT >= 0 ? (f[iT] || '').trim() : '' });
    });

    const ok = confirm('Se van a AÑADIR ' + nuevos.length + ' ejercicios nuevos (no se borra nada).\nRepetidos que se saltan: ' + repetidos + '.\nFilas no válidas: ' + invalidos + '.\n\n¿Continuar?');
    if (!ok) { mensaje('Importación cancelada. No se ha cambiado nada.'); return; }
    await BD.anadirVarios(nuevos);
    await cargar();
    mensaje('CSV importado.\nAñadidos: ' + nuevos.length + '\nRepetidos (saltados): ' + repetidos + '\nNo válidos: ' + invalidos);
  } catch (e) {
    mensaje('El CSV no es válido. Debe tener las columnas: nombre, grupo, carga, notas. No se ha cambiado nada.', true);
  }
};

// ---------- PDF ----------
$('btn-exp-pdf').onclick = async () => {
  const lista = (await BD.todos()).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  if (lista.length === 0) { mensaje('No hay ejercicios para exportar.', true); return; }
  const zona = $('zona-impresion');
  zona.textContent = '';
  const h1 = document.createElement('h1'); h1.textContent = 'APP GYM - Ejercicios';
  const f = document.createElement('div'); f.className = 'fecha'; f.textContent = 'Fecha: ' + fechaHoy() + ' · Total: ' + lista.length;
  zona.append(h1, f);
  GRUPOS.forEach(g => {
    const deGrupo = lista.filter(e => e.grupo === g);
    if (!deGrupo.length) return;
    const h2 = document.createElement('h2'); h2.textContent = g;
    const tabla = document.createElement('table');
    const cab = tabla.insertRow();
    ['Ejercicio', 'Carga', 'Notas'].forEach(t => { const th = document.createElement('th'); th.textContent = t; cab.appendChild(th); });
    deGrupo.forEach(e => {
      const r = tabla.insertRow();
      [e.nombre, e.carga, e.notas || ''].forEach(t => { r.insertCell().textContent = t; });
    });
    zona.append(h2, tabla);
  });
  mensaje('Se abrirá la ventana de imprimir. Elige "Guardar como PDF" como destino.');
  setTimeout(() => window.print(), 300);
};
