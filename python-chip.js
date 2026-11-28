/* Laboratorio Python v4.3. Python calcula; Gemini explica curvas y, con permiso, imagenes reducidas. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const form = $('formulario-python-chip');
  if (!form) return;
  const tipo = $('pychip-modulo'), organo = $('pychip-organo');
  const boton = $('btn-simular-pychip'), aviso = $('respuesta-python-chip');
  const bloque = $('resultado-python-chip');
  const nombres = {perfusion:'Perfusión y transporte',toxicidad:'Toxicidad celular',imagen:'Análisis de imágenes'};
  const graficas = [];
  let revisionResultados = 0;
  let revisionImagen = 0;
  let ocupado = false, imagenLista = false, estudios = [], ultimoAnalisis = null;
  const alcances = {
    perfusion: 'Modelo de transporte ilustrativo. Las propiedades numéricas no representan un órgano específico sin calibración.',
    toxicidad: 'Curva ajustada a los datos de viabilidad suministrados. CE50 y R² no demuestran por sí solos seguridad ni efecto clínico.',
    imagen: 'Segmentación exploratoria: una región detectada no equivale necesariamente a una célula identificada.'
  };
  const vista = $('pychip-imagen-entrada');
  const contexto = vista.getContext('2d',{willReadFrequently:true});
  const fmt=(v,d=3)=>new Intl.NumberFormat('es-CO',{maximumFractionDigits:d}).format(Number(v));
  function numero(v) {
    const s=String(v??'').trim().replace(/\s/g,'');
    if (!/^(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(s)) return NaN;
    return Number(s.replace(',','.'));
  }
  function limpiar() {
    revisionResultados++; // Invalida respuestas atrasadas si se borran los resultados.
    while (graficas.length) graficas.pop().destroy();
    bloque.hidden=true;
    ultimoAnalisis=null;
    $('pychip-gemini-panel').hidden=true;
    $('pychip-gemini-estado').textContent='';
    $('pychip-gemini-texto').textContent='';
    $('pychip-gemini-texto').hidden=true;
    const permitirImagen = $('pychip-gemini-incluir-imagen');
    if(permitirImagen) permitirImagen.checked=false;
    const avisoImagen = $('pychip-gemini-opt-imagen');
    if(avisoImagen) avisoImagen.hidden=true;
    document.querySelectorAll('#resultado-python-chip [data-resultado]').forEach(n=>n.hidden=true);
  }
  function mensaje(s) {aviso.textContent=s||''; aviso.hidden=!s;}
  function modoVisible(){
    document.querySelectorAll('.pychip-panel').forEach(p=>p.hidden=p.dataset.modulo!==tipo.value);
    $('pychip-nota-alcance').textContent=alcances[tipo.value]||'';
    limpiar(); mensaje('');
  }
  tipo.addEventListener('change',modoVisible);
  organo.addEventListener('change',()=>{limpiar();mensaje('');});
  modoVisible();

  function normalizar(t){return String(t??'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
  function mostrarOrganos(registros) {
    estudios=registros; const antes=organo.value; const vistos=new Map();
    registros.forEach(r=>{
      const o=String(r.organo??'').trim();
      if(o&&!vistos.has(normalizar(o))) vistos.set(normalizar(o),o);
    });
    organo.replaceChildren(new Option('Modelo general · sin órgano asignado','__general__'));
    [...vistos.values()].sort((a,b)=>a.localeCompare(b,'es')).forEach(o=>organo.add(new Option(o,o)));
    if([...organo.options].some(o=>o.value===antes)) organo.value=antes;
    $('pychip-carga-organos').textContent=`${vistos.size} órgano(s) disponible(s) desde MySQL.`;
  }
  document.addEventListener('estudios:actualizados',e=>{if(Array.isArray(e.detail))mostrarOrganos(e.detail);});
  async function cargarOrganos() {
    try {
      const r=await fetch('leer_dato.php',{cache:'no-store'});
      const j=await r.json();
      if(!r.ok||j.status!=='success'||!Array.isArray(j.data)) throw Error('Sin registros');
      mostrarOrganos(j.data);
    } catch(_){
      if(!estudios.length) $('pychip-carga-organos').textContent='No se pudo consultar MySQL. Usa el modelo general.';
    }
  }
  organo.addEventListener('focus',cargarOrganos);
  cargarOrganos();

  document.querySelectorAll('.pychip-step').forEach(b=>b.addEventListener('click',()=>{
    if(ocupado)return;
    const c=b.closest('.pychip-numero'), input=c.querySelector('input');
    const min=Number(c.dataset.min),max=Number(c.dataset.max),paso=Number(c.dataset.step),decs=Number(c.dataset.decimales);
    const actual=numero(input.value), sentido=Number(b.dataset.direccion);
    const v=Number.isFinite(actual)?Math.max(min,Math.min(max,Number((actual+sentido*paso).toFixed(8)))):(sentido>0?min:max);
    input.value=v.toFixed(decs).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'').replace('.',',');
    input.removeAttribute('aria-invalid');input.focus();limpiar();mensaje('');
  }));
  form.addEventListener('input',e=>{e.target.removeAttribute('aria-invalid');limpiar();mensaje('');});

  // Formulario de toxicidad: cada pareja se escribe en dos campos independientes.
  const toxFilas = $('pychip-tox-filas');
  let toxSiguienteId = 0;
  function renumerarToxicidad(){
    const filas=[...toxFilas.querySelectorAll('.pychip-tox-fila')];
    filas.forEach((fila,i)=>{
      fila.querySelector('.pychip-tox-num').textContent=String(i+1);
      fila.querySelector('.pychip-tox-x').setAttribute('aria-label',`Concentración de la medición ${i+1}, en microgramos por mililitro`);
      fila.querySelector('.pychip-tox-y').setAttribute('aria-label',`Viabilidad de la medición ${i+1}, en porcentaje`);
      fila.querySelector('.pychip-tox-quitar').disabled=filas.length<=5;
    });
    $('pychip-tox-agregar').disabled=filas.length>=30;
    $('pychip-tox-contador').textContent=`${filas.length} de 30 mediciones`;
  }
  function agregarFilaToxicidad(x='',y=''){
    if(toxFilas.children.length>=30)return;
    const id=++toxSiguienteId;
    const fila=document.createElement('div');
    fila.className='pychip-tox-fila';
    fila.innerHTML=`<span class="pychip-tox-num" aria-hidden="true"></span>
      <input id="pychip-tox-x-${id}" class="pychip-tox-x" type="text" inputmode="decimal" autocomplete="off" placeholder="Mayor que 0 (no incluir 0)" aria-label="Concentración de la medición">
      <input id="pychip-tox-y-${id}" class="pychip-tox-y" type="text" inputmode="decimal" autocomplete="off" placeholder="0 a 120" aria-label="Viabilidad de la medición">
      <button class="pychip-tox-quitar" type="button" aria-label="Eliminar esta medición" title="Eliminar medición">×</button>`;
    fila.querySelector('.pychip-tox-x').value=String(x);
    fila.querySelector('.pychip-tox-y').value=String(y);
    toxFilas.appendChild(fila);
    renumerarToxicidad();
  }
  for(let i=0;i<5;i++) agregarFilaToxicidad();
  $('pychip-tox-agregar').addEventListener('click',()=>{
    if(ocupado)return;
    agregarFilaToxicidad(); limpiar();mensaje('');
    toxFilas.lastElementChild?.querySelector('.pychip-tox-x')?.focus();
  });
  toxFilas.addEventListener('click',e=>{
    const quitar=e.target.closest('.pychip-tox-quitar');
    if(!quitar||ocupado||toxFilas.children.length<=5)return;
    quitar.closest('.pychip-tox-fila').remove();renumerarToxicidad();limpiar();mensaje('');
  });

  $('pychip-archivo').addEventListener('change',async e=>{
    const revisionCarga=++revisionImagen;
    imagenLista=false; limpiar(); mensaje('');
    const archivo=e.target.files?.[0];
    if(!archivo)return;
    if(!['image/png','image/jpeg'].includes(archivo.type)||archivo.size>5*1024*1024){
      mensaje('Selecciona una imagen JPG o PNG de máximo 5 MB.');return;
    }
    const url=URL.createObjectURL(archivo);
    try {
      const img=new Image();
      await new Promise((ok,fail)=>{img.onload=ok;img.onerror=fail;img.src=url;});
      if(revisionCarga!==revisionImagen)return; // El usuario cambió o limpió el archivo.
      if(img.naturalWidth>8192||img.naturalHeight>8192)throw Error('La imagen es demasiado grande.');
      contexto.fillStyle='#ffffff';contexto.fillRect(0,0,128,128);
      const escala=Math.min(128/img.naturalWidth,128/img.naturalHeight);
      const w=img.naturalWidth*escala,h=img.naturalHeight*escala;
      contexto.drawImage(img,(128-w)/2,(128-h)/2,w,h);
      imagenLista=true;
      $('pychip-estado-imagen').textContent=`Imagen cargada: ${archivo.name}. Python analizará una copia de 128 × 128 píxeles.`;
    }catch(err){if(revisionCarga===revisionImagen)mensaje('No se pudo abrir la imagen: '+err.message);}
    finally{URL.revokeObjectURL(url);}
  });

  // El boton borra solo las entradas de la herramienta visible.
  // No toca la base de datos, Python ni las credenciales de PHP.
  $('pychip-limpiar-campos').addEventListener('click',()=>{
    if(ocupado)return;
    const modulo=tipo.value;
    if(modulo==='perfusion'){
      document.querySelectorAll('.pychip-panel[data-modulo="perfusion"] input').forEach(input=>{
        input.value='';
        input.removeAttribute('aria-invalid');
      });
    }else if(modulo==='toxicidad'){
      toxFilas.replaceChildren();
      for(let i=0;i<5;i++) agregarFilaToxicidad();
    }else if(modulo==='imagen'){
      revisionImagen++; // Cancela cargas de imagen que todavía están en curso.
      const archivo=$('pychip-archivo');
      archivo.value='';
      imagenLista=false;
      $('pychip-estado-imagen').textContent='Selecciona un archivo JPG o PNG de tu equipo para analizarlo.';
      $('pychip-polaridad').selectedIndex=0;
      $('pychip-area-min').value='';
      $('pychip-umbral-img').value='';
      contexto.clearRect(0,0,vista.width,vista.height);
      ['pychip-img-original','pychip-img-mascara'].forEach(id=>{
        const canvas=$(id);
        canvas.getContext('2d').clearRect(0,0,canvas.width,canvas.height);
      });
    }
    document.querySelectorAll('#formulario-python-chip [aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
    limpiar();
    mensaje('');
  });

  function capturarEntrada(){
    if(tipo.value==='perfusion'){
      const d={modulo:'perfusion'};
      for(const caja of document.querySelectorAll('.pychip-panel[data-modulo=perfusion] .pychip-numero')){
        const el=caja.querySelector('input'),n=numero(el.value);
        const lo=Number(caja.dataset.min),hi=Number(caja.dataset.max);
        if(!Number.isFinite(n)||n<lo||n>hi){
          el.setAttribute('aria-invalid','true');el.focus();throw Error(`${el.name}: introduce un valor entre ${fmt(lo,4)} y ${fmt(hi,4)}.`);
        }
        d[el.name]=n;
      }
      if(d.pulso>=d.duracion)throw Error('La entrada debe durar menos que el tiempo total.');
      return d;
    }
    if(tipo.value==='toxicidad'){
      const filas=[...toxFilas.querySelectorAll('.pychip-tox-fila')];
      if(filas.length<5||filas.length>30)throw Error('Introduce entre 5 y 30 mediciones.');
      const xs=[],ys=[];
      for(let i=0;i<filas.length;i++){
        const elX=filas[i].querySelector('.pychip-tox-x'),elY=filas[i].querySelector('.pychip-tox-y');
        const x=numero(elX.value),y=numero(elY.value);
        if(!Number.isFinite(x)||x<=0||x>10000){
          elX.setAttribute('aria-invalid','true');elX.focus();
          throw Error(`Medición ${i+1}: la concentración debe ser mayor que 0 y hasta 10 000 µg/mL.`);
        }
        if(!Number.isFinite(y)||y<0||y>120){
          elY.setAttribute('aria-invalid','true');elY.focus();
          throw Error(`Medición ${i+1}: la viabilidad debe estar entre 0 y 120 %.`);
        }
        xs.push(x);ys.push(y);
      }
      if(new Set(xs).size<5)throw Error('Necesitas al menos cinco concentraciones distintas para ajustar la curva.');
      if(Math.max(...ys)-Math.min(...ys)<15)throw Error('La viabilidad debe variar al menos 15 puntos porcentuales para esta demostración.');
      return {modulo:'toxicidad',concentraciones:xs,viabilidades:ys};
    }
    if(!imagenLista)throw Error('Primero selecciona una imagen JPG o PNG.');
    const areaTexto=$('pychip-area-min').value.trim(), umbralTexto=$('pychip-umbral-img').value.trim();
    if(areaTexto==='' || umbralTexto==='')throw Error('Completa el área mínima y el umbral antes de analizar la imagen (0 significa automático).');
    const area=Number(areaTexto),umbral=Number(umbralTexto),oscuro=Number($('pychip-polaridad').value);
    if(!Number.isInteger(area)||area<5||area>800||!Number.isInteger(umbral)||umbral<0||umbral>254)throw Error('Comprueba el área mínima y el umbral de la imagen.');
    const rgba=contexto.getImageData(0,0,128,128).data;
    const pixeles=[];
    // El navegador prepara intensidades; no segmenta ni cuenta objetos.
    for(let i=0;i<rgba.length;i+=4) pixeles.push(Math.round(0.299*rgba[i]+0.587*rgba[i+1]+0.114*rgba[i+2]));
    return {modulo:'imagen',pixeles,area_min:area,umbral,oscuro};
  }
  function serie(xs,ys){
    if(!Array.isArray(xs)||!Array.isArray(ys)||xs.length!==ys.length)throw Error('Python devolvió curvas incompletas.');
    return xs.map((x,i)=>({x:Number(x),y:Number(ys[i])}));
  }
  function grafico(id,opt){
    if(typeof Chart==='undefined')throw Error('Chart.js no cargó. Revisa la conexión a internet.');
    graficas.push(new Chart($(id),opt));
  }
  function escalas(xlab,ylab,log=false){
    return {x:{type:log?'logarithmic':'linear',title:{display:true,text:xlab,color:'#f5f3fb'},ticks:{color:'#f5f3fb'},grid:{color:'rgba(255,255,255,.08)'}},
      y:{title:{display:true,text:ylab,color:'#f5f3fb'},ticks:{color:'#f5f3fb'},grid:{color:'rgba(255,255,255,.08)'}}};
  }
  function opciones(xlab,ylab,log=false){return {responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{labels:{color:'#f5f3fb'}}},scales:escalas(xlab,ylab,log)};}
  function texto(id,t){$(id).textContent=t;}
  function mostrarPerf(r,d){
    const s=r.resumen;
    texto('pychip-perf-cmax',fmt(s.cmax_tejido_ug_ml,4)+' µg/mL');
    texto('pychip-perf-tmax',fmt(s.tiempo_cmax_h,3)+' h');
    texto('pychip-perf-auc',fmt(s.auc_tejido_ug_h_ml,4)+' µg·h/mL');
    texto('pychip-perf-exceso',fmt(s.tiempo_sobre_umbral_h,3)+' h');
    grafico('pychip-perf-grafica',{type:'line',data:{datasets:[
      {label:'Canal',data:serie(r.tiempo_h,r.canal_ug_ml),borderColor:'#56cfc5',pointRadius:0,borderWidth:2},
      {label:'Tejido',data:serie(r.tiempo_h,r.tejido_ug_ml),borderColor:'#c5a6f2',pointRadius:0,borderWidth:2.5},
      {label:'Umbral ilustrativo',data:[{x:0,y:d.umbral},{x:d.duracion,y:d.umbral}],borderColor:'#ffcf77',borderDash:[5,5],pointRadius:0}
    ]},options:opciones('Tiempo (h)','Concentración (µg/mL)')});
    texto('pychip-perf-explicacion',`La concentración del tejido alcanzó ${fmt(s.cmax_tejido_ug_ml,3)} µg/mL a las ${fmt(s.tiempo_cmax_h,2)} h. La exposición acumulada fue ${fmt(s.auc_tejido_ug_h_ml,3)} µg·h/mL. La línea horizontal indica la concentración de referencia que elegiste para comparar: no es un límite biológico establecido.`);
  }
  function mostrarTox(r){
    const s=r.resumen;
    texto('pychip-tox-ce50',fmt(s.ce50_ug_ml,3)+' µg/mL');
    texto('pychip-tox-hill',fmt(s.hill,3));
    texto('pychip-tox-r2',fmt(s.r2,4));
    texto('pychip-tox-rmse',fmt(s.rmse_porcentaje,2)+' pp');
    grafico('pychip-tox-grafica',{
      type:'scatter',data:{datasets:[
        {type:'line',label:'Modelo logístico 4PL',data:serie(r.curva_concentraciones,r.curva_viabilidad),showLine:true,borderColor:'#c5a6f2',pointRadius:0,borderWidth:2.5},
        {type:'scatter',label:'Mediciones de viabilidad',data:serie(r.concentraciones,r.viabilidad_observada),backgroundColor:'#56cfc5',pointRadius:5,pointHoverRadius:7}
      ]},options:opciones('Concentración (µg/mL) · escala log','Viabilidad (%)',true)
    });
    texto('pychip-tox-explicacion',`${s.n_muestras} mediciones ajustadas. CE50 = ${fmt(s.ce50_ug_ml,3)} µg/mL, punto medio de las mesetas de la curva 4PL. R² = ${fmt(s.r2,3)}. ${r.advertencia}`);
  }
  function comoArreglo(a){return Array.isArray(a)?a:(a===null||a===undefined?[]:[a]);}
  function mostrarImg(r){
    const s=r.resumen;
    texto('pychip-img-conteo',fmt(s.regiones,0));
    texto('pychip-img-area',fmt(s.area_media_px,1)+' px²');
    texto('pychip-img-cobertura',fmt(s.cobertura_pct,2)+' %');
    const original=$('pychip-img-original'),procesada=$('pychip-img-mascara');
    original.getContext('2d').drawImage(vista,0,0);
    const c=procesada.getContext('2d'),image=c.createImageData(128,128),datos=contexto.getImageData(0,0,128,128).data;
    if(!Array.isArray(r.mascara)||r.mascara.length!==128*128) throw Error('Python devolvió una máscara incompleta.');
    for(let i=0;i<128*128;i++){
      const k=i*4, v=r.mascara[i];
      if(v){image.data[k]=61;image.data[k+1]=191;image.data[k+2]=182;}
      else {const g=Math.round(0.299*datos[k]+0.587*datos[k+1]+0.114*datos[k+2]);image.data[k]=g;image.data[k+1]=g;image.data[k+2]=g;}
      image.data[k+3]=255;
    }
    c.putImageData(image,0,0);
    const areas=comoArreglo(r.areas_px).map(Number);
    $('pychip-img-area-wrap').hidden=areas.length===0;
    if(areas.length){
      grafico('pychip-img-areas',{type:'bar',data:{labels:areas.map((_,i)=>`Región ${i+1}`),datasets:[{label:'Área (px²)',data:areas,backgroundColor:'#56cfc5'}]},
        options:{responsive:true,maintainAspectRatio:false,animation:false,plugins:{legend:{labels:{color:'#f5f3fb'}}},scales:{x:{ticks:{color:'#f5f3fb'}},y:{ticks:{color:'#f5f3fb'},title:{display:true,text:'Área (px²)',color:'#f5f3fb'}}}}});
    }
    texto('pychip-img-explicacion',`Python identificó ${s.regiones} regiones usando umbral ${s.umbral_utilizado} y un área mínima de ${s.area_minima_px} píxeles. ${r.advertencia}`);
  }
  // Gemini no ejecuta Python: recibe muestras de las curvas ya calculadas.
  // Se envian puntos numericos y NO capturas de las graficas de Chart.js.
  function puntosParaGemini(xs,ys,maximo=36) {
    if(!Array.isArray(xs)||!Array.isArray(ys)||xs.length!==ys.length||xs.length<2)
      throw Error('La curva de Python está incompleta.');
    const n=xs.length, seleccion=[];
    for(let i=0;i<Math.min(maximo,n);i++) {
      const pos=Math.round(i*(n-1)/(Math.min(maximo,n)-1));
      if(seleccion.at(-1)!==pos) seleccion.push(pos);
    }
    return seleccion.map(i=>{
      const x=Number(xs[i]),y=Number(ys[i]);
      if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Una curva contiene valores inválidos.');
      return [Number(x.toPrecision(8)),Number(y.toPrecision(8))];
    });
  }
  function escogerNumeros(obj,claves){
    return Object.fromEntries(claves.map(k=>{
      const v=Number(obj[k]);
      if(!Number.isFinite(v))throw Error('Falta el indicador numérico: '+k);
      return [k,v];
    }));
  }
  function crearResumenGemini(analisis) {
    const s=analisis.resultado.resumen,d=analisis.datos,r=analisis.resultado;
    if(analisis.tipo==='perfusion')return {
      modulo:'perfusion',
      parametros:escogerNumeros(d,['concentracion','flujo','permeabilidad','depuracion','pulso','duracion','umbral']),
      metricas:escogerNumeros(s,['cmax_tejido_ug_ml','tiempo_cmax_h','auc_tejido_ug_h_ml','tiempo_sobre_umbral_h']),
      curvas:{canal:puntosParaGemini(r.tiempo_h,r.canal_ug_ml),tejido:puntosParaGemini(r.tiempo_h,r.tejido_ug_ml)}
    };
    if(analisis.tipo==='toxicidad')return {
      modulo:'toxicidad',
      metricas:escogerNumeros(s,['ce50_ug_ml','hill','r2','rmse_porcentaje','n_muestras']),
      curvas:{observada:puntosParaGemini(r.concentraciones,r.viabilidad_observada,30),
        ajustada:puntosParaGemini(r.curva_concentraciones,r.curva_viabilidad)}
    };
    const payload={modulo:'imagen',
      metricas:escogerNumeros(s,['regiones','area_media_px','cobertura_pct','umbral_utilizado','area_minima_px'])};
    const areas=Array.isArray(r.areas_px)?r.areas_px:(r.areas_px==null?[]:[r.areas_px]);
    payload.areas_px=areas.slice(0,40).map(v=>Number(v)).filter(Number.isFinite);
    // Las dos imagenes se incorporan SOLO si la persona da su consentimiento.
    if($('pychip-gemini-incluir-imagen').checked){
      payload.imagenes={
        original:$('pychip-img-original').toDataURL('image/png'),
        mascara:$('pychip-img-mascara').toDataURL('image/png')
      };
    }
    return payload;
  }
  // Al cambiar el consentimiento, el siguiente analisis de Gemini usa la eleccion actual.
  $('pychip-gemini-incluir-imagen').addEventListener('change',()=>{
    $('pychip-gemini-texto').hidden=true;
    $('pychip-gemini-texto').textContent='';
    $('pychip-gemini-estado').textContent='';
  });
  let solicitandoGemini=false;
  $('pychip-generar-gemini').addEventListener('click',async()=>{
    if(solicitandoGemini || ocupado || !ultimoAnalisis)return;
    const botonIA=$('pychip-generar-gemini'),estado=$('pychip-gemini-estado'),salida=$('pychip-gemini-texto');
    const revisionPeticion=revisionResultados;
    solicitandoGemini=true;botonIA.disabled=true;salida.hidden=true;salida.textContent='';
    estado.textContent='Solicitando explicación a Gemini…';
    try{
      const payload=crearResumenGemini(ultimoAnalisis);
      const res=await fetch('explicar_resultados_gemini.php',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(payload),cache:'no-store'});
      const dato=await res.json();
      if(revisionPeticion!==revisionResultados)return; // No restaurar respuestas después de limpiar.
      if(!res.ok || dato.status!=='success')throw Error(dato.message||'No se pudo consultar Gemini.');
      if(typeof dato.explicacion!=='string' || !dato.explicacion.trim())throw Error('Gemini no devolvió texto.');
      salida.textContent=dato.explicacion; // No usar innerHTML con respuestas de IA.
      salida.hidden=false;estado.textContent='Explicación generada. Revisa su coherencia con Python.';
    }catch(err){if(revisionPeticion===revisionResultados) estado.textContent='No se completó la explicación: '+err.message;}
    finally{solicitandoGemini=false;botonIA.disabled=false;}
  });

  form.addEventListener('submit',async e=>{
    e.preventDefault();if(ocupado)return;
    limpiar();mensaje('');
    let datos;
    try{datos=capturarEntrada();}catch(err){mensaje(err.message);return;}
    ocupado=true;boton.disabled=true;tipo.disabled=true;
    const actual=tipo.value;
    const revisionEnvio=revisionResultados;
    mensaje('Python está realizando el análisis…');
    try{
      const res=await fetch('servidor_python.php',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos),cache:'no-store'});
      let j;try{j=await res.json();}catch(_){throw Error('PHP no devolvió JSON válido.');}
      if(!res.ok||j.status!=='success')throw Error(j.message||'Falló la comunicación con Python.');
      if(revisionEnvio!==revisionResultados)return; // El usuario cambió los datos durante la petición.
      if(!j.resultado||typeof j.resultado!=='object')throw Error('Python devolvió una respuesta vacía.');
      texto('pychip-titulo-resultados',nombres[actual]);
      texto('pychip-contexto',organo.value==='__general__'?'Análisis general':`Referencia del estudio: ${organo.value}`);
      document.querySelectorAll('#resultado-python-chip [data-resultado]').forEach(n=>n.hidden=n.dataset.resultado!==actual);
      bloque.hidden=false;
      if(actual==='perfusion') mostrarPerf(j.resultado,datos);
      else if(actual==='toxicidad') mostrarTox(j.resultado);
      else mostrarImg(j.resultado);
      ultimoAnalisis={tipo:actual, datos:datos, resultado:j.resultado};
      $('pychip-gemini-panel').hidden=false;
      $('pychip-gemini-opt-imagen').hidden=actual!=='imagen';
      $('pychip-gemini-incluir-imagen').checked=false;
      mensaje('');
    }catch(err){if(revisionEnvio===revisionResultados){limpiar();mensaje('No se completó el análisis: '+err.message);}}
    finally{ocupado=false;boton.disabled=false;tipo.disabled=false;}
  });
})();
