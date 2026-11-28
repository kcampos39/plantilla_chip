/* Gráficas basadas en registros reales de organos_chip.estudio_org.
   El evento estudios:actualizados procede de gestion-estudios.js. */
(() => {
  'use strict';
  const colorTexto = '#f5f5f5';
  const linea = 'rgba(255,255,255,0.16)';
  const paleta = ['#50bdb9','#c6a3ef','#ffcd76','#7daff0','#eb9ca4','#b6dd92','#7fbfda','#f1b883'];
  const instancias = {};
  const firmas = {};
  const resumen = document.getElementById('estadisticas-resumen');
  const grid = document.getElementById('estadisticas-grid');
  const volver = document.getElementById('estadisticas-volver');
  const botonTodas = document.getElementById('graficas-todas');
  const tarjetas = [...grid.querySelectorAll('.estadistica-tarjeta')];
  let ultimaSeleccion = null;

  function mostrarAviso(texto = '', error = false) {
    resumen.textContent = texto;
    resumen.classList.toggle('error', error);
    resumen.hidden = !texto;
  }

  function cambiarVista(id = null) {
    const seleccion = id ? document.getElementById(id)?.closest('.estadistica-tarjeta') : null;
    if (id && !seleccion) return;
    grid.classList.toggle('vista-individual', Boolean(seleccion));
    volver.hidden = !seleccion;
    tarjetas.forEach(tarjeta => {
      tarjeta.hidden = Boolean(seleccion) && tarjeta !== seleccion;
      tarjeta.querySelector('.estadistica-ampliar').hidden = Boolean(seleccion);
    });
    // Chart.js conserva sus instancias; solo reajusta el tamaño de los canvas visibles.
    requestAnimationFrame(() => {
      tarjetas.filter(t => !t.hidden).forEach(t => {
        const canvas = t.querySelector('canvas');
        instancias[canvas.id]?.resize();
      });
      if (seleccion) botonTodas.focus({preventScroll:true});
      else ultimaSeleccion?.focus({preventScroll:true});
      // Evita que la vista quede fuera de pantalla al ocultar las otras tarjetas.
      const objetivo = seleccion ? volver : grid;
      const rect = objetivo.getBoundingClientRect();
      if (rect.top < 70 || rect.top > window.innerHeight - 100) {
        objetivo.scrollIntoView({block:'start',behavior:'auto'});
      }
    });
  }
  grid.querySelectorAll('.estadistica-ampliar').forEach(boton => {
    boton.addEventListener('click', () => { ultimaSeleccion = boton; cambiarVista(boton.dataset.grafica); });
  });
  botonTodas.addEventListener('click', () => cambiarVista());


  const normalizar = valor => String(valor ?? '').trim().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase('es');

  function agrupar(datos, nombreCampo) {
    const map = new Map();
    datos.forEach(f => {
      const etiqueta = String(f[nombreCampo] ?? '').trim() || 'Sin especificar';
      const clave = normalizar(etiqueta);
      if (!map.has(clave)) map.set(clave, {etiqueta, cantidad:0});
      map.get(clave).cantidad++;
    });
    return [...map.values()].sort((a,b) => b.cantidad-a.cantidad || a.etiqueta.localeCompare(b.etiqueta,'es'));
  }

  function construir(id, config) {
    const canvas = document.getElementById(id);
    if (!canvas || typeof Chart === 'undefined') return;
    const firma = JSON.stringify(config.data);
    if (firmas[id] === firma) return;
    if (instancias[id]) {
      const chart = instancias[id];
      chart.data.labels = config.data.labels;
      config.data.datasets.forEach((dataset,i) => {
        if (chart.data.datasets[i]) Object.assign(chart.data.datasets[i],dataset);
        else chart.data.datasets.push(dataset);
      });
      chart.data.datasets.length = config.data.datasets.length;
      chart.update('none'); // Actualización en el mismo canvas, sin animación ni reinicio.
    } else {
      instancias[id] = new Chart(canvas.getContext('2d'), config);
    }
    firmas[id] = firma;
  }

  function ejes(tituloX, tituloY = 'Número de estudios', enteros = true) {
    const titulo = texto => ({
      display: true,
      text: texto,
      color: colorTexto,
      font: {family: 'Open Sans, Helvetica, Arial, sans-serif', size: 14, weight: '500'},
      padding: {top: 8, bottom: 8}
    });
    return {
      x: {ticks:{color:colorTexto,maxRotation:50,minRotation:0},grid:{color:linea},title:titulo(tituloX)},
      y: {beginAtZero:true,ticks:{color:colorTexto,...(enteros ? {precision:0} : {})},grid:{color:linea},title:titulo(tituloY)}
    };
  }

  function actualizar(estudios) {
    if (typeof Chart === 'undefined') {
      mostrarAviso('No se pudo cargar Chart.js. Revisa tu conexión a internet.', true);
      return;
    }
    if (!Array.isArray(estudios)) return;
    mostrarAviso(estudios.length ? '' : 'Todavía no hay estudios registrados.');
    const organos = agrupar(estudios,'organo');
    const categorias = agrupar(estudios,'categoria');
    const estados = [{etiqueta:'En curso',cantidad:0},{etiqueta:'Finalizado',cantidad:0}];
    let otrosEstados = 0;
    estudios.forEach(e => {
      const clave = normalizar(e.estado);
      if (clave === 'en curso') estados[0].cantidad++;
      else if (clave === 'finalizado') estados[1].cantidad++;
      else otrosEstados++;
    });
    if (otrosEstados) estados.push({etiqueta:'Otros estados',cantidad:otrosEstados});
    // UTC evita que cambios de huso horario alteren la duración en días.
    function fechaUTC(valor) {
      if (typeof valor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(valor)) return null;
      const ms = Date.parse(valor + 'T00:00:00Z');
      return Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === valor ? ms : null;
    }
    const meses = new Map(), duraciones = new Map();
    function sumarMes(fecha, campo) {
      const mes = fecha.slice(0,7);
      if (!meses.has(mes)) meses.set(mes,{inicio:0,fin:0});
      meses.get(mes)[campo]++;
    }
    estudios.forEach(e => {
      const inicio = fechaUTC(e.fecha_inicio), fin = fechaUTC(e.fecha_fin);
      if (inicio !== null) sumarMes(e.fecha_inicio,'inicio');
      // Solo contabilizar cierres válidos de estudios finalizados.
      if (normalizar(e.estado) !== 'finalizado' || inicio === null || fin === null || fin < inicio) return;
      sumarMes(e.fecha_fin,'fin');
      const etiqueta = String(e.organo ?? '').trim() || 'Sin especificar';
      const clave = normalizar(etiqueta);
      if (!duraciones.has(clave)) duraciones.set(clave,{etiqueta,suma:0,n:0});
      const d = duraciones.get(clave);
      d.suma += (fin-inicio)/86400000; d.n++;
    });
    const periodos = [...meses.keys()].sort();
    const serie = [];
    if (periodos.length) {
      let [anio,mes] = periodos[0].split('-').map(Number);
      const final = periodos[periodos.length-1];
      // Incluir meses sin actividad en todo el intervalo histórico.
      while (true) {
        const clave = `${String(anio).padStart(4,'0')}-${String(mes).padStart(2,'0')}`;
        if (clave > final) break;
        serie.push({mes:clave,...(meses.get(clave)||{inicio:0,fin:0})});
        mes++;if(mes===13){anio++;mes=1;}
      }
    }
    const promedios = [...duraciones.values()].map(d=>({...d,promedio:d.suma/d.n}))
      .sort((a,b)=>b.promedio-a.promedio || a.etiqueta.localeCompare(b.etiqueta,'es'));
    document.getElementById('duracion-vacia').hidden = promedios.length > 0;
    const base = {responsive:true,maintainAspectRatio:false,plugins:{legend:{display:false},tooltip:{enabled:true}},animation:false};

    construir('grafica-organos', {
      type:'bar',
      data:{labels:organos.map(v=>v.etiqueta),datasets:[{label:'Estudios',data:organos.map(v=>v.cantidad),backgroundColor:organos.map((v,i)=>paleta[i%paleta.length]),borderRadius:4,maxBarThickness:52}]},
      options:{...base,scales:ejes('Órgano'),plugins:{...base.plugins,tooltip:{enabled:true}}}
    });
    construir('grafica-categorias', {
      type:'doughnut',
      data:{labels:categorias.map(v=>v.etiqueta),datasets:[{label:'Estudios',data:categorias.map(v=>v.cantidad),backgroundColor:categorias.map((v,i)=>paleta[i%paleta.length]),borderColor:'#182326',borderWidth:2,hoverOffset:8}]},
      options:{...base,cutout:'58%',plugins:{legend:{display:true,position:'bottom',labels:{color:colorTexto,padding:14,boxWidth:13}},tooltip:{enabled:true,callbacks:{label(context){const total=context.dataset.data.reduce((a,b)=>a+b,0);return ` ${context.label}: ${context.parsed} (${(context.parsed*100/total).toFixed(1)}%)`;}}}}}
    });
    construir('grafica-estados', {
      type:'pie',
      data:{labels:estados.map(v=>v.etiqueta),datasets:[{label:'Estudios',data:estados.map(v=>v.cantidad),backgroundColor:['#c6a3ef','#50bdb9','#ffcd76'].slice(0,estados.length),borderColor:'#182326',borderWidth:2,hoverOffset:8}]},
      options:{...base,plugins:{legend:{display:true,position:'bottom',labels:{color:colorTexto,padding:16,boxWidth:13}},tooltip:{enabled:true,callbacks:{label(context){const total=context.dataset.data.reduce((a,b)=>a+b,0);const porcentaje=total ? (context.parsed*100/total).toFixed(1) : '0.0';return ` ${context.label}: ${context.parsed} (${porcentaje}%)`;}}}}}
    });
    construir('grafica-meses', {
      type:'line',
      data:{labels:serie.map(v=>v.mes),datasets:[
        {label:'Estudios iniciados',data:serie.map(v=>v.inicio),borderColor:'#50bdb9',backgroundColor:'#50bdb9',pointRadius:4,pointHoverRadius:7,tension:.20,fill:false,borderWidth:3},
        {label:'Estudios finalizados',data:serie.map(v=>v.fin),borderColor:'#c6a3ef',backgroundColor:'#c6a3ef',pointRadius:4,pointHoverRadius:7,tension:.20,fill:false,borderWidth:3}
      ]},
      options:{...base,plugins:{legend:{display:true,position:'bottom',labels:{color:colorTexto,padding:14,boxWidth:13}},tooltip:{enabled:true}},scales:ejes('Mes (año-mes)')}
    });
    construir('grafica-duracion', {
      type:'bar',
      data:{labels:promedios.map(v=>v.etiqueta),datasets:[{label:'Duración promedio',data:promedios.map(v=>v.promedio),nEstudios:promedios.map(v=>v.n),backgroundColor:promedios.map((v,i)=>paleta[i%paleta.length]),borderRadius:4,maxBarThickness:65}]},
      options:{...base,scales:ejes('Órgano','Duración promedio (días)',false),plugins:{...base.plugins,tooltip:{enabled:true,callbacks:{label(ctx){return ` ${Number(ctx.parsed.y).toLocaleString('es-CO',{maximumFractionDigits:1})} días (n=${ctx.dataset.nEstudios[ctx.dataIndex]})`;}}}}}
    });
  }
  document.addEventListener('estudios:actualizados', e=>actualizar(e.detail));
  document.addEventListener('estudios:error', e=>{
    mostrarAviso('No fue posible cargar los datos para las gráficas: ' + e.detail, true);
  });
})();
