# ESTADO — MateoFit

**Última sesión: 2026-08-05.** La app funciona y se puede usar a diario.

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
- **Entrenos**: rutinas Push / Pull / Piernas / Torso / Cuerpo completo / En casa, o libre.
  Series con kg y reps, temporizador de descanso automático, "la última vez levantaste X",
  volumen en vivo, historial y records (1RM estimado por Epley).
- **Cardio** con estimación de calorías por METs.
- **Progreso**: peso con media móvil de 7 días, ritmo semanal, proyección al objetivo,
  medidas corporales, calorías por día contra el objetivo, resumen semanal.
- **Ajustes**: tema claro/oscuro/automático, editar perfil (recalcula), objetivos a mano.
- **Copia de seguridad**: exportar JSON, exportar diario en CSV, importar JSON, borrar todo.
- **PWA**: se instala en el móvil y abre sin internet (30 archivos cacheados).

Las calorías de ejercicio **no** se suman a lo que puedes comer (se puede activar en Más,
con su aviso).

## Verificado en el navegador

Onboarding completo · cálculo comprobado a mano (basal 1758, gasto 2724, ajuste −550) ·
frase → 5 alimentos → el anillo pasa a 576 kcal · entreno Push con 4 series → 2033 kg de
volumen y records correctos · gráfica de peso con media móvil · las 5 pantallas sin errores ·
modo oscuro y móvil · service worker registrado.

## Fallos que se encontraron y se arreglaron

1. «3 huevos» no encontraba «Huevo entero» → búsqueda en singular a los dos lados.
2. «puñado» no casaba por la ñ → las unidades se normalizan igual que el texto.
3. «huevos revueltos» no encontraba nada → segunda pasada de búsqueda más blanda.
4. **«arroz» resolvía a arroz crudo** (360 kcal/100 g en vez de 130) → el cocido va primero.
5. El volumen del entreno se quedaba en 0 al marcar series → se actualiza en vivo.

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
