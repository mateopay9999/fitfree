# CLAUDE.md — FitFree

> Léeme al empezar cada sesión. Después lee `ESTADO.md`, que dice qué falta.

## Qué es

App personal de nutrición y entrenamiento para Mateo. PWA instalable, en español.
Producto original: no copia código, marca, textos ni datos de ninguna app comercial.

## Cómo está montado

- **HTML + CSS + JavaScript puro** (módulos ES). **Sin build step, sin dependencias.**
- **Todo se guarda en `localStorage`** del navegador. No hay servidor de datos, ni cuentas,
  ni nube. `servidor.py` solo entrega archivos.
- **No hay Node, npm ni brew en esta máquina.** Nunca proponer nada que los requiera.
- Sí hay: Python 3.13, git, sqlite3 y `jsc` (JavaScriptCore de macOS, ejecuta JS sin navegador).

## Arrancar

```bash
cd ~/Desktop/fitfree
python3 servidor.py      # http://localhost:8010
```

O doble clic en `Abrir FitFree.command`.
(El puerto 8010 es a propósito: el 8000 lo usa Ruta 180.)

## Comprobar antes de cerrar sesión

```bash
JSC=/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc
for f in $(find js sw.js -name '*.js'); do "$JSC" --module-file="$f" 2>&1 | grep -q SyntaxError && echo "❌ $f"; done
python3 -m py_compile servidor.py
```

Ojo: `jsc` devuelve código de salida 0 aunque falle, hay que mirar la salida.

## Archivos

```
index.html          armazón; una sola página
css/estilos.css     todo el diseño (tema claro y oscuro)
js/app.js           arranque, navegación por hash
js/datos.js         estado + localStorage + fechas
js/calculos.js      TMB, macros, 1RM, volumen, cardio  ← funciones puras
js/alimentos.js     base local (~90 alimentos) + Open Food Facts
js/parser.js        entiende "3 huevos y 60 g de avena"
js/ejercicios.js    catálogo + rutinas Push/Pull/Piernas...
js/entrenador.js    reglas que miran tus datos y sacan consejos  ← sin IA, sin internet
js/chat.js          el chat por dentro: reglas primero, IA después
_worker.js          se ejecuta en Cloudflare: /api/chat y servir la web
js/ui.js            piezas reutilizables (anillo, barras, gráficas, hojas)
js/vistas/          una por pestaña
sw.js               service worker (offline + instalable)
```

## Reglas

1. Antes de tocar un archivo, léelo. No rehacer lo que funciona.
2. Nada de `innerHTML` con datos del usuario. Siempre `textContent`.
3. Español natural en la interfaz, con tildes y ¿ ¡. Código en inglés.
4. Al cambiar archivos, **subir el número de `CACHE` en `sw.js`** o el móvil seguirá con
   la versión vieja.
5. Los valores nutricionales de una entrada se congelan al guardarla: editar un alimento
   nunca debe reescribir el diario de ayer.
6. Todo lo que calcula la app son **estimaciones**. Etiquetarlo así. Nunca lenguaje de
   culpa, nunca castigo por romper una racha, nunca consejo médico.
7. El bloqueo por contraseña NO es seguridad real: el código es público y los datos están
   en claro. Describirlo siempre así, sin prometer de más.
8. `sw.js` no puede servirse con `Cache-Control: no-store` o Safari no lo registra, y sin
   service worker la app ni se instala ni funciona sin conexión. Ver `servidor.py`.
9. Lo único que impide que una cuenta lea el diario de otra son las políticas RLS
   de `sql/esquema.sql`. La clave de la app es pública. Al tocar nada de la nube,
   volver a probar el aislamiento con dos cuentas de verdad, no darlo por bueno.
10. Las cuentas se crean a mano desde el panel con Auto Confirm. El registro
   público está cerrado y el plan gratis casi no manda correos.
11. La app no puede costar dinero, y es un requisito, no una preferencia. El único
   motor de IA es Workers AI de Cloudflare (gratis). `_worker.js` no sabe llamar a
   ninguna API de pago y así debe seguir: no volver a añadir una sin que Mateo lo
   pida por su nombre. Si alguna vez se añadiera una clave, iría SOLO como secreto
   en el panel de Cloudflare, nunca en el repositorio ni en `js/`.
12. El chat no manda nada hasta que el usuario lo activa, y la pantalla de
   activar enseña el JSON exacto que saldría. Si se añaden campos a
   `entrenador.resumen()`, se están añadiendo a lo que sale del móvil:
   pensarlo dos veces y que nunca entre el nombre ni el correo.
13. Un cambio en `_worker.js` puede tumbar la web entera, porque todo pasa por
   él. Probarlo antes en una rama: Cloudflare la publica en
   `rama.fitfreeapp.pages.dev`. La carpeta `functions/` NO funciona en este
   proyecto (queda dentro del directorio de salida).
14. Al terminar, actualizar `ESTADO.md`.
