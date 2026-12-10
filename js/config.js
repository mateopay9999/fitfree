/* Datos del proyecto de Supabase.
 *
 * Estos dos valores son PÚBLICOS a propósito: viajan dentro de la app, así que
 * cualquiera que mire el código los ve. No son un secreto y no pasa nada.
 *
 * Lo que de verdad protege los datos son las reglas de la base de datos
 * (Row Level Security, en sql/esquema.sql): hacen que cada cuenta solo pueda
 * tocar su propia fila. Si esas reglas no están puestas, esta clave permite
 * leer la tabla entera. Por eso sql/esquema.sql no es opcional.
 *
 * La clave de servicio (service_role) NO va aquí ni en ningún archivo del
 * repositorio: esa sí se salta todas las reglas.
 *
 * Con los dos valores vacíos, FitFree funciona como siempre: todo local, sin
 * cuentas y sin nube.
 */

export const SUPABASE_URL = 'https://vuthqfxztxyevqhiggcn.supabase.co';
export const SUPABASE_ANON_KEY = 'sb_publishable_8KR5aqshLnvs2MyxQNv9wQ_qeizH-PW';

export function hayNube() {
  return !!(SUPABASE_URL && SUPABASE_ANON_KEY);
}
