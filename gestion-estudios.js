/* Formulario y tabla integrados. Se comunica únicamente con cuatro PHP. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const formulario = $('formulario-estudios');
  const enviar = $('enviar-estudio');
  const msgEnvio = $('mensaje-envio');
  const formEditar = $('gestion-form-editar');
  let estudios = [];
  let timeoutEnvio;
  let tablaVisible = false;
  let datosCargados = false;
  let firmaTabla = null;
  let lecturaActual = 0;
  const contTabla = $('gestion-contenedor-tabla');
  const botonLeer = $('gestion-leer');
  const botonOcultar = $('gestion-ocultar');
  const campoBuscar = $('gestion-buscar');

  const sinTildes = texto => String(texto ?? '').normalize('NFD')
    .replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('es');

  function fechaLocal() {
    const hoy = new Date();
    return `${hoy.getFullYear()}-${String(hoy.getMonth()+1).padStart(2,'0')}-${String(hoy.getDate()).padStart(2,'0')}`;
  }
  $('contact_fecha').value = fechaLocal();
  const fechasRegistro = {inicio:$('contact_fecha'), fin:$('contact_fecha_fin'), estado:$('contact_estado')};
  const fechasEdicion = {inicio:$('gestion-editar-fecha'), fin:$('gestion-editar-fecha-fin'), estado:$('gestion-editar-estado')};
  function sincronizarFechas(campo) {
    const finalizado = campo.estado.value === 'Finalizado';
    campo.fin.min = campo.inicio.value;
    campo.fin.disabled = !finalizado;
    campo.fin.required = finalizado;
    if (!finalizado) campo.fin.value = '';
    campo.fin.setCustomValidity(finalizado && campo.fin.value && campo.fin.value < campo.inicio.value
      ? 'La fecha de finalización no puede ser anterior a la de inicio.' : '');
  }
  [fechasRegistro, fechasEdicion].forEach(campo => {
    campo.estado.addEventListener('change', () => sincronizarFechas(campo));
    campo.inicio.addEventListener('input', () => sincronizarFechas(campo));
    campo.fin.addEventListener('input', () => sincronizarFechas(campo));
    sincronizarFechas(campo);
  });

  // Un desplegable nativo mantiene todas las opciones visibles al abrirlo.
  // «Otra categoría» conserva la posibilidad de registrar categorías libres.
  const categoriaRegistro = {select:$('contact_categoria'), extra:$('contact-categoria-otra'), wrap:$('contact-categoria-otra-wrap')};
  const categoriaEdicion = {select:$('gestion-editar-categoria'), extra:$('gestion-categoria-otra'), wrap:$('gestion-categoria-otra-wrap')};
  function sincronizarCategoria(campo) {
    const otra = campo.select.value === '__otra__';
    campo.wrap.hidden = !otra;
    campo.extra.disabled = !otra;
    campo.extra.required = otra;
  }
  function valorCategoria(campo) {
    return (campo.select.value === '__otra__' ? campo.extra.value : campo.select.value).trim();
  }
  function asignarCategoria(campo, valor) {
    const categoria = String(valor ?? '').trim();
    const opcion = [...campo.select.options].find(o => o.value !== '__otra__' && sinTildes(o.value) === sinTildes(categoria));
    campo.select.value = opcion ? opcion.value : '__otra__';
    campo.extra.value = opcion ? '' : categoria;
    sincronizarCategoria(campo);
  }
  [categoriaRegistro,categoriaEdicion].forEach(campo => {
    campo.select.addEventListener('change', () => sincronizarCategoria(campo));
    sincronizarCategoria(campo);
  });


  function mensajeGestion(mensaje, tipo='error') {
    const nodo = $('gestion-mensaje');
    if (nodo.textContent !== mensaje) nodo.textContent = mensaje;
    nodo.className = tipo;
  }
  function mensajeFormulario(mensaje, tipo='error') {
    clearTimeout(timeoutEnvio);
    msgEnvio.textContent = mensaje;
    msgEnvio.className = 'estudios-mensaje visible ' + tipo;
    timeoutEnvio = setTimeout(() => {msgEnvio.textContent='';msgEnvio.className='estudios-mensaje';},3500);
  }

  async function api(ruta, opciones={}) {
    let respuesta;
    try { respuesta = await fetch(ruta,{cache:'no-store',...opciones}); }
    catch (_) {throw new Error('No se pudo conectar con PHP. Comprueba que el servicio web esté funcionando.');}
    let json;
    try { json = await respuesta.json(); }
    catch (_) {throw new Error(`Respuesta inesperada de ${ruta}. Comprueba que PHP se ejecute en XAMPP.`);}
    if (!respuesta.ok || json.status !== 'success') throw new Error(json.message || 'No se completó la operación.');
    return json;
  }

  function crearCelda(tr,valor) {
    const td = document.createElement('td');
    td.textContent = valor ?? '';
    tr.appendChild(td);
  }
  function pintarTabla(filas) {
    if (!tablaVisible || !datosCargados) return;
    const cont = contTabla;
    const firma = JSON.stringify([filas, estudios.length > 0]);
    if (firma === firmaTabla) return;
    // Conservar las filas anteriores hasta que el nuevo contenido esté listo.
    firmaTabla = firma;
    if (!filas.length) {
      cont.textContent = estudios.length ? 'No hay coincidencias para esta búsqueda.' : 'Todavía no hay estudios registrados.';
      return;
    }
    const tabla = document.createElement('table');
    tabla.className = 'gestion-tabla';
    const thead=document.createElement('thead'), head=document.createElement('tr');
    ['ID','Órgano','Fecha inicio','Fecha fin','Categoría','Estado','Acciones'].forEach(t => {
      const th=document.createElement('th');th.textContent=t;head.appendChild(th);
    });
    thead.appendChild(head);tabla.appendChild(thead);
    const tbody=document.createElement('tbody');
    filas.forEach(f => {
      const tr=document.createElement('tr');
      [f.id_estudio,f.organo,f.fecha_inicio,f.fecha_fin || '—',f.categoria,f.estado].forEach(v=>crearCelda(tr,v));
      const td=document.createElement('td'), div=document.createElement('div');
      div.className='gestion-acciones';
      const editar=document.createElement('button');
      editar.type='button';editar.className='gestion-modificar';editar.textContent='Modificar';
      editar.addEventListener('click',()=>abrirEditor(f));
      const borrar=document.createElement('button');
      borrar.type='button';borrar.className='gestion-eliminar';borrar.textContent='Eliminar';
      borrar.addEventListener('click',()=>eliminarEstudio(f));
      div.append(editar,borrar);td.appendChild(div);tr.appendChild(td);tbody.appendChild(tr);
    });
    tabla.appendChild(tbody);cont.replaceChildren(tabla);
  }
  function buscar() {
    if (!tablaVisible || !datosCargados) return;
    const q=sinTildes($('gestion-buscar').value.trim());
    // Una consulta de solo dígitos identifica exclusivamente el ID exacto.
    // Las consultas de texto conservan las coincidencias parciales sin tildes.
    const filas = !q ? estudios : estudios.filter(f => {
      if (/^\d+$/.test(q)) return String(f.id_estudio) === q;
      return [f.organo,f.fecha_inicio,f.fecha_fin,f.categoria,f.estado]
        .some(v => sinTildes(v).includes(q));
    });
    pintarTabla(filas);
  }

  function cambiarVisibilidad(visible) {
    tablaVisible = visible;
    contTabla.hidden = !visible;
    botonOcultar.hidden = !visible;
    campoBuscar.disabled = !visible;
    botonLeer.setAttribute('aria-expanded', String(visible));
    $('gestion-indicacion').hidden = visible;
    if (!visible) {
      cerrarEditor();
      mensajeGestion('');
    } else if (datosCargados) {
      buscar();
    }
  }

  async function cargarDatos({manual=false} = {}) {
    const turno = ++lecturaActual;
    if (manual) {
      cambiarVisibilidad(true);
      if (!datosCargados) mensajeGestion('Consultando estudios…','ok');
    }
    try {
      const res=await api('leer_dato.php');
      if (turno !== lecturaActual) return false;
      if (!Array.isArray(res.data)) throw new Error('Los datos recibidos tienen un formato incorrecto.');
      estudios=res.data.slice().sort((a,b)=>Number(a.id_estudio)-Number(b.id_estudio));
      datosCargados=true;
      // La lectura para Chart.js nunca cambia la visibilidad de la tabla.
      if (tablaVisible) buscar();
      if (tablaVisible && $('gestion-mensaje').textContent === 'Consultando estudios…') mensajeGestion('');
      document.dispatchEvent(new CustomEvent('estudios:actualizados',{detail:estudios}));
      return true;
    } catch(error) {
      if (turno !== lecturaActual) return false;
      // No eliminar filas ya visibles ante un fallo transitorio de conexión.
      if (tablaVisible || manual) mensajeGestion(error.message);
      document.dispatchEvent(new CustomEvent('estudios:error',{detail:error.message}));
      return false;
    }
  }

  function abrirEditor(f) {
    $('gestion-editar-id').value=String(f.id_estudio);
    $('gestion-editar-id-nuevo').value=String(f.id_estudio);
    $('gestion-editar-nombre').value=f.organo??'';
    $('gestion-editar-fecha').value=f.fecha_inicio??'';
    $('gestion-editar-fecha-fin').value=f.fecha_fin??'';
    asignarCategoria(categoriaEdicion,f.categoria);
    // Permite editar incluso estados nuevos existentes en la tabla.
    const select=$('gestion-editar-estado');
    if (![...select.options].some(o=>o.value===f.estado)) {
      const opt=document.createElement('option');opt.value=f.estado;opt.textContent=f.estado;select.appendChild(opt);
    }
    select.value=f.estado??'En curso';
    sincronizarFechas(fechasEdicion);
    mensajeGestion('');
    $('gestion-editor').classList.add('visible');
    $('gestion-editor').scrollIntoView({behavior:'smooth',block:'center'});
  }
  function cerrarEditor() { $('gestion-editor').classList.remove('visible');formEditar.reset(); sincronizarCategoria(categoriaEdicion); sincronizarFechas(fechasEdicion); }

  async function enviarFormulario(evento) {
    evento.preventDefault();
    sincronizarFechas(fechasRegistro);
    if (!formulario.reportValidity()) return;
    const categoria = valorCategoria(categoriaRegistro);
    if (!categoria) {mensajeFormulario('Selecciona o escribe una categoría.');return;}
    enviar.disabled=true;
    try {
      const datos = new URLSearchParams(new FormData(formulario));
      datos.set('categoria',categoria);
      datos.set('fecha_fin', fechasRegistro.fin.value);
      await api('subir_dato.php',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:datos});
      formulario.reset();
      sincronizarCategoria(categoriaRegistro);
      $('contact_fecha').value=fechaLocal();
      sincronizarFechas(fechasRegistro);
      mensajeFormulario('Estudio guardado correctamente.','ok');
      await cargarDatos();
    } catch(error) {mensajeFormulario('No se pudo guardar: '+error.message,'error');}
    finally {enviar.disabled=false;}
  }

  async function actualizarEstudio(evento) {
    evento.preventDefault();
    sincronizarFechas(fechasEdicion);
    if (!formEditar.reportValidity()) return;
    const btn=formEditar.querySelector('button[type="submit"]');
    const id=$('gestion-editar-id').value,idNuevo=$('gestion-editar-id-nuevo').value;
    if (!/^\d+$/.test(id)||!/^\d+$/.test(idNuevo)||Number(idNuevo)<=0||!Number.isSafeInteger(Number(idNuevo))) {
      mensajeGestion('El ID debe ser un número entero positivo.');return;
    }
    const categoria=valorCategoria(categoriaEdicion);
    if (!categoria) {mensajeGestion('Selecciona o escribe una categoría.');return;}
    const datos=new URLSearchParams({
      id_estudio:id,id_nuevo:idNuevo,
      organo:$('gestion-editar-nombre').value.trim(),
      fecha_inicio:$('gestion-editar-fecha').value,
      fecha_fin:$('gestion-editar-fecha-fin').value,
      categoria,
      estado:$('gestion-editar-estado').value
    });
    btn.disabled=true;
    try {
      await api('modificar_dato.php',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:datos});
      cerrarEditor();
      if (await cargarDatos()) mensajeGestion('Estudio actualizado correctamente.','ok');
    } catch(error) {mensajeGestion('No se pudo modificar: '+error.message);}
    finally {btn.disabled=false;}
  }

  async function eliminarEstudio(f) {
    if (!confirm(`¿Deseas eliminar el estudio ${f.id_estudio} (${f.organo})?`)) return;
    try {
      await api('eliminar_dato.php',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded;charset=UTF-8'},body:new URLSearchParams({id_estudio:String(f.id_estudio)})});
      cerrarEditor();
      if (await cargarDatos()) mensajeGestion('Estudio eliminado correctamente.','ok');
    } catch(error) {mensajeGestion('No se pudo eliminar: '+error.message);}
  }

  formulario.addEventListener('submit',enviarFormulario);
  formEditar.addEventListener('submit',actualizarEstudio);
  $('gestion-cancelar').addEventListener('click',cerrarEditor);
  botonLeer.addEventListener('click',async()=>{
    botonLeer.disabled=true;
    try {await cargarDatos({manual:true});}
    finally {botonLeer.disabled=false;}
  });
  botonOcultar.addEventListener('click',()=>cambiarVisibilidad(false));
  campoBuscar.addEventListener('input',buscar);
  cambiarVisibilidad(false);
  cargarDatos(); // Cargar las gráficas desde MySQL sin desplegar la tabla.
})();
