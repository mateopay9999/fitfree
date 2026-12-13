/* Piezas de interfaz reutilizables.
 *
 * Todo se construye con createElement y textContent (nunca innerHTML con datos
 * del usuario): así es imposible que el nombre de un alimento inyecte código.
 */

/** Crea un elemento. el('div', {class:'x'}, ['texto', otroNodo]) */
export function el(tag, props, hijos) {
  const n = document.createElement(tag);
  if (props) {
    Object.keys(props).forEach((k) => {
      const v = props[k];
      if (v == null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'texto') n.textContent = v;
      else if (k === 'html') n.innerHTML = v;          // solo con contenido nuestro
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? '' : v);
    });
  }
  if (hijos) {
    (Array.isArray(hijos) ? hijos : [hijos]).forEach((h) => {
      if (h == null || h === false) return;
      n.appendChild(typeof h === 'string' || typeof h === 'number'
        ? document.createTextNode(String(h)) : h);
    });
  }
  return n;
}

export function vaciar(nodo) {
  while (nodo.firstChild) nodo.removeChild(nodo.firstChild);
  return nodo;
}

/* ------------------------------------------------------------------ Números */

export function num(v, decimales) {
  const n = Number(v) || 0;
  return n.toLocaleString('es-ES', {
    minimumFractionDigits: decimales || 0,
    maximumFractionDigits: decimales || 0
  });
}

export function g(v) { return num(Math.round(v)) + ' g'; }
export function kcal(v) { return num(Math.round(v)) + ' kcal'; }

/* ------------------------------------------------------------------ Avisos */

export function avisar(texto) {
  const caja = document.getElementById('avisos');
  const a = el('div', { class: 'aviso', texto: texto });
  caja.appendChild(a);
  setTimeout(() => { a.remove(); }, 2600);
}

/* -------------------------------------------------------------------- Hoja */

let alCerrarHoja = null;

export function abrirHoja(titulo, contenido, alCerrar) {
  const hoja = document.getElementById('hoja');
  document.getElementById('hoja-titulo').textContent = titulo;
  const cuerpo = vaciar(document.getElementById('hoja-cuerpo'));
  cuerpo.appendChild(contenido);
  hoja.classList.remove('oculto');
  document.body.style.overflow = 'hidden';
  alCerrarHoja = alCerrar || null;
  const primero = cuerpo.querySelector('input, select, textarea, button');
  if (primero && window.innerWidth >= 860) primero.focus();
}

export function cerrarHoja() {
  const hoja = document.getElementById('hoja');
  if (hoja.classList.contains('oculto')) return;
  hoja.classList.add('oculto');
  document.body.style.overflow = '';
  vaciar(document.getElementById('hoja-cuerpo'));
  const cb = alCerrarHoja;
  alCerrarHoja = null;
  if (cb) cb();
}

document.addEventListener('click', (e) => {
  if (e.target.closest('[data-cerrar-hoja]')) cerrarHoja();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') cerrarHoja();
});

/** Confirmación antes de algo que no se puede deshacer. */
export function confirmar(titulo, mensaje, textoBoton, alConfirmar) {
  const cuerpo = el('div', null, [
    el('p', { texto: mensaje }),
    el('div', { class: 'fila' }, [
      el('button', { class: 'btn secundario', onclick: cerrarHoja }, 'Cancelar'),
      el('button', {
        class: 'btn peligro',
        onclick: () => { cerrarHoja(); alConfirmar(); }
      }, textoBoton)
    ])
  ]);
  abrirHoja(titulo, cuerpo);
}

/* ------------------------------------------------------------------ Anillo */

export function anillo(consumido, objetivo) {
  const R = 52, C = 2 * Math.PI * R;
  const pct = objetivo > 0 ? Math.min(consumido / objetivo, 1) : 0;
  const pasado = objetivo > 0 && consumido > objetivo;
  const restante = Math.round((objetivo || 0) - consumido);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 128 128');
  svg.setAttribute('width', '128');
  svg.setAttribute('height', '128');
  svg.setAttribute('class', 'anillo');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label',
    'Has consumido ' + Math.round(consumido) + ' de ' + Math.round(objetivo) +
    ' kilocalorías. ' + (pasado ? 'Te has pasado por ' + Math.abs(restante) : 'Te quedan ' + restante) + '.');

  const mk = (clase, dashoffset) => {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', '64'); c.setAttribute('cy', '64'); c.setAttribute('r', String(R));
    c.setAttribute('fill', 'none'); c.setAttribute('stroke-width', '11');
    c.setAttribute('class', clase);
    if (dashoffset != null) {
      c.setAttribute('stroke-dasharray', String(C));
      c.setAttribute('stroke-dashoffset', String(dashoffset));
      c.setAttribute('transform', 'rotate(-90 64 64)');
    }
    return c;
  };
  svg.appendChild(mk('pista'));
  svg.appendChild(mk('valor' + (pasado ? ' pasado' : ''), C * (1 - pct)));

  return el('div', { class: 'anillo-caja' }, [
    el('div', { style: 'position:relative;flex:0 0 auto' }, [
      svg,
      el('div', {
        class: 'anillo-centro',
        style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center'
      }, [
        el('div', { class: 'anillo-num', texto: num(Math.abs(restante)) }),
        el('div', { class: 'anillo-eti', texto: pasado ? 'de más' : 'restantes' })
      ])
    ])
  ]);
}

/* ------------------------------------------------------------------- Barra */

export function barraMacro(nombre, consumido, objetivo, clase, unidad) {
  const pct = objetivo > 0 ? Math.min((consumido / objetivo) * 100, 100) : 0;
  const u = unidad || 'g';
  return el('div', { class: 'macro' }, [
    el('div', { class: 'macro-fila' }, [
      el('b', { texto: nombre }),
      el('span', { texto: num(Math.round(consumido)) + ' / ' + num(Math.round(objetivo)) + ' ' + u })
    ]),
    el('div', {
      class: 'barra ' + clase,
      role: 'progressbar',
      'aria-label': nombre,
      'aria-valuenow': String(Math.round(consumido)),
      'aria-valuemax': String(Math.round(objetivo))
    }, [
      el('i', { style: 'width:' + pct + '%' })
    ])
  ]);
}

/* ---------------------------------------------------------------- Gráficas */

/**
 * Gráfica de línea con media móvil opcional.
 * puntos: [{ x: 'etiqueta', y: numero }]
 */
export function graficaLinea(puntos, opciones) {
  const o = opciones || {};
  const W = 320, H = 140, mx = 34, my = 14;

  if (!puntos.length) return el('div', { class: 'vacio', texto: 'Sin datos todavía.' });

  const ys = puntos.map((p) => p.y);
  let min = Math.min.apply(null, ys), max = Math.max.apply(null, ys);
  if (min === max) { min -= 1; max += 1; }
  const pad = (max - min) * 0.12;
  min -= pad; max += pad;

  const px = (i) => mx + (i / Math.max(puntos.length - 1, 1)) * (W - mx - 8);
  const py = (v) => my + (1 - (v - min) / (max - min)) * (H - my * 2);

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('class', 'grafica');
  svg.setAttribute('role', 'img');

  const ns = 'http://www.w3.org/2000/svg';
  const crea = (t, attrs) => {
    const n = document.createElementNS(ns, t);
    Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
    return n;
  };

  // rejilla y etiquetas del eje
  [max, (max + min) / 2, min].forEach((v, i) => {
    const y = my + (i / 2) * (H - my * 2);
    svg.appendChild(crea('line', { class: 'rejilla', x1: mx, y1: y, x2: W - 8, y2: y }));
    const t = crea('text', { x: 2, y: y + 4 });
    t.textContent = Math.round(v * 10) / 10;
    svg.appendChild(t);
  });

  const d = puntos.map((p, i) => (i ? 'L' : 'M') + px(i) + ' ' + py(p.y)).join(' ');
  svg.appendChild(crea('path', { class: 'linea', d: d }));

  if (o.media && puntos.length > 2) {
    const dm = o.media.map((v, i) => (i ? 'L' : 'M') + px(i) + ' ' + py(v)).join(' ');
    svg.appendChild(crea('path', { class: 'media', d: dm }));
  }

  if (puntos.length <= 20) {
    puntos.forEach((p, i) => svg.appendChild(crea('circle', { class: 'punto', cx: px(i), cy: py(p.y), r: 2.5 })));
  }

  // Resumen en texto: una gráfica que un lector de pantalla no puede leer no sirve.
  const primero = puntos[0], ultimo = puntos[puntos.length - 1];
  const dif = ultimo.y - primero.y;
  const resumen = puntos.length + ' registros. De ' + Math.round(primero.y * 10) / 10 +
    ' a ' + Math.round(ultimo.y * 10) / 10 + ' ' + (o.unidad || '') +
    ' (' + (dif >= 0 ? '+' : '') + Math.round(dif * 10) / 10 + ').';
  svg.setAttribute('aria-label', resumen);

  return el('div', null, [svg, el('p', { class: 'solo-lector', texto: resumen })]);
}

/** Gráfica de barras sencilla. datos: [{x, y}] */
export function graficaBarras(datos, opciones) {
  const o = opciones || {};
  const W = 320, H = 130, my = 18;
  if (!datos.length) return el('div', { class: 'vacio', texto: 'Sin datos todavía.' });

  const max = Math.max.apply(null, datos.map((d) => d.y).concat([o.objetivo || 0, 1]));
  const ancho = (W - 8) / datos.length;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
  svg.setAttribute('class', 'grafica');
  svg.setAttribute('role', 'img');

  const crea = (t, attrs) => {
    const n = document.createElementNS(ns, t);
    Object.keys(attrs).forEach((k) => n.setAttribute(k, attrs[k]));
    return n;
  };

  if (o.objetivo) {
    const y = my + (1 - o.objetivo / max) * (H - my - 20);
    svg.appendChild(crea('line', { class: 'rejilla', x1: 0, y1: y, x2: W, y2: y, 'stroke-dasharray': '3 3' }));
  }

  datos.forEach((d, i) => {
    const alto = (d.y / max) * (H - my - 20);
    svg.appendChild(crea('rect', {
      class: 'barra-g',
      x: i * ancho + ancho * 0.18,
      y: H - 20 - alto,
      width: ancho * 0.64,
      height: Math.max(alto, 1),
      rx: 3,
      opacity: d.y ? 1 : 0.28
    }));
    const t = crea('text', { x: i * ancho + ancho / 2, y: H - 6, 'text-anchor': 'middle' });
    t.textContent = d.x;
    svg.appendChild(t);
  });

  const media = datos.reduce((s, d) => s + d.y, 0) / datos.length;
  const resumen = 'Media de ' + Math.round(media) + ' ' + (o.unidad || '') + ' en ' + datos.length + ' días.';
  svg.setAttribute('aria-label', resumen);
  return el('div', null, [svg, el('p', { class: 'solo-lector', texto: resumen })]);
}

/* ------------------------------------------------------------------ Vacíos */

export function vacio(emoji, texto, botonTexto, alPulsar) {
  /* `emoji` puede ser un emoji de siempre o un nodo (un icono de trazo). */
  const cabeza = typeof emoji === 'string'
    ? el('span', { class: 'emoji', texto: emoji })
    : emoji;
  return el('div', { class: 'vacio' }, [
    cabeza,
    el('p', { texto: texto }),
    botonTexto ? el('button', { class: 'btn', onclick: alPulsar }, botonTexto) : null
  ]);
}

/* ------------------------------------------------------------------ Portada
 *
 * El armazón de las pantallas de entrada: la de iniciar sesión, la del
 * candado y la de "hace falta internet". Es lo primero que ve cualquiera que
 * abre FitFree, así que vale la pena que esté cuidado.
 *
 * El logo es el mismo icono de la app (iconos/icono.svg), dibujado aquí en
 * línea para que use los colores del tema y pueda animarse al entrar.
 */

const NS_SVG = 'http://www.w3.org/2000/svg';

/* Iconos de línea, los mismos trazos que la barra de abajo. Un emoji cambia de
 * dibujo en cada sistema y nunca encaja con el resto; un trazo propio sí. */
export const ICONOS = {
  buscar: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4.1-4.1',
  texto: 'M4 7h16M4 12h11M4 17h7',
  codigo: 'M4 6v12M7 6v12M11 6v12M14 6v12M18 6v12M21 6v12',
  mas: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  pesas: 'M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11',
  voz: 'M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM5 11a7 7 0 0014 0M12 18v3'
};

/** Un icono de 24×24 dibujado a trazo. `d` sale de ICONOS. */
export function icono(d, clase) {
  const svg = svgNodo('svg', {
    viewBox: '0 0 24 24', 'aria-hidden': 'true', class: clase || 'icono-svg'
  });
  svg.appendChild(svgNodo('path', {
    d: d, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
  }));
  return svg;
}

function svgNodo(tag, atributos) {
  const n = document.createElementNS(NS_SVG, tag);
  Object.keys(atributos || {}).forEach((k) => n.setAttribute(k, atributos[k]));
  return n;
}

/** El icono de FitFree: anillo de progreso con una mancuerna dentro. */
export function logoGrande() {
  const svg = svgNodo('svg', { viewBox: '0 0 512 512', class: 'portada-icono', 'aria-hidden': 'true' });

  const defs = svgNodo('defs');
  const grad = svgNodo('linearGradient', { id: 'portada-grad', x1: '0', y1: '0', x2: '1', y2: '1' });
  grad.appendChild(svgNodo('stop', { offset: '0', 'stop-color': '#3ee0a4' }));
  grad.appendChild(svgNodo('stop', { offset: '1', 'stop-color': '#189a74' }));
  defs.appendChild(grad);
  svg.appendChild(defs);

  // Pista del anillo
  svg.appendChild(svgNodo('circle', {
    cx: 256, cy: 256, r: 150, fill: 'none',
    stroke: 'currentColor', 'stroke-width': 34, opacity: '.18'
  }));

  // Anillo de progreso: se dibuja solo al abrir la app.
  const anillo = svgNodo('circle', {
    cx: 256, cy: 256, r: 150, fill: 'none', stroke: 'url(#portada-grad)',
    'stroke-width': 34, 'stroke-linecap': 'round',
    'stroke-dasharray': 707, 'stroke-dashoffset': 205,
    transform: 'rotate(-90 256 256)', class: 'portada-anillo'
  });
  svg.appendChild(anillo);

  // Mancuerna
  svg.appendChild(svgNodo('path', {
    d: 'M196 236v40M226 216v80M286 216v80M316 236v40M226 256h60',
    stroke: 'url(#portada-grad)', 'stroke-width': 26, 'stroke-linecap': 'round', fill: 'none'
  }));

  return svg;
}

/**
 * Pantalla de entrada completa.
 * op = { lema, cuerpo, puntos, pie }
 */
export function portada(op) {
  const o = op || {};

  const centro = el('div', { class: 'portada-centro' }, [
    el('div', { class: 'portada-marca' }, [
      logoGrande(),
      el('h1', { class: 'portada-nombre' }, [
        el('span', { texto: 'Fit' }),
        el('strong', { texto: 'Free' })
      ])
    ]),
    o.lema ? el('p', { class: 'portada-lema', texto: o.lema }) : null,
    o.cuerpo ? el('div', { class: 'portada-caja' }, o.cuerpo) : null,
    o.puntos && o.puntos.length
      ? el('ul', { class: 'portada-puntos' }, o.puntos.map((p) => el('li', { texto: p })))
      : null,
    o.pie ? el('p', { class: 'portada-pie', texto: o.pie }) : null
  ]);

  return el('div', { class: 'portada' }, [
    el('div', { class: 'portada-fondo', 'aria-hidden': 'true' }, [
      el('span', { class: 'portada-luz uno' }),
      el('span', { class: 'portada-luz dos' })
    ]),
    centro
  ]);
}
