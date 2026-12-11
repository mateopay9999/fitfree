/* El chat del entrenador: la parte que vive en el móvil.
 *
 * Orden en que se contesta una pregunta:
 *
 *   1. Reglas locales (js/entrenador.js). Instantáneo, sin internet, y la
 *      cuenta no puede salir mal porque la hace la propia app.
 *   2. Si las reglas no la reconocen y TÚ has activado el chat con IA, se manda
 *      a functions/api/chat.js, que vive en Cloudflare.
 *   3. Si no hay IA activada o no hay internet, se dice con claridad.
 *
 * Qué sale del móvil cuando usas la IA: la pregunta, los últimos turnos de la
 * conversación y —solo si lo dejas activado— el resumen de entrenador.resumen(),
 * que no lleva tu nombre ni tu correo. Nada más. El diario entero no sale nunca.
 */

import { estado, guardar } from './datos.js';
import * as entrenador from './entrenador.js';
import * as nube from './nube.js';

/* La función vive junto a la app, así que vale una dirección relativa: en
 * fitfreeapp.pages.dev es /api/chat y en una carpeta sería la de al lado. */
export function urlChat() {
  return new URL('api/chat', location.href).toString();
}

/* ------------------------------------------------------------- Preferencias */

export function activado() {
  return !!(estado.ajustes && estado.ajustes.chatIA);
}

export function mandaDatos() {
  return !!(estado.ajustes && estado.ajustes.chatIADatos);
}

export function activar(conDatos) {
  estado.ajustes.chatIA = true;
  estado.ajustes.chatIADatos = conDatos !== false;
  guardar();
}

export function desactivar() {
  estado.ajustes.chatIA = false;
  guardar();
}

export function cambiarDatos(si) {
  estado.ajustes.chatIADatos = !!si;
  guardar();
}

/** Lo que se mandaría ahora mismo, para poder enseñarlo antes de activar nada. */
export function loQueSeManda() {
  return mandaDatos() ? entrenador.resumen() : null;
}

/* --------------------------------------------------------------- Disponible */

let cacheDisponible = null;

/** ¿Hay una IA enlazada al servidor? Se pregunta una vez por sesión. */
export async function disponible() {
  if (cacheDisponible !== null) return cacheDisponible;
  try {
    const r = await fetch(urlChat(), { method: 'GET' });
    if (!r.ok) { cacheDisponible = false; return false; }
    const d = await r.json();
    cacheDisponible = !!d.listo;
    return cacheDisponible;
  } catch (e) {
    cacheDisponible = false;
    return false;
  }
}

/* ---------------------------------------------------------------- Responder */

/**
 * Contesta una pregunta.
 * Devuelve { texto, origen } donde origen es 'local' | 'ia' | 'aviso'.
 */
export async function responder(pregunta, historial) {
  const limpia = (pregunta || '').trim();
  if (!limpia) return { texto: 'Escríbeme algo y te contesto.', origen: 'aviso' };

  const local = entrenador.responderLocal(limpia);
  if (local) return { texto: local, origen: 'local' };

  if (!activado()) {
    return {
      texto: 'Esa pregunta no la sé contestar con mis reglas. Si activas el chat con IA '
        + '(el botón de arriba) puedo responder preguntas abiertas.',
      origen: 'aviso'
    };
  }

  if (!navigator.onLine) {
    return {
      texto: 'Sin internet solo puedo responder lo que calculo con tus datos: proteína que te falta, '
        + 'calorías que te quedan, qué entreno toca hoy y si el plan está funcionando.',
      origen: 'aviso'
    };
  }

  let token = null;
  try {
    const s = await nube.sesion();
    token = s ? s.access_token : null;
  } catch (e) { /* sin nube: lo decimos abajo */ }

  if (!token) {
    return {
      texto: 'Para el chat con IA hace falta tener la sesión abierta. Entra con tu cuenta y vuelve a preguntar.',
      origen: 'aviso'
    };
  }

  const cuerpo = {
    pregunta: limpia,
    historial: (historial || []).slice(-6).map((m) => ({ papel: m.papel, texto: m.texto })),
    resumen: mandaDatos() ? entrenador.resumen() : null
  };

  let r;
  try {
    r = await fetch(urlChat(), {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: 'Bearer ' + token },
      body: JSON.stringify(cuerpo)
    });
  } catch (e) {
    return { texto: 'No he podido conectar. Comprueba la conexión y vuelve a intentarlo.', origen: 'aviso' };
  }

  let d = null;
  try { d = await r.json(); } catch (e) { d = null; }

  if (r.ok && d && d.respuesta) return { texto: d.respuesta, origen: 'ia' };

  if (r.status === 503) {
    return {
      texto: 'El chat con IA todavía no está enlazado en el servidor. Mientras tanto te contesto con mis reglas: '
        + 'prueba con "¿cuánta proteína me falta?" o "¿voy bien?".',
      origen: 'aviso'
    };
  }
  if (r.status === 401) {
    return { texto: 'Tu sesión ha caducado. Vuelve a entrar y te contesto.', origen: 'aviso' };
  }

  return {
    texto: (d && d.mensaje) ? d.mensaje : 'La IA no ha contestado esta vez. Vuelve a intentarlo.',
    origen: 'aviso'
  };
}

/* Preguntas de ejemplo. Las dos primeras las contestan las reglas locales. */
export const EJEMPLOS = [
  '¿Cuánta proteína me falta?',
  '¿Voy bien?',
  '¿Qué ceno hoy con lo que me queda?',
  '¿Por qué no me sube el press de banca?'
];
