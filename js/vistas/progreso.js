/* Progreso: peso, medidas y cómo va la semana. */

import { estado, guardar, registrarPeso, pesoActual, totales, hoyISO, sumarDias, nombreDia, iso, desdeISO } from '../datos.js';
import { el, avisar, abrirHoja, cerrarHoja, confirmar, num, graficaLinea, graficaBarras, vacio } from '../ui.js';
import { mediaMovil, volumenEntreno } from '../calculos.js';
import { refrescar } from '../nav.js';

let rango = 30;

const SITIOS = [
  { id: 'cintura', nombre: 'Cintura' },
  { id: 'pecho', nombre: 'Pecho' },
  { id: 'cadera', nombre: 'Cadera' },
  { id: 'brazo', nombre: 'Brazo' },
  { id: 'muslo', nombre: 'Muslo' },
  { id: 'cuello', nombre: 'Cuello' },
  { id: 'gemelo', nombre: 'Gemelo' }
];

export function vista() {
  const c = el('div');
  c.appendChild(el('div', { class: 'seccion' }, [el('h1', { texto: 'Progreso' })]));

  /* Selector de rango */
  const chips = el('div', { class: 'chips', style: 'margin-bottom:16px' });
  [7, 30, 90].forEach((d) => {
    chips.appendChild(el('button', {
      class: 'chip' + (rango === d ? ' activo' : ''),
      onclick: () => { rango = d; refrescar(); }
    }, d + ' días'));
  });
  c.appendChild(chips);

  c.appendChild(tarjetaPeso());
  c.appendChild(tarjetaCalorias());
  c.appendChild(tarjetaResumen());
  c.appendChild(tarjetaMedidas());

  return c;
}

/* ------------------------------------------------------------------- Peso */

function tarjetaPeso() {
  const caja = el('div', { class: 'tarjeta' });
  const desde = sumarDias(hoyISO(), -rango);
  const pesos = estado.pesos.filter((p) => p.dia >= desde);

  caja.appendChild(el('div', { class: 'seccion', style: 'margin-top:0' }, [
    el('h2', { texto: 'Peso' }),
    el('button', { class: 'chip', onclick: abrirPeso }, '+ Registrar')
  ]));

  if (pesos.length < 2) {
    caja.appendChild(vacio('⚖️',
      pesos.length ? 'Con un solo registro todavía no hay tendencia. Pésate unos días más, en las mismas condiciones.'
        : 'Aún no has registrado tu peso en este periodo.',
      'Registrar peso', abrirPeso));
    return caja;
  }

  const valores = pesos.map((p) => p.kg);
  const media = mediaMovil(valores, 7);

  caja.appendChild(graficaLinea(
    pesos.map((p) => ({ x: p.dia, y: p.kg })),
    { media: media, unidad: 'kg' }
  ));

  const primero = valores[0], ultimo = valores[valores.length - 1];
  const dif = ultimo - primero;
  const dias = Math.max((desdeISO(pesos[pesos.length - 1].dia) - desdeISO(pesos[0].dia)) / 86400000, 1);
  const porSemana = (dif / dias) * 7;

  caja.appendChild(el('div', { style: 'margin-top:14px' }, [
    linea('Ahora', ultimo.toFixed(1) + ' kg'),
    linea('Cambio en el periodo', (dif >= 0 ? '+' : '') + dif.toFixed(1) + ' kg'),
    linea('Ritmo', (porSemana >= 0 ? '+' : '') + porSemana.toFixed(2) + ' kg por semana'),
    estado.perfil.pesoObjetivo ? linea('Objetivo', estado.perfil.pesoObjetivo + ' kg') : null
  ]));

  if (estado.perfil.pesoObjetivo && Math.abs(porSemana) > 0.05) {
    const faltan = estado.perfil.pesoObjetivo - ultimo;
    const semanas = faltan / porSemana;
    if (semanas > 0 && semanas < 260) {
      caja.appendChild(el('p', { class: 'ayuda', style: 'margin-top:10px', texto:
        'Si mantienes este ritmo, llegarías a ' + estado.perfil.pesoObjetivo + ' kg en unas ' + Math.round(semanas) + ' semanas. Es una proyección matemática: el cuerpo no va en línea recta.' }));
    }
  }

  caja.appendChild(el('p', { class: 'ayuda', style: 'margin-top:8px', texto:
    'La línea discontinua es la media de 7 días. Fíjate en ella, no en el dato diario: el peso sube y baja por agua, sal y digestión.' }));

  return caja;
}

function abrirPeso() {
  const hoy = hoyISO();
  const existente = estado.pesos.find((p) => p.dia === hoy);
  const iKg = el('input', { type: 'number', step: '0.1', min: '20', inputmode: 'decimal', value: existente ? String(existente.kg) : String(pesoActual() || '') });
  const iGrasa = el('input', { type: 'number', step: '0.1', min: '0', max: '70', inputmode: 'decimal', value: existente && existente.grasa ? String(existente.grasa) : '' });
  const iFecha = el('input', { type: 'date', value: hoy, max: hoy });

  abrirHoja('Registrar peso', el('div', null, [
    el('div', { class: 'campo' }, [el('label', { texto: 'Peso (kg)' }), iKg]),
    el('div', { class: 'campo' }, [
      el('label', { texto: '% de grasa corporal' }),
      el('p', { class: 'ayuda', texto: 'Opcional. Solo si tienes una báscula o medición que lo dé.' }),
      iGrasa
    ]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Fecha' }), iFecha]),
    el('div', { class: 'pista-caja gris' }, [
      el('span', { texto: '💡' }),
      el('div', { texto: 'Pésate siempre igual: al levantarte, después del baño y antes de desayunar. Así comparas peras con peras.' })
    ]),
    el('button', {
      class: 'btn ancho',
      onclick: () => {
        const kg = Number(iKg.value);
        if (!kg || kg < 20 || kg > 400) return avisar('Pon un peso válido');
        registrarPeso(iFecha.value, kg, iGrasa.value ? Number(iGrasa.value) : null);
        cerrarHoja();
        refrescar();
        avisar('Peso guardado');
      }
    }, 'Guardar')
  ]));
}

/* --------------------------------------------------------------- Calorías */

function tarjetaCalorias() {
  const caja = el('div', { class: 'tarjeta' });
  caja.appendChild(el('h2', { texto: 'Calorías por día' }));

  const dias = [];
  const cuantos = Math.min(rango, 30);
  for (let i = cuantos - 1; i >= 0; i--) {
    const f = sumarDias(hoyISO(), -i);
    dias.push({ fecha: f, kcal: Math.round(totales(f).kcal) });
  }

  const conDatos = dias.filter((d) => d.kcal > 0);
  if (!conDatos.length) {
    caja.appendChild(vacio('📊', 'Registra comida unos días y aquí verás si te mantienes cerca de tu objetivo.'));
    return caja;
  }

  const etiqueta = (f) => {
    const d = desdeISO(f);
    return cuantos <= 7 ? ['D', 'L', 'M', 'X', 'J', 'V', 'S'][d.getDay()] : String(d.getDate());
  };

  caja.appendChild(graficaBarras(
    dias.map((d) => ({ x: cuantos <= 14 ? etiqueta(d.fecha) : '', y: d.kcal })),
    { objetivo: estado.objetivos.kcal, unidad: 'kcal' }
  ));

  const media = Math.round(conDatos.reduce((s, d) => s + d.kcal, 0) / conDatos.length);
  const dentro = conDatos.filter((d) => Math.abs(d.kcal - estado.objetivos.kcal) <= estado.objetivos.kcal * 0.1).length;

  caja.appendChild(el('div', { style: 'margin-top:12px' }, [
    linea('Media de los días registrados', num(media) + ' kcal'),
    linea('Tu objetivo', num(estado.objetivos.kcal) + ' kcal'),
    linea('Días cerca del objetivo (±10%)', dentro + ' de ' + conDatos.length),
    linea('Días registrados', conDatos.length + ' de ' + cuantos)
  ]));

  caja.appendChild(el('p', { class: 'ayuda', style: 'margin-top:10px', texto:
    'La media de la semana manda mucho más que cualquier día suelto. La línea de puntos es tu objetivo.' }));

  return caja;
}

/* ---------------------------------------------------------------- Resumen */

function tarjetaResumen() {
  const caja = el('div', { class: 'tarjeta' });
  caja.appendChild(el('h2', { texto: 'Resumen de la semana' }));

  let diasRegistrados = 0, kcalTotal = 0, proteTotal = 0;
  for (let i = 0; i < 7; i++) {
    const f = sumarDias(hoyISO(), -i);
    const t = totales(f);
    if (t.kcal > 0) { diasRegistrados++; kcalTotal += t.kcal; proteTotal += t.p; }
  }

  const desde = sumarDias(hoyISO(), -7);
  const entrenosSemana = estado.entrenos.filter((e) => e.estado !== 'activo' && e.dia >= desde);
  const cardioSemana = estado.cardio.filter((e) => e.dia >= desde);
  const volumen = entrenosSemana.reduce((s, e) => s + volumenEntreno(e), 0);

  caja.appendChild(el('div', null, [
    linea('Días con comida registrada', diasRegistrados + ' de 7'),
    diasRegistrados ? linea('Media de calorías', num(Math.round(kcalTotal / diasRegistrados)) + ' kcal') : null,
    diasRegistrados ? linea('Media de proteína', Math.round(proteTotal / diasRegistrados) + ' g') : null,
    linea('Entrenos de fuerza', String(entrenosSemana.length)),
    volumen ? linea('Volumen total', num(volumen) + ' kg') : null,
    cardioSemana.length ? linea('Sesiones de cardio', String(cardioSemana.length)) : null
  ]));

  caja.appendChild(el('p', { class: 'ayuda', style: 'margin-top:12px', texto: mensajeRacha(diasRegistrados) }));

  return caja;
}

function mensajeRacha(dias) {
  if (dias >= 6) return 'Casi toda la semana registrada. Esa constancia es exactamente lo que hace que los datos sirvan para algo.';
  if (dias >= 3) return 'Vas a medias. No pasa nada: registra lo que puedas, aunque sea a ojo. Un dato aproximado vale más que ninguno.';
  if (dias > 0) return 'Has empezado. Registrar aunque sea un día suelto ya te da información.';
  return 'Esta semana no has registrado nada. Se retoma cuando quieras, sin drama.';
}

/* ---------------------------------------------------------------- Medidas */

function tarjetaMedidas() {
  const caja = el('div', { class: 'tarjeta' });
  caja.appendChild(el('div', { class: 'seccion', style: 'margin-top:0' }, [
    el('h2', { texto: 'Medidas' }),
    el('button', { class: 'chip', onclick: abrirMedidas }, '+ Registrar')
  ]));

  if (!estado.medidas.length) {
    caja.appendChild(vacio('📏', 'La cinta métrica cuenta cosas que la báscula no: puedes perder centímetros sin bajar de peso.', 'Registrar medidas', abrirMedidas));
    return caja;
  }

  SITIOS.forEach((s) => {
    const registros = estado.medidas.filter((m) => m.sitio === s.id).sort((a, b) => a.dia < b.dia ? -1 : 1);
    if (!registros.length) return;
    const ultimo = registros[registros.length - 1];
    const primero = registros[0];
    const dif = ultimo.cm - primero.cm;
    caja.appendChild(el('div', { class: 'linea-dato' }, [
      el('span', { texto: s.nombre }),
      el('span', { texto: ultimo.cm + ' cm' + (registros.length > 1 ? '  (' + (dif >= 0 ? '+' : '') + dif.toFixed(1) + ')' : '') })
    ]));
  });

  return caja;
}

function abrirMedidas() {
  const hoy = hoyISO();
  const campos = {};
  const cuerpo = el('div');

  SITIOS.forEach((s) => {
    const ultimo = estado.medidas.filter((m) => m.sitio === s.id).sort((a, b) => a.dia < b.dia ? 1 : -1)[0];
    const i = el('input', { type: 'number', step: '0.5', min: '0', inputmode: 'decimal', placeholder: ultimo ? String(ultimo.cm) : 'cm' });
    campos[s.id] = i;
    cuerpo.appendChild(el('div', { class: 'campo' }, [el('label', { texto: s.nombre + ' (cm)' }), i]));
  });

  cuerpo.appendChild(el('button', {
    class: 'btn ancho',
    onclick: () => {
      let n = 0;
      SITIOS.forEach((s) => {
        const v = Number(campos[s.id].value);
        if (!v) return;
        const existente = estado.medidas.find((m) => m.dia === hoy && m.sitio === s.id);
        if (existente) existente.cm = v;
        else estado.medidas.push({ dia: hoy, sitio: s.id, cm: v });
        n++;
      });
      if (!n) return avisar('Rellena al menos una medida');
      guardar();
      cerrarHoja();
      refrescar();
      avisar('Medidas guardadas');
    }
  }, 'Guardar'));

  abrirHoja('Registrar medidas', cuerpo);
}

function linea(a, b) {
  if (b == null) return null;
  return el('div', { class: 'linea-dato' }, [el('span', { texto: a }), el('span', { texto: b })]);
}
