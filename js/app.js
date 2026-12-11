/* Arranque y navegación de FitFree. */

import { estado, hoyISO } from './datos.js';
import { el, vaciar, cerrarHoja, abrirHoja, avisar } from './ui.js';
import { ruta, alCambiar, refrescar } from './nav.js';
import * as bloqueo from './bloqueo.js';
import * as nube from './nube.js';
import * as login from './login.js';

import * as onboarding from './vistas/onboarding.js';
import * as hoy from './vistas/hoy.js';
import * as comida from './vistas/comida.js';
import * as entrenos from './vistas/entrenos.js';
import * as progreso from './vistas/progreso.js';
import * as coach from './vistas/coach.js';
import * as mas from './vistas/mas.js';

const VISTAS = {
  hoy: { modulo: hoy, nombre: 'Hoy', icono: 'M3 12l9-8 9 8v8a2 2 0 01-2 2h-4v-6H9v6H5a2 2 0 01-2-2z' },
  comida: { modulo: comida, nombre: 'Comida', icono: 'M6 3v8a3 3 0 006 0V3M9 11v10M17 3c-1.5 2-2 4-2 6 0 1.5.5 2 2 2s2-.5 2-2c0-2-.5-4-2-6zM17 11v10' },
  entrenos: { modulo: entrenos, nombre: 'Entrenos', icono: 'M4 9v6M8 6v12M16 6v12M20 9v6M8 12h8' },
  progreso: { modulo: progreso, nombre: 'Progreso', icono: 'M4 19V9M10 19V5M16 19v-7M22 19H2' },
  coach: { modulo: coach, nombre: 'Coach', icono: 'M21 11.5a8.4 8.4 0 01-.9 3.8c-1.4 2.9-4.4 4.7-7.6 4.7a8.4 8.4 0 01-3.8-.9L3 21l1.9-5.7a8.4 8.4 0 01-.9-3.8c0-3.2 1.8-6.2 4.7-7.6a8.4 8.4 0 013.8-.9h.5a8.5 8.5 0 018 8z' },
  mas: { modulo: mas, nombre: 'Más', icono: 'M4 6h16M4 12h16M4 18h16' }
};

/* ------------------------------------------------------------------- Nav */

function pintarNav() {
  const nav = vaciar(document.getElementById('nav'));

  if (!estado.perfil) return;                    // durante el onboarding no hay nav

  Object.keys(VISTAS).forEach((id) => {
    const v = VISTAS[id];
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', v.icono);
    path.setAttribute('stroke-linecap', 'round');
    path.setAttribute('stroke-linejoin', 'round');
    svg.appendChild(path);

    const btn = el('button', {
      class: 'nav-btn',
      onclick: () => { location.hash = '#/' + id; }
    }, [svg, el('span', { texto: v.nombre })]);

    if (ruta.vista === id) btn.setAttribute('aria-current', 'page');
    nav.appendChild(btn);
  });
}

/* --------------------------------------------------------------- Cabecera */

function pintarCabecera() {
  const caja = vaciar(document.getElementById('cabecera-acciones'));
  if (!estado.perfil) return;
  if (ruta.vista !== 'hoy' || ruta.fecha === hoyISO()) return;

  caja.appendChild(el('button', {
    class: 'chip',
    onclick: () => { ruta.fecha = hoyISO(); refrescar(); }
  }, 'Ir a hoy'));
}

/* --------------------------------------------------------------- Pintado */

/* Estado de la puerta de entrada:
 *   'comprobando'  · mirando si hay sesión (un instante al arrancar)
 *   'entrar'       · hay que iniciar sesión
 *   'sin-conexion' · hay nube pero no hay internet y nunca se entró aquí
 *   'abierta'      · adelante
 * Sin nube configurada siempre está 'abierta', como ha sido siempre. */
let puerta = nube.hayNube() ? 'comprobando' : 'abierta';

function tapar(contenido) {
  document.body.classList.add('bloqueado');
  vaciar(document.getElementById('cabecera-acciones'));
  vaciar(document.getElementById('nav'));
  vaciar(document.getElementById('app')).appendChild(contenido);
}

function pintar() {
  if (puerta === 'comprobando') return;

  if (puerta === 'entrar') {
    tapar(login.pantalla(() => { puerta = 'abierta'; pintar(); arrancarSync(); }));
    return;
  }

  if (puerta === 'sin-conexion') {
    tapar(login.sinConexion(() => { puerta = 'comprobando'; abrirPuerta(); }));
    return;
  }

  const app = vaciar(document.getElementById('app'));

  /* Si hay contraseña y aún no se ha escrito, aquí se para todo. */
  if (!bloqueo.desbloqueado()) {
    document.body.classList.add('bloqueado');
    vaciar(document.getElementById('cabecera-acciones'));
    vaciar(document.getElementById('nav'));
    app.appendChild(bloqueo.pantalla(pintar));
    return;
  }
  document.body.classList.remove('bloqueado');

  if (!estado.perfil || !estado.objetivos) {
    app.appendChild(onboarding.vista());
    pintarNav();
    return;
  }

  const v = VISTAS[ruta.vista] || VISTAS.hoy;
  try {
    app.appendChild(v.modulo.vista());
  } catch (e) {
    console.error(e);
    app.appendChild(el('div', { class: 'tarjeta' }, [
      el('h2', { texto: 'Algo se ha roto en esta pantalla' }),
      el('p', { class: 'ayuda', texto: 'Tus datos siguen a salvo. Prueba a recargar la página; si sigue pasando, exporta una copia desde Más.' }),
      el('button', { class: 'btn', onclick: () => location.reload() }, 'Recargar')
    ]));
  }

  pintarNav();
  pintarCabecera();
  window.scrollTo(0, 0);
}

/* --------------------------------------------------------------- Rutas */

function leerRuta() {
  const h = location.hash.replace(/^#\/?/, '');
  ruta.vista = VISTAS[h] ? h : 'hoy';
}

window.addEventListener('hashchange', () => {
  cerrarHoja();
  leerRuta();
  pintar();
});

alCambiar(pintar);

/* ------------------------------------------------------- Puerta y nube */

/** ¿Se ha entrado alguna vez en este dispositivo? Supabase deja aquí la sesión.
 *  Sirve para no dejar a nadie fuera de su propia app por estar sin cobertura. */
function huboSesion() {
  try { return !!localStorage.getItem('fitfree.sesion'); } catch (e) { return false; }
}

async function abrirPuerta() {
  if (!nube.hayNube()) { puerta = 'abierta'; pintar(); return; }

  try {
    puerta = (await nube.sesion()) ? 'abierta' : 'entrar';
  } catch (e) {
    // No se pudo ni cargar la librería: casi siempre, sin internet.
    // Si ya se entró aquí antes, se pasa y se trabaja en local.
    console.warn('No se pudo comprobar la sesión:', e && e.message);
    puerta = huboSesion() ? 'abierta' : 'sin-conexion';
  }

  pintar();
  if (puerta === 'abierta') arrancarSync();
}

let syncArrancado = false;
function arrancarSync() {
  if (syncArrancado || !nube.hayNube()) return;
  syncArrancado = true;

  nube.arrancar((r) => {
    if (!r) return;
    if (r.hecho === 'bajado') { refrescar(); avisar('Datos actualizados desde la nube'); }
    if (r.hecho === 'conflicto') resolverConflicto(r);
  });
}

/* Los dos lados cambiaron desde la última sincronización. No se pisa nada sin
 * preguntar; la copia de lo que hay aquí ya está guardada por si acaso. */
let resolviendo = false;
function resolverConflicto(c) {
  if (resolviendo) return;
  resolviendo = true;

  const elegir = (cual) => {
    cerrarHoja();
    nube.resolver(cual, c)
      .then(() => { resolviendo = false; refrescar(); avisar('Listo'); })
      .catch((e) => { resolviendo = false; console.error(e); avisar('No se pudo resolver'); });
  };

  abrirHoja('Hay cambios en dos sitios', el('div', null, [
    el('p', { texto: 'Has apuntado cosas en este dispositivo y en otro desde la última vez que se sincronizaron, así que hay que quedarse con una de las dos versiones.' }),
    el('p', { class: 'ayuda', texto: 'Se ha guardado una copia de la versión de este dispositivo por si eliges mal.' }),
    el('button', { class: 'btn ancho', onclick: () => elegir('remoto') }, 'Quedarme con la de la nube'),
    el('button', { class: 'btn secundario ancho', onclick: () => elegir('local') }, 'Quedarme con la de este dispositivo')
  ]));
}

/* --------------------------------------------------------------- Arranque */

mas.aplicarTema();
leerRuta();
pintar();
abrirPuerta();

/* Service worker: hace que la app funcione sin internet y se pueda instalar. */
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch((e) => console.warn('SW no registrado:', e));
  });
}

/* Si el día cambia mientras la app está abierta, moverse solo a la fecha nueva. */
setInterval(() => {
  if (ruta.vista === 'hoy' && ruta.fecha !== hoyISO() && document.visibilityState === 'visible') {
    const ayer = new Date(); ayer.setDate(ayer.getDate() - 1);
    // Solo saltamos si estábamos mirando el día que acaba de terminar.
    if (ruta.fecha === ayer.toISOString().slice(0, 10)) {
      ruta.fecha = hoyISO();
      pintar();
    }
  }
}, 60000);
