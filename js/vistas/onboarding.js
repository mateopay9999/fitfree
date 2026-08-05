/* Primera configuración: los datos mínimos para calcular tus objetivos. */

import { estado, guardar } from '../datos.js';
import { el, avisar, num } from '../ui.js';
import { ACTIVIDADES, METAS, calcularPlan } from '../calculos.js';
import { refrescar } from '../nav.js';

let paso = 1;
const borrador = {
  nombre: '', edad: null, sexo: 'hombre', alturaCm: null, pesoKg: null,
  pesoObjetivo: null, meta: 'perder', actividad: 'ligero', ritmo: 0.5
};

export function vista() {
  const c = el('div');
  c.appendChild(el('div', { class: 'seccion' }, [
    el('div', null, [
      el('h1', { texto: paso === 3 ? 'Tu plan' : 'Bienvenido a MateoFit' }),
      el('p', { class: 'sub', texto: 'Paso ' + paso + ' de 3' })
    ])
  ]));

  if (paso === 1) c.appendChild(paso1());
  else if (paso === 2) c.appendChild(paso2());
  else c.appendChild(paso3());

  return c;
}

function campo(etiqueta, ayuda, control) {
  return el('div', { class: 'campo' }, [
    el('label', { texto: etiqueta }),
    ayuda ? el('p', { class: 'ayuda', texto: ayuda }) : null,
    control
  ]);
}

function entrada(tipo, valor, alCambiar, extra) {
  const i = el('input', Object.assign({ type: tipo, value: valor == null ? '' : valor }, extra || {}));
  i.addEventListener('input', () => alCambiar(i.value));
  return i;
}

/* --------------------------------------------------------------- Paso 1 */

function paso1() {
  const err = el('p', { class: 'error-txt' });

  const caja = el('div', { class: 'tarjeta' }, [
    campo('¿Cómo te llamas?', null,
      entrada('text', borrador.nombre, (v) => { borrador.nombre = v; }, { placeholder: 'Mateo' })),

    campo('Edad', null,
      entrada('number', borrador.edad, (v) => { borrador.edad = Number(v); }, { min: '14', max: '100', placeholder: '28' })),

    campo('Sexo', 'Las fórmulas de metabolismo dan resultados distintos por la diferencia media de masa muscular. Es una estimación de población, no una etiqueta.',
      selector([
        { id: 'hombre', nombre: 'Hombre' },
        { id: 'mujer', nombre: 'Mujer' }
      ], borrador.sexo, (v) => { borrador.sexo = v; })),

    el('div', { class: 'fila' }, [
      campo('Altura (cm)', null,
        entrada('number', borrador.alturaCm, (v) => { borrador.alturaCm = Number(v); }, { placeholder: '178' })),
      campo('Peso actual (kg)', null,
        entrada('number', borrador.pesoKg, (v) => { borrador.pesoKg = Number(v); }, { step: '0.1', placeholder: '75' }))
    ]),
    err
  ]);

  return el('div', null, [
    caja,
    el('button', {
      class: 'btn ancho',
      onclick: () => {
        err.textContent = '';
        if (!borrador.nombre.trim()) return (err.textContent = 'Escribe tu nombre.');
        if (!borrador.edad || borrador.edad < 14 || borrador.edad > 100) return (err.textContent = 'Pon una edad entre 14 y 100.');
        if (!borrador.alturaCm || borrador.alturaCm < 120 || borrador.alturaCm > 230) return (err.textContent = 'Pon una altura entre 120 y 230 cm.');
        if (!borrador.pesoKg || borrador.pesoKg < 30 || borrador.pesoKg > 300) return (err.textContent = 'Pon un peso entre 30 y 300 kg.');
        paso = 2;
        refrescar();
      }
    }, 'Continuar')
  ]);
}

/* --------------------------------------------------------------- Paso 2 */

function paso2() {
  const cajaRitmo = el('div');

  function pintarRitmo() {
    cajaRitmo.textContent = '';
    if (borrador.meta === 'mantener') return;
    const opciones = borrador.meta === 'ganar'
      ? [{ id: 0.25, nombre: 'Lento (0,25 kg/sem)' }, { id: 0.5, nombre: 'Normal (0,5 kg/sem)' }]
      : [{ id: 0.25, nombre: 'Suave (0,25 kg/sem)' }, { id: 0.5, nombre: 'Normal (0,5 kg/sem)' }, { id: 0.75, nombre: 'Rápido (0,75 kg/sem)' }];
    cajaRitmo.appendChild(campo('Ritmo', 'Más rápido no siempre es mejor: se pierde más músculo y se aguanta peor.',
      selector(opciones, borrador.ritmo, (v) => { borrador.ritmo = Number(v); })));
  }

  const caja = el('div', { class: 'tarjeta' }, [
    campo('¿Qué quieres conseguir?', null,
      selector(METAS.map((m) => ({ id: m.id, nombre: m.nombre })), borrador.meta, (v) => {
        borrador.meta = v;
        if (v === 'mantener') borrador.ritmo = 0;
        else if (!borrador.ritmo) borrador.ritmo = 0.5;
        pintarRitmo();
      })),
    campo('Peso objetivo (kg)', 'Orientativo. Puedes cambiarlo cuando quieras.',
      entrada('number', borrador.pesoObjetivo, (v) => { borrador.pesoObjetivo = Number(v); }, { step: '0.1', placeholder: '70' })),
    cajaRitmo,
    campo('Nivel de actividad', 'Cuenta tu vida entera, no solo el gimnasio.',
      selector(ACTIVIDADES.map((a) => ({ id: a.id, nombre: a.nombre + ' · ' + a.desc })), borrador.actividad,
        (v) => { borrador.actividad = v; }, true))
  ]);

  pintarRitmo();

  return el('div', null, [
    caja,
    el('div', { class: 'fila' }, [
      el('button', { class: 'btn secundario', onclick: () => { paso = 1; refrescar(); } }, 'Atrás'),
      el('button', { class: 'btn', onclick: () => { paso = 3; refrescar(); } }, 'Ver mi plan')
    ])
  ]);
}

/* --------------------------------------------------------------- Paso 3 */

function paso3() {
  const plan = calcularPlan(borrador);

  const avisosNodo = el('div');
  plan.avisos.forEach((a) => {
    avisosNodo.appendChild(el('div', { class: 'pista-caja alerta' }, [el('span', { texto: '⚠️' }), el('div', { texto: a })]));
  });

  const detalle = el('div', { class: 'tarjeta' }, [
    el('h3', { texto: 'De dónde sale este número' }),
    linea('Metabolismo basal', num(plan.basal) + ' kcal'),
    linea('Gasto total estimado', num(plan.gasto) + ' kcal'),
    linea('Ajuste por tu objetivo', (plan.ajuste >= 0 ? '+' : '') + num(plan.ajuste) + ' kcal'),
    linea('Fórmula', plan.metodo),
    el('p', { class: 'ayuda', style: 'margin-top:10px', texto: 'Es una estimación de partida. Si en 2-3 semanas la báscula no se mueve como esperas, se ajusta. No es una verdad absoluta ni consejo médico.' })
  ]);

  return el('div', null, [
    el('div', { class: 'tarjeta', style: 'text-align:center' }, [
      el('div', { style: 'font-size:2.6rem;font-weight:700;letter-spacing:-.03em', texto: num(plan.kcal) }),
      el('div', { class: 'anillo-eti', texto: 'kcal al día' }),
      el('div', { style: 'display:flex;gap:16px;justify-content:center;margin-top:16px;flex-wrap:wrap' }, [
        macroChip('Proteína', plan.prote, 'var(--prote)'),
        macroChip('Carbos', plan.carbs, 'var(--carbo)'),
        macroChip('Grasa', plan.grasa, 'var(--grasa)')
      ])
    ]),
    avisosNodo,
    detalle,
    el('div', { class: 'fila' }, [
      el('button', { class: 'btn secundario', onclick: () => { paso = 2; refrescar(); } }, 'Atrás'),
      el('button', { class: 'btn', onclick: () => guardarPerfil(plan) }, 'Empezar')
    ])
  ]);
}

function macroChip(nombre, gramos, color) {
  return el('div', { style: 'text-align:center' }, [
    el('div', { style: 'font-size:1.25rem;font-weight:700;color:' + color, texto: gramos + ' g' }),
    el('div', { class: 'anillo-eti', texto: nombre })
  ]);
}

function linea(a, b) {
  return el('div', { class: 'linea-dato' }, [el('span', { texto: a }), el('span', { texto: b })]);
}

function guardarPerfil(plan) {
  estado.perfil = {
    nombre: borrador.nombre.trim(),
    edad: borrador.edad,
    sexo: borrador.sexo,
    alturaCm: borrador.alturaCm,
    pesoKg: borrador.pesoKg,
    pesoObjetivo: borrador.pesoObjetivo || null,
    meta: borrador.meta,
    actividad: borrador.actividad,
    ritmo: borrador.ritmo
  };
  estado.objetivos = plan;
  estado.pesos.push({ dia: new Date().toISOString().slice(0, 10), kg: borrador.pesoKg, grasa: null });
  guardar();
  avisar('¡Listo, ' + estado.perfil.nombre + '!');
  paso = 1;
  refrescar();
}

/* -------------------------------------------------------------- Selector */

function selector(opciones, valor, alElegir, vertical) {
  const caja = el('div', { class: 'chips', style: vertical ? 'flex-direction:column' : '' });
  opciones.forEach((o) => {
    const b = el('button', {
      class: 'chip' + (String(o.id) === String(valor) ? ' activo' : ''),
      type: 'button',
      'aria-pressed': String(String(o.id) === String(valor)),
      style: vertical ? 'width:100%;justify-content:flex-start' : '',
      onclick: () => {
        valor = o.id;
        Array.from(caja.children).forEach((ch) => {
          ch.classList.remove('activo');
          ch.setAttribute('aria-pressed', 'false');
        });
        b.classList.add('activo');
        b.setAttribute('aria-pressed', 'true');
        alElegir(o.id);
      }
    }, o.nombre);
    caja.appendChild(b);
  });
  return caja;
}
