/* Estado de navegación compartido.
 * Vive en su propio archivo para que las vistas puedan pedir "repíntate"
 * sin depender unas de otras. */

import { hoyISO } from './datos.js';

export const ruta = {
  vista: 'hoy',
  fecha: hoyISO()
};

let escuchador = null;

export function alCambiar(fn) { escuchador = fn; }

/** Vuelve a dibujar la pantalla actual. */
export function refrescar() { if (escuchador) escuchador(); }

/** Cambia de pantalla. */
export function ir(vista) {
  location.hash = '#/' + vista;
}
