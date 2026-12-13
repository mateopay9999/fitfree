/* Pantalla Coach: lo que te recomiendo, y un sitio donde preguntarme.
 *
 * Dos pestañas:
 *   Recomendado · tarjetas que salen de tus datos, con reglas (sin IA).
 *   Preguntar   · chat. Contesta primero con reglas; lo demás, con IA, si la
 *                 has activado tú.
 */

import { estado, guardar } from '../datos.js';
import { el, vaciar, vacio, abrirHoja, cerrarHoja, avisar } from '../ui.js';
import { ir, refrescar } from '../nav.js';
import * as entrenador from '../entrenador.js';
import * as chat from '../chat.js';

let pestana = 'recomendado';

/* La conversación vive en memoria: al cerrar la app se va. Es a propósito.
 * No tiene sentido guardar en el móvil (y sincronizar a la nube) una charla
 * que mañana ya no dice nada de ti. */
const mensajes = [];

export function vista() {
  const c = el('div');

  c.appendChild(el('div', { class: 'coach-tabs' }, [
    tab('recomendado', 'Lo recomendado'),
    tab('preguntar', 'Preguntar')
  ]));

  c.appendChild(pestana === 'recomendado' ? recomendado() : preguntar());
  return c;
}

function tab(id, texto) {
  return el('button', {
    class: 'coach-tab' + (pestana === id ? ' activa' : ''),
    'aria-pressed': String(pestana === id),
    onclick: () => { pestana = id; refrescar(); }
  }, texto);
}

/* =========================================================== Recomendado */

function recomendado() {
  const c = el('div');
  const lista = entrenador.consejos();

  if (!lista.length) {
    c.appendChild(el('div', { class: 'tarjeta' }, [
      vacio('🧠', 'Todavía no tengo suficiente para decirte nada útil. Apunta un par de días de comida '
        + 'y una pesada, y aquí empezarán a salir cosas concretas.')
    ]));
    return c;
  }

  lista.forEach((x) => {
    const caja = el('div', { class: 'tarjeta' }, [
      el('div', { class: 'coach-cab' }, [
        el('span', { class: 'coach-icono', texto: x.icono }),
        el('h3', { class: 'coach-tit', texto: x.titulo })
      ]),
      el('p', { class: 'coach-txt', texto: x.texto })
    ]);

    if (x.accion) {
      const a = x.accion;
      caja.appendChild(el('button', {
        class: 'btn secundario',
        style: 'margin-top:12px',
        onclick: () => (a.hacer ? ACCIONES[a.hacer]() : ir(a.vista))
      }, a.texto));
    }
    c.appendChild(caja);
  });

  c.appendChild(el('p', { class: 'ayuda', style: 'text-align:center;margin:18px 4px 0', texto:
    'Todo esto son estimaciones calculadas con lo que has apuntado, en este móvil y sin internet. '
    + 'Orientan; no son consejo médico.' }));

  return c;
}

/* ------------------------------------------- Acciones de las tarjetas */

const ACCIONES = {
  'objetivo-medido': hojaObjetivoMedido
};

/** Enseña el objetivo que sale del gasto medido, antes de tocar nada. */
function hojaObjetivoMedido() {
  const nuevo = entrenador.objetivoMedido();
  const viejo = estado.objetivos;
  if (!nuevo || !viejo) { avisar('Todavía no hay datos suficientes'); return; }

  const c = el('div');

  c.appendChild(el('p', { class: 'coach-txt', texto:
    'Esto es lo que saldría usando tu gasto medido (' + nuevo.gasto + ' kcal al día) '
    + 'en lugar de la fórmula. Tu meta y tu ritmo no cambian: lo único que cambia es '
    + 'el punto de partida.' }));

  const filas = [
    ['Calorías', viejo.kcal, nuevo.kcal, 'kcal'],
    ['Proteína', viejo.prote, nuevo.prote, 'g'],
    ['Carbohidratos', viejo.carbs, nuevo.carbs, 'g'],
    ['Grasa', viejo.grasa, nuevo.grasa, 'g']
  ];

  const tabla = el('div', { class: 'comparar' });
  filas.forEach((f) => {
    const cambia = f[1] !== f[2];
    tabla.appendChild(el('div', { class: 'comparar-fila' }, [
      el('span', { class: 'comparar-que', texto: f[0] }),
      el('span', { class: 'comparar-antes', texto: f[1] + ' ' + f[3] }),
      el('span', { class: 'comparar-flecha', texto: '→', 'aria-hidden': 'true' }),
      el('span', { class: cambia ? 'comparar-ahora cambia' : 'comparar-ahora',
                   texto: f[2] + ' ' + f[3] })
    ]));
  });
  c.appendChild(tabla);

  nuevo.avisos.forEach((a) => {
    c.appendChild(el('p', { class: 'ayuda', style: 'margin-top:10px', texto: a }));
  });

  c.appendChild(el('p', { class: 'ayuda', style: 'margin-top:14px', texto:
    'Este número sale de lo que has apuntado. Si hay días a medias, saldrá bajo. '
    + 'Puedes volver a la fórmula cuando quieras desde Más → Recalcular.' }));

  c.appendChild(el('button', {
    class: 'btn ancho', style: 'margin-top:16px',
    onclick: () => {
      estado.objetivos = nuevo;
      guardar();
      cerrarHoja();
      avisar('Objetivo actualizado con tus datos');
      refrescar();
    }
  }, 'Usar este objetivo'));

  c.appendChild(el('button', {
    class: 'btn secundario ancho', style: 'margin-top:8px',
    onclick: cerrarHoja
  }, 'Dejarlo como está'));

  abrirHoja('Objetivo medido con tus datos', c);
}

/* ============================================================= Preguntar */

function preguntar() {
  if (!chat.activado()) return pantallaActivar();

  const c = el('div');
  const hilo = el('div', { class: 'chat-hilo' });

  /* Preguntas de ejemplo: solo hasta que se escribe la primera. Después
   * estorban, porque lo que quieres ver es la conversación. */
  const ejemplos = el('div', { class: 'chips', style: 'margin-bottom:10px' });
  chat.EJEMPLOS.forEach((t) => {
    ejemplos.appendChild(el('button', { class: 'chip', onclick: () => enviar(t) }, t));
  });

  function pintarHilo() {
    ejemplos.style.display = mensajes.length ? 'none' : '';
    vaciar(hilo);

    if (!mensajes.length) {
      hilo.appendChild(el('p', { class: 'ayuda', style: 'text-align:center;padding:10px 0', texto:
        'Pregúntame lo que quieras de tu comida o tus entrenos. Tengo delante tus números.' }));
    }

    mensajes.forEach((m) => {
      const burbuja = el('div', { class: 'chat-burbuja ' + (m.papel === 'yo' ? 'mia' : 'suya') }, [
        el('div', { texto: m.texto })
      ]);
      if (m.papel === 'coach' && m.origen && m.origen !== 'aviso') {
        burbuja.appendChild(el('div', { class: 'chat-fuente', texto:
          m.origen === 'local' ? 'calculado con tus datos' : 'respuesta de la IA · puede equivocarse' }));
      }
      hilo.appendChild(burbuja);
    });

    hilo.scrollTop = hilo.scrollHeight;
  }

  /* --- Caja de escribir --- */
  const entrada = el('input', {
    class: 'campo', type: 'text', placeholder: 'Escribe tu pregunta…',
    maxlength: '600', autocomplete: 'off', enterkeyhint: 'send'
  });

  const botonEnviar = el('button', { class: 'btn', style: 'min-width:92px' }, 'Enviar');

  let ocupado = false;

  async function enviar(texto) {
    const q = (texto != null ? texto : entrada.value).trim();
    if (!q || ocupado) return;

    ocupado = true;
    entrada.value = '';
    botonEnviar.disabled = true;
    botonEnviar.textContent = '…';

    mensajes.push({ papel: 'yo', texto: q });
    mensajes.push({ papel: 'coach', texto: 'Pensando…', origen: 'aviso', esperando: true });
    pintarHilo();

    let r;
    try {
      r = await chat.responder(q, mensajes.filter((m) => !m.esperando).slice(0, -1));
    } catch (e) {
      console.error(e);
      r = { texto: 'Algo ha fallado por aquí. Vuelve a intentarlo.', origen: 'aviso' };
    }

    const i = mensajes.findIndex((m) => m.esperando);
    if (i !== -1) mensajes[i] = { papel: 'coach', texto: r.texto, origen: r.origen };

    ocupado = false;
    botonEnviar.disabled = false;
    botonEnviar.textContent = 'Enviar';
    pintarHilo();
  }

  botonEnviar.addEventListener('click', () => enviar());
  entrada.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enviar(); } });

  c.appendChild(hilo);
  c.appendChild(ejemplos);
  c.appendChild(el('div', { class: 'chat-barra' }, [entrada, botonEnviar]));

  c.appendChild(el('div', { class: 'chat-pie' }, [
    el('span', { class: 'ayuda', texto: chat.mandaDatos() ? 'Se envían tus números' : 'No se envían tus datos' }),
    el('button', { class: 'enlace', onclick: ajustes }, 'Ajustes del chat')
  ]));

  pintarHilo();
  return c;
}

/* ------------------------------------------------------- Activar el chat */

function pantallaActivar() {
  const c = el('div');
  let conDatos = true;

  c.appendChild(el('div', { class: 'tarjeta' }, [
    el('h3', { style: 'margin:0 0 8px', texto: 'Preguntar en lenguaje normal' }),
    el('p', { class: 'coach-txt', texto:
      'Hay preguntas que ya te contesto sin internet, porque las calculo yo: cuánta proteína te falta, '
      + 'si el plan está funcionando, qué entreno toca. Para lo demás ("¿qué ceno con lo que me queda?") '
      + 'hace falta una IA, y eso sí sale del móvil.' }),

    el('h4', { style: 'margin:18px 0 6px', texto: 'Qué se envía, exactamente' }),
    el('p', { class: 'coach-txt', texto:
      'Tu pregunta, los últimos mensajes de la conversación y este resumen. Sin tu nombre, sin tu correo '
      + 'y sin el diario entero. Nunca se envía nada si no activas esto.' }),
    cajaResumen(),

    el('h4', { style: 'margin:18px 0 6px', texto: 'Lo que tienes que saber' }),
    el('ul', { class: 'coach-lista' }, [
      el('li', { texto: 'La IA se equivoca. Si te da un número que no cuadra con lo que ves en la app, el bueno es el de la app.' }),
      el('li', { texto: 'No es un médico ni un nutricionista. Para dolores, lesiones o cualquier cosa de salud, un profesional.' }),
      el('li', { texto: 'Los datos van a un servidor para que la clave de la IA no esté en la app. Nadie los guarda ahí a propósito, pero sí pasan por él.' }),
      el('li', { texto: 'Puedes apagarlo cuando quieras, y usar el chat sin enviar datos: responderá en general.' })
    ]),

    etiquetaCasilla((si) => { conDatos = si; }),

    el('button', {
      class: 'btn ancho', style: 'margin-top:14px',
      onclick: () => { chat.activar(conDatos); avisar('Chat activado'); refrescar(); }
    }, 'Activar el chat'),

    el('button', {
      class: 'btn secundario ancho', style: 'margin-top:8px',
      onclick: () => { pestana = 'recomendado'; refrescar(); }
    }, 'No, gracias')
  ]));

  return c;
}

function cajaResumen() {
  const r = entrenador.resumen();
  const caja = el('div', { class: 'chat-json' });
  caja.appendChild(el('pre', { texto: r ? JSON.stringify(r, null, 2) : 'Todavía no hay datos que enviar.' }));
  return caja;
}

function etiquetaCasilla(alCambiar) {
  const casilla = el('input', { type: 'checkbox', checked: true });
  casilla.addEventListener('change', () => alCambiar(casilla.checked));
  return el('label', { class: 'chat-casilla' }, [
    casilla,
    el('span', { texto: 'Enviar mis números con la pregunta (si lo quitas, responderá en general)' })
  ]);
}

/* ---------------------------------------------------------------- Ajustes */

function ajustes() {
  const casilla = el('input', { type: 'checkbox', checked: chat.mandaDatos() });
  casilla.addEventListener('change', () => { chat.cambiarDatos(casilla.checked); });

  abrirHoja('Ajustes del chat', el('div', null, [
    el('label', { class: 'chat-casilla' }, [
      casilla,
      el('span', { texto: 'Enviar mis números con cada pregunta' })
    ]),
    el('p', { class: 'ayuda', texto: 'Sin ellos la IA responde en general, porque no sabe nada de ti.' }),

    el('h4', { style: 'margin:18px 0 6px', texto: 'Esto es lo que se envía' }),
    cajaResumen(),

    el('button', {
      class: 'btn peligro ancho', style: 'margin-top:16px',
      onclick: () => {
        chat.desactivar();
        mensajes.length = 0;
        cerrarHoja();
        avisar('Chat con IA apagado');
        refrescar();
      }
    }, 'Apagar el chat con IA'),
    el('p', { class: 'ayuda', texto: 'Las respuestas que calculo con tus datos siguen funcionando igual, sin internet.' })
  ]));
}
