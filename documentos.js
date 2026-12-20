// NEMEA v1.22 — PDF locales reutilizables. Los planes solo guardan identificadores.
let documentosLocales=[], destinoDocumentos=null, documentosOcupados=false;
function ubicacionesPdf(planesLista){
  const lista=[];
  for(const p of planesLista){
    lista.push({obj:p,etiqueta:p.nombre+' · Plan general'});
    p.semanas.forEach((s,si)=>s.dias.forEach((d,di)=>(d.bloques||[]).forEach((b,bi)=>lista.push({
      obj:b,etiqueta:p.nombre+' · Semana '+(si+1)+' / Día '+(di+1)+' / Bloque '+(bi+1)+' · '+(b.nombre||b.bloque||'Sin clasificar')
    }))));
  }
  return lista;
}
function validarEnlacesPdf(planesLista,ids){
  for(const {obj,etiqueta} of ubicacionesPdf(planesLista)){
    if(!Object.hasOwn(obj,'pdfIds'))continue;
    if(!Array.isArray(obj.pdfIds)||new Set(obj.pdfIds).size!==obj.pdfIds.length||!obj.pdfIds.every(id=>Number.isSafeInteger(id)&&id>0&&ids.has(id)))
      throw new Error('Enlaces PDF no válidos en '+etiqueta+'.');
  }
  // No se permiten enlaces independientes en semanas, días o ejercicios.
  for(const p of planesLista)for(const s of p.semanas){
    if(Object.hasOwn(s,'pdfIds'))throw new Error('Enlaces PDF no permitidos en semanas.');
    for(const d of s.dias){
      if(Object.hasOwn(d,'pdfIds'))throw new Error('Enlaces PDF no permitidos en días.');
      for(const b of d.bloques||[])for(const a of b.apariciones||[])if(Object.hasOwn(a,'pdfIds'))throw new Error('Enlaces PDF no permitidos en ejercicios.');
    }
  }
}
function asociacionesPdf(id){return ubicacionesPdf(planes).filter(u=>u.obj.pdfIds?.includes(id)).map(u=>u.etiqueta);}
function documentoPorId(id){return documentosLocales.find(d=>d.id===id);}
function nombrePdf(n){
  const v=String(n||'').trim();
  if(!v||/[\u0000-\u001f]/.test(v))throw new Error('Introduce un nombre válido para el PDF.');
  return /\.pdf$/i.test(v)?v:v+'.pdf';
}
function tamPdf(n){return n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';}
async function comprobarPdf(blob){
  if(!(blob instanceof Blob)||blob.size<12)throw new Error('El archivo no es un PDF válido.');
  const cab=new TextDecoder().decode(await blob.slice(0,1024).arrayBuffer());
  const fin=new TextDecoder().decode(await blob.slice(Math.max(0,blob.size-4096)).arrayBuffer());
  if(!/%PDF-[12]\.\d/.test(cab)||!fin.includes('%%EOF'))throw new Error('El archivo no parece un PDF completo (cabecera o final incorrectos).');
  const hash=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
async function prepararPdf(f){
  const blob=new Blob([f],{type:'application/pdf'});
  return {versionDocumento:1,nombre:nombrePdf(f.name),tamano:blob.size,sha256:await comprobarPdf(blob),blob};
}
async function cargarDocumentos(){documentosLocales=await BD.todosDocumentos();}
async function datosDocumentosJson(docs){
  const result=[];
  for(const d of docs){
    if(d.blob.size!==d.tamano||await comprobarPdf(d.blob)!==d.sha256)throw new Error('PDF local dañado: '+d.nombre);
    const bytes=new Uint8Array(await d.blob.arrayBuffer());let base64='';
    // Fragmentos múltiplos de 3 para evitar relleno intermedio y exceder argumentos JS.
    for(let i=0;i<bytes.length;i+=24576)base64+=btoa(String.fromCharCode(...bytes.subarray(i,i+24576)));
    const {blob,...meta}=d;result.push({...meta,base64});
  }
  return result;
}
async function validarDocumentosJson(docs){
  const ids=new Set(),hashes=new Set(),result=[];
  for(const d of docs){
    if(!d||typeof d!=='object'||Array.isArray(d)||!Number.isSafeInteger(d.id)||d.id<=0||ids.has(d.id)||d.versionDocumento!==1||typeof d.nombre!=='string'||nombrePdf(d.nombre)!==d.nombre||
      !Number.isSafeInteger(d.tamano)||d.tamano<12||typeof d.sha256!=='string'||!/^[a-f0-9]{64}$/.test(d.sha256)||hashes.has(d.sha256)||typeof d.base64!=='string')
      throw new Error('Identificador, nombre o metadatos PDF no válidos o duplicados.');
    const b=d.base64;
    if(b.length!==Math.ceil(d.tamano/3)*4||!(/^[A-Za-z0-9+/]*={0,2}$/).test(b))throw new Error('Contenido PDF inválido: '+d.nombre);
    const trozos=[];
    for(let i=0;i<b.length;i+=32768){
      let t;try{t=atob(b.slice(i,i+32768));}catch(_){throw new Error('PDF codificado incorrectamente: '+d.nombre);}
      const bytes=new Uint8Array(t.length);for(let j=0;j<t.length;j++)bytes[j]=t.charCodeAt(j);trozos.push(bytes);
    }
    const blob=new Blob(trozos,{type:'application/pdf'});
    if(blob.size!==d.tamano||await comprobarPdf(blob)!==d.sha256)throw new Error('El PDF está dañado: '+d.nombre);
    ids.add(d.id);hashes.add(d.sha256);const {base64,...meta}=d;result.push({...meta,blob});
  }
  return result;
}
function abrirArchivoPdf(doc,descarga=false){
  if(!doc?.blob){alert('No se encuentra el archivo PDF.');return;}
  const url=URL.createObjectURL(doc.blob),a=document.createElement('a');
  a.href=url;
  if(descarga)a.download=doc.nombre;
  else{a.target='_blank';a.rel='noopener noreferrer';}
  document.body.appendChild(a);a.click();a.remove();
  // No revocar inmediatamente: el visor externo necesita tiempo para cargar.
  setTimeout(()=>URL.revokeObjectURL(url),600000);
}
function pintarAdjuntos(zona,obj,destino){
  zona.textContent='';
  const ids=obj.pdfIds||[];
  if(ids.length)zona.appendChild(crear('p','ultimo-titulo','Documentos PDF'));
  for(const id of ids){
    const doc=documentoPorId(id),fila=crear('div','pdf-fila');
    fila.appendChild(boton(doc?.nombre||'PDF no encontrado','pdf-nombre',()=>abrirArchivoPdf(doc)));
    fila.appendChild(boton('Quitar','peligro',async()=>{
      if(confirm('¿Quitar este enlace? El archivo seguirá en la biblioteca y en los demás planes o bloques.'))await ejecutarDocumentos('quitar',{id,destino});
    }));
    zona.appendChild(fila);
  }
  zona.appendChild(boton(ids.length?'Añadir PDF':'Adjuntar PDF','',()=>abrirDocumentos(destino)));
}
function objetoDestinoPdf(destino){
  const p=planes.find(p=>p.id===destino?.planId);
  return destino?.b===undefined?p:p?.semanas[destino.s]?.dias[destino.d]?.bloques[destino.b];
}
function mensajeDocs(t,error=false){$('docs-mensaje').textContent=t;$('docs-mensaje').className='mensaje'+(error?' error':'');}
function pintarDocumentos(){
  const zona=$('docs-lista');zona.textContent='';
  const obj=destinoDocumentos?objetoDestinoPdf(destinoDocumentos):null;
  if(!documentosLocales.length){zona.appendChild(crear('p','suave','Todavía no hay PDF guardados.'));return;}
  documentosLocales.slice().sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')).forEach(doc=>{
    const asociaciones=asociacionesPdf(doc.id),t=crear('div','tarjeta-interna');
    t.append(boton(doc.nombre,'pdf-nombre',()=>abrirArchivoPdf(doc)),crear('p','suave',tamPdf(doc.tamano)+' · '+asociaciones.length+' asociación(es)'));
    if(asociaciones.length){
      const det=crear('details','');det.appendChild(crear('summary','suave','Consultar asociaciones'));asociaciones.forEach(x=>det.appendChild(crear('p','ej-notas',x)));t.appendChild(det);
    }
    const ac=crear('div','acciones');
    if(destinoDocumentos){
      const vinc=boton(obj?.pdfIds?.includes(doc.id)?'Ya adjuntado':'Adjuntar existente','principal',()=>ejecutarDocumentos('asociar',{id:doc.id,destino:destinoDocumentos}));
      vinc.disabled=!!obj?.pdfIds?.includes(doc.id);ac.appendChild(vinc);
    }
    ac.appendChild(boton('Descargar','',()=>abrirArchivoPdf(doc,true)));
    ac.appendChild(boton('Renombrar','',async()=>{
      const nuevo=prompt('Nombre del documento',doc.nombre);if(nuevo===null)return;
      try{await ejecutarDocumentos('renombrar',{id:doc.id,nombre:nombrePdf(nuevo)});}catch(e){mensajeDocs(e.message,true);}
    }));
    ac.appendChild(boton('Eliminar','peligro',async()=>{
      if(!confirm('¿Eliminar definitivamente "'+doc.nombre+'"? Tiene '+asociaciones.length+' asociación(es). Se quitará de todos los planes y bloques. Esta acción no se puede deshacer.'))return;
      await ejecutarDocumentos('borrar',{id:doc.id});
    }));
    t.appendChild(ac);zona.appendChild(t);
  });
}
async function refrescarDocumentos(){
  [documentosLocales,planes]=await Promise.all([BD.todosDocumentos(),BD.todosPlanes()]);
  if(planAbierto){
    planAbierto=planes.find(p=>p.id===planAbierto.id)||null;
    if(planAbierto){pintarPlan();if(diaAbierto)pintarEjerciciosDia();}
  }
  pintarPlanes();
}
async function ejecutarDocumentos(tipo,datos){
  if(documentosOcupados)return;
  documentosOcupados=true;$('docs-cerrar').disabled=true;$('docs-subir').disabled=true;
  const visible=!$('modal-documentos').classList.contains('oculto');
  try{
    await BD.cambiarDocumentos(tipo,datos);
    await refrescarDocumentos();
    if(visible){pintarDocumentos();mensajeDocs(tipo==='subir'?'PDF guardado o reutilizado.':tipo==='asociar'?'PDF adjuntado.':'Cambio guardado.');}
  }catch(e){const msg=e?.name==='QuotaExceededError'?'No hay espacio suficiente para guardar el PDF.':(e?.message||'No se pudo completar la operación.');if(visible)mensajeDocs(msg,true);else alert(msg);}
  finally{documentosOcupados=false;$('docs-cerrar').disabled=false;$('docs-subir').disabled=false;}
}
async function abrirDocumentos(destino=null){
  if(documentosOcupados)return;
  destinoDocumentos=destino;mensajeDocs('');
  $('docs-titulo').textContent=destino?'Adjuntar PDF':'Documentos PDF';
  $('docs-contexto').textContent=destino?'Sube un archivo nuevo o selecciona uno existente.':'Biblioteca local. Un PDF puede utilizarse en varios entrenamientos.';
  $('modal-documentos').classList.remove('oculto');
  try{await cargarDocumentos();planes=await BD.todosPlanes();pintarDocumentos();}catch(e){mensajeDocs('No se pudieron leer los documentos.',true);}
}
$('btn-documentos').onclick=()=>abrirDocumentos();
$('docs-cerrar').onclick=()=>{if(!documentosOcupados){$('modal-documentos').classList.add('oculto');destinoDocumentos=null;}};
$('docs-subir').onclick=()=>$('docs-archivo').click();
$('docs-archivo').onchange=async e=>{
  const f=e.target.files[0];e.target.value='';if(!f||documentosOcupados)return;
  documentosOcupados=true;$('docs-subir').disabled=true;$('docs-cerrar').disabled=true;mensajeDocs('Comprobando PDF…');
  let doc;
  try{doc=await prepararPdf(f);}catch(err){mensajeDocs(err.message||'No se pudo leer el PDF.',true);}
  finally{documentosOcupados=false;$('docs-subir').disabled=false;$('docs-cerrar').disabled=false;}
  if(doc)await ejecutarDocumentos('subir',{doc,destino:destinoDocumentos});
};
