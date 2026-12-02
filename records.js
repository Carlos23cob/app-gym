// NEMEA v1.7 - Récords
// Calcula los récords con las series ya guardadas. No guarda nada nuevo en la base de datos.
// Usa funciones de app.js: tipoActual, grupoSerie, hayValor, numBonito, fechaBonita, etc.

// Grupos de series que cuentan para récords (calentamiento, aproximación, movilidad y flexibilidad no cuentan)
const GRUPOS_RECORD = ['Hipertrofia', 'Resistencia', 'Fuerza máxima', 'Isométrico', 'Potencia y pliométrica'];

// Devuelve, para cada grupo de series, el peso máximo y la mejor serie (peso x repeticiones) de un ejercicio.
// Un récord solo se cambia si la serie nueva SUPERA al anterior (si iguala, se mantiene el más antiguo).
function calcularRecordsEjercicio(regs) {
  const orden = regs.slice().sort((a, b) =>
    (a.fecha || '').localeCompare(b.fecha || '') || (a.serie - b.serie) || ((a.id || 0) - (b.id || 0)));
  const res = {};
  orden.forEach(r => {
    const tipo = tipoActual(r.tipo || '');
    if (tipo.startsWith('Calent.') || tipo.startsWith('Aprox.')) return;
    const g = grupoSerie(tipo);
    if (!GRUPOS_RECORD.includes(g)) return;
    if (!hayValor(r.peso) || Number(r.peso) <= 0) return;   // sin peso no hay récord de peso
    const peso = Number(r.peso);
    const reps = (hayValor(r.reps) && !hayValor(r.segundos)) ? Number(r.reps) : null;
    if (!res[g]) res[g] = { peso: null, serie: null };
    if (!res[g].peso || peso > res[g].peso.valor) {
      res[g].peso = { valor: peso, reps: reps, fecha: r.fecha };
    }
    if (reps && reps > 0) {
      const vol = peso * reps;
      if (!res[g].serie || vol > res[g].serie.valor) {
        res[g].serie = { valor: vol, peso: peso, reps: reps, fecha: r.fecha };
      }
    }
  });
  return res;
}

function textoMejorSerie(s) {
  return numBonito(s.peso) + ' kg × ' + s.reps + ' = ' + numBonito(s.valor) + ' kg';
}

// Compara los récords de antes y de después de guardar una serie.
// Solo avisa si ya había un récord anterior que se ha superado.
function textoRecordSuperado(antes, despues, grupo) {
  const a = antes && antes[grupo], d = despues && despues[grupo];
  if (!a || !d) return '';
  const lineas = [];
  if (a.peso && d.peso && d.peso.valor > a.peso.valor) {
    lineas.push('🏆 ¡Nuevo récord de peso (' + grupo + ')! ' + numBonito(d.peso.valor) +
      ' kg (antes ' + numBonito(a.peso.valor) + ' kg).');
  }
  if (a.serie && d.serie && d.serie.valor > a.serie.valor) {
    lineas.push('🏆 ¡Nueva mejor serie (' + grupo + ')! ' + textoMejorSerie(d.serie) +
      ' (antes ' + textoMejorSerie(a.serie) + ').');
  }
  return lineas.join('\n');
}

// ---------- Pantalla de récords ----------
(function () {
  const zona = document.getElementById('lista-records');
  if (!zona) return;
  const selTipo = document.getElementById('rec-tipo');
  const selGrupo = document.getElementById('rec-grupo');

  GRUPOS_RECORD.forEach(g => selTipo.add(new Option(g, g)));
  selGrupo.add(new Option('Todos los grupos', ''));
  GRUPOS.forEach(g => selGrupo.add(new Option(g, g)));

  function pintarRecords() {
    const tipo = selTipo.value, grupo = selGrupo.value;
    zona.textContent = '';
    const filas = [];
    ejercicios.forEach(ej => {
      if (familiaDe(ej) !== 'Muscular') return;
      if (grupo && ej.grupo !== grupo) return;
      const rec = calcularRecordsEjercicio(registrosDeEjercicio(ej.id))[tipo];
      if (rec && rec.peso) filas.push({ ej, rec });
    });
    if (!filas.length) {
      zona.appendChild(crear('div', 'tarjeta suave',
        'Todavía no hay récords de «' + tipo + '»' + (grupo ? ' en ' + grupo : '') +
        '. Aparecen cuando guardas series con peso de ese tipo.'));
      return;
    }
    filas.sort((a, b) => GRUPOS.indexOf(a.ej.grupo) - GRUPOS.indexOf(b.ej.grupo) || a.ej.nombre.localeCompare(b.ej.nombre, 'es'));
    let grupoActual = null;
    filas.forEach(({ ej, rec }) => {
      if (ej.grupo !== grupoActual) {
        grupoActual = ej.grupo;
        zona.appendChild(crear('h3', 'titulo-semana', grupoActual));
      }
      const t = crear('div', 'tarjeta');
      t.appendChild(crear('p', 'ej-nombre', ej.nombre));
      const p = rec.peso;
      t.appendChild(crear('p', 'serie-linea',
        'Peso máximo: ' + numBonito(p.valor) + ' kg' + (p.reps ? ' × ' + p.reps + ' rep.' : '') + ' · ' + fechaBonita(p.fecha)));
      if (rec.serie) {
        t.appendChild(crear('p', 'serie-linea',
          'Mejor serie (peso × repeticiones): ' + textoMejorSerie(rec.serie) + ' · ' + fechaBonita(rec.serie.fecha)));
      } else {
        t.appendChild(crear('p', 'suave', 'Mejor serie: sin repeticiones registradas con peso.'));
      }
      t.appendChild(botonAbrirRecords(ej));
      zona.appendChild(t);
    });
  }
  function botonAbrirRecords(ej) {
    const ac = crear('div', 'acciones');
    ac.appendChild(boton('Abrir ejercicio', '', () => abrirEjercicio(ej, false)));
    return ac;
  }

  selTipo.addEventListener('change', pintarRecords);
  selGrupo.addEventListener('change', pintarRecords);
  // Se recalcula cada vez que entras en la pestaña
  document.querySelector('.pestana[data-vista="vista-records"]').addEventListener('click', pintarRecords);
  pintarRecords();
})();
