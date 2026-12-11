/* Entrenos: plan semanal, modo guiado, series y cardio. */

import { estado, guardar, nuevoId, hoyISO, nombreDia, pesoActual, rutinaDelDia, desdeISO, sumarDias } from '../datos.js';
import { el, avisar, abrirHoja, cerrarHoja, confirmar, num, vacio } from '../ui.js';
import {
  EJERCICIOS, PLANTILLAS, PLANES, DIAS_SEMANA,
  ejercicioPorId, plantillaPorId, porGrupos, descansoDe, explicarDescanso
} from '../ejercicios.js';
import { estimar1RM, volumenEntreno, ACTIVIDADES_CARDIO, kcalCardio } from '../calculos.js';
import { refrescar, ruta } from '../nav.js';
import * as munecos from '../munecos.js';

let cronoFin = null;
let cronoNodo = null;
let cronoTic = null;
let indiceGuiado = 0;

export function vista() {
  const activo = estado.entrenos.find((e) => e.estado === 'activo');
  if (activo) {
    return estado.ajustes.modoGuiado ? pantallaGuiada(activo) : pantallaLista(activo);
  }

  const c = el('div');
  c.appendChild(el('div', { class: 'seccion' }, [el('h1', { texto: 'Entrenos' })]));

  c.appendChild(tarjetaHoy());
  c.appendChild(tarjetaPlan());

  /* Empezar otra cosa */
  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'O empieza otra rutina' })]));
  const rejilla = el('div', { style: 'display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));margin-bottom:8px' });
  PLANTILLAS.forEach((p) => {
    rejilla.appendChild(el('button', {
      class: 'tarjeta', style: 'text-align:left;cursor:pointer;margin:0',
      onclick: () => empezar(p)
    }, [
      el('div', { style: 'font-weight:650;margin-bottom:2px', texto: p.nombre }),
      el('div', { class: 'item-sub', texto: p.desc }),
      el('div', { class: 'item-sub', style: 'margin-top:6px', texto: p.ejercicios.length + ' ejercicios' })
    ]));
  });
  c.appendChild(rejilla);

  c.appendChild(el('div', { class: 'fila', style: 'margin:12px 0' }, [
    el('button', { class: 'btn secundario', onclick: () => empezar({ id: 'libre', nombre: 'Entreno libre', ejercicios: [] }) }, '➕ Libre'),
    el('button', { class: 'btn secundario', onclick: abrirCardio }, '🏃 Cardio')
  ]));

  c.appendChild(historial());

  const records = calcularRecords();
  if (records.length) {
    c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Tus mejores marcas' })]));
    const ul = el('ul', { class: 'lista tarjeta plana' });
    records.slice(0, 10).forEach((r) => {
      ul.appendChild(el('li', { class: 'item' }, [
        el('div', { class: 'item-txt' }, [
          el('div', { class: 'item-tit', texto: r.nombre }),
          el('div', { class: 'item-sub', texto: r.kg + ' kg × ' + r.reps + ' reps · ' + nombreDia(r.dia) })
        ]),
        el('div', { class: 'item-der' }, [
          el('div', { class: 'item-kcal', texto: r.rm + ' kg' }),
          el('div', { class: 'item-sub', texto: '1RM est.' })
        ])
      ]));
    });
    c.appendChild(ul);
    c.appendChild(el('p', { class: 'ayuda', texto: 'El 1RM estimado sale de una fórmula (Epley). Es una referencia para comparar tu progreso, no algo que debas intentar levantar.' }));
  }

  return c;
}

/* ------------------------------------------------------------- Hoy toca */

function tarjetaHoy() {
  const hoy = hoyISO();
  const rutinaId = rutinaDelDia(hoy);
  const yaHecho = estado.entrenos.some((e) => e.dia === hoy && e.estado !== 'activo');

  if (!estado.plan) {
    return el('div', { class: 'tarjeta' }, [
      el('h2', { texto: '¿Qué toca hoy?' }),
      el('p', { class: 'ayuda', texto: 'Si asignas una rutina a cada día de la semana, la app te dirá qué toca sin que tengas que decidir nada. Decidir cansa; que te lo den hecho, no.' }),
      el('button', { class: 'btn ancho', onclick: abrirPlan }, 'Crear mi plan semanal')
    ]);
  }

  if (!rutinaId) {
    return el('div', { class: 'tarjeta' }, [
      el('div', { style: 'text-align:center;padding:8px 0' }, [
        el('div', { style: 'font-size:2rem', texto: '😌' }),
        el('h2', { texto: 'Hoy toca descansar', style: 'margin:6px 0 4px' }),
        el('p', { class: 'ayuda', style: 'margin:0', texto: 'El músculo crece descansando, no entrenando. Si te apetece moverte, camina.' })
      ])
    ]);
  }

  const plantilla = plantillaPorId(rutinaId);
  if (!plantilla) return el('div');

  return el('div', { class: 'tarjeta', style: 'border-color:var(--acento)' }, [
    el('div', { style: 'display:flex;align-items:center;gap:12px;margin-bottom:12px' }, [
      el('div', { style: 'flex:1' }, [
        el('div', { class: 'anillo-eti', texto: 'Hoy toca' }),
        el('h2', { style: 'margin:2px 0 0', texto: plantilla.nombre }),
        el('div', { class: 'item-sub', texto: plantilla.desc + ' · ' + plantilla.ejercicios.length + ' ejercicios' })
      ]),
      yaHecho ? el('span', { class: 'etiqueta ok', texto: 'hecho' }) : null
    ]),
    el('button', {
      class: 'btn ancho',
      onclick: () => empezar(plantilla)
    }, yaHecho ? 'Repetir entreno' : 'Empezar')
  ]);
}

/* --------------------------------------------------------- Plan semanal */

function tarjetaPlan() {
  if (!estado.plan) return el('div');

  const caja = el('div', { class: 'tarjeta' });
  caja.appendChild(el('div', { class: 'seccion', style: 'margin-top:0' }, [
    el('h2', { texto: 'Tu semana' }),
    el('button', { class: 'chip', onclick: abrirPlan }, 'Cambiar')
  ]));

  const hoyDia = new Date().getDay();
  const tira = el('div', { style: 'display:flex;gap:6px' });

  DIAS_SEMANA.forEach((d) => {
    const rutinaId = estado.plan[d.id];
    const plantilla = rutinaId ? plantillaPorId(rutinaId) : null;
    const esHoy = d.id === hoyDia;

    tira.appendChild(el('div', {
      style: 'flex:1;text-align:center;padding:9px 2px;border-radius:10px;min-width:0;' +
        (esHoy ? 'background:var(--acento-suave);border:1px solid var(--acento)' : 'background:var(--superficie-2)')
    }, [
      el('div', { style: 'font-size:.75rem;font-weight:700;' + (esHoy ? 'color:var(--acento)' : 'color:var(--texto-2)'), texto: d.corto }),
      el('div', {
        style: 'font-size:.625rem;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--texto-2)',
        texto: plantilla ? plantilla.nombre.split(' ')[0] : '—'
      })
    ]));
  });

  caja.appendChild(tira);
  return caja;
}

function abrirPlan() {
  const borrador = Object.assign({}, estado.plan || {});
  const cuerpo = el('div');
  const dias = el('div');

  function pintarDias() {
    dias.textContent = '';
    DIAS_SEMANA.forEach((d) => {
      const sel = el('select', { 'aria-label': d.nombre });
      sel.appendChild(el('option', { value: '', texto: 'Descanso' }));
      PLANTILLAS.forEach((p) => {
        const o = el('option', { value: p.id, texto: p.nombre });
        if (borrador[d.id] === p.id) o.selected = true;
        sel.appendChild(o);
      });
      sel.addEventListener('change', () => { borrador[d.id] = sel.value || null; });

      dias.appendChild(el('div', {
        style: 'display:grid;grid-template-columns:92px 1fr;gap:10px;align-items:center;margin-bottom:10px'
      }, [
        el('label', { texto: d.nombre, style: 'font-size:.875rem;font-weight:600' }),
        sel
      ]));
    });
  }

  cuerpo.appendChild(el('p', { class: 'ayuda', texto: 'Elige un plan de partida y luego ajusta el día que quieras. Puedes cambiarlo cuando te dé la gana.' }));

  const atajos = el('div', { class: 'chips', style: 'margin-bottom:18px' });
  PLANES.forEach((p) => {
    atajos.appendChild(el('button', {
      class: 'chip',
      onclick: () => {
        Object.keys(p.dias).forEach((k) => { borrador[k] = p.dias[k]; });
        pintarDias();
        avisar(p.nombre);
      }
    }, p.nombre));
  });
  cuerpo.appendChild(atajos);

  pintarDias();
  cuerpo.appendChild(dias);

  cuerpo.appendChild(el('div', { class: 'pista-caja gris' }, [
    el('span', { texto: '💡' }),
    el('div', { texto: 'Deja al menos un día de descanso. Entrenar el mismo músculo dos días seguidos no lo hace crecer más: lo hace crecer menos.' })
  ]));

  cuerpo.appendChild(el('button', {
    class: 'btn ancho',
    onclick: () => {
      estado.plan = borrador;
      guardar();
      cerrarHoja();
      refrescar();
      avisar('Plan guardado');
    }
  }, 'Guardar plan'));

  if (estado.plan) {
    cuerpo.appendChild(el('button', {
      class: 'btn secundario ancho', style: 'margin-top:8px',
      onclick: () => {
        estado.plan = null;
        guardar(); cerrarHoja(); refrescar();
      }
    }, 'Quitar el plan'));
  }

  abrirHoja('Plan semanal', cuerpo);
}

/* --------------------------------------------------------------- Empezar */

function empezar(plantilla) {
  const entreno = {
    id: nuevoId(),
    dia: hoyISO(),
    nombre: plantilla.nombre,
    inicio: Date.now(),
    estado: 'activo',
    ejercicios: plantilla.ejercicios.map((id) => {
      const ej = ejercicioPorId(id);
      return {
        ejId: id,
        nombre: ej ? ej.n : 'Ejercicio',
        series: [nuevaSerie(id), nuevaSerie(id), nuevaSerie(id)]
      };
    })
  };
  estado.entrenos.push(entreno);
  indiceGuiado = 0;
  guardar();
  refrescar();
}

function nuevaSerie(ejId) {
  const ant = ultimaSerie(ejId);
  return { reps: ant ? ant.reps : null, kg: ant ? ant.kg : null, hecha: false };
}

/** Busca lo que hiciste la última vez en ese ejercicio, para no empezar en blanco. */
function ultimaSerie(ejId) {
  for (let i = estado.entrenos.length - 1; i >= 0; i--) {
    const e = estado.entrenos[i];
    if (e.estado === 'activo') continue;
    const ej = (e.ejercicios || []).find((x) => x.ejId === ejId);
    if (ej) {
      const hechas = (ej.series || []).filter((s) => s.hecha);
      if (hechas.length) return hechas[hechas.length - 1];
    }
  }
  return null;
}

function textoVolumen(entreno) {
  const series = (entreno.ejercicios || []).reduce((s, ej) => s + ej.series.filter((x) => x.hecha).length, 0);
  return series + ' series · ' + num(volumenEntreno(entreno)) + ' kg';
}

function refrescarVolumen(entreno) {
  const n = document.getElementById('volumen-vivo');
  if (n) n.textContent = textoVolumen(entreno);
}

/* ==================================================== MODO GUIADO ========= */

function pantallaGuiada(entreno) {
  const c = el('div');

  if (!entreno.ejercicios.length) return pantallaLista(entreno);
  if (indiceGuiado >= entreno.ejercicios.length) indiceGuiado = entreno.ejercicios.length - 1;
  if (indiceGuiado < 0) indiceGuiado = 0;

  const ej = entreno.ejercicios[indiceGuiado];
  const info = ejercicioPorId(ej.ejId);

  /* Cabecera con progreso del entreno */
  c.appendChild(el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:6px' }, [
    el('div', { style: 'min-width:0' }, [
      el('div', { class: 'anillo-eti', texto: entreno.nombre }),
      el('div', { id: 'volumen-vivo', class: 'item-sub', texto: textoVolumen(entreno) })
    ]),
    el('button', {
      class: 'chip',
      onclick: () => { estado.ajustes.modoGuiado = false; guardar(); refrescar(); }
    }, '☰ Ver todo')
  ]));

  /* Puntitos de progreso por ejercicio */
  const puntos = el('div', { style: 'display:flex;gap:5px;margin-bottom:18px' });
  entreno.ejercicios.forEach((x, i) => {
    const completo = x.series.length && x.series.every((s) => s.hecha);
    const algo = x.series.some((s) => s.hecha);
    puntos.appendChild(el('button', {
      'aria-label': 'Ir a ' + x.nombre,
      style: 'flex:1;height:5px;border:0;padding:0;border-radius:99px;cursor:pointer;background:' +
        (i === indiceGuiado ? 'var(--acento)' : completo ? 'color-mix(in srgb, var(--acento) 55%, transparent)'
          : algo ? 'var(--aviso)' : 'var(--superficie-2)'),
      onclick: () => { indiceGuiado = i; refrescar(); }
    }));
  });
  c.appendChild(puntos);

  /* Tarjeta del ejercicio */
  const tarjeta = el('div', { class: 'tarjeta' });

  tarjeta.appendChild(el('div', { class: 'anillo-eti', texto: 'Ejercicio ' + (indiceGuiado + 1) + ' de ' + entreno.ejercicios.length }));
  tarjeta.appendChild(el('h1', { style: 'margin:4px 0 2px;font-size:1.35rem', texto: ej.nombre }));
  if (info) tarjeta.appendChild(el('div', { class: 'item-sub', style: 'margin-bottom:14px', texto: info.musculo + ' · ' + info.equipo }));

  tarjeta.appendChild(demostracion(info));

  if (info) {
    tarjeta.appendChild(el('details', { style: 'margin:12px 0' }, [
      el('summary', { style: 'cursor:pointer;font-size:.875rem;font-weight:600', texto: 'Cómo se hace' }),
      el('p', { class: 'ayuda', style: 'margin-top:8px', texto: info.ins }),
      el('p', { class: 'ayuda', texto: 'Si notas dolor (no esfuerzo), para.' })
    ]));
  }

  const ant = ultimaSerie(ej.ejId);
  if (ant) {
    tarjeta.appendChild(el('div', { class: 'pista-caja gris' }, [
      el('span', { texto: '📌' }),
      el('div', { texto: 'La última vez: ' + ant.kg + ' kg × ' + ant.reps + ' reps. Si te salieron fáciles, sube un poco.' })
    ]));
  }

  tarjeta.appendChild(seriesDe(entreno, ej, info));
  c.appendChild(tarjeta);

  /* Navegación */
  c.appendChild(el('div', { class: 'fila', style: 'margin-bottom:10px' }, [
    el('button', {
      class: 'btn secundario', disabled: indiceGuiado === 0,
      onclick: () => { indiceGuiado--; refrescar(); }
    }, '‹ Anterior'),
    indiceGuiado < entreno.ejercicios.length - 1
      ? el('button', { class: 'btn', onclick: () => { indiceGuiado++; refrescar(); } }, 'Siguiente ›')
      : el('button', { class: 'btn', onclick: () => terminar(entreno) }, '✓ Terminar')
  ]));

  c.appendChild(el('div', { class: 'fila' }, [
    el('button', {
      class: 'btn secundario', style: 'min-height:40px',
      onclick: () => elegirEjercicio((id) => {
        const e = ejercicioPorId(id);
        entreno.ejercicios.push({ ejId: id, nombre: e.n, series: [nuevaSerie(id)] });
        indiceGuiado = entreno.ejercicios.length - 1;
        guardar(); cerrarHoja(); refrescar();
      })
    }, '➕ Ejercicio'),
    el('button', {
      class: 'btn secundario', style: 'min-height:40px',
      onclick: () => terminar(entreno)
    }, 'Terminar')
  ]));

  return c;
}

/** Muñeco animado haciendo el ejercicio, o un hueco honesto si no lo hay.
 *
 * El dibujo es original y vive en js/munecos.js. Es un esquema del movimiento,
 * no una guía de técnica: eso está en el texto, y de verdad lo corrige alguien
 * mirándote.
 */
function demostracion(info) {
  if (info && munecos.hayMuneco(info.id)) {
    const caja = el('div');
    caja.appendChild(munecos.muneco(info.id));
    caja.appendChild(el('p', {
      class: 'ayuda', style: 'margin:6px 0 0; text-align:center',
      texto: 'Esquema del movimiento, no una guía de técnica.'
    }));
    return caja;
  }
  return el('div', {
    style: 'background:var(--superficie-2);border-radius:12px;padding:22px;text-align:center;color:var(--texto-2)'
  }, [
    el('div', { style: 'font-size:1.8rem', texto: '🏋️' }),
    el('p', { class: 'ayuda', style: 'margin:6px 0 0', texto: 'Sin dibujo todavía' })
  ]);
}

/* -------------------------------------------------------- Series (común) */

function seriesDe(entreno, ej, info) {
  const caja = el('div', { style: 'margin-top:14px' });
  const descanso = descansoDe(ej.ejId);

  function pintar() {
    caja.textContent = '';

    caja.appendChild(el('div', { class: 'serie-cab' }, [
      el('span', { texto: '#' }), el('span', { texto: 'kg' }), el('span', { texto: 'reps' }), el('span', { texto: '✓' })
    ]));

    ej.series.forEach((s, i) => {
      const iKg = el('input', { type: 'number', value: s.kg == null ? '' : String(s.kg), step: '0.5', min: '0', inputmode: 'decimal', 'aria-label': 'Kilos serie ' + (i + 1) });
      const iReps = el('input', { type: 'number', value: s.reps == null ? '' : String(s.reps), min: '0', inputmode: 'numeric', 'aria-label': 'Repeticiones serie ' + (i + 1) });

      iKg.addEventListener('input', () => {
        s.kg = iKg.value === '' ? null : Number(iKg.value);
        guardar(); refrescarVolumen(entreno);
      });
      iReps.addEventListener('input', () => {
        s.reps = iReps.value === '' ? null : Number(iReps.value);
        guardar(); refrescarVolumen(entreno);
      });

      const btn = el('button', {
        class: 'marcar', 'aria-pressed': String(!!s.hecha), 'aria-label': 'Marcar serie ' + (i + 1),
        onclick: () => {
          s.hecha = !s.hecha;
          if (s.hecha && s.kg == null) s.kg = Number(iKg.value) || 0;
          if (s.hecha && s.reps == null) s.reps = Number(iReps.value) || 0;
          guardar();
          if (s.hecha) empezarCrono(descanso, ej.nombre);
          pintar();
          refrescarVolumen(entreno);
        }
      }, '✓');

      caja.appendChild(el('div', { class: 'serie-fila' }, [
        el('span', { class: 'n', texto: String(i + 1) }), iKg, iReps, btn
      ]));
    });

    caja.appendChild(el('div', { class: 'fila', style: 'margin-top:10px' }, [
      el('button', {
        class: 'btn secundario', style: 'min-height:40px',
        onclick: () => { ej.series.push(nuevaSerie(ej.ejId)); guardar(); pintar(); }
      }, '+ Serie'),
      ej.series.length > 1 ? el('button', {
        class: 'btn secundario', style: 'min-height:40px',
        onclick: () => { ej.series.pop(); guardar(); pintar(); refrescarVolumen(entreno); }
      }, '− Serie') : null
    ]));

    caja.appendChild(el('p', {
      class: 'ayuda', style: 'margin:10px 0 0',
      texto: '⏱ Descanso ' + Math.round(descanso / 60 * 10) / 10 + ' min. ' + explicarDescanso(ej.ejId)
    }));
  }

  pintar();
  return caja;
}

/* ==================================================== MODO LISTA ========== */

function pantallaLista(entreno) {
  const c = el('div');

  c.appendChild(el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:16px' }, [
    el('div', { style: 'min-width:0' }, [
      el('h1', { texto: entreno.nombre, style: 'margin:0' }),
      el('div', { id: 'volumen-vivo', class: 'item-sub', texto: textoVolumen(entreno) })
    ]),
    entreno.ejercicios.length ? el('button', {
      class: 'chip',
      onclick: () => { estado.ajustes.modoGuiado = true; guardar(); refrescar(); }
    }, '▶ Guiado') : null
  ]));

  entreno.ejercicios.forEach((ej, idx) => {
    const info = ejercicioPorId(ej.ejId);
    const caja = el('div', { class: 'tarjeta' });

    caja.appendChild(el('div', { style: 'display:flex;justify-content:space-between;align-items:flex-start;gap:8px' }, [
      el('div', { style: 'flex:1;min-width:0' }, [
        el('h3', { texto: ej.nombre, style: 'margin:0' }),
        info ? el('div', { class: 'item-sub', texto: info.musculo + ' · ' + info.equipo }) : null
      ]),
      el('button', {
        class: 'icono', 'aria-label': 'Quitar ejercicio',
        onclick: () => { entreno.ejercicios.splice(idx, 1); guardar(); refrescar(); }
      }, '✕')
    ]));

    const ant = ultimaSerie(ej.ejId);
    if (ant) caja.appendChild(el('p', { class: 'ayuda', style: 'margin:8px 0 0', texto: 'La última vez: ' + ant.kg + ' kg × ' + ant.reps + ' reps' }));

    caja.appendChild(seriesDe(entreno, ej, info));
    c.appendChild(caja);
  });

  c.appendChild(el('button', {
    class: 'btn secundario ancho', style: 'margin:6px 0 14px',
    onclick: () => elegirEjercicio((id) => {
      const e = ejercicioPorId(id);
      entreno.ejercicios.push({ ejId: id, nombre: e.n, series: [nuevaSerie(id)] });
      guardar(); cerrarHoja(); refrescar();
    })
  }, '➕ Añadir ejercicio'));

  c.appendChild(el('button', { class: 'btn ancho', onclick: () => terminar(entreno) }, '✓ Terminar entreno'));
  c.appendChild(el('button', {
    class: 'btn peligro ancho', style: 'margin-top:8px',
    onclick: () => descartar(entreno)
  }, 'Descartar'));

  return c;
}

/* ------------------------------------------------------- Cerrar entreno */

function terminar(entreno) {
  const series = entreno.ejercicios.reduce((s, ej) => s + ej.series.filter((x) => x.hecha).length, 0);
  if (!series) return descartar(entreno, true);

  entreno.estado = 'hecho';
  entreno.fin = Date.now();
  entreno.duracion = Math.round((entreno.fin - entreno.inicio) / 60000);
  guardar();
  pararCrono();
  indiceGuiado = 0;
  refrescar();
  avisar('¡Entreno guardado! ' + num(volumenEntreno(entreno)) + ' kg movidos');
}

function descartar(entreno, porVacio) {
  confirmar(
    porVacio ? 'Sin series marcadas' : 'Descartar entreno',
    porVacio ? 'No has marcado ninguna serie como hecha. ¿Descartar el entreno?'
      : 'Se perderá lo registrado en esta sesión.',
    'Descartar',
    () => {
      estado.entrenos = estado.entrenos.filter((e) => e.id !== entreno.id);
      indiceGuiado = 0;
      guardar(); pararCrono(); refrescar();
    }
  );
}

/* ---------------------------------------------------- Temporizador descanso */

function empezarCrono(segundos, nombreEjercicio) {
  pararCrono();
  cronoFin = Date.now() + segundos * 1000;

  cronoNodo = el('div', { class: 'crono' }, [
    el('span', { texto: 'Descanso' }),
    el('span', { id: 'crono-txt', style: 'font-variant-numeric:tabular-nums', texto: formatear(segundos) }),
    el('button', { onclick: () => { cronoFin += 30000; } }, '+30 s'),
    el('button', { onclick: pararCrono }, 'Saltar')
  ]);
  document.body.appendChild(cronoNodo);

  cronoTic = setInterval(() => {
    const quedan = Math.round((cronoFin - Date.now()) / 1000);
    const txt = document.getElementById('crono-txt');
    if (quedan <= 0) {
      pararCrono();
      avisar('⏱ Descanso terminado' + (nombreEjercicio ? ' · ' + nombreEjercicio : ''));
      if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
      return;
    }
    if (txt) txt.textContent = formatear(quedan);
  }, 250);
}

function formatear(seg) {
  const m = Math.floor(seg / 60), s = seg % 60;
  return m + ':' + String(s).padStart(2, '0');
}

function pararCrono() {
  if (cronoTic) clearInterval(cronoTic);
  cronoTic = null;
  if (cronoNodo) cronoNodo.remove();
  cronoNodo = null;
  cronoFin = null;
}

/* ------------------------------------------------------- Elegir ejercicio */

function elegirEjercicio(alElegir) {
  const busca = el('input', { type: 'search', placeholder: 'Buscar ejercicio…', 'aria-label': 'Buscar ejercicio' });
  const lista = el('div');

  function pintar(filtro) {
    lista.textContent = '';
    const q = (filtro || '').toLowerCase().trim();
    porGrupos().forEach((g) => {
      const items = g.lista.filter((e) => !q || e.n.toLowerCase().indexOf(q) !== -1 || e.musculo.toLowerCase().indexOf(q) !== -1);
      if (!items.length) return;
      lista.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: g.nombre })]));
      const ul = el('ul', { class: 'lista tarjeta plana' });
      items.forEach((e) => {
        ul.appendChild(el('li', null, [
          el('button', { class: 'item', onclick: () => alElegir(e.id) }, [
            el('div', { class: 'item-txt' }, [
              el('div', { class: 'item-tit', texto: e.n }),
              el('div', { class: 'item-sub', texto: e.musculo + ' · ' + e.equipo })
            ])
          ])
        ]));
      });
      lista.appendChild(ul);
    });
  }

  busca.addEventListener('input', () => pintar(busca.value));
  pintar('');
  abrirHoja('Añadir ejercicio', el('div', null, [busca, lista]));
}

/* ------------------------------------------------------------------ Cardio */

function abrirCardio() {
  let actividad = 'caminar';
  let minutos = 30;
  const peso = pesoActual() || 75;
  const resultado = el('p', { class: 'ayuda' });

  const sel = el('select', { 'aria-label': 'Actividad' });
  ACTIVIDADES_CARDIO.forEach((a) => sel.appendChild(el('option', { value: a.id, texto: a.nombre })));

  const iMin = el('input', { type: 'number', value: '30', min: '1', inputmode: 'numeric' });

  function actualizar() {
    actividad = sel.value;
    minutos = Number(iMin.value) || 0;
    resultado.textContent = '≈ ' + kcalCardio(actividad, minutos, peso) + ' kcal quemadas (estimación por tu peso y la intensidad media de la actividad).';
  }
  sel.addEventListener('change', actualizar);
  iMin.addEventListener('input', actualizar);
  actualizar();

  abrirHoja('Registrar cardio', el('div', null, [
    el('div', { class: 'campo' }, [el('label', { texto: 'Actividad' }), sel]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Minutos' }), iMin]),
    resultado,
    el('div', { class: 'pista-caja gris' }, [
      el('span', { texto: 'ℹ️' }),
      el('div', { texto: 'Las calorías de ejercicio son la parte MENOS fiable de cualquier app. Por eso no se suman a lo que puedes comer, salvo que lo actives en Más.' })
    ]),
    el('button', {
      class: 'btn ancho',
      onclick: () => {
        const a = ACTIVIDADES_CARDIO.find((x) => x.id === actividad);
        estado.cardio.push({
          id: nuevoId(), dia: ruta.fecha, actividad: actividad,
          nombreActividad: a.nombre, minutos: minutos,
          kcal: kcalCardio(actividad, minutos, peso)
        });
        guardar(); cerrarHoja(); refrescar();
        avisar('Cardio registrado');
      }
    }, 'Guardar')
  ]));
}

/* --------------------------------------------------------------- Historial */

function historial() {
  const c = el('div');
  const hechos = estado.entrenos.filter((e) => e.estado !== 'activo').slice().reverse();

  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Historial' })]));

  if (!hechos.length && !estado.cardio.length) {
    c.appendChild(el('div', { class: 'tarjeta' }, [
      vacio('💪', 'Todavía no has registrado ningún entreno.')
    ]));
    return c;
  }

  const ul = el('ul', { class: 'lista tarjeta plana' });
  hechos.slice(0, 20).forEach((e) => {
    const series = (e.ejercicios || []).reduce((s, ej) => s + (ej.series || []).filter((x) => x.hecha).length, 0);
    ul.appendChild(el('li', null, [
      el('button', { class: 'item', onclick: () => verEntreno(e) }, [
        el('div', { class: 'item-txt' }, [
          el('div', { class: 'item-tit', texto: e.nombre }),
          el('div', { class: 'item-sub', texto: nombreDia(e.dia) + ' · ' + series + ' series · ' + num(volumenEntreno(e)) + ' kg' })
        ]),
        el('div', { class: 'item-der' }, [el('span', { class: 'etiqueta ok', texto: 'hecho' })])
      ])
    ]));
  });
  estado.cardio.slice().reverse().slice(0, 10).forEach((e) => {
    ul.appendChild(el('li', null, [
      el('button', {
        class: 'item',
        onclick: () => confirmar('Borrar cardio', '¿Quitar «' + e.nombreActividad + '» del ' + nombreDia(e.dia) + '?', 'Borrar', () => {
          estado.cardio = estado.cardio.filter((x) => x.id !== e.id);
          guardar(); refrescar();
        })
      }, [
        el('div', { class: 'item-txt' }, [
          el('div', { class: 'item-tit', texto: '🏃 ' + e.nombreActividad }),
          el('div', { class: 'item-sub', texto: nombreDia(e.dia) + ' · ' + e.minutos + ' min · ≈ ' + e.kcal + ' kcal' })
        ])
      ])
    ]));
  });
  c.appendChild(ul);
  return c;
}

function verEntreno(e) {
  const cuerpo = el('div');
  cuerpo.appendChild(el('p', { class: 'ayuda', texto: nombreDia(e.dia) + (e.duracion ? ' · ' + e.duracion + ' min' : '') + ' · ' + num(volumenEntreno(e)) + ' kg de volumen' }));

  e.ejercicios.forEach((ej) => {
    const hechas = ej.series.filter((s) => s.hecha);
    if (!hechas.length) return;
    cuerpo.appendChild(el('h3', { texto: ej.nombre, style: 'margin-top:14px' }));
    hechas.forEach((s, i) => {
      cuerpo.appendChild(el('div', { class: 'linea-dato' }, [
        el('span', { texto: 'Serie ' + (i + 1) }),
        el('span', { texto: s.kg + ' kg × ' + s.reps + ' reps' })
      ]));
    });
  });

  cuerpo.appendChild(el('button', {
    class: 'btn peligro ancho', style: 'margin-top:20px',
    onclick: () => confirmar('Borrar entreno', '¿Seguro? No se puede deshacer.', 'Borrar', () => {
      estado.entrenos = estado.entrenos.filter((x) => x.id !== e.id);
      guardar(); cerrarHoja(); refrescar();
    })
  }, 'Borrar entreno'));

  abrirHoja(e.nombre, cuerpo);
}

/* ----------------------------------------------------------------- Records */

function calcularRecords() {
  const mejores = {};
  estado.entrenos.forEach((e) => {
    if (e.estado === 'activo') return;
    (e.ejercicios || []).forEach((ej) => {
      (ej.series || []).forEach((s) => {
        if (!s.hecha || !s.kg || !s.reps) return;
        const rm = estimar1RM(s.kg, s.reps);
        if (!mejores[ej.ejId] || rm > mejores[ej.ejId].rm) {
          mejores[ej.ejId] = { nombre: ej.nombre, kg: s.kg, reps: s.reps, rm: rm, dia: e.dia };
        }
      });
    });
  });
  return Object.values(mejores).sort((a, b) => b.rm - a.rm);
}
