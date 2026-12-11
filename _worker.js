/* El servidor de FitFree en Cloudflare.
 *
 * Casi todo lo que pide el navegador son archivos (index.html, el CSS, los
 * módulos): eso lo sirve env.ASSETS, que es la carpeta publicada tal cual.
 * La única dirección con lógica es /api/chat, el cerebro del chat.
 *
 * ¿Por qué aquí y no en la app? Porque una clave de IA puesta en la app sería
 * pública: cualquiera que abra el código del navegador la vería y podría gastar
 * con ella. Aquí la clave vive en el panel de Cloudflare, nunca en el
 * repositorio, y el móvil solo habla con esta dirección.
 *
 * Acepta dos motores, y elige solo:
 *
 *   1. Claude (si existe el secreto ANTHROPIC_API_KEY en Cloudflare).
 *      Mucho mejor respuesta. Se paga por uso: céntimos al mes para un chat
 *      personal, pero hace falta una tarjeta en la consola de Anthropic.
 *
 *   2. Workers AI de Cloudflare (si está enlazado el binding AI).
 *      Gratis hasta el límite diario del plan free. Modelos pequeños: valen
 *      para charlar, se equivocan más.
 *
 * Si no hay ninguno de los dos, devuelve 503 y la app responde con sus propias
 * reglas (js/entrenador.js), que funcionan sin internet.
 *
 * Quién puede usarlo: solo quien tenga sesión abierta en FitFree. Se comprueba
 * el token contra Supabase antes de gastar nada. Sin esto, cualquiera que
 * encontrara la dirección podría consumir el saldo.
 *
 * Va en la raíz y se llama _worker.js a propósito: con la app publicada desde
 * la raíz del repositorio, Cloudflare no llega a mirar la carpeta functions/.
 */

const RUTA_CHAT = '/api/chat';

/* Públicos a propósito (los mismos que js/config.js). Van aquí y no los manda
 * el móvil: si los mandara, cualquiera podría apuntar a otro Supabase suyo y
 * colarse con un token falso. */
const SUPABASE_POR_DEFECTO = 'https://vuthqfxztxyevqhiggcn.supabase.co';
const CLAVE_POR_DEFECTO = 'sb_publishable_8KR5aqshLnvs2MyxQNv9wQ_qeizH-PW';

/* Desde dónde se acepta la llamada. */
const ORIGENES = [
  'https://fitfreeapp.pages.dev',
  'https://mateopay9999.github.io',
  'http://localhost:8010'
];

/* Modelos de Workers AI, en orden de preferencia. Cloudflare retira modelos de
 * vez en cuando y no hay alias "latest", así que se prueban por orden y se
 * recuerda el que funcionó. */
const MODELOS_CF = [
  '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  '@cf/meta/llama-3.1-8b-instruct-fast',
  '@cf/meta/llama-3.1-8b-instruct'
];
let modeloCFBueno = null;

const MODELO_CLAUDE = 'claude-haiku-5-5';

const LIMITE_PREGUNTA = 600;      // caracteres
const LIMITE_HISTORIAL = 6;       // mensajes anteriores que se tienen en cuenta

/* ------------------------------------------------------------------ Utilidades */

function cabeceras(origen) {
  const h = {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'vary': 'Origin'
  };
  if (origen) {
    h['access-control-allow-origin'] = origen;
    h['access-control-allow-headers'] = 'content-type, authorization';
    h['access-control-allow-methods'] = 'POST, OPTIONS';
  }
  return h;
}

function json(cuerpo, estado, origen) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado || 200,
    headers: cabeceras(origen)
  });
}

function origenValido(request) {
  const o = request.headers.get('Origin');
  if (!o) return null;                      // misma página: el navegador no lo manda
  if (ORIGENES.indexOf(o) !== -1) return o;
  /* Las ramas de prueba de Cloudflare salen en rama.fitfreeapp.pages.dev. */
  if (/^https:\/\/[a-z0-9-]+\.fitfreeapp\.pages\.dev$/.test(o)) return o;
  return false;
}

/** ¿El token es de una cuenta de verdad de este FitFree? */
async function cuentaValida(request, env) {
  const auth = request.headers.get('Authorization') || '';
  if (auth.slice(0, 7).toLowerCase() !== 'bearer ') return false;
  const token = auth.slice(7).trim();
  if (!token || token.length > 4000) return false;

  const base = env.SUPABASE_URL || SUPABASE_POR_DEFECTO;
  const clave = env.SUPABASE_ANON_KEY || CLAVE_POR_DEFECTO;

  try {
    const r = await fetch(base + '/auth/v1/user', {
      headers: { apikey: clave, Authorization: 'Bearer ' + token }
    });
    return r.ok;
  } catch (e) {
    return false;
  }
}

/* --------------------------------------------------------------- Instrucciones */

function instrucciones(resumen) {
  const reglas = [
    'Eres el entrenador de FitFree, una app de nutrición y entrenamiento. Hablas español de España,',
    'de tú, claro y directo, sin palabrería y sin emojis de relleno.',
    '',
    'Reglas que no se rompen:',
    '- Responde corto: dos o tres frases, o una lista de tres puntos como mucho.',
    '- Usa SOLO los números que vienen en los datos de abajo. Si te falta un dato, dilo',
    '  ("no tengo pesadas suficientes") en lugar de estimarlo. No inventes cifras jamás.',
    '- Todo lo que calcula la app son estimaciones. Dilo cuando importe.',
    '- Nunca des consejo médico, ni diagnostiques, ni hables de medicamentos o suplementos',
    '  para tratar nada. Si la pregunta es médica (dolor, lesión, mareos, medicación,',
    '  trastornos de la alimentación, embarazo), di que eso lo ve un profesional y para ahí.',
    '- Nunca culpes, nunca riñas, nunca hables de castigo ni de "compensar" lo que se comió.',
    '  Un día no rompe nada: lo que cuenta es la media de la semana.',
    '- No propongas comer por debajo de 1500 kcal (hombre) o 1200 (mujer).',
    '- Si la pregunta no tiene nada que ver con comida, entrenamiento o la app, dilo en una frase.'
  ];

  if (resumen) {
    reglas.push('',
      'Datos de la persona con la que hablas (los ha enviado ella al activar el chat;',
      'son estimaciones de la app, no una ficha médica):',
      JSON.stringify(resumen));
  } else {
    reglas.push('',
      'No tienes sus datos: ha preguntado sin enviarlos. Responde en general y no te',
      'inventes sus cifras; si la respuesta depende de ellas, dile que active',
      '"enviar mis datos" para que puedas concretar.');
  }

  return reglas.join('\n');
}

/* ---------------------------------------------------------------- Los motores */

/* Claude. Se llama por HTTP a pelo porque este proyecto no tiene npm ni paso de
 * compilación: no hay manera de instalar el SDK oficial. */
async function conClaude(env, sistema, mensajes) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: MODELO_CLAUDE,
      max_tokens: 900,
      output_config: { effort: 'low' },
      system: sistema,
      messages: mensajes
    })
  });

  if (!r.ok) {
    const detalle = await r.text();
    throw new Error('Claude ' + r.status + ': ' + detalle.slice(0, 300));
  }

  const d = await r.json();

  if (d.stop_reason === 'refusal') {
    return {
      texto: 'Esa no te la puedo contestar. Si es algo de salud, lo ve un médico; '
        + 'si es de la app, pregúntamelo de otra manera.',
      motor: 'claude:' + MODELO_CLAUDE
    };
  }

  const texto = (d.content || [])
    .filter((b) => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim();

  return { texto: texto, motor: 'claude:' + MODELO_CLAUDE };
}

/* Workers AI. Gratis dentro del cupo diario del plan free de Cloudflare. */
async function conCloudflare(env, sistema, mensajes) {
  const lista = [{ role: 'system', content: sistema }].concat(mensajes);
  const orden = modeloCFBueno
    ? [modeloCFBueno].concat(MODELOS_CF.filter((m) => m !== modeloCFBueno))
    : MODELOS_CF;

  let ultimo = null;
  for (let i = 0; i < orden.length; i++) {
    try {
      const r = await env.AI.run(orden[i], { messages: lista, max_tokens: 700 });
      const texto = (r && (r.response || r.result || '')).toString().trim();
      if (!texto) throw new Error('respuesta vacía');
      modeloCFBueno = orden[i];
      return { texto: texto, motor: 'workers-ai:' + orden[i] };
    } catch (e) {
      ultimo = e;                      // modelo retirado o sin cupo: probamos el siguiente
    }
  }
  throw ultimo || new Error('ningún modelo de Workers AI respondió');
}

/* ------------------------------------------------------------------- Entradas */

/** Para comprobar desde fuera si el chat está montado, sin gastar nada. */
function chatGet(request, env) {
  return json({
    ia: env.ANTHROPIC_API_KEY ? 'claude' : (env.AI ? 'workers-ai' : 'ninguna'),
    listo: !!(env.ANTHROPIC_API_KEY || env.AI)
  }, 200, origenValido(request) || null);
}

async function chatPost(request, env) {
  const origen = origenValido(request);
  if (origen === false) return json({ error: 'origen-no-permitido' }, 403, null);

  if (!env.ANTHROPIC_API_KEY && !env.AI) {
    return json({ error: 'sin-ia', mensaje: 'Todavía no hay ninguna IA enlazada a este proyecto.' }, 503, origen);
  }

  if (!(await cuentaValida(request, env))) {
    return json({ error: 'sin-sesion', mensaje: 'Entra con tu cuenta para usar el chat.' }, 401, origen);
  }

  let cuerpo;
  try {
    cuerpo = await request.json();
  } catch (e) {
    return json({ error: 'json-invalido' }, 400, origen);
  }

  const pregunta = typeof cuerpo.pregunta === 'string' ? cuerpo.pregunta.trim() : '';
  if (!pregunta) return json({ error: 'sin-pregunta' }, 400, origen);
  if (pregunta.length > LIMITE_PREGUNTA) {
    return json({ error: 'pregunta-larga', mensaje: 'Hazla más corta, por favor.' }, 400, origen);
  }

  /* Historial: solo texto, solo los últimos turnos, y empezando por el usuario. */
  const previos = Array.isArray(cuerpo.historial) ? cuerpo.historial : [];
  const mensajes = previos
    .filter((m) => m && (m.papel === 'yo' || m.papel === 'coach') && typeof m.texto === 'string')
    .slice(-LIMITE_HISTORIAL)
    .map((m) => ({
      role: m.papel === 'yo' ? 'user' : 'assistant',
      content: m.texto.slice(0, LIMITE_PREGUNTA)
    }));
  while (mensajes.length && mensajes[0].role !== 'user') mensajes.shift();

  mensajes.push({ role: 'user', content: pregunta });

  const sistema = instrucciones(cuerpo.resumen || null);

  try {
    const r = env.ANTHROPIC_API_KEY
      ? await conClaude(env, sistema, mensajes)
      : await conCloudflare(env, sistema, mensajes);

    if (!r.texto) return json({ error: 'respuesta-vacia' }, 502, origen);
    return json({ respuesta: r.texto, motor: r.motor }, 200, origen);
  } catch (e) {
    /* El mensaje del proveedor puede traer detalles; no se los enseñamos al
     * usuario, pero quedan en los logs de Cloudflare para poder arreglarlo. */
    console.error('chat falló:', e && e.message);
    return json({ error: 'ia-falló', mensaje: 'La IA no ha contestado. Vuelve a intentarlo.' }, 502, origen);
  }
}

/* --------------------------------------------------------------- La puerta */

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === RUTA_CHAT) {
      if (request.method === 'OPTIONS') {
        const o = origenValido(request);
        if (o === false) return new Response(null, { status: 403 });
        return new Response(null, { status: 204, headers: cabeceras(o || '*') });
      }
      if (request.method === 'GET') return chatGet(request, env);
      if (request.method === 'POST') return chatPost(request, env);
      return json({ error: 'metodo-no-permitido' }, 405, origenValido(request) || null);
    }

    /* Todo lo demás es la app: archivos tal cual. Si esto fallara, no habría
     * web, así que no se toca para nada más. */
    return env.ASSETS.fetch(request);
  }
};
