/* Pantalla de inicio de sesión.
 *
 * Solo pide entrar: no hay registro desde aquí a propósito. Las cuentas las
 * crea Mateo desde el panel de Supabase, así que nadie que llegue a la URL
 * puede darse de alta por su cuenta.
 */

import { el, avisar, portada } from './ui.js';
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

  const form = el('form', { onsubmit: entrar, style: 'display:contents' }, [
    correo, clave, boton, error,
    el('button', { class: 'btn-enlace', type: 'button', onclick: olvidada }, 'He olvidado la contraseña')
  ]);

  setTimeout(() => { correo.focus(); }, 60);

  return portada({
    lema: aviso || 'Tu comida y tus entrenos, en un sitio. Sin anuncios, sin vender tus datos y sin pagar nada.',
    cuerpo: form,
    puntos: ['Sin conexión', 'Sin anuncios', 'Datos tuyos'],
    pie: 'Las cuentas se crean a mano. Si no tienes una, pídesela a Mateo.'
  });
}

/** Pantalla para cuando la app está configurada con nube pero no hay internet
 *  y nunca se ha entrado en este dispositivo. */
export function sinConexion(reintentar) {
  return portada({
    lema: 'Hace falta internet solo para entrar la primera vez en este dispositivo.',
    cuerpo: el('button', { class: 'btn ancho', onclick: reintentar }, 'Reintentar'),
    pie: 'Una vez dentro, FitFree funciona sin conexión: lo único que deja de hacer es sincronizar.'
  });
}
