# FitFree

App personal de nutrición y entrenamiento. Se instala en el móvil, funciona sin internet y
no tiene cuentas, suscripciones ni claves de API.

> Lo que calcula la app son **estimaciones** a partir de fórmulas generales. No sustituye a
> un médico ni a un dietista-nutricionista.

## Arrancar

Doble clic en **`Abrir FitFree.command`**, o desde la terminal:

```bash
cd ~/Desktop/mateofit
python3 servidor.py     # http://localhost:8010
```

(La carpeta todavía se llama `mateofit`, que era el nombre viejo de la app.)

## Instalarla en el móvil

**Lo normal: desde GitHub Pages.** Abre `https://USUARIO.github.io/fitfree/` en el móvil y
añádela a la pantalla de inicio. Funciona siempre, sin el Mac encendido.

**Sin publicar nada**, por la wifi de casa:

1. Con el Mac y el móvil en la misma wifi, mira la IP del Mac
   (Ajustes → Red, algo como `192.168.1.40`).
2. En el móvil abre `http://192.168.1.40:8010`.
3. Safari: Compartir → *Añadir a pantalla de inicio*. Chrome: menú → *Instalar aplicación*.

Necesita el Mac encendido y en la misma red.

> **Cada dirección guarda sus propios datos.** `localhost:8010`, `192.168.1.40:8010` y
> `usuario.github.io/fitfree/` son tres almacenes separados para el navegador: lo que
> registres en uno no aparece en los otros. Elige una y quédate con ella; para mover datos,
> **Más → Exportar copia** y luego importar.

## Contraseña

En **Más → Contraseña** puedes pedir una contraseña al abrir la app. No se guarda la
contraseña, sino una huella suya (PBKDF2-SHA256, 150 000 iteraciones).

Qué protege y qué no: **tapa la app**, para que quien coja tu móvil desbloqueado no vea tu
diario. **No cifra tus datos**, que siguen guardados en claro en el navegador, y el código
de FitFree es público, así que alguien con conocimientos puede saltársela. Es un pestillo,
no una caja fuerte. Si la olvidas no hay forma de recuperarla.

## Qué hace

Calcula tus calorías y macros · registra comida por búsqueda, frase, voz o código de barras ·
base de ~90 alimentos que funciona sin internet, más los productos de marca de Open Food
Facts · alimentos propios, favoritos y recientes · agua · peso, medidas y tendencia con media
móvil · entrenos con rutinas Push/Pull/Piernas, temporizador de descanso y records ·
cardio · gráficas y resumen semanal · exportar e importar tus datos.

## Tus datos

Se guardan **solo en el navegador de este dispositivo**. No salen de aquí: no hay servidor
que los reciba. Lo único que sale a internet son las búsquedas de productos en Open Food
Facts, y solo cuando buscas.

Como no hay nube, **exporta una copia de vez en cuando** desde *Más → Exportar copia*.

## Cómo está hecho

HTML, CSS y JavaScript puro, sin dependencias ni build step. `servidor.py` es un servidor de
archivos de la librería estándar de Python. Detalles en [`CLAUDE.md`](CLAUDE.md), estado y
pendientes en [`ESTADO.md`](ESTADO.md).
