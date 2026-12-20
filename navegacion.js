// NEMEA v1.23 — Navegación y presentación. No modifica datos.
const ICONOS_NEMEA={
 inicio:'M3 10 12 3l9 7v11h-6v-7H9v7H3z',planes:'M5 4h14v17H5z M9 2v4 M15 2v4 M5 9h14 M9 13h6 M9 17h4',ejercicios:'M3 9v6 M6 6v12 M18 6v12 M21 9v6 M6 12h12 M3 12h3 M18 12h3',estadisticas:'M3 3v18h18 M7 16v-4 M12 16V8 M17 16V5',records:'M8 3h8v7a4 4 0 0 1-8 0z M8 5H4v3a4 4 0 0 0 4 4 M16 5h4v3a4 4 0 0 1-4 4 M12 14v5 M8 21h8 M8 19h8',documentos:'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6',historial:'M3 11a9 9 0 1 1 3 8 M3 4v7h7 M12 7v5l4 2',temporizador:'M9 2h6 M12 2v3 M19 6l2-2 M12 9v5l3 2 M12 5a8 8 0 1 0 0 16 8 8 0 0 0 0-16',copias:'M4 13v8h16v-8 M8 12l4 4 4-4 M12 3v13',resistencia:'M12 20 4 12C-1 6 7 1 12 7c5-6 13-1 8 5z M3 11h5l2-3 3 6 2-3h6',coordinacion:'M12 2v4 M12 18v4 M2 12h4 M18 12h4 M12 5a7 7 0 1 0 0 14 7 7 0 0 0 0-14 M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4',flexibilidad:'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4 M3 9l9 2 9-2 M12 11v4l-6 6 M12 15l6 6',velocidad:'M13 2 4 14h7l-1 8 10-13h-7z',flecha:'m9 6 6 6-6 6'};
const ICONOS_CAPACIDAD={'Fuerza':'ejercicios','Resistencia':'resistencia','Coordinación y agilidad':'coordinacion','Flexibilidad y movilidad':'flexibilidad','Velocidad y potencia':'velocidad'};
function iconoNemea(nombre){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('fill','none');svg.setAttribute('stroke','currentColor');svg.setAttribute('stroke-width','1.75');svg.setAttribute('stroke-linecap','round');svg.setAttribute('stroke-linejoin','round');svg.setAttribute('aria-hidden','true');svg.setAttribute('focusable','false');svg.classList.add('icono-nemea');
  path.setAttribute('d',ICONOS_NEMEA[nombre]||ICONOS_NEMEA.ejercicios);svg.append(path);return svg;
}
function iconoCapacidad(bloque){return iconoNemea(ICONOS_CAPACIDAD[bloque]);}
function aplicarAcento(el,bloque){el.style.setProperty('--capacidad',ACENTOS_CAPACIDAD[bloque]||'#9a9aa2');}
function indicadoresCapacidades(bloques){
  const cont=crear('div','indicadores-capacidades');
  if(!bloques.length){cont.append(crear('span','suave','Sin bloques'));return cont;}
  for(const bloque of bloques){const e=crear('span','indicador-capacidad');aplicarAcento(e,bloque);e.append(iconoCapacidad(bloque),crear('span','',bloque));cont.append(e);}
  return cont;
}
function irVista(id){document.querySelector('.pestana[data-vista="'+id+'"]').click();}
function irCatalogo(bloque=''){
  for(const id of ['buscador','filtro-grupo','filtro-carga','filtro-tipo','filtro-subtipo'])$(id).value='';
  $('filtro-familia').value=bloque;actualizarFiltros();irVista('vista-ejercicios');
}
for(const bloque of CAPACIDADES){
  const b=crear('button','capacidad-tarjeta');b.type='button';b.dataset.capacidad=bloque;aplicarAcento(b,bloque);
  const rec=crear('span','capacidad-icono');rec.append(iconoCapacidad(bloque));
  b.append(rec,crear('span','capacidad-nombre',bloque),iconoNemea('flecha'));b.onclick=()=>irCatalogo(bloque);$('inicio-capacidades').append(b);
}
document.querySelectorAll('[data-icono]').forEach(b=>b.prepend(iconoNemea(b.dataset.icono)));
$('inicio-planes').onclick=()=>irVista('vista-entrenamientos');
$('inicio-ejercicios').onclick=()=>irCatalogo();
$('inicio-records').onclick=()=>irVista('vista-records');
$('inicio-temporizador').onclick=()=>irVista('vista-temporizador');
$('inicio-copias').onclick=()=>$('btn-datos').click();
$('datos-recordatorio').onclick=()=>{$('btn-cerrar-datos').click();$('btn-recordatorio').click();};
let modoAcceso='estadisticas';
function abrirAcceso(modo){
  modoAcceso=modo;$('acceso-titulo').textContent=modo==='estadisticas'?'Estadísticas':'Historial';
  $('acceso-ambito-label').hidden=modo==='historial';$('acceso-ambito').value=modo==='historial'?'ejercicios':'planes';
  $('acceso-buscar').value='';pintarAcceso();$('modal-acceso').classList.remove('oculto');$('modal-acceso').scrollTop=0;
}
function enfocarSeccion(id){
  requestAnimationFrame(()=>{const e=$(id);if(e&&e.getClientRects().length)e.scrollIntoView({block:'start'});});
}
function pintarAcceso(){
  const lista=$('acceso-lista');lista.textContent='';
  const q=quitaTildes($('acceso-buscar').value.trim()),stats=modoAcceso==='estadisticas';
  const entries=$('acceso-ambito').value==='planes'&&stats
    ? planes.map(p=>({nombre:p.nombre,detalle:tipoPlanDe(p),abrir:()=>{abrirPlan(p);enfocarSeccion('estadisticas-plan');}}))
    : ejercicios.map(e=>({nombre:e.nombre,detalle:etiquetasClasificacion(e).join(' · '),abrir:()=>{abrirEjercicio(e,false);enfocarSeccion(stats?'titulo-estadisticas-ejercicio':'titulo-historial-ejercicio');}}));
  if(!stats)for(const d of NEMEA_MODELO.clasificaciones.Resistencia.disciplinas)entries.push({nombre:d,detalle:'Resistencia · Sesiones',abrir:async()=>{await abrirDisciplina(d);enfocarSeccion('titulo-historial-sesion');}});
  entries.filter(e=>quitaTildes(e.nombre).includes(q)).sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')).forEach(e=>{
    const b=crear('button','acceso-item');b.type='button';const t=crear('span','acceso-texto');t.append(crear('strong','',e.nombre),crear('span','suave',e.detalle));b.append(t,iconoNemea('flecha'));b.onclick=()=>{$('modal-acceso').classList.add('oculto');e.abrir();};lista.append(b);
  });
  if(!lista.childElementCount)lista.append(crear('p','suave','No hay resultados.'));
}
$('inicio-estadisticas').onclick=()=>abrirAcceso('estadisticas');$('inicio-historial').onclick=()=>abrirAcceso('historial');
$('acceso-cerrar').onclick=()=>$('modal-acceso').classList.add('oculto');
$('acceso-buscar').oninput=pintarAcceso;$('acceso-ambito').onchange=pintarAcceso;
