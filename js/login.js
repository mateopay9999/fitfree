/* Pantalla de inicio de sesión.
 *
 * Solo pide entrar: no hay registro desde aquí a propósito. Las cuentas las
 * crea Mateo desde el panel de Supabase, así que nadie que llegue a la URL
 * puede darse de alta por su cuenta.
 */

import { el, avisar } from './ui.js';
import * as nube from './nube.js';

/** Pantalla de entrada. Llama a alEntrar() cuando la sesión queda abierta. */
export function pantalla(alEntrar, aviso) {
  const correo = el('input', {
    type: 'email', placeholder: 'tu@correo.com', autocomplete: 'username',
    inputmode: 'email', 'aria-label': 'Correo'
  });

  const clave = el('input', {
    type: 'password', placeholder: 'Tu contraseña', autocomplete: 'current-password',
    'aria-label': 'Contraseña'
  });

  const error = el('p', { class: 'ayuda bloqueo-error', role: 'alert' });
  const boton = el('button', { class: 'btn ancho', type: 'submit' }, 'Entrar');

  let trabajando = false;

  function fallo(e) {
    const m = (e && e.message) || '';
    if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
    if (/Email not confirmed/i.test(m)) return 'Esa cuenta aún no está confirmada.';
    if (/rate limit|too many/i.test(m)) return 'Demasiados intentos. Espera un minuto.';
    if (/Failed to fetch|NetworkError|dynamically imported/i.test(m)) {
      return 'Sin conexión. Inténtalo cuando vuelvas a tener internet.';
    }
    return 'No se ha podido entrar. ' + m;
  }

  async function entrar(ev) {
    ev.preventDefault();
    if (trabajando) return;

    if (!correo.value || !clave.value) {
      error.textContent = 'Escribe tu correo y tu contraseña.';
      return;
    }

    trabajando = true;
    boton.disabled = true;
    boton.textContent = 'Entrando…';
    error.textContent = '';

    try {
      await nube.entrar(correo.value.trim(), clave.value);
      alEntrar();
      return;                                    // la pantalla desaparece
    } catch (e) {
      error.textContent = fallo(e);
      clave.value = '';
    }

    trabajando = false;
    boton.disabled = false;
    boton.textContent = 'Entrar';
  }

  async function olvidada() {
    if (!correo.value) {
      error.textContent = 'Escribe primero tu correo y vuelve a pulsar.';
      correo.focus();
      return;
    }
    try {
      await nube.recuperar(correo.value.trim());
      avisar('Te hemos mandado un correo');
      error.textContent = '';
    } catch (e) {
      error.textContent = fallo(e);
    }
  }

  const marca = el('div', { class: 'bloqueo-marca', 'aria-hidden': 'true' }, [
    el('span', { texto: 'Fit' }), el('strong', { texto: 'Free' })
  ]);

  const form = el('form', { class: 'bloqueo-form', onsubmit: entrar }, [
    correo, clave, boton, error,
    el('button', { class: 'btn-enlace', type: 'button', onclick: olvidada }, 'He olvidado la contraseña')
  ]);

  setTimeout(() => { correo.focus(); }, 60);

  return el('div', { class: 'bloqueo' }, [
    marca,
    el('p', { class: 'bloqueo-texto', texto: aviso || 'Entra con tu cuenta.' }),
    form,
    el('p', { class: 'ayuda bloqueo-pie', texto: 'Las cuentas se crean a mano. Si no tienes una, pídesela a Mateo.' })
  ]);
}

/** Pantalla para cuando la app está configurada con nube pero no hay internet
 *  y nunca se ha entrado en este dispositivo. */
export function sinConexion(reintentar) {
  return el('div', { class: 'bloqueo' }, [
    el('div', { class: 'bloqueo-marca', 'aria-hidden': 'true' }, [
      el('span', { texto: 'Fit' }), el('strong', { texto: 'Free' })
    ]),
    el('p', { class: 'bloqueo-texto', texto: 'Hace falta internet para entrar la primera vez.' }),
    el('p', { class: 'ayuda bloqueo-pie', texto: 'Una vez dentro, FitFree funciona sin conexión; solo deja de sincronizar.' }),
    el('button', { class: 'btn ancho', onclick: reintentar }, 'Reintentar')
  ]);
}
