/* El entrenador de FitFree.
 *
 * Mira lo que has apuntado y dice qué hacer. Son REGLAS, no inteligencia
 * artificial: funciona sin internet, no manda nada a ningún sitio y no puede
 * inventarse un número, porque todos los números salen de tus datos.
 *
 * Lo que sale de aquí son ESTIMACIONES y sugerencias de entrenamiento.
 * No es consejo médico. Nunca regaña: informa y propone.
 *
 * Cada consejo es { id, icono, titulo, texto, prioridad, accion? }.
 * Prioridad 1 = lo más importante. Se ordenan solas.
 */

import {
  estado, totales, hoyISO, sumarDias, desdeISO, dia,
  rutinaDelDia, pesoActual
} from './datos.js';
import {
  estimar1RM, ajustePorMeta, minimoSeguro, macros, objetivoAgua
} from './calculos.js';
import { ejercicioPorId, plantillaPorId } from './ejercicios.js';
import { porId as alimentoPorId } from './alimentos.js';

const DIA_MS = 86400000;

/** Kilocalorías que tiene aproximadamente un kilo de grasa corporal. */
const KCAL_POR_KG = 7700;

function diasEntre(a, b) {
  return Math.round((desdeISO(b) - desdeISO(a)) / DIA_MS);
}

function redondear50(n) {
  return Math.round(n / 50) * 50;
}

/** Un número con coma decimal, que es como se escribe en español. */
function coma(n, decimales) {
  const d = decimales == null ? 1 : decimales;
  const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
  return String(v).replace('.', ',');
}

/* ====================================================== Lectura de datos */

/** Días con comida apuntada, de ayer hacia atrás. Hoy no cuenta: está a medias. */
export function diasComidos(cuantos) {
  const salida = [];
  for (let i = 1; i <= (cuantos || 7); i++) {
    const f = sumarDias(hoyISO(), -i);
    const t = totales(f);
    if (t.kcal > 0) salida.push({ dia: f, t: t });
  }
  return salida;
}

/** Media de los días de la última semana en los que apuntaste algo. */
export function mediaSemana() {
  const dias = diasComidos(7);
  if (!dias.length) return null;
  const s = { kcal: 0, p: 0, c: 0, f: 0 };
  dias.forEach((d) => { s.kcal += d.t.kcal; s.p += d.t.p; s.c += d.t.c; s.f += d.t.f; });
  return {
    dias: dias.length,
    kcal: s.kcal / dias.length,
    p: s.p / dias.length,
    c: s.c / dias.length,
    f: s.f / dias.length
  };
}

/**
 * Ritmo real de cambio de peso, en kg por semana, ajustando una recta a los
 * pesos apuntados (mínimos cuadrados). La báscula sube y baja cada día por
 * agua, sal y digestión; la recta se queda con la tendencia.
 *
 * Devuelve null si no hay datos suficientes. Preferimos callar a inventar.
 */
export function ritmoPeso(diasAtras) {
  const ventana = diasAtras || 28;
  const limite = sumarDias(hoyISO(), -ventana);

  const puntos = (estado.pesos || [])
    .filter((p) => p && p.dia >= limite && typeof p.kg === 'number' && p.kg > 0)
    .sort((a, b) => (a.dia < b.dia ? -1 : 1))
    .map((p) => ({ x: diasEntre(limite, p.dia), y: p.kg }));

  if (puntos.length < 3) return null;
  const abarca = puntos[puntos.length - 1].x - puntos[0].x;
  if (abarca < 10) return null;          // menos de diez días no dice nada

  const n = puntos.length;
  let sx = 0, sy = 0, sxy = 0, sxx = 0;
  puntos.forEach((p) => { sx += p.x; sy += p.y; sxy += p.x * p.y; sxx += p.x * p.x; });
  const den = n * sxx - sx * sx;
  if (!den) return null;

  return {
    kgSemana: ((n * sxy - sx * sy) / den) * 7,
    pesos: n,
    dias: abarca
  };
}

/** Lo que el plan pretende que pase con el peso, en kg por semana (signo incluido). */
export function ritmoObjetivo() {
  const p = estado.perfil;
  if (!p) return 0;
  const r = Math.abs(p.ritmo || 0);
  if (p.meta === 'perder') return -r;
  if (p.meta === 'ganar') return r;
  if (p.meta === 'recomp') return -r * 0.4;
  return 0;
}

/** Entrenos terminados, del más antiguo al más reciente. */
export function entrenosHechos() {
  return (estado.entrenos || [])
    .filter((e) => e && e.estado !== 'activo' && e.dia)
    .slice()
    .sort((a, b) => (a.dia < b.dia ? -1 : 1));
}

/** Días desde el último entreno de pesas. null si nunca has entrenado. */
export function diasSinEntrenar() {
  const hechos = entrenosHechos();
  if (!hechos.length) return null;
  return diasEntre(hechos[hechos.length - 1].dia, hoyISO());
}

/** Series completadas por grupo en los últimos n días. */
export function seriesPorGrupo(cuantos) {
  const limite = sumarDias(hoyISO(), -(cuantos || 7));
  const cuenta = { empuje: 0, tiron: 0, pierna: 0, core: 0 };

  entrenosHechos().forEach((e) => {
    if (e.dia < limite) return;
    (e.ejercicios || []).forEach((ej) => {
      const info = ejercicioPorId(ej.ejId);
      const hechas = (ej.series || []).filter((s) => s && s.hecha).length;
      if (info && cuenta[info.tipo] != null) cuenta[info.tipo] += hechas;
    });
  });
  return cuenta;
}

const NOMBRE_GRUPO = {
  empuje: 'empuje (pecho, hombro, tríceps)',
  tiron: 'tirón (espalda y bíceps)',
  pierna: 'pierna',
  core: 'core'
};

/** La mejor serie de cada sesión en un ejercicio, en orden cronológico. */
export function progresionDe(ejId) {
  const salida = [];
  entrenosHechos().forEach((e) => {
    let mejor = null;
    (e.ejercicios || []).forEach((ej) => {
      if (ej.ejId !== ejId) return;
      (ej.series || []).forEach((s) => {
        if (!s || !s.hecha || !s.kg || !s.reps) return;
        const rm = estimar1RM(s.kg, s.reps);
        if (!mejor || rm > mejor.rm) mejor = { rm: rm, kg: s.kg, reps: s.reps };
      });
    });
    if (mejor) salida.push({ dia: e.dia, rm: mejor.rm, kg: mejor.kg, reps: mejor.reps });
  });
  return salida;
}

/** Ejercicios en los que llevas tres sesiones recientes sin mejorar. */
export function estancados() {
  const salida = [];
  idsEntrenados().forEach((id) => {
    const p = progresionDe(id);
    if (p.length < 3) return;
    const tres = p.slice(-3);
    if (diasEntre(tres[2].dia, hoyISO()) > 45) return;     // ya no lo haces
    const mejorDeTres = Math.max(tres[0].rm, tres[1].rm, tres[2].rm);
    if (mejorDeTres > tres[0].rm * 1.005) return;          // sí mejoró
    const info = ejercicioPorId(id);
    salida.push({
      ejId: id,
      nombre: info ? info.n : id,
      sesiones: 3,
      kg: tres[2].kg,
      reps: tres[2].reps
    });
  });
  return salida;
}

/** Ejercicios en los que has mejorado claramente. Para contarlo, que anima. */
export function mejorando() {
  const salida = [];
  idsEntrenados().forEach((id) => {
    const p = progresionDe(id);
    if (p.length < 3) return;
    if (diasEntre(p[p.length - 1].dia, hoyISO()) > 21) return;
    const ultimo = p[p.length - 1];
    const antes = p.slice(0, -1).reduce((a, x) => (x.rm > a ? x.rm : a), 0);
    if (ultimo.rm <= antes * 1.02) return;
    const info = ejercicioPorId(id);
    salida.push({
      ejId: id,
      nombre: info ? info.n : id,
      de: Math.round(antes * 10) / 10,
      a: Math.round(ultimo.rm * 10) / 10,
      kg: ultimo.kg,
      reps: ultimo.reps
    });
  });
  return salida.sort((a, b) => (b.a - b.de) - (a.a - a.de));
}

function idsEntrenados() {
  const vistos = {};
  entrenosHechos().forEach((e) => {
    (e.ejercicios || []).forEach((ej) => { if (ej.ejId) vistos[ej.ejId] = true; });
  });
  return Object.keys(vistos);
}

/** Días con entreno (pesas o cardio) en los últimos n. */
export function diasActivos(cuantos) {
  const limite = sumarDias(hoyISO(), -(cuantos || 7));
  const dias = {};
  entrenosHechos().forEach((e) => { if (e.dia > limite) dias[e.dia] = true; });
  (estado.cardio || []).forEach((c) => { if (c && c.dia > limite) dias[c.dia] = true; });
  return Object.keys(dias).length;
}

/* ================================================ Sugerencias de comida */

/* Alimentos con proteína de la base local. Los gramos salen de ahí, no de mi
 * cabeza: así el consejo cuadra con lo que luego ves al apuntarlo. */
const FUENTES_PROTE = [
  { id: 'b12', racion: 56, como: 'una lata de atún al natural' },
  { id: 'a6', racion: 150, como: 'un yogur griego' },
  { id: 'b1', racion: 120, como: 'un filete de pechuga de pollo' },
  { id: 'a1', racion: 110, como: 'dos huevos' },
  { id: 'a7', racion: 250, como: 'una tarrina de queso batido 0%' }
];

/** Cuánta proteína conviene meter por comida. Más de 60 g de una sentada no
 *  es un plan, es un reto: por encima de eso se reparte. */
function porToma(gramos) {
  return gramos > 60 ? Math.round(gramos / 2) : Math.round(gramos);
}

/** Dos o tres maneras concretas de cubrir unos gramos de proteína. */
export function comoCubrirProteina(gramos) {
  const objetivo = Math.max(porToma(gramos), 1);
  const opciones = [];

  FUENTES_PROTE.forEach((f) => {
    const a = alimentoPorId(f.id);
    if (!a) return;
    const porRacion = (a.p * f.racion) / 100;
    if (porRacion <= 0) return;
    const veces = Math.ceil(objetivo / porRacion);
    if (veces > 3) return;
    const prote = Math.round(porRacion * veces);
    if (prote > objetivo * 1.4) return;        // pasarse un 40% ya no es "justo lo que falta"
    opciones.push({
      texto: (veces > 1 ? veces + ' × ' : '') + f.como,
      prote: prote,
      kcal: Math.round((a.kcal * f.racion * veces) / 100)
    });
  });

  /* Primero lo que más se acerca a lo que falta; a igualdad, lo que menos engorda. */
  return opciones
    .sort((x, y) => Math.abs(x.prote - objetivo) - Math.abs(y.prote - objetivo) || x.kcal - y.kcal)
    .slice(0, 3);
}

/** La frase completa: cuánto falta y con qué se cubre. */
export function fraseProteina(gramos) {
  const falta = Math.round(gramos);
  if (falta <= 0) return null;
  const opciones = comoCubrirProteina(falta);
  if (!opciones.length) return null;

  const reparte = falta > 60;
  const lista = opciones.map((x) => x.texto + ' (' + x.prote + ' g, ' + x.kcal + ' kcal)').join('; ');

  return reparte
    ? 'Son bastantes para una sola comida, así que repártelos en dos: unos ' + porToma(falta)
      + ' g en cada una. Para cada mitad vale cualquiera de estas: ' + lista + '.'
    : 'Con cualquiera de estas llegas: ' + lista + '.';
}

/* ============================================================== Consejos */

/* ------------------------------------------------------- Gasto real medido */

/* Las fórmulas (Mifflin-St Jeor y compañía) estiman tu gasto a partir de edad,
 * sexo, altura y peso. Aciertan de media, pero tú no eres la media: dos personas
 * iguales sobre el papel pueden llevarse 400 kcal de diferencia.
 *
 * Hay una forma mejor, y no hace falta nada más que lo que ya apuntas. La
 * energía no se pierde: lo que comes y no gastas se queda en el cuerpo.
 *
 *     gasto = lo que comes − lo que cambia tu peso
 *
 * Si comes 2.400 al día y pierdes 0,2 kg por semana, esos 0,2 kg son unas
 * 1.540 kcal que tu cuerpo ha sacado de la reserva, 220 al día. Tu gasto real
 * son 2.620, diga lo que diga la fórmula.
 *
 * Dos avisos honestos:
 *  - Esto mide lo que apuntas, no lo que comes. Si te dejas cosas fuera, el
 *    número sale bajo. No hay forma de esquivarlo.
 *  - Hace falta tiempo. El agua del cuerpo se mueve más que la grasa, así que
 *    con menos de dos semanas y cuatro pesadas el número no significa nada.
 *    Por eso aquí devolvemos null en vez de inventarnos una cifra. */

const VENTANA_GASTO = 28;      // cuatro semanas: suficiente señal, sin arrastrar un plan viejo
const MINIMO_DIAS_COMIDOS = 10;
const MINIMO_PESADAS = 4;
const MINIMO_DIAS_PESO = 14;

/**
 * Tu gasto diario real, medido con tus propios datos.
 * Devuelve null si todavía no hay suficiente para decirlo sin mentir.
 */
export function gastoReal(diasAtras) {
  const ventana = diasAtras || VENTANA_GASTO;

  const comidos = diasComidos(ventana);
  if (comidos.length < MINIMO_DIAS_COMIDOS) return null;

  const r = ritmoPeso(ventana);
  if (!r || r.pesos < MINIMO_PESADAS || r.dias < MINIMO_DIAS_PESO) return null;

  const mediaKcal = comidos.reduce((a, d) => a + d.t.kcal, 0) / comidos.length;
  const kcalDeLaReserva = (r.kgSemana / 7) * KCAL_POR_KG;  // negativo si adelgazas
  const gasto = mediaKcal - kcalDeLaReserva;

  /* Un número absurdo significa que los datos están mal, no que la persona sea
   * extraordinaria. Antes que enseñar una barbaridad, preferimos callarnos. */
  if (gasto < 900 || gasto > 6000) return null;

  return {
    kcal: Math.round(gasto / 10) * 10,
    mediaKcal: Math.round(mediaKcal),
    diasApuntados: comidos.length,
    ventana: ventana,
    kgSemana: Math.round(r.kgSemana * 100) / 100,
    pesadas: r.pesos,
    diasDePeso: r.dias
  };
}

/**
 * El plan que saldría usando tu gasto medido en vez de la fórmula.
 * Mismo formato que calcularPlan(), para que se pueda guardar tal cual.
 */
export function objetivoMedido() {
  const g = gastoReal();
  const p = estado.perfil;
  if (!g || !p) return null;

  const ajuste = ajustePorMeta(p.meta, p.ritmo);
  let kcal = Math.round((g.kcal + ajuste) / 10) * 10;

  const avisos = [];
  const minimo = minimoSeguro(p.sexo);
  if (kcal < minimo) {
    avisos.push('Salía por debajo de ' + minimo + ' kcal y lo he subido a ese mínimo.');
    kcal = minimo;
  }

  const peso = pesoActual() || p.pesoKg;
  const m = macros(kcal, peso, p.meta);

  return {
    kcal: kcal,
    prote: m.prote, carbs: m.carbs, grasa: m.grasa,
    agua: objetivoAgua(peso),
    basal: (estado.objetivos && estado.objetivos.basal) || 0,
    gasto: g.kcal,
    ajuste: Math.round(ajuste),
    metodo: 'Medido con tus datos',
    fecha: hoyISO(),
    manual: false,
    avisos: avisos,
    medido: g
  };
}

export function consejos() {
  const lista = [];
  const o = estado.objetivos;
  const p = estado.perfil;
  if (!o || !p) return lista;

  const hoy = hoyISO();
  const t = totales(hoy);
  const hora = new Date().getHours();
  const d = estado.dias[hoy];

  const añadir = (c) => { lista.push(c); };

  /* --- 1. Nada apuntado hoy --- */
  if (t.kcal === 0 && hora >= 13) {
    añadir({
      id: 'sin-apuntar', icono: '📝', prioridad: 1,
      titulo: 'Hoy está en blanco',
      texto: 'No hay nada apuntado todavía. Apunta lo último que comiste, aunque sea a ojo: '
        + 'un día aproximado vale mucho más que un día vacío, porque la media de la semana es '
        + 'lo que de verdad mueve la báscula.',
      accion: { texto: 'Apuntar comida', vista: 'hoy' }
    });
  }

  /* --- 2. El plan está calculado con un peso viejo --- */
  const peso = pesoActual();
  if (peso && p.pesoKg && Math.abs(peso - p.pesoKg) >= 3) {
    añadir({
      id: 'plan-viejo', icono: '🔄', prioridad: 1,
      titulo: 'Tus objetivos son de otro peso',
      texto: 'Se calcularon con ' + coma(p.pesoKg, 1) + ' kg y ahora pesas ' + coma(peso, 1) + ' kg. '
        + 'Las calorías que necesitas han cambiado con ese peso. Recalcúlalas y seguirás apuntando a donde quieres.',
      accion: { texto: 'Recalcular en Más', vista: 'mas' }
    });
  }

  /* --- 2b. Tu gasto medido no es el que dice la fórmula --- */
  const medido = gastoReal();
  if (medido && o.gasto) {
    const dif = Math.round(medido.kcal - o.gasto);
    if (Math.abs(dif) >= 150) {
      const masOMenos = dif > 0 ? 'más' : 'menos';
      añadir({
        id: 'gasto-medido', icono: '🎯', prioridad: 1,
        titulo: 'Tu gasto real no es el que dice la fórmula',
        texto: 'En los últimos ' + medido.ventana + ' días has comido ' + medido.mediaKcal
          + ' kcal de media (' + medido.diasApuntados + ' días apuntados) y tu peso ha ido a '
          + coma(medido.kgSemana, 2) + ' kg por semana (' + medido.pesadas + ' pesadas). '
          + 'Con esos dos datos tu gasto real sale en unas ' + medido.kcal + ' kcal al día: '
          + Math.abs(dif) + ' ' + masOMenos + ' que las ' + o.gasto + ' que calculó la fórmula. '
          + 'Esto son tus números, no una media de población. Eso sí: mide lo que apuntas, '
          + 'así que vale lo que valga tu diario.',
        accion: { texto: 'Ver el objetivo que saldría', hacer: 'objetivo-medido' }
      });
    }
  }

  /* --- 3. Ritmo real contra ritmo previsto --- */
  const ritmo = ritmoPeso(28);
  const previsto = ritmoObjetivo();
  if (ritmo && ritmo.pesos >= 3) {
    const real = Math.round(ritmo.kgSemana * 100) / 100;
    const dif = real - previsto;           // positivo = subes más (o bajas menos) de lo previsto

    if (previsto === 0) {
      if (Math.abs(real) > 0.3) {
        añadir({
          id: 'ritmo-mantener', icono: '⚖️', prioridad: 2,
          titulo: 'Querías mantener y te estás moviendo',
          texto: 'En los últimos ' + ritmo.dias + ' días tu peso va a ' + texto1(real) + ' kg por semana '
            + '(recta sobre ' + ritmo.pesos + ' pesadas). Para quedarte quieto, '
            + ajusteTexto(-dif) + '. Es una estimación: dale dos semanas antes de volver a tocar nada.'
        });
      }
    } else if (Math.abs(dif) > Math.max(0.15, Math.abs(previsto) * 0.4)) {
      const vaLento = (previsto < 0 && real > previsto) || (previsto > 0 && real < previsto);
      añadir({
        id: 'ritmo', icono: vaLento ? '🐢' : '🚀', prioridad: 1,
        titulo: vaLento ? 'Vas más lento de lo previsto' : 'Vas más rápido de lo previsto',
        texto: 'Tu plan apunta a ' + texto1(previsto) + ' kg por semana y la realidad va a '
          + texto1(real) + ' kg (recta sobre ' + ritmo.pesos + ' pesadas de ' + ritmo.dias + ' días). '
          + 'Para acercarte, ' + ajusteTexto(-dif) + '. '
          + (vaLento
            ? 'Antes de tocar las calorías, comprueba que estás apuntando TODO: el aceite de la sartén y las bebidas son el agujero más común.'
            : 'Bajar muy rápido se lleva músculo por delante, no solo grasa.')
      });
    } else {
      añadir({
        id: 'ritmo-ok', icono: '🎯', prioridad: 5,
        titulo: 'El plan está funcionando',
        texto: 'Previsto ' + texto1(previsto) + ' kg por semana, real ' + texto1(real) + ' kg. '
          + 'No cambies nada: lo que funciona se deja en paz.'
      });
    }
  } else if ((estado.pesos || []).length < 3) {
    añadir({
      id: 'faltan-pesos', icono: '⚖️', prioridad: 3,
      titulo: 'Necesito la báscula',
      texto: 'Con tres pesadas repartidas en un par de semanas puedo decirte si tus calorías están bien '
        + 'o te sobran. Sin eso, lo único que tengo son fórmulas de población, que se desvían un 10-15%.',
      accion: { texto: 'Apuntar peso', vista: 'progreso' }
    });
  } else {
    const ultimo = (estado.pesos || []).slice().sort((a, b) => (a.dia < b.dia ? 1 : -1))[0];
    if (ultimo && diasEntre(ultimo.dia, hoy) > 12) {
      añadir({
        id: 'peso-viejo', icono: '⚖️', prioridad: 3,
        titulo: 'Hace ' + diasEntre(ultimo.dia, hoy) + ' días que no te pesas',
        texto: 'Sin pesadas nuevas no puedo saber si el plan va bien. Pésate por la mañana, '
          + 'en ayunas y después del baño: no porque ese número sea el verdadero, sino porque así '
          + 'todas las pesadas se parecen entre sí y la tendencia se ve.',
        accion: { texto: 'Apuntar peso', vista: 'progreso' }
      });
    }
  }

  /* --- 4. Media de la semana contra el objetivo --- */
  const media = mediaSemana();
  if (media && media.dias >= 4) {
    const dif = media.kcal - o.kcal;
    if (Math.abs(dif) > 150) {
      const kgSemana = (dif * 7) / KCAL_POR_KG;
      añadir({
        id: 'media-semana', icono: '📊', prioridad: 2,
        titulo: 'Tu media real son ' + Math.round(media.kcal) + ' kcal',
        texto: 'Objetivo ' + o.kcal + ' kcal, media de los últimos ' + media.dias + ' días apuntados '
          + Math.round(media.kcal) + ' kcal: ' + (dif > 0 ? '+' : '') + Math.round(dif) + ' kcal al día. '
          + 'Mantenido, eso son unos ' + texto1(kgSemana) + ' kg por semana de más de lo que el plan esperaba. '
          + 'Un día suelto no importa; la media sí.'
      });
    }
    const difP = o.prote - media.p;
    if (difP > 20) {
      añadir({
        id: 'prote-semana', icono: '🥩', prioridad: 2,
        titulo: 'Te falta proteína casi todos los días',
        texto: 'Tu media son ' + Math.round(media.p) + ' g y el objetivo ' + o.prote + ' g. '
          + 'La proteína es lo que protege el músculo cuando comes menos: si algo tiene que cuadrar cada día, es esto. '
          + 'Lo más fácil es asegurarla en el desayuno, que suele ser la comida donde menos hay.'
      });
    }
  }

  /* --- 5. Proteína que queda hoy --- */
  const faltaP = o.prote - t.p;
  if (t.kcal > 0 && faltaP > 20 && hora >= 14) {
    const frase = fraseProteina(faltaP);
    const texto = 'Te faltan ' + Math.round(faltaP) + ' g para llegar a ' + o.prote + ' g.'
      + (frase ? ' ' + frase : '');
    añadir({ id: 'prote-hoy', icono: '🍳', prioridad: 3, titulo: 'Proteína de hoy', texto: texto });
  }

  /* --- 6. Calorías que quedan hoy --- */
  const faltaKcal = o.kcal - t.kcal;
  if (t.kcal > 0 && faltaKcal < -250) {
    añadir({
      id: 'pasado', icono: '🫱', prioridad: 4,
      titulo: 'Hoy vas por encima',
      texto: Math.round(Math.abs(faltaKcal)) + ' kcal por encima del objetivo. No hay nada que arreglar ni que compensar: '
        + 'mañana sigues con tu objetivo normal y la media de la semana se lo come. '
        + 'Compensar con hambre al día siguiente es lo que convierte un día en una semana.'
    });
  } else if (t.kcal > 0 && faltaKcal > 400 && hora >= 21) {
    añadir({
      id: 'corto', icono: '🍽️', prioridad: 4,
      titulo: 'Te quedan ' + Math.round(faltaKcal) + ' kcal',
      texto: 'Quedarte muy corto no acelera nada: con poca comida llegas sin fuerza al entreno y cuesta cubrir la proteína. '
        + 'Si no te entra, apunta lo que falte mañana y ya está.'
    });
  }

  /* --- 7. Entreno de hoy --- */
  const hayEntrenoHoy = (estado.entrenos || []).some((e) => e.dia === hoy)
    || (estado.cardio || []).some((c) => c.dia === hoy);
  const rutinaId = rutinaDelDia(hoy);
  const plantilla = rutinaId ? plantillaPorId(rutinaId) : null;

  if (!hayEntrenoHoy && plantilla) {
    añadir({
      id: 'toca-entreno', icono: '🏋️', prioridad: 2,
      titulo: 'Hoy toca ' + plantilla.nombre,
      texto: plantilla.desc + '. Son ' + plantilla.ejercicios.length + ' ejercicios. '
        + 'Si andas corto de tiempo, haz los dos primeros bien y vete: medio entreno cuenta, cero no.',
      accion: { texto: 'Empezar', vista: 'entrenos' }
    });
  }

  const sinEntrenar = diasSinEntrenar();
  if (sinEntrenar === null && !hayEntrenoHoy) {
    añadir({
      id: 'primer-entreno', icono: '🏋️', prioridad: 2,
      titulo: 'Todavía no has entrenado aquí',
      texto: 'Empieza por una rutina hecha y no te compliques. Con dos o tres sesiones ya puedo compararte contigo mismo, '
        + 'que es la única comparación que sirve.',
      accion: { texto: 'Ver rutinas', vista: 'entrenos' }
    });
  } else if (sinEntrenar !== null && sinEntrenar >= 5 && !hayEntrenoHoy) {
    añadir({
      id: 'sin-entrenar', icono: '🗓️', prioridad: 2,
      titulo: sinEntrenar + ' días sin entrenar',
      texto: 'No has perdido músculo en ' + sinEntrenar + ' días, eso tarda semanas. Lo que se pierde es la costumbre. '
        + 'Vuelve con menos peso del que recuerdas y sal con ganas de más.',
      accion: { texto: 'Ir a entrenos', vista: 'entrenos' }
    });
  }

  /* --- 8. Reparto del trabajo por grupos --- */
  const series = seriesPorGrupo(7);
  const principales = ['empuje', 'tiron', 'pierna'];
  const total = principales.reduce((a, k) => a + series[k], 0);

  if (total >= 6) {
    const olvidado = principales.filter((k) => series[k] === 0);
    if (olvidado.length === 1) {
      añadir({
        id: 'grupo-olvidado', icono: '🦵', prioridad: 3,
        titulo: 'Esta semana no has hecho ' + NOMBRE_GRUPO[olvidado[0]].split(' (')[0],
        texto: 'Llevas ' + total + ' series esta semana y ninguna de ' + NOMBRE_GRUPO[olvidado[0]] + '. '
          + 'No pasa nada por una semana, pero si se repite se nota: en la fuerza, y en la postura.'
      });
    }
    const flojo = principales.filter((k) => series[k] > 0 && series[k] < 6);
    if (!olvidado.length && flojo.length) {
      añadir({
        id: 'volumen-bajo', icono: '📉', prioridad: 4,
        titulo: 'Poco volumen en ' + flojo.map((k) => NOMBRE_GRUPO[k].split(' (')[0]).join(' y '),
        texto: flojo.map((k) => series[k] + ' series de ' + NOMBRE_GRUPO[k].split(' (')[0]).join(', ')
          + ' en siete días. La literatura suele situar el punto dulce alrededor de 10-20 series por grupo y semana. '
          + 'Es una orientación de población, no una ley: lo tuyo se ve en si los pesos suben.'
      });
    }
    const pasado = principales.filter((k) => series[k] > 28);
    if (pasado.length) {
      añadir({
        id: 'volumen-alto', icono: '😮‍💨', prioridad: 4,
        titulo: 'Mucho volumen en ' + pasado.map((k) => NOMBRE_GRUPO[k].split(' (')[0]).join(' y '),
        texto: pasado.map((k) => series[k] + ' series de ' + NOMBRE_GRUPO[k].split(' (')[0]).join(', ')
          + ' en una semana es bastante. Si los pesos no suben y duermes mal, probablemente sobre trabajo, no falte.'
      });
    }
  }

  if (diasActivos(7) >= 7) {
    añadir({
      id: 'descanso', icono: '😴', prioridad: 4,
      titulo: 'Siete de siete días activo',
      texto: 'El músculo no crece entrenando, crece reparando entre entrenos. Un día suave a la semana no te quita nada; '
        + 'muchas veces es lo que desatasca los pesos.'
    });
  }

  /* --- 9. Progresión por ejercicio --- */
  const quietos = estancados();
  if (quietos.length) {
    const cuales = quietos.slice(0, 3)
      .map((e) => e.nombre + ' (' + coma(e.kg, 1) + ' kg × ' + e.reps + ')')
      .join(', ');
    añadir({
      id: 'estancado', icono: '🧱', prioridad: 3,
      titulo: quietos.length === 1 ? 'Tres sesiones igual en un ejercicio' : 'Tres sesiones igual en ' + quietos.length + ' ejercicios',
      texto: 'Llevas tres sesiones sin mover ' + cuales + '. Tres salidas, por este orden: '
        + 'una repetición más con el mismo peso; si no sale, el mismo peso pero una serie más; '
        + 'y si llevas mucho tiempo ahí, baja un 10% una semana y vuelve a subir desde abajo. '
        + 'Estancarse no es fallar: es la señal de que toca cambiar algo.'
    });
  }

  mejorando().slice(0, 2).forEach((m) => {
    añadir({
      id: 'mejora-' + m.ejId, icono: '📈', prioridad: 5,
      titulo: 'Estás subiendo en ' + m.nombre,
      texto: 'Tu máximo estimado ha pasado de ' + coma(m.de, 1) + ' a ' + coma(m.a, 1) + ' kg (última serie buena: '
        + coma(m.kg, 1) + ' kg × ' + m.reps + '). Es una estimación con la fórmula de Epley, no un récord medido, '
        + 'pero la dirección es la que importa.'
    });
  });

  /* --- 10. Agua --- */
  if (d && o.agua && d.agua < o.agua * 0.5 && hora >= 17) {
    añadir({
      id: 'agua', icono: '💧', prioridad: 5,
      titulo: 'Vas por ' + d.agua + ' de ' + o.agua + ' ml',
      texto: 'El objetivo de agua es orientativo (35 ml por kg) y no hay nada mágico en cumplirlo al mililitro. '
        + 'Pero estar seco se nota en el entreno antes que en ningún otro sitio.',
      accion: { texto: 'Apuntar agua', vista: 'hoy' }
    });
  }

  /* --- 11. Sin plan semanal --- */
  if (!estado.plan) {
    añadir({
      id: 'sin-plan', icono: '🗓️', prioridad: 4,
      titulo: 'No tienes plan semanal',
      texto: 'Decidir qué toca cada día quita la decisión de encima, y es justo esa decisión la que hace '
        + 'que un día de entreno se convierta en un día de sofá.',
      accion: { texto: 'Montar el plan', vista: 'entrenos' }
    });
  }

  return lista.sort((a, b) => a.prioridad - b.prioridad);
}

/* Formatea un número con un decimal y signo, en español. */
function texto1(n) {
  const v = Math.round(n * 100) / 100;
  const s = v.toFixed(2).replace(/0$/, '').replace(/\.$/, '').replace('.', ',');
  return (v > 0 ? '+' : '') + s;
}

/** De una diferencia de kg/semana al ajuste diario de calorías que la cubriría. */
function ajusteTexto(kgSemana) {
  const kcal = redondear50((kgSemana * KCAL_POR_KG) / 7);
  const tope = Math.max(Math.min(kcal, 300), -300);
  if (Math.abs(tope) < 50) return 'no hace falta tocar nada';
  return (tope > 0 ? 'prueba a sumar ' : 'prueba a quitar ') + Math.abs(tope) + ' kcal al día durante dos semanas y mira la báscula';
}

/* ================================================= Resumen para la IA ====
 *
 * Esto es lo ÚNICO que sale del dispositivo cuando usas el chat, y solo si lo
 * has activado tú. Sin nombre, sin correo y sin el diario entero: solo los
 * números que hacen falta para responder.
 */
export function resumen() {
  const o = estado.objetivos;
  const p = estado.perfil;
  if (!o || !p) return null;

  const hoy = hoyISO();
  const t = totales(hoy);
  const media = mediaSemana();
  const ritmo = ritmoPeso(28);
  const series = seriesPorGrupo(7);
  const peso = pesoActual();

  const topes = {};
  idsEntrenados().forEach((id) => {
    const pr = progresionDe(id);
    if (!pr.length) return;
    if (diasEntre(pr[pr.length - 1].dia, hoy) > 30) return;
    const info = ejercicioPorId(id);
    topes[info ? info.n : id] = pr[pr.length - 1].kg + ' kg x ' + pr[pr.length - 1].reps;
  });

  return {
    perfil: {
      edad: p.edad, sexo: p.sexo, alturaCm: p.alturaCm,
      pesoKg: peso ? Math.round(peso * 10) / 10 : null,
      pesoObjetivo: p.pesoObjetivo || null,
      meta: p.meta, actividad: p.actividad, ritmoPrevistoKgSemana: ritmoObjetivo()
    },
    objetivos: { kcal: o.kcal, prote: o.prote, carbs: o.carbs, grasa: o.grasa, agua: o.agua },
    hoy: {
      kcal: Math.round(t.kcal), prote: Math.round(t.p),
      carbs: Math.round(t.c), grasa: Math.round(t.f),
      agua: estado.dias[hoy] ? estado.dias[hoy].agua : 0
    },
    ultimaSemana: media
      ? { diasApuntados: media.dias, kcalMedia: Math.round(media.kcal), proteMedia: Math.round(media.p) }
      : null,
    pesoTendencia: ritmo
      ? { kgPorSemana: Math.round(ritmo.kgSemana * 100) / 100, pesadas: ritmo.pesos, dias: ritmo.dias }
      : null,
    entreno: {
      diasActivosUltimaSemana: diasActivos(7),
      diasSinEntrenar: diasSinEntrenar(),
      seriesPorGrupoUltimaSemana: series,
      rutinaDeHoy: rutinaDelDia(hoy),
      mejoresSeriesRecientes: topes
    },
    avisosDelEntrenador: consejos().slice(0, 4).map((c) => c.titulo)
  };
}

/* ================================================ Respuestas sin internet
 *
 * El chat intenta primero esto. Si la pregunta es de las que se contestan con
 * tus propios números, no hace falta molestar a ninguna IA: la respuesta local
 * es instantánea, funciona sin cobertura y no puede equivocarse en la cuenta.
 */
const SIN_TILDES = (s) => (s || '').toLowerCase()
  .normalize('NFD').replace(/[̀-ͯ]/g, '');

export function responderLocal(pregunta) {
  const q = SIN_TILDES(pregunta);
  const tiene = (...palabras) => palabras.some((w) => q.indexOf(w) !== -1);
  const o = estado.objetivos;
  if (!o) return null;

  /* "¿Qué ceno con lo que me queda?" lleva dentro "me queda", pero no está
   * preguntando un número: está pidiendo ideas. Eso es para la IA, no para una
   * regla. Si hay comida de por medio, nos apartamos. */
  if (tiene('que ceno', 'que como', 'que desayuno', 'que meriendo', 'que cocino',
            'que puedo comer', 'que me preparo', 'receta', 'ideas', 'menu')) return null;

  const hoy = hoyISO();
  const t = totales(hoy);

  if (tiene('cuanta proteina', 'proteina me falta', 'falta proteina', 'cuanto me falta de proteina')) {
    const falta = Math.max(Math.round(o.prote - t.p), 0);
    if (!falta) return 'Ya has llegado: ' + Math.round(t.p) + ' g de ' + o.prote + ' g. Lo de más no estorba, pero tampoco hace falta.';
    const frase = fraseProteina(falta);
    return 'Te faltan ' + falta + ' g (llevas ' + Math.round(t.p) + ' de ' + o.prote + ' g).'
      + (frase ? ' ' + frase : '');
  }

  if (tiene('cuantas calorias me quedan', 'calorias me quedan', 'cuantas kcal', 'cuanto me queda')) {
    const falta = Math.round(o.kcal - t.kcal);
    if (falta >= 0) return 'Te quedan ' + falta + ' kcal de tu objetivo de ' + o.kcal + ' (llevas ' + Math.round(t.kcal) + ').';
    return 'Vas ' + Math.abs(falta) + ' kcal por encima de ' + o.kcal + '. No hay que compensar nada mañana: la media de la semana es lo que cuenta.';
  }

  if (tiene('que entreno hoy', 'que toca hoy', 'que me toca hoy', 'que toca')) {
    const r = rutinaDelDia(hoy);
    const pl = r ? plantillaPorId(r) : null;
    if (pl) return 'Hoy toca ' + pl.nombre + ' (' + pl.desc.toLowerCase() + '), ' + pl.ejercicios.length + ' ejercicios.';
    if (estado.plan) return 'Según tu plan, hoy descansas. El músculo se repara en los días de descanso, no en los de entreno.';
    return 'Todavía no has montado el plan semanal, así que no sé qué te toca. Puedes hacerlo en Entrenos.';
  }

  if (tiene('voy bien', 'esta funcionando', 'funciona el plan', 'como voy')) {
    const r = ritmoPeso(28);
    const prev = ritmoObjetivo();
    if (!r) return 'Aún no te puedo contestar con datos: necesito al menos tres pesadas repartidas en un par de semanas. Con menos sería adivinar.';
    return 'Tu peso va a ' + texto1(r.kgSemana) + ' kg por semana (recta sobre ' + r.pesos + ' pesadas de ' + r.dias + ' días) '
      + 'y tu plan apuntaba a ' + texto1(prev) + ' kg. '
      + (Math.abs(r.kgSemana - prev) < 0.15 ? 'Está funcionando: no toques nada.' : ajusteTexto(-(r.kgSemana - prev)).replace(/^prueba/, 'Prueba') + '.');
  }

  if (tiene('cuanto peso', 'cuanto pesa', 'mi peso')) {
    const peso = pesoActual();
    if (!peso) return 'No tengo ninguna pesada apuntada todavía.';
    return 'Tu última pesada son ' + coma(peso, 1) + ' kg.';
  }

  return null;
}
