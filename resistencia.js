// NEMEA v1.21 — Registro de una sesión completa, independiente de las series.
const RESISTENCIA = NEMEA_MODELO.clasificaciones.Resistencia;
const CAMPOS_MEDICION_SES = ['duracionSegundos','distancia','media','mejor','fcMedia','fcMaxima','z1','z2','z3','z4','z5','calorias'];
const IDS_MEDICION_SES = ['ses-duracion','ses-distancia','ses-media','ses-maxima','ses-fc-media','ses-fc-maxima','ses-z1','ses-z2','ses-z3','ses-z4','ses-z5','ses-calorias'];
const ZONAS_SES = ['z1','z2','z3','z4','z5'];
const unidadDistancia = d => d==='Piscina'?'m':'km';
const unidadRitmo = d => d==='Bici'?'km/h':d==='Piscina'?'min/100 m':'min/km';
const decimalSesion = n => String(n).replace('.',',');
function validarSesion(s) {
  const exigir=(cond,msg)=>{if(!cond)throw new Error(msg);};
  exigir(s && typeof s==='object' && !Array.isArray(s) && s.versionSesion===1,'Versión de sesión no válida.');
  exigir(NEMEA_MODELO.validarDisciplina(s.disciplina,s.tipo,s.subtipo),'Disciplina, tipo o subtipo no válido.');
  exigir(typeof s.fecha==='string' && /^\d{4}-\d{2}-\d{2}$/.test(s.fecha) && !Number.isNaN(Date.parse(s.fecha)) && new Date(s.fecha).toISOString().slice(0,10)===s.fecha,'Fecha de sesión no válida.');
  exigir(typeof s.notas==='string','Notas de sesión no válidas.');
  for(const k of CAMPOS_MEDICION_SES) {
    exigir(Object.hasOwn(s,k) && (s[k]===null || (typeof s[k]==='number' && Number.isFinite(s[k]) && s[k]>=0)), 'Medición no válida: '+k+'.');
  }
  exigir(s.duracionSegundos===null || (Number.isSafeInteger(s.duracionSegundos)&&s.duracionSegundos>0),'La duración debe ser positiva, en hh:mm:ss.');
  for(const k of ['fcMedia','fcMaxima']) exigir(s[k]===null||s[k]>0,'La frecuencia cardíaca debe ser positiva.');
  exigir(s.fcMedia===null||s.fcMaxima===null||s.fcMedia<=s.fcMaxima,'La FC media no puede superar a la máxima.');
  if(s.disciplina==='Bici') exigir(s.media===null||s.mejor===null||s.media<=s.mejor,'La velocidad media no puede superar a la máxima.');
  else {
    exigir((s.media===null||s.media>0)&&(s.mejor===null||s.mejor>0),'El ritmo debe ser positivo.');
    exigir(s.media===null||s.mejor===null||s.mejor<=s.media,'El mejor ritmo debe ser igual o menor que el ritmo medio.');
  }
  const zs=ZONAS_SES.map(k=>s[k]).filter(v=>v!==null);
  const suma=zs.reduce((a,b)=>a+b,0);
  exigir(zs.every(v=>v<=100),'Cada zona debe estar entre 0 y 100 %.'); 
  exigir(suma<=101+1e-8,'La suma de las zonas no puede superar el 101 % (tolerancia de redondeo).');
  exigir(zs.length!==5||suma>=99-1e-8,'Las cinco zonas deben sumar aproximadamente 100 % (entre 99 % y 101 %).');
  return s;
}
function leerDuracionSesion(t) {
  if(!t.trim())return null;
  const m=/^(\d+):([0-5]\d):([0-5]\d)$/.exec(t.trim());
  if(!m)throw new Error('Introduce la duración como hh:mm:ss (ejemplo: 01:15:30).');
  return Number(m[1])*3600+Number(m[2])*60+Number(m[3]);
}
function leerRitmoSesion(t) {
  if(!t.trim())return null;
  const m=/^(\d+):([0-5]\d(?:[.,]\d{1,3})?)$/.exec(t.trim());
  if(!m)throw new Error('Introduce el ritmo como min:ss (ejemplo: 05:30).');
  return Number(m[1])*60+Number(m[2].replace(',','.'));
}
function formatoDuracionSesion(n) {
  if(n===null||n===undefined)return '';
  return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
}
function formatoRitmoSesion(n) {
  if(n===null||n===undefined)return '';
  // La parte decimal se conserva con precisión práctica, sin errores binarios visibles.
  const miliseg=Math.round(n*1000),min=Math.floor(miliseg/60000),seg=(miliseg%60000)/1000;
  const [entero,decimal]=String(seg).split('.');
  return String(min).padStart(2,'0')+':'+entero.padStart(2,'0')+(decimal?'.'+decimal:'');
}
let disciplinaAbierta=null, sesionPlan=null, sesionesFicha=[], sesionEditando=null, sesionOcupada=false;
function mensajeSesion(t,error=false,record=false){$('ses-mensaje').textContent=t;$('ses-mensaje').className='mensaje'+(error?' error':record?' record':'');}
function rellenarTiposSesion(filtro=false, tipo='',subtipo='') {
  const elTipo=$(filtro?'ses-filtro-tipo':'ses-tipo'), elSub=$(filtro?'ses-filtro-subtipo':'ses-subtipo');
  rellenar(elTipo,Object.keys(RESISTENCIA.tipos),filtro?'Todos los tipos':'Selecciona tipo');
  elTipo.value=Object.hasOwn(RESISTENCIA.tipos,tipo)?tipo:'';
  actualizarSubtiposSesion(filtro,subtipo);
}
function actualizarSubtiposSesion(filtro=false,subtipo=''){
  const t=$(filtro?'ses-filtro-tipo':'ses-tipo').value, sub=$(filtro?'ses-filtro-subtipo':'ses-subtipo');
  const tipos=Object.hasOwn(RESISTENCIA.tipos,t)?RESISTENCIA.tipos[t]:[];
  rellenar(sub,tipos,filtro?'Todos los subtipos':'Selecciona subtipo');
  sub.value=tipos.includes(subtipo)?subtipo:'';
  sub.disabled=tipos.length===0;
}
function ajustarUnidadesSesion(){
  const d=disciplinaAbierta,bici=d==='Bici',unidad=unidadRitmo(d);
  $('ses-distancia-label').textContent='Distancia ('+unidadDistancia(d)+')';
  $('ses-media-label').textContent=(bici?'Velocidad media':'Ritmo medio')+' ('+unidad+')';
  $('ses-maxima-label').textContent=(bici?'Velocidad máxima':'Mejor ritmo')+' ('+unidad+')';
  for(const id of ['ses-media','ses-maxima']){
    const el=$(id);el.type=bici?'number':'text';el.inputMode=bici?'decimal':'text';
    el.min='0';el.step='any';el.placeholder=bici?'Ej: 24,5':'Ej: 05:30';
  }
}
function actualizarSumaZonas(){
  const vs=ZONAS_SES.map(k=>$('ses-'+k).value).filter(v=>v!=='').map(Number);
  $('ses-suma-zonas').textContent=vs.length?'Total introducido: '+decimalSesion(Number(vs.reduce((a,b)=>a+b,0).toFixed(3)))+' % · '+vs.length+'/5 zonas':'';
}
function nuevaSesion(){
  sesionEditando=null;$('ses-form-titulo').textContent='Nueva sesión';$('ses-guardar').textContent='Guardar sesión';$('ses-cancelar').hidden=true;
  $('ses-fecha').value=new Date().toLocaleDateString('sv-SE');
  rellenarTiposSesion(false,sesionPlan?.tipo||'',sesionPlan?.subtipo||'');
  for(const id of IDS_MEDICION_SES)$(id).value='';
  $('ses-notas').value='';actualizarSumaZonas();
}
async function abrirDisciplina(d,tipo=null,subtipo=null,desdePlan=false){
  if(!RESISTENCIA.disciplinas.includes(d)||sesionOcupada)return;
  sesionOcupada=true;
  try{
    sesionesFicha=(await BD.todasSesiones()).filter(s=>s.disciplina===d);
    disciplinaAbierta=d;sesionPlan=NEMEA_MODELO.validarDisciplina(d,tipo,subtipo)?{tipo,subtipo}:null;
    $('ses-titulo').textContent=d;$('ses-contexto').textContent='Resistencia'+(desdePlan&&planAbierto?' · '+planAbierto.nombre+' · '+etiquetaDia():'');
    ajustarUnidadesSesion();nuevaSesion();rellenarTiposSesion(true);$('ses-desde').value='';$('ses-hasta').value='';
    mensajeSesion('');$('ses-records-panel').open=false;pintarHistorialSesiones();$('ses-cerrar').textContent=desdePlan?'Volver al día':'Cerrar';
    $('modal-resistencia').classList.remove('oculto');$('modal-resistencia').scrollTop=0;
  }catch(e){alert('No se pudieron abrir las sesiones. Vuelve a intentarlo.');}
  finally{sesionOcupada=false;}
}
function numeroSesion(id){
  const el=$(id);
  if(el.validity.badInput)throw new Error('Introduce un número válido.');
  return el.value.trim()===''?null:Number(el.value);
}
function leerFormularioSesion(){
  const anterior=sesionEditando===null?null:sesionesFicha.find(s=>s.id===sesionEditando);
  const s={...(anterior||{}),versionSesion:1,fecha:$('ses-fecha').value,disciplina:disciplinaAbierta,tipo:$('ses-tipo').value,subtipo:$('ses-subtipo').value,
    duracionSegundos:leerDuracionSesion($('ses-duracion').value),distancia:numeroSesion('ses-distancia'),
    media:disciplinaAbierta==='Bici'?numeroSesion('ses-media'):leerRitmoSesion($('ses-media').value),
    mejor:disciplinaAbierta==='Bici'?numeroSesion('ses-maxima'):leerRitmoSesion($('ses-maxima').value),
    fcMedia:numeroSesion('ses-fc-media'),fcMaxima:numeroSesion('ses-fc-maxima'),calorias:numeroSesion('ses-calorias'),notas:$('ses-notas').value.trim()};
  if(anterior&&disciplinaAbierta!=='Bici'){if($('ses-media').value===formatoRitmoSesion(anterior.media))s.media=anterior.media;if($('ses-maxima').value===formatoRitmoSesion(anterior.mejor))s.mejor=anterior.mejor;}
  for(const z of ZONAS_SES)s[z]=numeroSesion('ses-'+z);
  return validarSesion(s);
}
function sesionesFiltradas(){
  const t=$('ses-filtro-tipo').value,sub=$('ses-filtro-subtipo').value,desde=$('ses-desde').value,hasta=$('ses-hasta').value;
  return sesionesFicha.filter(s=>(!t||s.tipo===t)&&(!sub||s.subtipo===sub)&&(!desde||s.fecha>=desde)&&(!hasta||s.fecha<=hasta)).sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.id-a.id);
}
function textoSesion(s){
  const campos=[], poner=(v,txt)=>{if(v!==null&&v!==undefined)campos.push(txt);};
  poner(s.duracionSegundos,'Duración: '+formatoDuracionSesion(s.duracionSegundos));
  poner(s.distancia,'Distancia: '+decimalSesion(s.distancia)+' '+unidadDistancia(s.disciplina));
  const metrica=v=>s.disciplina==='Bici'?decimalSesion(v):formatoRitmoSesion(v);
  poner(s.media,(s.disciplina==='Bici'?'Vel. media: ':'Ritmo medio: ')+metrica(s.media)+' '+unidadRitmo(s.disciplina));
  poner(s.mejor,(s.disciplina==='Bici'?'Vel. máxima: ':'Mejor ritmo: ')+metrica(s.mejor)+' '+unidadRitmo(s.disciplina));
  poner(s.fcMedia,'FC media: '+s.fcMedia+' ppm');poner(s.fcMaxima,'FC máxima: '+s.fcMaxima+' ppm');
  for(const z of ZONAS_SES)poner(s[z],z.toUpperCase()+': '+decimalSesion(s[z])+' %');
  poner(s.calorias,decimalSesion(s.calorias)+' kcal');
  if(s.notas)campos.push('Notas: '+s.notas);
  return campos.join(' · ')||'Sin mediciones registradas.';
}
function pintarHistorialSesiones(){
  pintarRecordsFichaSesion();
  const ultimo=$('ses-ultimo');ultimo.textContent='';
  const recientes=sesionesFicha.slice().sort((a,b)=>b.fecha.localeCompare(a.fecha)||b.id-a.id);
  if(recientes.length){const s=recientes[0];ultimo.append(crear('p','ultimo-titulo','Última sesión · '+fechaBonita(s.fecha)),crear('p','ej-notas',s.tipo+' · '+s.subtipo),crear('p','serie-linea',textoSesion(s)));}
  else ultimo.appendChild(crear('p','suave','Todavía no hay sesiones de esta disciplina.'));
  const zona=$('ses-historial');zona.textContent='';
  const lista=sesionesFiltradas();let fecha=null,grupo;
  if($('ses-desde').value&&$('ses-hasta').value&&$('ses-desde').value>$('ses-hasta').value){zona.appendChild(crear('p','mensaje error','La fecha inicial debe ser anterior o igual a la final.'));return;}
  if(!lista.length){zona.appendChild(crear('p','suave','No hay sesiones que coincidan.'));return;}
  for(const s of lista){
    if(fecha!==s.fecha){fecha=s.fecha;grupo=crear('div','tarjeta-interna');grupo.appendChild(crear('p','ultimo-titulo',fechaBonita(fecha)));zona.appendChild(grupo);}
    const fila=crear('div','fila-registro');fila.append(crear('p','ej-nombre',s.tipo),crear('p','ej-notas',s.subtipo),crear('p','serie-linea',textoSesion(s)));
    const ac=crear('div','acciones');ac.append(boton('Editar','',()=>editarSesion(s)),boton('Borrar','peligro',()=>borrarSesion(s)));fila.appendChild(ac);grupo.appendChild(fila);
  }
}
function editarSesion(s){
  if(sesionOcupada)return;
  sesionEditando=s.id;$('ses-form-titulo').textContent='Editar sesión';$('ses-guardar').textContent='Guardar cambios';$('ses-cancelar').hidden=false;
  $('ses-fecha').value=s.fecha;rellenarTiposSesion(false,s.tipo,s.subtipo);
  CAMPOS_MEDICION_SES.forEach((k,i)=>{$(IDS_MEDICION_SES[i]).value=s[k]===null?'':k==='duracionSegundos'?formatoDuracionSesion(s[k]):(k==='media'||k==='mejor')&&s.disciplina!=='Bici'?formatoRitmoSesion(s[k]):s[k];});
  $('ses-notas').value=s.notas;actualizarSumaZonas();mensajeSesion('Editando la sesión del '+fechaBonita(s.fecha)+'.');
  $('formulario-sesion').scrollIntoView({block:'start',behavior:'smooth'});
}
async function borrarSesion(s){
  if(sesionOcupada||!confirm('¿Borrar la sesión de '+s.disciplina+' del '+fechaBonita(s.fecha)+'?'))return;
  sesionOcupada=true;
  try{await BD.borrarSesion(s.id);sesionesFicha=sesionesFicha.filter(x=>x.id!==s.id);if(sesionEditando===s.id)nuevaSesion();pintarHistorialSesiones();mensajeSesion('Sesión borrada.');actualizarRecordsSiVisible();}
  catch(e){mensajeSesion('No se pudo borrar la sesión.',true);}finally{sesionOcupada=false;}
}
function cerrarDisciplina(){
  if(sesionOcupada)return;
  $('modal-resistencia').classList.add('oculto');disciplinaAbierta=null;sesionPlan=null;sesionEditando=null;sesionesFicha=[];
}
$('ses-tipo').onchange=()=>actualizarSubtiposSesion(false);
$('ses-filtro-tipo').onchange=()=>{actualizarSubtiposSesion(true);pintarHistorialSesiones();};
for(const id of ['ses-filtro-subtipo','ses-desde','ses-hasta'])$(id).onchange=pintarHistorialSesiones;
for(const z of ZONAS_SES)$('ses-'+z).oninput=actualizarSumaZonas;
$('ses-cancelar').onclick=()=>{if(!sesionOcupada){nuevaSesion();mensajeSesion('Edición cancelada.');}};
$('ses-cerrar').onclick=cerrarDisciplina;
$('formulario-sesion').addEventListener('submit',async ev=>{
  ev.preventDefault();if(!disciplinaAbierta||sesionOcupada)return;
  let s;try{s=leerFormularioSesion();}catch(e){mensajeSesion(e.message,true);return;}
  sesionOcupada=true;$('ses-guardar').disabled=true;
  try{
    // Consultar las marcas anteriores solo en una sesión nueva, no en una corrección.
    const nueva=sesionEditando===null;
    const antes=nueva?calcularRecordsDisciplina(sesionesFicha,s.disciplina):null;
    const id=await BD.guardarSesion(s);s.id=id;
    sesionesFicha=sesionesFicha.filter(x=>x.id!==id);sesionesFicha.push(s);
    const avisos=antes?avisosRecordsSesion(antes,calcularRecordsDisciplina(sesionesFicha,s.disciplina),s.disciplina,id):'';
    nuevaSesion();pintarHistorialSesiones();
    if(avisos)$('ses-records-panel').open=true;
    mensajeSesion('Sesión guardada.'+(avisos?'\n'+avisos:''),false,!!avisos);
    actualizarRecordsSiVisible();
  }
  catch(e){mensajeSesion('No se pudo guardar la sesión.',true);}
  finally{sesionOcupada=false;$('ses-guardar').disabled=false;}
});
$('ses-exportar').onclick=()=>{const lista=sesionesFiltradas();if(!lista.length){mensajeSesion('No hay sesiones con esos filtros.',true);return;}exportarCsvSesiones(lista);mensajeSesion('CSV exportado: '+lista.length+' sesiones.');};
