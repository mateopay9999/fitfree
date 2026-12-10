/* Bloqueo con contraseña.
 *
 * QUÉ HACE: tapa la app al abrirla hasta que escribas tu contraseña. Sirve para
 * que quien coja tu móvil desbloqueado no vea tu diario de un vistazo.
 *
 * QUÉ NO HACE: cifrar nada. Tus datos siguen guardados en el navegador tal cual,
 * igual que antes. Y el código de FitFree es público, así que alguien con ganas
 * y conocimientos puede saltárselo. Es una puerta con pestillo, no una caja fuerte.
 *
 * La contraseña NO se guarda. Se guarda una huella suya (PBKDF2-SHA256), que no
 * se puede deshacer para recuperar el original.
 */

import { el, avisar } from './ui.js';

const CLAVE = 'fitfree.bloqueo';     // { metodo, salt, hash, iteraciones }
const SESION = 'fitfree.abierto';    // sessionStorage: ya desbloqueado en esta sesión
const ITERACIONES = 150000;

/* ------------------------------------------------------------- Utilidades */

function aB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s);
}

function deB64(b64) {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function aleatorio(n) {
  const b = new Uint8Array(n);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) crypto.getRandomValues(b);
  else for (let i = 0; i < n; i++) b[i] = Math.floor(Math.random() * 256);
  return b;
}

/* crypto.subtle solo existe en "contexto seguro": https o localhost.
 * Si abres la app por http://192.168.1.9:8010 el navegador no lo da. */
function hayCripto() {
  return typeof crypto !== 'undefined' && crypto.subtle
    && typeof crypto.subtle.deriveBits === 'function';
}

async function huellaFuerte(texto, salt, iteraciones) {
  const material = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(texto), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: deB64(salt), iterations: iteraciones, hash: 'SHA-256' },
    material, 256);
  return aB64(new Uint8Array(bits));
}

/* Respaldo para cuando no hay https. NO es criptografía: solo evita que la
 * contraseña quede escrita en claro en el navegador. */
function huellaDebil(texto, salt) {
  const s = salt + '|' + texto;
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = ((a ^ c) * 16777619) >>> 0;
    b = ((b + c) * 2654435761) >>> 0;
    b = ((b << 13) | (b >>> 19)) >>> 0;
  }
  return 'simple:' + a.toString(16) + b.toString(16);
}

/* ------------------------------------------------------------ Guardar/leer */

function leerCfg() {
  try {
    const c = localStorage.getItem(CLAVE);
    return c ? JSON.parse(c) : null;
  } catch (e) { return null; }
}

/** ¿Hay contraseña puesta? */
export function hayContrasena() {
  const c = leerCfg();
  return !!(c && c.hash);
}

/** ¿Ya se ha desbloqueado en esta sesión? */
export function desbloqueado() {
  if (!hayContrasena()) return true;
  try { return sessionStorage.getItem(SESION) === '1'; } catch (e) { return false; }
}

function abrir() {
  try { sessionStorage.setItem(SESION, '1'); } catch (e) { /* modo privado */ }
}

/** Volver a pedir la contraseña. */
export function bloquear() {
  try { sessionStorage.removeItem(SESION); } catch (e) { /* nada */ }
}

/** Pone o cambia la contraseña. */
export async function poner(texto) {
  const salt = aB64(aleatorio(16));
  const cfg = hayCripto()
    ? { metodo: 'pbkdf2', salt: salt, hash: await huellaFuerte(texto, salt, ITERACIONES), iteraciones: ITERACIONES }
    : { metodo: 'simple', salt: salt, hash: huellaDebil(texto, salt) };
  localStorage.setItem(CLAVE, JSON.stringify(cfg));
  abrir();
  return cfg.metodo;
}

/** Quita la contraseña. */
export function quitar() {
  localStorage.removeItem(CLAVE);
  abrir();
}

/** ¿Es esta la contraseña? Lanza 'sin-cripto' si no se puede comprobar aquí. */
export async function comprobar(texto) {
  const cfg = leerCfg();
  if (!cfg || !cfg.hash) return true;

  if (cfg.metodo === 'pbkdf2') {
    if (!hayCripto()) throw new Error('sin-cripto');
    const h = await huellaFuerte(texto, cfg.salt, cfg.iteraciones || ITERACIONES);
    if (h !== cfg.hash) return false;
  } else if (huellaDebil(texto, cfg.salt) !== cfg.hash) {
    return false;
  }

  abrir();
  return true;
}

/* --------------------------------------------------------------- Pantalla */

/** Pantalla de bloqueo. Llama a alEntrar() cuando la contraseña es correcta. */
export function pantalla(alEntrar) {
  const campo = el('input', {
    type: 'password', placeholder: 'Tu contraseña',
    autocomplete: 'current-password', inputmode: 'text', 'aria-label': 'Contraseña'
  });

  const error = el('p', { class: 'ayuda bloqueo-error', role: 'alert' });
  const boton = el('button', { class: 'btn ancho', type: 'submit' }, 'Entrar');

  let trabajando = false;

  async function entrar(ev) {
    if (ev) ev.preventDefault();
    if (trabajando) return;

    const texto = campo.value;
    if (!texto) { error.textContent = 'Escribe tu contraseña.'; campo.focus(); return; }

    trabajando = true;
    boton.disabled = true;
    boton.textContent = 'Comprobando…';
    error.textContent = '';

    try {
      if (await comprobar(texto)) {
        alEntrar();
        return;                                  // la pantalla desaparece
      }
      error.textContent = 'Esa no es. Inténtalo otra vez.';
      campo.value = '';
      campo.focus();
    } catch (e) {
      error.textContent = e && e.message === 'sin-cripto'
        ? 'Esta dirección no puede comprobar la contraseña. Abre FitFree por https.'
        : 'No se ha podido comprobar. Recarga la página.';
    }

    trabajando = false;
    boton.disabled = false;
    boton.textContent = 'Entrar';
  }

  const marca = el('div', { class: 'bloqueo-marca', 'aria-hidden': 'true' }, [
    el('span', { texto: 'Fit' }), el('strong', { texto: 'Free' })
  ]);

  const form = el('form', { class: 'bloqueo-form', onsubmit: entrar }, [
    campo, boton, error
  ]);

  setTimeout(() => { campo.focus(); }, 60);

  return el('div', { class: 'bloqueo' }, [
    marca,
    el('p', { class: 'bloqueo-texto', texto: 'Esta app está bloqueada.' }),
    form,
    el('p', { class: 'ayuda bloqueo-pie', texto: 'Si has olvidado la contraseña no hay forma de recuperarla: tendrías que borrar los datos de FitFree en los ajustes del navegador y empezar de nuevo.' })
  ]);
}

/* -------------------------------------------------------- Poner/cambiar */

/** Contenido para la hoja de ajustes. Devuelve el formulario. */
export function formulario(alTerminar) {
  const yaHay = hayContrasena();

  const uno = el('input', {
    type: 'password', placeholder: yaHay ? 'Contraseña nueva' : 'Contraseña',
    autocomplete: 'new-password', 'aria-label': 'Contraseña nueva'
  });
  const dos = el('input', {
    type: 'password', placeholder: 'Repítela',
    autocomplete: 'new-password', 'aria-label': 'Repite la contraseña'
  });
  const error = el('p', { class: 'ayuda', role: 'alert' });

  async function guardar(ev) {
    ev.preventDefault();
    if (uno.value.length < 4) { error.textContent = 'Mínimo 4 caracteres.'; return; }
    if (uno.value !== dos.value) { error.textContent = 'Las dos no coinciden.'; return; }

    const metodo = await poner(uno.value);
    avisar(yaHay ? 'Contraseña cambiada' : 'Contraseña puesta');
    if (metodo === 'simple') {
      avisar('Ojo: sin https el bloqueo es más flojo');
    }
    alTerminar();
  }

  const hijos = [
    el('p', { class: 'ayuda', texto: 'Te la pedirá cada vez que abras FitFree. No la guardamos: si la olvidas, no se puede recuperar.' }),
    uno, dos, error,
    el('button', { class: 'btn ancho', type: 'submit' }, yaHay ? 'Cambiar contraseña' : 'Poner contraseña')
  ];

  if (yaHay) {
    hijos.push(el('button', {
      class: 'btn peligro ancho', type: 'button',
      onclick: () => { quitar(); avisar('Contraseña quitada'); alTerminar(); }
    }, 'Quitar la contraseña'));
  }

  return el('form', { class: 'form-col', onsubmit: guardar }, hijos);
}
