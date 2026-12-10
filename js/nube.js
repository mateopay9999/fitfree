/* Cuentas y sincronización (Supabase).
 *
 * CÓMO FUNCIONA
 * El navegador sigue siendo el que manda: la app lee y escribe en localStorage
 * igual que antes, así que va rápida y funciona sin internet. La nube es una
 * copia que se pone al día cuando hay conexión. Si Supabase se cae, FitFree
 * sigue funcionando; solo deja de sincronizar.
 *
 * QUÉ SE SUBE
 * El estado entero como un JSON, en una fila por persona. No se parte en
 * tablas porque para un diario personal no hace falta.
 *
 * CONFLICTOS
 * Es "gana el último que escribe", comparando la hora que pone el SERVIDOR (no
 * el reloj del móvil, que puede estar mal). Si los dos lados cambiaron desde la
 * última sincronización, no se pisa nada a ciegas: se guarda una copia de lo
 * local y se pregunta. Esto solo puede pasar si editas en dos sitios sin
 * conexión; en el uso normal no aparece.
 *
 * CAMBIO DE CUENTA
 * Al salir se borran los datos locales, y al entrar con una cuenta distinta a
 * la última también. Si no, el siguiente en usar el móvil vería el diario del
 * anterior, o peor: se le subiría a su cuenta.
 */

import { estado, reemplazar, guardarYa, cuandoCambie } from './datos.js';
import { SUPABASE_URL, SUPABASE_ANON_KEY, hayNube } from './config.js';

const CDN = 'https://esm.sh/@supabase/supabase-js@2';
const MARCA = 'fitfree.sync';     // { usuario, remotoEn, sucio }
const COPIA = 'fitfree.copia-conflicto';

export { hayNube };

/* ------------------------------------------------------------------ Cliente */

let _cliente = null;
let _fallo = null;

/** Carga supabase-js la primera vez que hace falta.
 *  Es un import dinámico a propósito: si no hay internet, falla aquí y la app
 *  sigue funcionando en local en vez de romperse al arrancar. */
export async function cliente() {
  if (_cliente) return _cliente;
  if (!hayNube()) return null;

  const { createClient } = await import(/* @vite-ignore */ CDN);
  _cliente = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, storageKey: 'fitfree.sesion' }
  });
  return _cliente;
}

/** ¿Se pudo cargar la librería? Devuelve el motivo si no. */
export function fallo() { return _fallo; }

/* -------------------------------------------------------------------- Marca */

function leerMarca() {
  try { return JSON.parse(localStorage.getItem(MARCA)) || {}; }
  catch (e) { return {}; }
}

function escribirMarca(m) {
  try { localStorage.setItem(MARCA, JSON.stringify(m)); } catch (e) { /* nada */ }
}

function marcarSucio() {
  const m = leerMarca();
  if (m.sucio) return;
  m.sucio = true;
  escribirMarca(m);
}

/* ------------------------------------------------------------------ Sesión */

export async function sesion() {
  const c = await cliente();
  if (!c) return null;
  const { data } = await c.auth.getSession();
  return data ? data.session : null;
}

export async function usuario() {
  const s = await sesion();
  return s ? s.user : null;
}

export async function entrar(email, contrasena) {
  const c = await cliente();
  if (!c) throw new Error('La nube no está configurada.');
  const { data, error } = await c.auth.signInWithPassword({ email: email, password: contrasena });
  if (error) throw error;
  return data.user;
}

export async function registrar(email, contrasena) {
  const c = await cliente();
  if (!c) throw new Error('La nube no está configurada.');
  const { data, error } = await c.auth.signUp({ email: email, password: contrasena });
  if (error) throw error;
  return data.user;
}

export async function recuperar(email) {
  const c = await cliente();
  if (!c) throw new Error('La nube no está configurada.');
  const { error } = await c.auth.resetPasswordForEmail(email, { redirectTo: location.href });
  if (error) throw error;
}

/** Sube lo que quede pendiente, borra los datos de este navegador y cierra sesión. */
export async function salir() {
  try { await sincronizar(); } catch (e) { console.warn('No se pudo sincronizar antes de salir:', e); }

  const c = await cliente();
  if (c) await c.auth.signOut();

  // Importante con varias personas: el siguiente que use este móvil no debe
  // encontrarse el diario del anterior.
  reemplazar(null);
  localStorage.removeItem(MARCA);
}

/** ¿Hay algo escrito de verdad en este dispositivo, o está recién instalado? */
function hayDatosPropios() {
  return !!(estado.perfil
    || (estado.dias && Object.keys(estado.dias).length)
    || (estado.entrenos && estado.entrenos.length)
    || (estado.cardio && estado.cardio.length)
    || (estado.pesos && estado.pesos.length)
    || (estado.medidas && estado.medidas.length));
}

/* --------------------------------------------------------------- Sincronizar */

let sincronizando = false;

/** Pone al día la nube y lo local. Devuelve qué hizo. */
export async function sincronizar() {
  if (sincronizando) return { hecho: 'ya-en-marcha' };

  const c = await cliente();
  if (!c) return { hecho: 'sin-nube' };

  const s = await sesion();
  if (!s) return { hecho: 'sin-sesion' };

  sincronizando = true;
  try {
    const id = s.user.id;
    let m = leerMarca();

    // ¿Es otra persona la que entra en este navegador? Entonces lo que hay
    // guardado aquí no es suyo y no debe subirse a su cuenta.
    if (m.usuario && m.usuario !== id) {
      reemplazar(null);
      m = {};
    }

    guardarYa();

    const { data: fila, error } = await c
      .from('datos').select('contenido, actualizado').eq('usuario', id).maybeSingle();
    if (error) throw error;

    /* No hay nada arriba todavía: esta es la primera vez. */
    if (!fila) {
      await subir(c, id);
      return { hecho: 'subido-primera-vez' };
    }

    const remotoCambio = fila.actualizado !== m.remotoEn;

    /* Ojo con la primera sincronización de un dispositivo.
     *
     * Si este móvil nunca ha sincronizado pero ya tiene un diario dentro, NO se
     * puede dar por bueno lo de la nube sin más: se borraría todo lo de aquí.
     * Pasa en cuanto entras primero en el ordenador (vacío) y luego en el móvil
     * (lleno). Así que un dispositivo estrenado con datos propios cuenta como
     * cambiado, y eso lleva la situación al camino de conflicto, donde se
     * pregunta en vez de pisar nada. */
    const estrenando = !m.remotoEn;
    const localCambio = !!m.sucio || (estrenando && hayDatosPropios());

    if (!remotoCambio && !localCambio) return { hecho: 'nada-que-hacer' };

    if (remotoCambio && !localCambio) {
      reemplazar(fila.contenido);
      escribirMarca({ usuario: id, remotoEn: fila.actualizado, sucio: false });
      return { hecho: 'bajado' };
    }

    if (!remotoCambio && localCambio) {
      await subir(c, id);
      return { hecho: 'subido' };
    }

    /* Los dos cambiaron. No se pisa nada sin avisar. */
    try { localStorage.setItem(COPIA, JSON.stringify({ cuando: new Date().toISOString(), datos: estado })); }
    catch (e) { /* si no cabe, seguimos: la copia es un extra */ }

    return { hecho: 'conflicto', remoto: fila.contenido, remotoEn: fila.actualizado, usuario: id };
  } finally {
    sincronizando = false;
  }
}

async function subir(c, id) {
  const { data, error } = await c
    .from('datos')
    .upsert({ usuario: id, contenido: estado }, { onConflict: 'usuario' })
    .select('actualizado')
    .single();
  if (error) throw error;
  escribirMarca({ usuario: id, remotoEn: data.actualizado, sucio: false });
}

/** Resuelve un conflicto quedándose con un lado. */
export async function resolver(cual, conflicto) {
  const c = await cliente();
  if (!c) return;

  if (cual === 'remoto') {
    reemplazar(conflicto.remoto);
    escribirMarca({ usuario: conflicto.usuario, remotoEn: conflicto.remotoEn, sucio: false });
  } else {
    escribirMarca({ usuario: conflicto.usuario, remotoEn: conflicto.remotoEn, sucio: true });
    await subir(c, conflicto.usuario);
  }
}

/** La copia que se guardó en el último conflicto, si la hay. */
export function copiaDeConflicto() {
  try { return JSON.parse(localStorage.getItem(COPIA)); } catch (e) { return null; }
}

/* ------------------------------------------------------------------ Arranque */

let temporizador = null;

/** Arranca la sincronización. alCambiar() se llama cuando hay algo que contar. */
export function arrancar(alCambiar) {
  if (!hayNube()) return;

  const avisar = (x) => { try { alCambiar && alCambiar(x); } catch (e) { console.error(e); } };

  const intentar = () => {
    sincronizar().then(avisar).catch((e) => {
      // Sin internet es lo normal, no es un error que merezca ruido.
      console.warn('Sincronización pendiente:', e && e.message);
      avisar({ hecho: 'error', error: e });
    });
  };

  // Al cambiar algo: marcar y subir un poco después, agrupando ráfagas.
  cuandoCambie(() => {
    marcarSucio();
    if (temporizador) clearTimeout(temporizador);
    temporizador = setTimeout(intentar, 2500);
  });

  // Al volver a la app (cambias de pestaña, desbloqueas el móvil).
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') intentar();
  });

  // Al recuperar la conexión.
  window.addEventListener('online', intentar);

  cliente().then(intentar).catch((e) => {
    _fallo = e && e.message;
    console.warn('No se pudo cargar la librería de la nube:', _fallo);
    avisar({ hecho: 'sin-libreria', error: e });
  });
}
