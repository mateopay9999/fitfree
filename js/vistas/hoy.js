/* Pantalla Hoy: lo que has comido, lo que te queda y qué hacer ahora. */

import { estado, guardar, dia, totales, totalComida, kcalEjercicio, COMIDAS, hoyISO, sumarDias, nombreDia, nuevoId, rutinaDelDia } from '../datos.js';
import { plantillaPorId } from '../ejercicios.js';
import { el, avisar, anillo, barraMacro, num, abrirHoja, cerrarHoja, vacio } from '../ui.js';
import { abrirBuscador, abrirDetalle, abrirTexto, abrirCodigo, borrarEntrada } from './comida.js';
import { porId } from '../alimentos.js';
import { ruta, refrescar, ir } from '../nav.js';

export function vista() {
  const c = el('div');
  const fecha = ruta.fecha;
  const t = totales(fecha);
  const o = estado.objetivos;
  const d = dia(fecha);

  c.appendChild(selectorFecha(fecha));

  /* --- Resumen de calorías y macros --- */
  const ejercicio = kcalEjercicio(fecha);
  const objetivoKcal = o.kcal + (estado.ajustes.devolverKcalEjercicio ? ejercicio : 0);

  c.appendChild(el('div', { class: 'tarjeta' }, [
    el('div', { class: 'anillo-caja' }, [
      anillo(t.kcal, objetivoKcal),
      el('div', { class: 'resumen-lineas' }, [
        linea('Objetivo', num(objetivoKcal) + ' kcal'),
        linea('Comido', num(Math.round(t.kcal)) + ' kcal'),
        ejercicio ? linea('Ejercicio', '≈ ' + num(ejercicio) + ' kcal') : null
      ])
    ]),
    el('div', { style: 'margin-top:18px' }, [
      barraMacro('Proteína', t.p, o.prote, 'b-prote'),
      barraMacro('Carbohidratos', t.c, o.carbs, 'b-carbo'),
      barraMacro('Grasa', t.f, o.grasa, 'b-grasa')
    ]),
    (t.fib || t.az || t.na)
      ? el('p', { class: 'ayuda', style: 'margin:12px 0 0;text-align:center', texto:
        'Fibra ' + Math.round(t.fib) + ' g · Azúcar ' + Math.round(t.az) + ' g · Sodio ' + Math.round(t.na) + ' mg' })
      : null
  ]));

  c.appendChild(consejo(t, o, fecha));

  /* --- Acciones rápidas --- */
  c.appendChild(el('div', { class: 'fila', style: 'margin-bottom:8px' }, [
    el('button', { class: 'btn', onclick: () => abrirBuscador(fecha, null) }, '🔍 Buscar'),
    el('button', { class: 'btn secundario', onclick: () => abrirTexto(fecha, null) }, '✍️ Frase'),
    el('button', { class: 'btn secundario', onclick: () => abrirCodigo(fecha, null) }, '📷')
  ]));

  /* --- Comidas --- */
  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Comidas' })]));

  COMIDAS.forEach((comida) => {
    const entradas = d.comidas[comida.id] || [];
    const caja = el('div', { class: 'tarjeta plana' });

    caja.appendChild(el('div', { class: 'comida-cab' }, [
      el('span', { texto: comida.nombre + (entradas.length ? ' · ' + num(Math.round(totalComida(fecha, comida.id))) + ' kcal' : '') }),
      el('button', {
        class: 'anadir', 'aria-label': 'Añadir a ' + comida.nombre,
        onclick: () => abrirBuscador(fecha, comida.id)
      }, '+')
    ]));

    if (!entradas.length) {
      caja.appendChild(el('p', { class: 'ayuda', style: 'padding:14px 16px;margin:0', texto: 'Nada todavía.' }));
    } else {
      const ul = el('ul', { class: 'lista' });
      entradas.forEach((e) => {
        ul.appendChild(el('li', null, [
          el('button', {
            class: 'item',
            onclick: () => editarEntrada(fecha, comida.id, e)
          }, [
            el('div', { class: 'item-txt' }, [
              el('div', { class: 'item-tit', texto: e.nombre }),
              el('div', { class: 'item-sub', texto: (e.marca ? e.marca + ' · ' : '') + Math.round(e.g) + ' g · P ' + Math.round(e.p) + ' C ' + Math.round(e.c) + ' G ' + Math.round(e.f) })
            ]),
            el('div', { class: 'item-der' }, [
              el('div', { class: 'item-kcal', texto: num(Math.round(e.kcal)) })
            ])
          ])
        ]));
      });
      caja.appendChild(ul);
    }
    c.appendChild(caja);
  });

  /* --- Agua --- */
  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Agua' })]));
  c.appendChild(tarjetaAgua(fecha, d));

  /* --- Entreno --- */
  const entrenosHoy = estado.entrenos.filter((e) => e.dia === fecha);
  const cardioHoy = estado.cardio.filter((e) => e.dia === fecha);
  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Entreno' })]));

  if (!entrenosHoy.length && !cardioHoy.length) {
    const rutinaId = rutinaDelDia(fecha);
    const plantilla = rutinaId ? plantillaPorId(rutinaId) : null;

    if (plantilla) {
      c.appendChild(el('div', { class: 'tarjeta' }, [
        el('div', { style: 'display:flex;align-items:center;gap:12px' }, [
          el('div', { style: 'flex:1;min-width:0' }, [
            el('div', { class: 'anillo-eti', texto: 'Según tu plan, toca' }),
            el('div', { style: 'font-weight:650;font-size:1.05rem', texto: plantilla.nombre }),
            el('div', { class: 'item-sub', texto: plantilla.desc })
          ]),
          el('button', { class: 'btn', style: 'min-height:42px', onclick: () => ir('entrenos') }, 'Empezar')
        ])
      ]));
    } else if (estado.plan) {
      c.appendChild(el('div', { class: 'tarjeta' }, [
        vacio('😌', 'Según tu plan, hoy toca descansar. El músculo crece descansando.')
      ]));
    } else {
      c.appendChild(el('div', { class: 'tarjeta' }, [
        vacio('🏋️', 'Sin entreno registrado este día.', 'Ir a entrenos', () => ir('entrenos'))
      ]));
    }
  } else {
    const ul = el('ul', { class: 'lista tarjeta plana' });
    entrenosHoy.forEach((e) => {
      const series = (e.ejercicios || []).reduce((s, ej) => s + (ej.series || []).filter((x) => x.hecha).length, 0);
      ul.appendChild(el('li', null, [
        el('button', { class: 'item', onclick: () => ir('entrenos') }, [
          el('div', { class: 'item-txt' }, [
            el('div', { class: 'item-tit', texto: '🏋️ ' + e.nombre }),
            el('div', { class: 'item-sub', texto: series + ' series completadas' })
          ])
        ])
      ]));
    });
    cardioHoy.forEach((e) => {
      ul.appendChild(el('li', null, [
        el('button', { class: 'item', onclick: () => ir('entrenos') }, [
          el('div', { class: 'item-txt' }, [
            el('div', { class: 'item-tit', texto: '🏃 ' + e.nombreActividad }),
            el('div', { class: 'item-sub', texto: e.minutos + ' min · ≈ ' + e.kcal + ' kcal (estimado)' })
          ])
        ])
      ]));
    });
    c.appendChild(ul);
  }

  return c;
}

/* --------------------------------------------------------------- Fechas */

function selectorFecha(fecha) {
  return el('div', { style: 'display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;gap:10px' }, [
    el('button', { class: 'icono', 'aria-label': 'Día anterior', onclick: () => { ruta.fecha = sumarDias(fecha, -1); refrescar(); } }, '‹'),
    el('button', {
      class: 'chip', style: 'flex:1;justify-content:center;font-weight:600',
      onclick: () => { ruta.fecha = hoyISO(); refrescar(); }
    }, nombreDia(fecha)),
    el('button', {
      class: 'icono', 'aria-label': 'Día siguiente',
      onclick: () => { ruta.fecha = sumarDias(fecha, 1); refrescar(); }
    }, '›')
  ]);
}

function linea(a, b) {
  return el('div', { class: 'linea-dato' }, [el('span', { texto: a }), el('span', { texto: b })]);
}

/* --------------------------------------------------------------- Consejo */

/* Un consejo útil y sin culpa. Nunca regaña: informa. */
function consejo(t, o, fecha) {
  const restante = o.kcal - t.kcal;
  const proteRestante = o.prote - t.p;
  const esHoy = fecha === hoyISO();
  const hora = new Date().getHours();

  let texto;
  let clase = 'pista-caja';

  if (t.kcal === 0) {
    texto = esHoy ? 'Aún no has registrado nada hoy. Empieza por lo que acabas de comer: se tarda menos de un minuto.'
      : 'No hay nada registrado este día.';
    clase = 'pista-caja gris';
  } else if (restante < -200) {
    texto = 'Vas ' + num(Math.abs(Math.round(restante))) + ' kcal por encima del objetivo. Un día no rompe nada: lo que cuenta es la media de la semana.';
    clase = 'pista-caja alerta';
  } else if (proteRestante > 40 && esHoy && hora >= 18) {
    texto = 'Te faltan ' + Math.round(proteRestante) + ' g de proteína. Un yogur griego, atún o un batido lo arreglan rápido.';
  } else if (restante > 300 && esHoy && hora >= 21) {
    texto = 'Te quedan ' + num(Math.round(restante)) + ' kcal por comer. Comer bastante menos de lo previsto tampoco ayuda al objetivo.';
  } else if (restante >= 0) {
    texto = 'Te quedan ' + num(Math.round(restante)) + ' kcal y ' + Math.max(Math.round(proteRestante), 0) + ' g de proteína.';
  } else {
    texto = 'Justo en el objetivo. Bien ahí.';
  }

  return el('div', { class: clase }, [el('span', { texto: '💡' }), el('div', { texto: texto })]);
}

/* ----------------------------------------------------------------- Agua */

function tarjetaAgua(fecha, d) {
  const objetivo = estado.objetivos.agua || 2000;
  const caja = el('div', { class: 'tarjeta' });

  function pintar() {
    caja.textContent = '';
    caja.appendChild(barraMacro('Agua', d.agua, objetivo, 'b-agua', 'ml'));
    caja.appendChild(el('div', { class: 'chips', style: 'margin-top:12px' }, [
      botonAgua(200, '🥛 200'), botonAgua(330, '🥤 330'), botonAgua(500, '💧 500'),
      el('button', {
        class: 'chip',
        onclick: () => { if (d.agua > 0) { d.agua = Math.max(d.agua - 200, 0); guardar(); pintar(); } }
      }, '−200')
    ]));
  }

  function botonAgua(ml, txt) {
    return el('button', {
      class: 'chip',
      onclick: () => { d.agua += ml; guardar(); pintar(); }
    }, txt);
  }

  pintar();
  return caja;
}

/* ------------------------------------------------------------- Editar */

function editarEntrada(fecha, comidaId, entrada) {
  const alimento = porId(entrada.alimentoId);

  if (alimento) {
    abrirDetalle(alimento, fecha, comidaId,
      Object.assign({}, entrada, { comida: comidaId }));
    return;
  }

  // El alimento original ya no existe: solo dejamos borrar.
  abrirHoja('Entrada', el('div', null, [
    el('h3', { texto: entrada.nombre }),
    el('p', { class: 'ayuda', texto: Math.round(entrada.g) + ' g · ' + Math.round(entrada.kcal) + ' kcal' }),
    el('button', {
      class: 'btn peligro ancho',
      onclick: () => {
        borrarEntrada(fecha, comidaId, entrada.id);
        cerrarHoja();
        refrescar();
        avisar('Eliminado');
      }
    }, 'Eliminar del diario')
  ]));
}
