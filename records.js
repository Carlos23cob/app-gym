// NEMEA v1.25 - Récords de ejercicios y disciplinas
// Calcula los récords con las series ya guardadas. No guarda nada nuevo en la base de datos.
// Usa funciones de app.js: tipoActual, grupoSerie, hayValor, numBonito, fechaBonita, etc.
// IMPORTANTE: la pestaña Récords, "Mejores marcas - RECORDS" de cada ejercicio y el PDF usan estas mismas funciones,
// así que siempre dan el mismo resultado.

// Grupos de series que cuentan para récords (calentamiento, aproximación, movilidad y flexibilidad no cuentan)
const GRUPOS_RECORD = ['Hipertrofia', 'Resistencia', 'Fuerza máxima', 'Isométrico', 'Potencia y pliométrica'];
// La clave antigua se conserva para compatibilidad; solo cambia el nombre mostrado.
function nombreGrupoSerie(g){return g==='Resistencia'?'Resistencia muscular':g;}

// Devuelve, para cada grupo de series, el peso máximo y la mejor serie (peso x repeticiones) de un ejercicio.
// Un récord solo se cambia si la serie nueva SUPERA al anterior (si iguala, se mantiene el más antiguo).
function calcularRecordsEjercicio(regs) {
  const orden = regs.slice().sort((a, b) =>
    (a.fecha || '').localeCompare(b.fecha || '') || (a.serie - b.serie) || ((a.id || 0) - (b.id || 0)));
  const res = {};
  orden.forEach(r => {
    const tipo = tipoActual(r.tipo || '');
    if(r.clasificacionEjecucion?.bloque==='Flexibilidad y movilidad')return;
    if (tipo.startsWith('Calent.') || tipo.startsWith('Aprox.') || tipo==='Aproximación') return;
    const g = grupoSerie(tipo,r);
    if (!GRUPOS_RECORD.includes(g)) return;
    if (!hayValor(r.peso) || !Number.isFinite(Number(r.peso)) || Number(r.peso) <= 0) return;   // sin peso no hay récord de peso
    const peso = Number(r.peso);
    const reps = (hayValor(r.reps) && (r.clasificacionEjecucion || !hayValor(r.segundos))) ? Number(r.reps) : null;
    if (!res[g]) res[g] = { peso: null, serie: null };
    if (!res[g].peso || peso > res[g].peso.valor) {
      res[g].peso = { valor: peso, reps: reps, fecha: r.fecha };
    }
    if (Number.isFinite(reps) && reps > 0) {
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

// Las dos líneas de texto de un récord (se usan en la pestaña Récords, en las estadísticas del ejercicio y en el PDF)
function lineasRecord(rec) {
  if (!rec || !rec.peso) return [];
  const p = rec.peso;
  return [
    'Peso máximo: ' + numBonito(p.valor) + ' kg' + (p.reps ? ' × ' + p.reps + ' rep.' : '') + ' · ' + fechaBonita(p.fecha),
    rec.serie
      ? 'Mejor serie (peso × repeticiones): ' + textoMejorSerie(rec.serie) + ' · ' + fechaBonita(rec.serie.fecha)
      : 'Mejor serie: sin repeticiones registradas con peso.'
  ];
}
// Líneas de récord de un grupo de series para todos los registros de un ejercicio
function lineasRecordsGrupo(regsEjercicio, grupo) {
  return lineasRecord(calcularRecordsEjercicio(regsEjercicio)[grupo]);
}

// Compara los récords de antes y de después de guardar una serie.
// Solo avisa si ya había un récord anterior que se ha superado.
function textoRecordSuperado(antes, despues, grupo) {
  const a = antes && antes[grupo], d = despues && despues[grupo];
  if (!a || !d) return '';
  const lineas = [];
  if (a.peso && d.peso && d.peso.valor > a.peso.valor) {
    lineas.push('🏆 ¡Nuevo récord de peso (' + nombreGrupoSerie(grupo) + ')! ' + numBonito(d.peso.valor) +
      ' kg (antes ' + numBonito(a.peso.valor) + ' kg).');
  }
  if (a.serie && d.serie && d.serie.valor > a.serie.valor) {
    lineas.push('🏆 ¡Nueva mejor serie (' + nombreGrupoSerie(grupo) + ')! ' + textoMejorSerie(d.serie) +
      ' (antes ' + textoMejorSerie(a.serie) + ').');
  }
  return lineas.join('\n');
}

// ---------- Récords de Resistencia ----------
// Una marca por medición y disciplina, de todo el historial, sin almacenar duplicados.
// Empates: fecha anterior; en la misma fecha, ID de sesión menor.
function metricasRecordsSesion(d){
  const bici=d==='Bici';
  return [
    {campo:'duracionSegundos',nombre:'Duración máxima total',unidad:'hh:mm:ss',menor:false},
    {campo:'distancia',nombre:'Distancia máxima',unidad:unidadDistancia(d),menor:false},
    {campo:'media',nombre:bici?'Mejor velocidad media':'Mejor ritmo medio',unidad:unidadRitmo(d),menor:!bici},
    {campo:'mejor',nombre:bici?'Velocidad máxima':'Mejor ritmo alcanzado',unidad:unidadRitmo(d),menor:!bici}
  ];
}
function calcularRecordsDisciplina(sesiones,d){
  const metricas=metricasRecordsSesion(d);
  const rec=Object.fromEntries(metricas.map(m=>[m.campo,null]));
  if(!RESISTENCIA.disciplinas.includes(d))return rec;
  const orden=sesiones.filter(s=>s.disciplina===d).slice().sort((a,b)=>a.fecha.localeCompare(b.fecha)||(a.id||0)-(b.id||0));
  for(const s of orden)for(const m of metricas){
    const v=s[m.campo];
    if(typeof v!=='number'||!Number.isFinite(v)||v<0||((m.menor||m.campo==='duracionSegundos')&&v===0))continue;
    const anterior=rec[m.campo];
    if(!anterior||(m.menor?v<anterior.valor:v>anterior.valor))rec[m.campo]={valor:v,fecha:s.fecha,id:s.id};
  }
  return rec;
}
function valorRecordSesion(m,valor,d){
  if(m.campo==='duracionSegundos')return formatoDuracionSesion(valor);
  if(m.menor)return formatoRitmoSesion(valor)+' '+m.unidad;
  return decimalSesion(valor)+' '+m.unidad;
}
function avisosRecordsSesion(antes,despues,d,nuevaId){
  const avisos=[];
  for(const m of metricasRecordsSesion(d)){
    const a=antes[m.campo],b=despues[m.campo];
    if(a&&b&&b.id===nuevaId&&(m.menor?b.valor<a.valor:b.valor>a.valor))
      avisos.push('🏆 ¡Nuevo récord! '+m.nombre+': '+valorRecordSesion(m,b.valor,d)+' (antes '+valorRecordSesion(m,a.valor,d)+').');
  }
  return avisos.join('\n');
}
function pintarMarcasDisciplina(zona,d,sesiones){
  zona.textContent='';
  const r=calcularRecordsDisciplina(sesiones,d);
  for(const m of metricasRecordsSesion(d)){
    const marca=r[m.campo],fila=crear('div','record-sesion-fila');
    fila.append(crear('p','record-sesion-nombre',m.nombre),crear('p','record-sesion-valor',marca?valorRecordSesion(m,marca.valor,d):'Sin marca'));
    fila.append(crear('p','suave record-sesion-fecha',marca?fechaBonita(marca.fecha):'Sin medición registrada'));
    zona.append(fila);
  }
}
function pintarRecordsFichaSesion(){
  if(disciplinaAbierta)pintarMarcasDisciplina($('ses-records'),disciplinaAbierta,sesionesFicha);
}

// ---------- Pantalla de récords ----------
(function () {
  const zona=$('lista-records'),selTipo=$('rec-tipo'),selGrupo=$('rec-grupo'),selAmbito=$('rec-ambito'),selDisciplina=$('rec-disciplina');
  let revision=0;
  GRUPOS_RECORD.forEach(g=>selTipo.add(new Option(nombreGrupoSerie(g),g)));
  selGrupo.add(new Option('Todos los grupos',''));
  TODAS_LAS_ZONAS.forEach(g=>selGrupo.add(new Option(g,g)));
  selDisciplina.add(new Option('Todas las disciplinas',''));
  RESISTENCIA.disciplinas.forEach(d=>selDisciplina.add(new Option(d,d)));
  async function pintarRecords(){
    const turno=++revision,esRes=selAmbito.value==='resistencia';
    $('rec-filtros-ej').hidden=esRes;
    $('rec-filtros-res').hidden=!esRes;
    $('rec-descripcion').textContent=esRes?'Marcas de todo el historial, independientes por disciplina. Los ritmos más bajos y las velocidades más altas son mejores.':'Peso máximo y mejor serie (peso × repeticiones), de todo el historial por tipo de serie. Calentamiento y aproximación no cuentan.';
    zona.textContent='';
    if(esRes){
      zona.append(crear('p','suave','Cargando marcas…'));
      let sesiones;
      try{sesiones=await BD.todasSesiones();}
      catch(e){if(turno===revision)zona.replaceChildren(crear('p','mensaje error','No se pudieron consultar las marcas. Vuelve a abrir Récords.'));return;}
      if(turno!==revision)return;
      zona.textContent='';
      for(const d of RESISTENCIA.disciplinas.filter(d=>!selDisciplina.value||d===selDisciplina.value)){
        const t=crear('div','tarjeta tarjeta-capacidad');aplicarAcento(t,'Resistencia');
        t.append(crear('p','ej-nombre',d));
        const marcas=crear('div','record-sesion-lista');pintarMarcasDisciplina(marcas,d,sesiones);t.append(marcas);
        const ac=crear('div','acciones');ac.append(boton('Abrir disciplina','',()=>abrirDisciplina(d)));t.append(ac);
        zona.append(t);
      }
      return;
    }
    const tipo=selTipo.value,grupo=selGrupo.value,filas=[];
    ejercicios.forEach(ej=>{
      if(familiaDe(ej)!=='Muscular')return;
      if(grupo&&ej.grupo!==grupo)return;
      const rec=calcularRecordsEjercicio(registrosDeEjercicio(ej.id))[tipo];
      if(rec&&rec.peso)filas.push({ej,rec});
    });
    if(!filas.length){
      zona.append(crear('div','tarjeta suave','Todavía no hay récords de «'+nombreGrupoSerie(tipo)+'»'+(grupo?' en '+grupo:'')+'. Aparecen cuando guardas series con peso de ese tipo.'));
      return;
    }
    filas.sort((a,b)=>TODAS_LAS_ZONAS.indexOf(a.ej.grupo)-TODAS_LAS_ZONAS.indexOf(b.ej.grupo)||a.ej.nombre.localeCompare(b.ej.nombre,'es'));
    let grupoActual=null;
    filas.forEach(({ej,rec})=>{
      if(ej.grupo!==grupoActual){grupoActual=ej.grupo;zona.append(crear('h3','titulo-semana',grupoActual));}
      const t=crear('div','tarjeta tarjeta-capacidad');aplicarAcento(t,clasificacionDe(ej).bloque);t.append(crear('p','ej-nombre',ej.nombre));
      lineasRecord(rec).forEach(l=>t.append(crear('p','serie-linea',l)));
      const ac=crear('div','acciones');ac.append(boton('Abrir ejercicio','',()=>abrirEjercicio(ej,false)));t.append(ac);zona.append(t);
    });
  }
  for(const el of [selAmbito,selTipo,selGrupo,selDisciplina])el.addEventListener('change',pintarRecords);
  document.querySelector('.pestana[data-vista="vista-records"]').addEventListener('click',pintarRecords);
  window.actualizarRecordsSiVisible=()=>{if($('vista-records').classList.contains('activa'))pintarRecords();};
})();
