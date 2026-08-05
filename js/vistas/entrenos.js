/* Entrenos: rutinas, series y cardio. */

import { estado, guardar, nuevoId, hoyISO, nombreDia } from '../datos.js';
import { el, avisar, abrirHoja, cerrarHoja, confirmar, num, vacio } from '../ui.js';
import { EJERCICIOS, PLANTILLAS, ejercicioPorId, porGrupos } from '../ejercicios.js';
import { estimar1RM, volumenEntreno, ACTIVIDADES_CARDIO, kcalCardio } from '../calculos.js';
import { refrescar, ruta } from '../nav.js';
import { pesoActual } from '../datos.js';

let cronoFin = null;
let cronoNodo = null;
let cronoTic = null;

export function vista() {
  const activo = estado.entrenos.find((e) => e.estado === 'activo');
  if (activo) return pantallaEntreno(activo);

  const c = el('div');
  c.appendChild(el('div', { class: 'seccion' }, [el('h1', { texto: 'Entrenos' })]));

  /* Empezar */
  c.appendChild(el('h2', { texto: 'Empezar una rutina' }));
  const rejilla = el('div', { style: 'display:grid;gap:10px;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));margin-bottom:8px' });
  PLANTILLAS.forEach((p) => {
    rejilla.appendChild(el('button', {
      class: 'tarjeta',
      style: 'text-align:left;cursor:pointer;margin:0',
      onclick: () => empezar(p)
    }, [
      el('div', { style: 'font-weight:650;margin-bottom:2px', texto: p.nombre }),
      el('div', { class: 'item-sub', texto: p.desc }),
      el('div', { class: 'item-sub', style: 'margin-top:6px', texto: p.ejercicios.length + ' ejercicios' })
    ]));
  });
  c.appendChild(rejilla);

  c.appendChild(el('div', { class: 'fila', style: 'margin:12px 0' }, [
    el('button', { class: 'btn secundario', onclick: () => empezar({ id: 'libre', nombre: 'Entreno libre', ejercicios: [] }) }, '➕ Entreno libre'),
    el('button', { class: 'btn secundario', onclick: abrirCardio }, '🏃 Cardio')
  ]));

  /* Historial */
  const hechos = estado.entrenos.filter((e) => e.estado !== 'activo').slice().reverse();
  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Historial' })]));

  if (!hechos.length && !estado.cardio.length) {
    c.appendChild(el('div', { class: 'tarjeta' }, [
      vacio('💪', 'Todavía no has registrado ningún entreno. Elige una rutina de arriba y empieza.')
    ]));
  } else {
    const ul = el('ul', { class: 'lista tarjeta plana' });
    hechos.slice(0, 20).forEach((e) => {
      const vol = volumenEntreno(e);
      const series = (e.ejercicios || []).reduce((s, ej) => s + (ej.series || []).filter((x) => x.hecha).length, 0);
      ul.appendChild(el('li', null, [
        el('button', { class: 'item', onclick: () => verEntreno(e) }, [
          el('div', { class: 'item-txt' }, [
            el('div', { class: 'item-tit', texto: e.nombre }),
            el('div', { class: 'item-sub', texto: nombreDia(e.dia) + ' · ' + series + ' series · ' + num(vol) + ' kg de volumen' })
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
  }

  /* Records */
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
  guardar();
  refrescar();
}

function textoVolumen(entreno) {
  const series = (entreno.ejercicios || []).reduce((s, ej) => s + ej.series.filter((x) => x.hecha).length, 0);
  return 'En curso · ' + series + ' series · ' + num(volumenEntreno(entreno)) + ' kg de volumen';
}

/* El total de arriba tiene que moverse al marcar una serie: si no, parece que no
 * se ha guardado nada. */
function refrescarVolumen(entreno) {
  const n = document.getElementById('volumen-vivo');
  if (n) n.textContent = textoVolumen(entreno);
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

/* ------------------------------------------------------- Entreno en curso */

function pantallaEntreno(entreno) {
  const c = el('div');

  c.appendChild(el('div', { class: 'seccion' }, [
    el('div', null, [
      el('h1', { texto: entreno.nombre }),
      el('p', { class: 'sub', id: 'volumen-vivo', texto: textoVolumen(entreno) })
    ])
  ]));

  entreno.ejercicios.forEach((ej, idx) => {
    c.appendChild(tarjetaEjercicio(entreno, ej, idx));
  });

  c.appendChild(el('button', {
    class: 'btn secundario ancho', style: 'margin:6px 0 14px',
    onclick: () => elegirEjercicio((id) => {
      const e = ejercicioPorId(id);
      entreno.ejercicios.push({ ejId: id, nombre: e.n, series: [nuevaSerie(id)] });
      guardar();
      cerrarHoja();
      refrescar();
    })
  }, '➕ Añadir ejercicio'));

  c.appendChild(el('button', {
    class: 'btn ancho',
    onclick: () => {
      const series = entreno.ejercicios.reduce((s, ej) => s + ej.series.filter((x) => x.hecha).length, 0);
      if (!series) {
        confirmar('Sin series', 'No has marcado ninguna serie como hecha. ¿Descartar el entreno?', 'Descartar', () => {
          estado.entrenos = estado.entrenos.filter((e) => e.id !== entreno.id);
          guardar(); pararCrono(); refrescar();
        });
        return;
      }
      entreno.estado = 'hecho';
      entreno.fin = Date.now();
      entreno.duracion = Math.round((entreno.fin - entreno.inicio) / 60000);
      guardar();
      pararCrono();
      refrescar();
      avisar('¡Entreno guardado! ' + num(volumenEntreno(entreno)) + ' kg movidos');
    }
  }, '✓ Terminar entreno'));

  c.appendChild(el('button', {
    class: 'btn peligro ancho', style: 'margin-top:8px',
    onclick: () => confirmar('Descartar entreno', 'Se perderá lo registrado en esta sesión.', 'Descartar', () => {
      estado.entrenos = estado.entrenos.filter((e) => e.id !== entreno.id);
      guardar(); pararCrono(); refrescar();
    })
  }, 'Descartar'));

  return c;
}

function tarjetaEjercicio(entreno, ej, idx) {
  const info = ejercicioPorId(ej.ejId);
  const caja = el('div', { class: 'tarjeta' });

  function pintar() {
    caja.textContent = '';

    caja.appendChild(el('div', { style: 'display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:12px' }, [
      el('div', { style: 'flex:1;min-width:0' }, [
        el('h3', { texto: ej.nombre, style: 'margin:0' }),
        info ? el('div', { class: 'item-sub', texto: info.musculo + ' · ' + info.equipo }) : null
      ]),
      info ? el('button', {
        class: 'icono', 'aria-label': 'Cómo se hace',
        onclick: () => abrirHoja(info.n, el('div', null, [
          el('p', { texto: info.ins }),
          el('p', { class: 'ayuda', texto: 'Si notas dolor (no esfuerzo), para. Estas indicaciones son generales, no una valoración de tu caso.' })
        ]))
      }, '?') : null,
      el('button', {
        class: 'icono', 'aria-label': 'Quitar ejercicio',
        onclick: () => {
          entreno.ejercicios.splice(idx, 1);
          guardar(); refrescar();
        }
      }, '✕')
    ]));

    const ant = ultimaSerie(ej.ejId);
    if (ant) {
      caja.appendChild(el('p', { class: 'ayuda', style: 'margin:-4px 0 10px', texto: 'La última vez: ' + ant.kg + ' kg × ' + ant.reps + ' reps' }));
    }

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
          if (s.hecha) empezarCrono(info && info.porTiempo ? 60 : 90);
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
        onclick: () => { ej.series.pop(); guardar(); pintar(); }
      }, '− Serie') : null
    ]));
  }

  pintar();
  return caja;
}

/* ---------------------------------------------------- Temporizador descanso */

function empezarCrono(segundos) {
  pararCrono();
  cronoFin = Date.now() + segundos * 1000;

  cronoNodo = el('div', { class: 'crono' }, [
    el('span', { texto: 'Descanso' }),
    el('span', { id: 'crono-txt', texto: formatear(segundos) }),
    el('button', { onclick: () => { cronoFin += 30000; } }, '+30 s'),
    el('button', { onclick: pararCrono }, 'Saltar')
  ]);
  document.body.appendChild(cronoNodo);

  cronoTic = setInterval(() => {
    const quedan = Math.round((cronoFin - Date.now()) / 1000);
    const txt = document.getElementById('crono-txt');
    if (quedan <= 0) {
      pararCrono();
      avisar('⏱ Descanso terminado');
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
          id: nuevoId(),
          dia: ruta.fecha,
          actividad: actividad,
          nombreActividad: a.nombre,
          minutos: minutos,
          kcal: kcalCardio(actividad, minutos, peso)
        });
        guardar();
        cerrarHoja();
        refrescar();
        avisar('Cardio registrado');
      }
    }, 'Guardar')
  ]));
}

/* ----------------------------------------------------------------- Detalle */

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
