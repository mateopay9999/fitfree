/* Buscar, crear y registrar alimentos. */

import { estado, guardar, dia, nuevoId, anotarReciente, esFavorito, alternarFavorito, COMIDAS } from '../datos.js';
import { el, vaciar, avisar, abrirHoja, cerrarHoja, confirmar, num, kcal as fkcal, vacio, icono, ICONOS } from '../ui.js';
import { buscarLocal, buscarOFF, porCodigoBarras, porId, nutrientes, unidades, BASE } from '../alimentos.js';
import { analizar } from '../parser.js';
import { refrescar, ruta } from '../nav.js';

/* ============================================================== Pestaña ==== */

export function vista() {
  const c = el('div');

  c.appendChild(el('div', { class: 'seccion' }, [el('h1', { texto: 'Comida' })]));

  c.appendChild(el('div', { class: 'fila', style: 'margin-bottom:18px' }, [
    el('button', { class: 'btn', onclick: () => abrirBuscador(ruta.fecha, null) }, [icono(ICONOS.buscar, 'icono-svg'), 'Buscar']),
    el('button', { class: 'btn secundario', onclick: () => abrirCrear(null, null) }, '➕ Crear')
  ]));

  c.appendChild(el('div', { class: 'fila', style: 'margin-bottom:8px' }, [
    el('button', { class: 'btn secundario', onclick: () => abrirTexto(ruta.fecha, null) }, [icono(ICONOS.texto, 'icono-svg'), 'Escribir']),
    el('button', { class: 'btn secundario', onclick: () => abrirCodigo(ruta.fecha, null) }, [icono(ICONOS.codigo, 'icono-svg'), 'Código'])
  ]));

  // Mis alimentos
  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Mis alimentos' })]));
  if (!estado.misAlimentos.length) {
    c.appendChild(el('div', { class: 'tarjeta' }, [
      vacio('🥣', 'Aquí aparecen los alimentos que crees tú: tu batido, la receta de tu madre, ese pan concreto que compras.',
        'Crear alimento', () => abrirCrear(null, null))
    ]));
  } else {
    const lista = el('ul', { class: 'lista tarjeta plana' });
    estado.misAlimentos.forEach((a) => lista.appendChild(filaAlimento(a, () => abrirDetalle(a, ruta.fecha, null))));
    c.appendChild(lista);
  }

  // Favoritos
  const favs = estado.favoritos.map(porId).filter(Boolean);
  if (favs.length) {
    c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Favoritos' })]));
    const lista = el('ul', { class: 'lista tarjeta plana' });
    favs.forEach((a) => lista.appendChild(filaAlimento(a, () => abrirDetalle(a, ruta.fecha, null))));
    c.appendChild(lista);
  }

  c.appendChild(el('div', { class: 'pista-caja gris', style: 'margin-top:20px' }, [
    el('span', { texto: 'ℹ️' }),
    el('div', { texto: 'La base local trae ' + BASE.length + ' alimentos y funciona sin internet. Con conexión busca también en Open Food Facts.' })
  ]));

  return c;
}

function filaAlimento(a, alPulsar) {
  return el('li', null, [
    el('button', { class: 'item', onclick: alPulsar }, [
      el('div', { class: 'item-txt' }, [
        el('div', { class: 'item-tit', texto: a.n }),
        el('div', { class: 'item-sub', texto: (a.m ? a.m + ' · ' : '') + Math.round(a.kcal) + ' kcal/100 g · P ' + Math.round(a.p) + ' C ' + Math.round(a.c) + ' G ' + Math.round(a.f) })
      ])
    ])
  ]);
}

/* ============================================================== Buscador === */

export function abrirBuscador(fecha, comidaId) {
  const cuerpo = el('div');

  const buscador = el('input', {
    type: 'search', placeholder: 'Pollo, arroz, yogur…', autocomplete: 'off',
    'aria-label': 'Buscar alimento'
  });

  const botones = el('div', { class: 'fila', style: 'margin:10px 0 4px' });
  if (hayVoz()) {
    botones.appendChild(el('button', {
      class: 'btn secundario',
      onclick: () => escuchar(buscador, () => buscar())
    }, [icono(ICONOS.voz, 'icono-svg'), 'Hablar']));
  }
  botones.appendChild(el('button', { class: 'btn secundario', onclick: () => { cerrarHoja(); abrirTexto(fecha, comidaId); } }, [icono(ICONOS.texto, 'icono-svg'), 'Escribir']));
  botones.appendChild(el('button', { class: 'btn secundario', onclick: () => { cerrarHoja(); abrirCodigo(fecha, comidaId); } }, [icono(ICONOS.codigo, 'icono-svg'), 'Código']));

  const resultados = el('div', { style: 'margin-top:6px' });

  let temporizador = null;
  let peticion = 0;

  function pintar(lista, titulo, cargando) {
    vaciar(resultados);
    if (titulo) resultados.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: titulo })]));
    if (!lista.length && !cargando) {
      resultados.appendChild(vacio('🔍', 'Nada con ese nombre. Puedes crearlo tú en 20 segundos.',
        'Crear alimento', () => { cerrarHoja(); abrirCrear(fecha, comidaId); }));
      return;
    }
    const ul = el('ul', { class: 'lista tarjeta plana' });
    lista.forEach((a) => ul.appendChild(filaAlimento(a, () => { cerrarHoja(); abrirDetalle(a, fecha, comidaId); })));
    resultados.appendChild(ul);
    if (cargando) resultados.appendChild(el('p', { class: 'ayuda', style: 'text-align:center;padding:10px', texto: 'Buscando productos de marca…' }));
  }

  function inicio() {
    const recientes = estado.recientes.map(porId).filter(Boolean).slice(0, 12);
    if (recientes.length) pintar(recientes, 'Recientes');
    else pintar(BASE.slice(0, 12), 'Sugerencias');
  }

  async function buscar() {
    const q = buscador.value.trim();
    if (!q) return inicio();

    const locales = buscarLocal(q);
    pintar(locales, null, q.length >= 3);

    if (q.length < 3) return;
    const mio = ++peticion;
    const externos = await buscarOFF(q);
    if (mio !== peticion) return;                      // llegó una búsqueda más nueva
    if (buscador.value.trim() !== q) return;
    const idsLocales = locales.map((x) => x.id);
    const mezcla = locales.concat(externos.filter((x) => idsLocales.indexOf(x.id) === -1));
    pintar(mezcla, null, false);
  }

  buscador.addEventListener('input', () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(buscar, 280);
  });

  cuerpo.appendChild(buscador);
  cuerpo.appendChild(botones);
  cuerpo.appendChild(resultados);
  inicio();

  abrirHoja(comidaId ? 'Añadir a ' + nombreComida(comidaId) : 'Buscar alimento', cuerpo);
  setTimeout(() => buscador.focus(), 60);
}

function nombreComida(id) {
  const c = COMIDAS.find((x) => x.id === id);
  return c ? c.nombre.toLowerCase() : 'la comida';
}

/* =============================================================== Detalle === */

export function abrirDetalle(alimento, fecha, comidaId, entradaExistente) {
  const uds = unidades(alimento);
  let unidadElegida = entradaExistente ? (uds.find((u) => u.id === entradaExistente.unidad) || uds[0])
    : (alimento.r && alimento.r.length ? uds[1] : uds[0]);
  let cantidad = entradaExistente ? entradaExistente.cantidad
    : (unidadElegida.id === 'g' ? 100 : 1);
  let comidaElegida = comidaId || (entradaExistente ? entradaExistente.comida : comidaSugerida());

  const resumen = el('div', { class: 'tarjeta' });

  function gramos() { return cantidad * unidadElegida.gramos; }

  function pintarResumen() {
    const n = nutrientes(alimento, gramos());
    vaciar(resumen);
    resumen.appendChild(el('div', { style: 'text-align:center;margin-bottom:14px' }, [
      el('div', { style: 'font-size:2rem;font-weight:700;letter-spacing:-.03em', texto: num(Math.round(n.kcal)) }),
      el('div', { class: 'anillo-eti', texto: 'kcal · ' + Math.round(gramos()) + ' g' })
    ]));
    resumen.appendChild(el('div', { style: 'display:flex;gap:14px;justify-content:center;flex-wrap:wrap' }, [
      mini('Proteína', n.p, 'var(--prote)'),
      mini('Carbos', n.c, 'var(--carbo)'),
      mini('Grasa', n.f, 'var(--grasa)')
    ]));
    if (n.fib || n.az || n.na) {
      resumen.appendChild(el('p', {
        class: 'ayuda', style: 'text-align:center;margin:12px 0 0',
        texto: [n.fib ? 'Fibra ' + n.fib.toFixed(1) + ' g' : null,
          n.az ? 'Azúcar ' + n.az.toFixed(1) + ' g' : null,
          n.na ? 'Sodio ' + Math.round(n.na) + ' mg' : null].filter(Boolean).join(' · ')
      }));
    }
  }

  const inputCantidad = el('input', { type: 'number', value: String(cantidad), step: '0.5', min: '0', inputmode: 'decimal' });
  inputCantidad.addEventListener('input', () => {
    cantidad = Math.max(Number(inputCantidad.value) || 0, 0);
    pintarResumen();
  });

  const selectUnidad = el('select');
  uds.forEach((u) => {
    const o = el('option', { value: u.id, texto: u.nombre + (u.gramos !== 1 ? ' (' + u.gramos + ' g)' : '') });
    if (u.id === unidadElegida.id) o.selected = true;
    selectUnidad.appendChild(o);
  });
  selectUnidad.addEventListener('change', () => {
    const anterior = unidadElegida;
    unidadElegida = uds.find((u) => u.id === selectUnidad.value);
    // Al cambiar de gramos a raciones (o al revés) la cantidad 100 no tiene sentido
    if (anterior.gramos === 1 && unidadElegida.gramos !== 1) cantidad = 1;
    else if (anterior.gramos !== 1 && unidadElegida.gramos === 1) cantidad = 100;
    inputCantidad.value = String(cantidad);
    pintarResumen();
  });

  const selectComida = el('select');
  COMIDAS.forEach((c) => {
    const o = el('option', { value: c.id, texto: c.nombre });
    if (c.id === comidaElegida) o.selected = true;
    selectComida.appendChild(o);
  });
  selectComida.addEventListener('change', () => { comidaElegida = selectComida.value; });

  pintarResumen();

  const esFav = esFavorito(alimento.id);
  const btnFav = el('button', {
    class: 'icono', 'aria-pressed': String(esFav), 'aria-label': 'Favorito',
    onclick: () => {
      const ahora = alternarFavorito(alimento.id);
      btnFav.textContent = ahora ? '★' : '☆';
      avisar(ahora ? 'Añadido a favoritos' : 'Quitado de favoritos');
    }
  }, esFav ? '★' : '☆');

  const cuerpo = el('div', null, [
    el('div', { style: 'display:flex;align-items:flex-start;gap:10px;margin-bottom:6px' }, [
      el('div', { style: 'flex:1' }, [
        el('h3', { texto: alimento.n, style: 'margin:0' }),
        el('p', { class: 'ayuda', texto: (alimento.m ? alimento.m + ' · ' : '') + Math.round(alimento.kcal) + ' kcal por 100 g' })
      ]),
      btnFav
    ]),
    alimento.origen === 'off'
      ? el('div', { class: 'pista-caja gris' }, [el('span', { texto: '🌐' }), el('div', { texto: 'Datos de Open Food Facts, aportados por usuarios. Compruébalos con el envase si algo no cuadra.' })])
      : null,
    el('div', { class: 'fila' }, [
      el('div', { class: 'campo' }, [el('label', { texto: 'Cantidad' }), inputCantidad]),
      el('div', { class: 'campo' }, [el('label', { texto: 'Unidad' }), selectUnidad])
    ]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Comida' }), selectComida]),
    resumen,
    el('button', {
      class: 'btn ancho',
      onclick: () => {
        if (gramos() <= 0) return avisar('Pon una cantidad mayor que cero.');
        registrar(alimento, gramos(), cantidad, unidadElegida.id, fecha, comidaElegida, entradaExistente);
        cerrarHoja();
        refrescar();
      }
    }, entradaExistente ? 'Guardar cambios' : 'Añadir'),
    entradaExistente
      ? el('button', {
        class: 'btn peligro ancho', style: 'margin-top:8px',
        onclick: () => {
          borrarEntrada(fecha, entradaExistente.comida, entradaExistente.id);
          cerrarHoja();
          refrescar();
          avisar('Eliminado');
        }
      }, 'Eliminar del diario')
      : null
  ]);

  abrirHoja(entradaExistente ? 'Editar' : 'Añadir', cuerpo);
}

function mini(nombre, valor, color) {
  return el('div', { style: 'text-align:center' }, [
    el('div', { style: 'font-size:1.1rem;font-weight:700;color:' + color, texto: valor.toFixed(1) + ' g' }),
    el('div', { class: 'anillo-eti', texto: nombre })
  ]);
}

/** Sugiere la comida según la hora: a las 9 de la mañana no sueles cenar. */
function comidaSugerida() {
  const h = new Date().getHours();
  if (h < 11) return 'desayuno';
  if (h < 16) return 'almuerzo';
  if (h < 20) return 'snacks';
  return 'cena';
}

/* ============================================================== Registrar == */

export function registrar(alimento, gramos, cantidad, unidad, fecha, comidaId, entradaExistente) {
  const n = nutrientes(alimento, gramos);
  const d = dia(fecha);

  // Si el alimento viene de internet, lo copiamos a "mis alimentos" para que
  // siga estando disponible mañana aunque no haya conexión.
  let alimentoId = alimento.id;
  if (alimento.origen === 'off' && !estado.misAlimentos.some((a) => a.id === alimento.id)) {
    estado.misAlimentos.push(Object.assign({}, alimento));
  }

  const datos = {
    alimentoId: alimentoId,
    nombre: alimento.n,
    marca: alimento.m || null,
    g: Math.round(gramos * 10) / 10,
    cantidad: cantidad,
    unidad: unidad,
    kcal: n.kcal, p: n.p, c: n.c, f: n.f, fib: n.fib, az: n.az, na: n.na
  };

  if (entradaExistente) {
    // Puede haber cambiado de comida
    borrarEntrada(fecha, entradaExistente.comida, entradaExistente.id);
    d.comidas[comidaId].push(Object.assign({ id: entradaExistente.id }, datos));
  } else {
    d.comidas[comidaId].push(Object.assign({ id: nuevoId() }, datos));
    avisar(alimento.n + ' · ' + Math.round(n.kcal) + ' kcal');
  }

  anotarReciente(alimentoId);
  guardar();
}

export function borrarEntrada(fecha, comidaId, entradaId) {
  const d = dia(fecha);
  d.comidas[comidaId] = d.comidas[comidaId].filter((e) => e.id !== entradaId);
  guardar();
}

/* ============================================================ Crear propio = */

export function abrirCrear(fecha, comidaId, prellenado) {
  const v = Object.assign({ n: '', m: '', kcal: '', p: '', c: '', f: '', fib: '', az: '', na: '', racion: '' }, prellenado || {});
  const err = el('p', { class: 'error-txt' });

  function campoNum(etiqueta, clave, extra) {
    const i = el('input', { type: 'number', step: '0.1', min: '0', value: v[clave], inputmode: 'decimal' });
    i.addEventListener('input', () => { v[clave] = i.value; });
    return el('div', { class: 'campo' }, [el('label', { texto: etiqueta }), i, extra ? el('p', { class: 'ayuda', texto: extra }) : null]);
  }

  const iNombre = el('input', { type: 'text', value: v.n, placeholder: 'Batido de proteína casero' });
  iNombre.addEventListener('input', () => { v.n = iNombre.value; });
  const iMarca = el('input', { type: 'text', value: v.m, placeholder: 'Opcional' });
  iMarca.addEventListener('input', () => { v.m = iMarca.value; });

  const cuerpo = el('div', null, [
    el('div', { class: 'pista-caja gris' }, [
      el('span', { texto: '📋' }),
      el('div', { texto: 'Valores POR 100 g. Si el envase solo da la ración, divide entre sus gramos y multiplica por 100.' })
    ]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Nombre' }), iNombre]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Marca' }), iMarca]),
    el('div', { class: 'fila' }, [campoNum('Calorías (kcal)', 'kcal'), campoNum('Proteína (g)', 'p')]),
    el('div', { class: 'fila' }, [campoNum('Carbohidratos (g)', 'c'), campoNum('Grasa (g)', 'f')]),
    el('div', { class: 'fila' }, [campoNum('Fibra (g)', 'fib'), campoNum('Azúcar (g)', 'az')]),
    campoNum('Sodio (mg)', 'na'),
    campoNum('Peso de una ración (g)', 'racion', 'Opcional. Si lo pones, podrás añadirlo por raciones en vez de pesarlo.'),
    err,
    el('button', {
      class: 'btn ancho',
      onclick: () => {
        err.textContent = '';
        if (!v.n.trim()) return (err.textContent = 'Ponle un nombre.');
        if (v.kcal === '' || Number(v.kcal) < 0) return (err.textContent = 'Pon las calorías por 100 g.');
        const a = {
          id: nuevoId(),
          n: v.n.trim(),
          m: v.m.trim() || null,
          kcal: Number(v.kcal) || 0,
          p: Number(v.p) || 0,
          c: Number(v.c) || 0,
          f: Number(v.f) || 0,
          fib: v.fib === '' ? undefined : Number(v.fib),
          az: v.az === '' ? undefined : Number(v.az),
          na: v.na === '' ? undefined : Number(v.na),
          origen: 'mio',
          r: v.racion ? [['ración', Number(v.racion)]] : undefined
        };
        estado.misAlimentos.push(a);
        guardar();
        cerrarHoja();
        avisar('Alimento creado');
        if (fecha) abrirDetalle(a, fecha, comidaId);
        else refrescar();
      }
    }, 'Guardar alimento')
  ]);

  abrirHoja('Crear alimento', cuerpo);
}

/* ============================================================ Por frase ==== */

export function abrirTexto(fecha, comidaId) {
  const area = el('textarea', {
    placeholder: 'Ejemplo:\n2 huevos, 60 g de avena con leche y un plátano',
    'aria-label': 'Escribe lo que has comido'
  });
  const salida = el('div');
  let propuestas = [];

  const cuerpo = el('div', null, [
    el('p', { class: 'ayuda', texto: 'Escribe con normalidad. Lo revisas antes de guardar.' }),
    area,
    hayVoz() ? el('button', { class: 'btn secundario ancho', style: 'margin-top:10px', onclick: () => escuchar(area, procesar) }, [icono(ICONOS.voz, 'icono-svg'), 'Dictar']) : null,
    el('button', { class: 'btn ancho', style: 'margin-top:10px', onclick: procesar }, 'Analizar'),
    salida
  ]);

  function procesar() {
    propuestas = analizar(area.value);
    pintarPropuestas();
  }

  function pintarPropuestas() {
    vaciar(salida);
    if (!propuestas.length) {
      salida.appendChild(el('p', {
        class: 'ayuda', style: 'text-align:center;padding:16px',
        texto: 'No he reconocido ningún alimento. Prueba a separarlos con comas.'
      }));
      return;
    }

    salida.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Revisa antes de guardar' })]));

    propuestas.forEach((p, i) => {
      salida.appendChild(tarjetaPropuesta(p, () => {
        propuestas.splice(i, 1);
        pintarPropuestas();
      }));
    });

    const validas = propuestas.filter((p) => p.alimento);
    salida.appendChild(el('button', {
      class: 'btn ancho', style: 'margin-top:12px',
      onclick: () => {
        let n = 0;
        propuestas.forEach((p) => {
          if (!p.alimento) return;
          registrarSilencioso(p.alimento, p.gramos, fecha, comidaId || comidaSugerida());
          n++;
        });
        guardar();
        cerrarHoja();
        refrescar();
        avisar(n + (n === 1 ? ' alimento añadido' : ' alimentos añadidos'));
      },
      disabled: validas.length === 0
    }, 'Añadir ' + validas.length + (validas.length === 1 ? ' alimento' : ' alimentos')));
  }

  function tarjetaPropuesta(p, alQuitar) {
    if (!p.alimento) {
      return el('div', { class: 'tarjeta' }, [
        el('div', { class: 'item-tit', texto: '«' + p.texto + '»' }),
        el('p', { class: 'ayuda', texto: 'No lo tengo en la base. Créalo o quítalo.' }),
        el('div', { class: 'fila' }, [
          el('button', { class: 'btn secundario', onclick: () => { cerrarHoja(); abrirCrear(fecha, comidaId, { n: p.texto }); } }, 'Crear'),
          el('button', { class: 'btn secundario', onclick: alQuitar }, 'Quitar')
        ])
      ]);
    }

    const n = nutrientes(p.alimento, p.gramos);
    const pct = Math.round(p.confianza * 100);
    const colorConf = p.confianza > 0.75 ? 'var(--acento)' : p.confianza > 0.5 ? 'var(--aviso)' : 'var(--peligro)';

    const inputG = el('input', { type: 'number', value: String(p.gramos), min: '0', style: 'max-width:110px' });
    const kcalNodo = el('div', { class: 'item-kcal', texto: Math.round(n.kcal) + ' kcal' });
    inputG.addEventListener('input', () => {
      p.gramos = Number(inputG.value) || 0;
      kcalNodo.textContent = Math.round(nutrientes(p.alimento, p.gramos).kcal) + ' kcal';
    });

    // Si hay varias opciones parecidas, deja elegir
    let selector = null;
    if (p.candidatos.length > 1) {
      selector = el('select');
      p.candidatos.forEach((c) => {
        const o = el('option', { value: c.id, texto: c.n });
        if (c.id === p.alimento.id) o.selected = true;
        selector.appendChild(o);
      });
      selector.addEventListener('change', () => {
        p.alimento = p.candidatos.find((c) => c.id === selector.value);
        kcalNodo.textContent = Math.round(nutrientes(p.alimento, p.gramos).kcal) + ' kcal';
      });
    }

    return el('div', { class: 'tarjeta' }, [
      el('div', { style: 'display:flex;justify-content:space-between;align-items:flex-start;gap:10px' }, [
        el('div', { style: 'flex:1;min-width:0' }, [
          el('div', { class: 'item-tit', texto: p.alimento.n }),
          el('div', { class: 'item-sub', texto: 'has escrito: ' + p.original })
        ]),
        kcalNodo
      ]),
      selector ? el('div', { style: 'margin-top:10px' }, [selector]) : null,
      el('div', { style: 'display:flex;align-items:center;gap:10px;margin-top:10px' }, [
        inputG,
        el('span', { class: 'ayuda', style: 'margin:0', texto: 'gramos' }),
        el('span', { style: 'margin-left:auto;font-size:.75rem;font-weight:600;color:' + colorConf, texto: pct + '% seguro' })
      ]),
      p.asumido ? el('p', { class: 'ayuda', style: 'margin:8px 0 0', texto: '⚠️ ' + p.asumido }) : null,
      el('button', { class: 'btn secundario', style: 'margin-top:10px;min-height:38px', onclick: alQuitar }, 'Quitar')
    ]);
  }

  abrirHoja('Escribe lo que has comido', cuerpo);
  setTimeout(() => area.focus(), 60);
}

function registrarSilencioso(alimento, gramos, fecha, comidaId) {
  const n = nutrientes(alimento, gramos);
  const d = dia(fecha);
  d.comidas[comidaId].push({
    id: nuevoId(),
    alimentoId: alimento.id,
    nombre: alimento.n,
    marca: alimento.m || null,
    g: Math.round(gramos * 10) / 10,
    cantidad: gramos,
    unidad: 'g',
    kcal: n.kcal, p: n.p, c: n.c, f: n.f, fib: n.fib, az: n.az, na: n.na
  });
  anotarReciente(alimento.id);
}

/* ========================================================= Código de barras */

export function abrirCodigo(fecha, comidaId) {
  const estadoTxt = el('p', { class: 'ayuda' });
  const manual = el('input', { type: 'text', inputmode: 'numeric', placeholder: '8410000000000', 'aria-label': 'Código de barras' });
  const video = el('video', { style: 'width:100%;border-radius:12px;display:none;background:#000', playsinline: true, muted: true });
  let flujo = null;

  async function consultar(codigo) {
    estadoTxt.textContent = 'Buscando ' + codigo + '…';
    try {
      const a = await porCodigoBarras(codigo);
      pararCamara();
      if (!a) {
        estadoTxt.textContent = '';
        cerrarHoja();
        avisar('Ese código no está en la base');
        abrirCrear(fecha, comidaId, { n: 'Producto ' + codigo });
        return;
      }
      cerrarHoja();
      abrirDetalle(a, fecha, comidaId);
    } catch (e) {
      estadoTxt.textContent = 'No se pudo consultar. ¿Tienes internet?';
    }
  }

  function pararCamara() {
    if (flujo) { flujo.getTracks().forEach((t) => t.stop()); flujo = null; }
  }

  async function escanear() {
    if (!('BarcodeDetector' in window)) {
      estadoTxt.textContent = 'Este navegador no puede escanear con la cámara. Escribe el código a mano (funciona igual de bien).';
      return;
    }
    try {
      flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      video.srcObject = flujo;
      video.style.display = 'block';
      await video.play();
      estadoTxt.textContent = 'Apunta al código de barras…';
      const detector = new window.BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e'] });
      const bucle = async () => {
        if (!flujo) return;
        try {
          const cods = await detector.detect(video);
          if (cods.length) return consultar(cods[0].rawValue);
        } catch (e) { /* fotograma ilegible, seguimos */ }
        requestAnimationFrame(bucle);
      };
      bucle();
    } catch (e) {
      estadoTxt.textContent = 'No hay permiso de cámara. Puedes escribir el código a mano.';
    }
  }

  const cuerpo = el('div', null, [
    el('button', { class: 'btn ancho', onclick: escanear }, [icono(ICONOS.codigo, 'icono-svg'), 'Escanear con la cámara']),
    video,
    el('div', { class: 'campo', style: 'margin-top:16px' }, [
      el('label', { texto: 'O escribe el código' }),
      manual
    ]),
    el('button', {
      class: 'btn secundario ancho',
      onclick: () => {
        const c = manual.value.trim();
        if (c.length < 6) return avisar('Código demasiado corto');
        consultar(c);
      }
    }, 'Buscar código'),
    estadoTxt,
    el('div', { class: 'pista-caja gris', style: 'margin-top:14px' }, [
      el('span', { texto: 'ℹ️' }),
      el('div', { texto: 'Productos de Open Food Facts. Si no está, puedes crearlo.' })
    ])
  ]);

  abrirHoja('Código de barras', cuerpo, pararCamara);
}

/* ================================================================== Voz ==== */

function hayVoz() {
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
}

function escuchar(destino, alTerminar) {
  const Rec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Rec) return avisar('Este navegador no reconoce la voz');
  const rec = new Rec();
  rec.lang = 'es-ES';
  rec.interimResults = true;
  rec.continuous = false;

  avisar('🎤 Habla…');
  rec.onresult = (ev) => {
    let texto = '';
    for (let i = 0; i < ev.results.length; i++) texto += ev.results[i][0].transcript;
    destino.value = texto;
  };
  rec.onerror = () => avisar('No te he oído bien');
  rec.onend = () => { if (alTerminar) alTerminar(); };
  rec.start();
}
