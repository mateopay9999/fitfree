# ESTADO — FitFree

**Última sesión: 2026-12-13.** La app funciona y se puede usar a diario.

La app se llamaba MateoFit; ahora se llama **FitFree**.

---

## Funciona hoy

- **Onboarding** en 3 pasos → calcula calorías y macros (Mifflin-St Jeor) y enseña de dónde
  sale cada número. Avisa si el objetivo es agresivo o baja del mínimo seguro.
- **Pantalla Hoy**: anillo de calorías, macros, fibra/azúcar/sodio, consejo del día,
  4 comidas, agua con botones rápidos, resumen del entreno. Navegación entre días.
- **Registrar comida** por búsqueda, por frase escrita, por voz y por código de barras.
- **Base local de ~90 alimentos** españoles, funciona sin internet. Con conexión, además
  busca productos de marca en Open Food Facts (gratis, sin clave).
- **Alimentos propios**: crear, favoritos, recientes. Lo que viene de internet se copia a
  tu base para que siga estando mañana sin conexión.
- **Plan semanal**: asignas rutina a cada día (o planes de partida: PPL 6 días, PPL 3 días,
  Torso/Pierna, Cuerpo completo, En casa). La app te dice qué toca hoy, en Entrenos y en Hoy.
- **Modo guiado**: te lleva ejercicio a ejercicio, con barra de progreso, hueco para la
  imagen, «cómo se hace», lo que levantaste la última vez y el descanso arrancando solo.
  Se puede cambiar a modo lista con «Ver todo».
- **Descansos por ejercicio**, no un número único: 3 min en básicos pesados, 2 min en
  accesorios, 60-90 s en aislamiento, 1 min en core. Basado en Schoenfeld (2016), que
  comparó 1 vs 3 minutos y encontró que 3 gana en fuerza *y* en hipertrofia.
- **Entrenos**: rutinas Push / Pull / Piernas / Torso / Cuerpo completo / En casa, o libre.
  Series con kg y reps, "la última vez levantaste X", volumen en vivo, historial y records
  (1RM estimado por Epley).
- **Cardio** con estimación de calorías por METs.
- **Progreso**: peso con media móvil de 7 días, ritmo semanal, proyección al objetivo,
  medidas corporales, calorías por día contra el objetivo, resumen semanal.
- **Ajustes**: tema claro/oscuro/automático, editar perfil (recalcula), objetivos a mano.
- **Copia de seguridad**: exportar JSON, exportar diario en CSV, importar JSON, borrar todo.
- **Contraseña al abrir** (opcional, en Más → Contraseña). Guarda una huella PBKDF2-SHA256
  de 150 000 iteraciones, nunca la contraseña. Tapa la app; **no cifra los datos**, que
  siguen en claro en el navegador. Es un pestillo, no una caja fuerte: el código es público.
  Se desbloquea una vez por sesión (`sessionStorage`), con botón «Bloquear ahora».
- **PWA**: se instala en el móvil y abre sin internet (30 archivos cacheados).

Las calorías de ejercicio **no** se suman a lo que puedes comer (se puede activar en Más,
con su aviso).

## Verificado en el navegador

Onboarding completo · cálculo comprobado a mano (basal 1758, gasto 2724, ajuste −550) ·
frase → 5 alimentos → el anillo pasa a 576 kcal · entreno Push con 4 series → 2033 kg de
volumen y records correctos · gráfica de peso con media móvil · las 5 pantallas sin errores ·
modo oscuro y móvil.

Del bloqueo (10-12-2026): rechaza contraseñas de menos de 4 caracteres y las que no
coinciden · guarda método `pbkdf2` con 150 000 iteraciones y **no** guarda el texto de la
contraseña · al abrir de cero sale la pantalla de bloqueo y desaparece la navegación ·
contraseña incorrecta → «Esa no es», sigue bloqueada · correcta → entra (con clic y con
Intro) · «Bloquear ahora» vuelve a pedirla · «Quitar la contraseña» la borra · se ve bien
en móvil 375×812 y en modo oscuro.

**Sin verificar:** el service worker. En el navegador de pruebas falla incluso un service
worker de una sola línea, así que es una limitación de ese navegador, no del código. Hay
que comprobar en el móvil, con la app ya en GitHub Pages, que se instala y abre sin datos.

## Fallos que se encontraron y se arreglaron

1. «3 huevos» no encontraba «Huevo entero» → búsqueda en singular a los dos lados.
2. «puñado» no casaba por la ñ → las unidades se normalizan igual que el texto.
3. «huevos revueltos» no encontraba nada → segunda pasada de búsqueda más blanda.
4. **«arroz» resolvía a arroz crudo** (360 kcal/100 g en vez de 130) → el cocido va primero.
5. El volumen del entreno se quedaba en 0 al marcar series → se actualiza en vivo.
6. Los ajustes nuevos no llegaban a quien ya tenía datos guardados: `Object.assign` no
   fusiona por dentro, así que el objeto `ajustes` se reemplazaba entero. Ahora se fusiona
   a mano en `cargar()`. Ojo con esto al añadir cualquier ajuste nuevo.
7. El servidor mandaba cabeceras de caché flojas y el navegador seguía ejecutando código
   viejo. Ahora manda `no-store, no-cache` e ignora `If-Modified-Since`.
8. Ese mismo `no-store` impedía registrar el service worker: WebKit se niega a registrar
   uno cuyo script venga con `no-store`. Ahora `sw.js` es la excepción y va con `no-cache`.
   De paso el servidor pasó a HTTP/1.1 y a `ThreadingHTTPServer` (con 1.1 el navegador
   reutiliza la conexión, y un servidor de un solo hilo se quedaba colgado).
9. Los campos de contraseña salían sin estilo: el CSS daba formato a los inputs por tipo
   y `password` no estaba en la lista.

## Cuentas y nube (10-12-2026)

Proyecto Supabase `fitfree` (`vuthqfxztxyevqhiggcn`), región Europa, plan gratis.
Una fila por persona en `public.datos` con su estado entero en JSON.

**Cómo se dan de alta.** Panel → Authentication → Users → Add user, marcando
**Auto Confirm User**. El registro público está CERRADO a propósito. Motivo
práctico además del de seguridad: el plan gratis agota el límite de correos al
segundo envío, así que cualquier flujo que dependa de mandar emails no funciona.

**Qué se verificó, con dos cuentas reales (luego borradas):**

| Prueba | Resultado |
|---|---|
| A guarda lo suyo | OK |
| A escribe en la fila de B | bloqueado, 42501 |
| B pide la tabla entera | 0 filas |
| B pide la fila de A por id | 0 filas |
| ¿se filtra el secreto de A? | no |
| B borra la fila de A | no borra nada |
| Sin sesión: leer | vacío |
| Sin sesión: escribir | bloqueado |
| Sin sesión, API REST a pelo | `[]` |
| Registrarse desde fuera | `signup_disabled` |

**Fallo gordo que se encontró y arregló antes de publicar.** Si entrabas primero
en el ordenador (vacío) se subía un estado vacío; luego, al entrar en el móvil
—con datos pero sin haber sincronizado nunca— su marca vacía hacía que "lo local
no ha cambiado" fuera verdadero y se bajaba lo de la nube encima, borrando el
diario. Ahora un dispositivo que estrena sincronización pero ya tiene datos
propios cuenta como cambiado, y eso lleva al camino de conflicto, que pregunta.

**Conflictos:** gana el último que escribe, por hora del SERVIDOR (trigger en la
tabla), no por el reloj del móvil. Si los dos lados cambiaron, se guarda copia
de lo local en `fitfree.copia-conflicto` y se pregunta.

**Al cerrar sesión se borran los datos de ese dispositivo**, y también si entra
una cuenta distinta a la última. Sin eso, el siguiente en coger el móvil vería
el diario del anterior o se lo subiría a su cuenta.

## Publicada

**https://fitfreeapp.pages.dev** ← la buena, la que se reparte.
Cloudflare Pages, proyecto `fitfreeapp`, conectado al repo `mateopay9999/fitfree`,
rama `master`, sin compilación, sirviendo la raíz. Cada `git push` despliega solo.

`https://mateopay9999.github.io/fitfree/` (GitHub Pages) sigue viva y se actualiza con
los mismos push. Se deja como respaldo por si Cloudflare da problemas.

El nombre exacto `fitfree.pages.dev` lo tiene otra cuenta de Cloudflare: ese espacio de
nombres es global, no por cuenta. De ahí el `fitfreeapp`.

Verificado sobre la URL real (10-12-2026): los 8 archivos clave se sirven con su tipo
correcto · `<title>FitFree</title>` · caché `fitfree-v4` · `config.js` publicado lleva la
URL y la clave pública correctas · la pantalla de entrada se pinta · contexto seguro con
`crypto.subtle`, así que la contraseña local usa PBKDF2 y no el respaldo flojo · el
circuito completo hasta Supabase responde desde el dominio nuevo (probado con una
contraseña inválida a propósito: devuelve `Invalid login credentials`, que es la respuesta
correcta e indica además que la cuenta existe y está confirmada).

En GitHub Pages se verificó antes que el service worker se registra (scope `/fitfree/`,
20 archivos), lo que cerró la duda que quedaba: el fallo del service worker era del
navegador de pruebas, no del código.

**Al cambiar de dirección hay que tocar Supabase** (hecho): Authentication → URL
Configuration. Site URL = `https://fitfreeapp.pages.dev`, y en Redirect URLs están las dos
direcciones con `/**`. Sin eso, los enlaces de recuperar contraseña no vuelven a la app.

Ojo: cada dirección es un almacén local distinto (`localhost:8010`, `192.168.1.9:8010`,
GitHub Pages, Cloudflare). Eso ya no pierde datos porque la cuenta los sincroniza, pero
la primera vez que entres en una dirección nueva la app arranca vacía hasta que baja lo
de tu cuenta.

## Muñecos animados (10-12-2026)

`js/munecos.js`. Dibujo original en SVG hecho a mano, no se descarga nada: unos pocos KB,
funciona sin conexión, usa las variables del tema (claro y oscuro) y se anima. Al ser obra
propia no hay licencias que respetar, que era lo que bloqueaba la vía de wger.

**Cómo funciona.** Cada movimiento son 2 o 3 posturas; el muñeco interpola entre ellas, con
una curva suave, ida y vuelta. Una postura es cabeza, cuello, cadera, dos brazos de 3
puntos y dos piernas de 4 (cadera, rodilla, tobillo, **punta del pie**). El pie importa:
sin él, una figura de perfil se lee como un palo, no como una persona. Fue el cambio que
más mejoró el resultado, junto con separar las extremidades del tronco.

El lado lejano se dibuja al 35 % de opacidad, y eso da la profundidad.

**Cobertura: los 34 ejercicios tienen dibujo**, agrupados en 23 movimientos (`POR_EJERCICIO`).
Si se añade un ejercicio nuevo hay que mapearlo ahí, o saldrá «Sin dibujo todavía».

**Cuida la batería:** se para solo cuando no está en pantalla (IntersectionObserver) y
respeta `prefers-reduced-motion` (se queda quieto en la postura final).

**El tamaño está limitado a 148 px de ancho a propósito.** A pantalla completa empujaba las
series fuera de la vista en el móvil, y las series son lo que de verdad se usa durante un
entreno. El muñeco ilustra; no debe estorbar.

Lleva debajo «Esquema del movimiento, no una guía de técnica», que es la verdad.

## Coach: entrenador y chat (11-12-2026)

Pestaña nueva, la sexta. Dos mitades.

### Lo recomendado — `js/entrenador.js`, sin IA

Reglas que miran lo que has apuntado. Funcionan sin internet, nada sale del móvil y
**no pueden inventarse una cifra**, porque todas salen de tus datos. Lo que mira:

| Consejo | De dónde sale |
|---|---|
| Ritmo real de peso contra el previsto | Recta por mínimos cuadrados sobre las pesadas de 28 días (mínimo 3 pesadas y 10 días de margen; si no, calla) |
| Media de la semana contra el objetivo | Días con comida apuntada, hoy no cuenta porque está a medias |
| Proteína que falta hoy | Con alimentos de la base local y sus gramos reales; si falta más de 60 g lo reparte en dos comidas |
| Ejercicios parados | Tres sesiones seguidas sin mejorar el 1RM estimado (Epley), y solo si los has hecho en 45 días |
| Ejercicios que suben | Mejora del 2% o más sobre el máximo anterior |
| Grupo sin entrenar / volumen bajo o alto | Series completadas por tipo (empuje, tirón, pierna) en 7 días |
| Plan calculado con un peso viejo | Diferencia de 3 kg o más entre el peso del perfil y la última pesada |

Cada consejo lleva prioridad y se ordenan solos. Nunca riñen: informan y proponen.

### Preguntar — chat

Orden en que contesta: **reglas locales primero**, y lo que no reconocen va a la IA.
«¿Cuánta proteína me falta?» no gasta nada ni necesita cobertura; «¿qué ceno con lo que
me queda?» sí va a la IA.

El chat **empieza apagado**. Para encenderlo hay una pantalla que enseña el JSON exacto
que saldría del móvil. No lleva nombre ni correo ni el diario entero: edad, sexo, altura,
peso, objetivos, lo de hoy, la media de la semana, la tendencia de peso y las mejores
series recientes. Se puede usar sin enviar datos (responde en general) y se apaga cuando
se quiera. La conversación vive en memoria: al cerrar la app se va, a propósito.

---

## La IA: dónde vive la clave (11-12-2026)

`_worker.js`, en la raíz, se ejecuta **en Cloudflare, no en el móvil**. Es lo único que
tiene lógica de servidor: atiende `/api/chat` y todo lo demás se lo pasa a `env.ASSETS`
tal cual, que es la web de siempre.

Por qué ahí: una clave de IA puesta en la app sería pública. Cualquiera que abriera el
código del navegador la vería y podría gastar con ella.

**Un solo motor, y gratis a propósito (13-12-2026):** el binding `AI` de Cloudflare →
Workers AI. Gratis dentro del cupo diario del plan free. Modelos pequeños: valen para
charlar, se equivocan más. Se prueban tres modelos por orden, porque Cloudflare los
retira sin avisar y no hay alias «latest».

Sin el binding devuelve 503 y la app contesta con sus reglas.

**Ya no hay motor de pago, y es a propósito.** Antes el worker usaba Claude si existía
el secreto `ANTHROPIC_API_KEY`. Mateo pidió que la app no pueda generar ningún gasto, así
que el 13-12-2026 se borró esa función, su constante y las dos ramas que la elegían. El
archivo **no sabe llamar a ninguna API que cobre**. Comprobable:
`grep -i anthropic _worker.js` no devuelve nada. Si algún día hiciera falta, habría que
escribirla de nuevo a conciencia, que es justo la barrera que se buscaba.

**Quién puede usarlo:** solo quien tenga sesión abierta. El worker comprueba el token
contra `/auth/v1/user` de Supabase antes de gastar nada. Si no, cualquiera que encontrara
la dirección podría consumir el saldo. También comprueba el origen de la petición.

**Lo que NO tiene:** un tope por persona y por día. Haría falta KV o Durable Objects.
Con Workers AI el peor caso es que el chat deje de responder hasta mañana. No hay caso
peor que ése, porque no hay nada que pueda cobrar.

### Trampa que costó un rato

La carpeta `functions/` **no se ejecutaba**. Con la app publicada desde la raíz del
repositorio, esa carpeta queda dentro del directorio de salida y Cloudflare no la mira:
servía `index.html` en `/api/chat`. Un `_worker.js` en la raíz sí se ejecuta siempre.
Se probó antes en la rama `prueba-chat`, que Cloudflare publica en su propia dirección,
para no romper la web que ya se usaba. **Esa es la manera de probar cambios de servidor:
rama primero, producción después.**

---

## Gasto real medido (13-12-2026)

La novedad que más cambia los resultados, y la que MacroFactor cobra a 72 €/año.

Las fórmulas (Mifflin-St Jeor) estiman el gasto con edad, sexo, altura y peso. Aciertan
de media, pero nadie es la media: dos personas iguales sobre el papel pueden llevarse
400 kcal. Hay una forma mejor que no necesita ningún dato nuevo, porque la energía no se
pierde:

```
gasto = lo que comes − lo que cambia tu peso
```

`entrenador.gastoReal()` coge las cuatro últimas semanas, saca la media de kcal
apuntadas y el ritmo de peso (la recta de mínimos cuadrados de `ritmoPeso()`, que ya
existía) y despeja. `entrenador.objetivoMedido()` rehace el plan con ese gasto,
respetando meta, ritmo, mínimo de seguridad y reparto de macros; devuelve el mismo
formato que `calcularPlan()`, así que se guarda tal cual en `estado.objetivos`.

**Probado** con una persona inventada de gasto real conocido (2.600 kcal) y ruido de
agua de ±0,3 kg en cada pesada:

| | Dice | Error |
|---|---|---|
| La fórmula | 2.980 | 380 kcal |
| Medido con sus datos | 2.570 | **30 kcal** |

**Cuándo se calla**, que importa más que cuándo acierta. Devuelve `null` en vez de
inventarse una cifra si hay menos de 10 días apuntados, menos de 4 pesadas, menos de 14
días entre la primera y la última, o si el resultado sale fuera de 900–6.000 kcal. Ese
último no es un metabolismo raro: es un diario a medias. Los cinco casos comprobados uno
a uno.

**Límite honesto, y está escrito en la tarjeta:** mide lo que apuntas, no lo que comes.
Si hay días a medias, el número sale bajo. No hay forma de esquivarlo.

La tarjeta del coach lleva un botón que abre una hoja con el antes y el después de cada
macro **antes de tocar nada**. Se vuelve a la fórmula desde Más → Recalcular.

### Cómo se prueba esto sin cuenta

Para ver el coach con datos hace falta saltarse la pantalla de entrar. Lo que funciona:
copiar `js/config.js` al scratchpad, sustituirlo por un stub que exporte `SUPABASE_URL`,
`SUPABASE_ANON_KEY` y `hayNube()` vacíos, inyectar un estado en `localStorage` desde la
consola, mirar, y **restaurar el original comprobando con `git diff --quiet js/config.js`**.
Ojo con los nombres: es `SUPABASE_ANON_KEY`, no `SUPABASE_CLAVE`, y `comidas` es un
objeto por tomas (`{desayuno:[], almuerzo:[], cena:[], snack:[]}`), no una lista.

---

## Ideas de la competencia (13-12-2026)

Se miraron MacroFactor, MyFitnessPal, Cronometer, Hevy y Strong. Ideas, nunca código,
textos ni dibujos. Lo que salió:

- **Casi todas las guías recomiendan usar dos apps** (una de comida, otra de pesas).
  FitFree ya hace las dos. Eso es la ventaja, no perderla.
- Los límites del plan gratis de Hevy: 4 rutinas, 7 ejercicios propios, 3 meses de
  gráficas. FitFree no limita nada.
- **Hecho:** el gasto medido (arriba).
- **Pendiente, por orden de valor:** progresión automática (decir cuándo subir peso;
  Hevy la cobra, y aquí ya se detecta el atasco, falta el lado bueno), aviso de récord
  al marcar la serie (los récords ya se calculan, pero están escondidos en una lista),
  calculadora de discos (lo más barato de toda la lista), superseries (no las hay),
  foto del plato con IA (MyFitnessPal compró Cal AI en marzo de 2026 por esto).
- **Descartado:** el muro social de Hevy. Son dos personas.

---

## Aislamiento entre cuentas: probado (13-12-2026)

Hay **tres cuentas** en Supabase (Mateo creó dos más a mano). Con gente de verdad
dentro, lo único que impide que una lea el diario de otra son las políticas RLS.

Probado contra la base de datos en producción, usando la clave pública de la app
(que es pública por diseño: va dentro de `js/config.js` y la descarga cualquiera):

| Prueba | Esperado | Resultado |
|---|---|---|
| `GET /rest/v1/datos?select=*` sin sesión | nada | `[]` |
| Conteo con `Prefer: count=exact` | 0 | `content-range: */0` |
| `POST` a la fila de otro usuario | rechazo | `401` |
| `GET /auth/v1/admin/users` | rechazo | `401` |

Sin RLS, la primera habría devuelto los tres diarios enteros. **Repetir estas
cuatro cada vez que se toque algo de la nube.** El comando está en el historial:
saca `URL` y `CLAVE` de `js/config.js` con grep y lanza los cuatro curl.

**Lo que esto NO prueba:** que una cuenta *con sesión abierta* no pueda leer la
fila de otra. Las pruebas de arriba son todas anónimas. La política escrita en
`sql/esquema.sql` es `auth.uid() = usuario`, que sí lo impide, pero no se puede
ver desde fuera si la que está viva en el servidor es exactamente ésa. Para
comprobarlo, en Supabase → SQL Editor:

```sql
select policyname, cmd, qual from pg_policies where tablename = 'datos';
```

En la fila de `SELECT` tiene que poner `(auth.uid() = usuario)`. Si pusiera algo
como `authenticated`, cualquier persona con cuenta leería a las demás.

---

## Pendiente inmediato

**Enlazar la IA en Cloudflare.** Hasta que se haga, el chat contesta con las reglas
locales y para lo demás dice que la IA no está enlazada. Dos minutos en el panel:

Cloudflare → Workers & Pages → `fitfreeapp` → Settings → Bindings → Add → Workers AI →
Variable name: `AI` → Save → **volver a desplegar** (el binding no entra hasta el
siguiente despliegue).

Para usar Claude en vez de Workers AI: mismo sitio, Variables and Secrets → Add →
tipo **Secret** → nombre `ANTHROPIC_API_KEY` → la clave de console.anthropic.com.
Nunca en el repositorio. Con el secreto puesto, el worker usa Claude solo.

Comprobar que ha entrado: `curl https://fitfreeapp.pages.dev/api/chat` tiene que decir
`"listo":true`.

---

## 👉 SIGUIENTE PASO

Nada urgente: **úsala unos días** y apunta lo que te moleste. Eso vale más que añadir
funciones a ciegas.

Cuando quieras seguir, por orden de utilidad real:

1. **Recetas** — juntar varios alimentos en un plato y registrarlo de una vez. Es lo que
   más tiempo ahorra si cocinas.
2. **Copiar comida de otro día** — «lo mismo que ayer» en un toque.
3. **Comidas guardadas** — tu desayuno de siempre como plantilla.
4. **Más alimentos** en la base local, según lo que veas que te falta.
5. **Fotos de progreso** (guardadas en el navegador, sin subir nada a ningún sitio).
6. Planificador semanal y lista de la compra.

## Aviso importante

Todo se guarda **solo en este navegador**. Si borras los datos de navegación, se pierde.
Exporta de vez en cuando desde **Más → Exportar copia**.
