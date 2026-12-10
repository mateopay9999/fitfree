/* Más: perfil, objetivos, tema, copia de seguridad. */

import { estado, guardar, exportarJSON, importarJSON, borrarTodo, pesoActual, hoyISO } from '../datos.js';
import { el, vaciar, avisar, abrirHoja, cerrarHoja, confirmar, num } from '../ui.js';
import { ACTIVIDADES, METAS, calcularPlan } from '../calculos.js';
import { refrescar } from '../nav.js';
import * as bloqueo from '../bloqueo.js';
import * as nube from '../nube.js';

export function vista() {
  const c = el('div');
  c.appendChild(el('div', { class: 'seccion' }, [el('h1', { texto: 'Más' })]));

  const p = estado.perfil;
  const o = estado.objetivos;

  /* Resumen del plan */
  c.appendChild(el('div', { class: 'tarjeta' }, [
    el('h2', { texto: 'Tu plan' }),
    linea('Calorías', num(o.kcal) + ' kcal'),
    linea('Proteína', o.prote + ' g'),
    linea('Carbohidratos', o.carbs + ' g'),
    linea('Grasa', o.grasa + ' g'),
    linea('Agua', num(o.agua) + ' ml'),
    linea('Método', o.manual ? 'Ajustado a mano' : o.metodo),
    linea('Calculado el', o.fecha),
    el('div', { class: 'fila', style: 'margin-top:14px' }, [
      el('button', { class: 'btn secundario', onclick: abrirPerfil }, 'Editar perfil'),
      el('button', { class: 'btn secundario', onclick: abrirObjetivos }, 'Ajustar a mano')
    ])
  ]));

  /* Ajustes */
  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Ajustes' })]));

  c.appendChild(el('div', { class: 'tarjeta' }, [
    el('div', { class: 'campo' }, [
      el('label', { texto: 'Tema' }),
      selectorTema()
    ]),
    interruptor(
      'Sumar las calorías del ejercicio',
      'Si lo activas, lo que quemas entrenando se añade a lo que puedes comer. Está apagado a propósito: esas calorías son la estimación menos fiable de cualquier app y es fácil comerse de más.',
      estado.ajustes.devolverKcalEjercicio,
      (v) => { estado.ajustes.devolverKcalEjercicio = v; guardar(); refrescar(); }
    )
  ]));

  /* Cuenta y sincronización */
  if (nube.hayNube()) {
    c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Tu cuenta' })]));

    const caja = el('div', { class: 'tarjeta' }, [
      el('p', { class: 'ayuda', texto: 'Cargando…' })
    ]);
    c.appendChild(caja);

    nube.usuario().then((u) => {
      vaciar(caja);
      if (!u) {
        caja.appendChild(el('p', { class: 'ayuda', texto: 'No has entrado con ninguna cuenta.' }));
        return;
      }
      caja.appendChild(linea('Cuenta', u.email || '—'));
      caja.appendChild(el('p', { class: 'ayuda', texto: 'Tus datos se guardan en este dispositivo y se copian a la nube, así los tienes igual en el móvil y en el ordenador.' }));

      caja.appendChild(el('button', {
        class: 'btn secundario ancho',
        onclick: (ev) => {
          const b = ev.currentTarget;
          b.disabled = true; b.textContent = 'Sincronizando…';
          nube.sincronizar()
            .then((r) => { avisar(r && r.hecho === 'nada-que-hacer' ? 'Ya estaba al día' : 'Sincronizado'); refrescar(); })
            .catch(() => { avisar('No se pudo sincronizar'); b.disabled = false; b.textContent = 'Sincronizar ahora'; });
        }
      }, 'Sincronizar ahora'));

      caja.appendChild(el('button', {
        class: 'btn peligro ancho',
        onclick: () => confirmar(
          'Cerrar sesión',
          'Se subirá lo que quede pendiente y luego se borrarán los datos de ESTE dispositivo. Siguen en la nube: vuelven al entrar otra vez.',
          'Cerrar sesión',
          () => {
            nube.salir()
              .then(() => location.reload())
              .catch((e) => { console.error(e); avisar('No se pudo cerrar sesión'); });
          }
        )
      }, 'Cerrar sesión'));
    }).catch(() => {
      vaciar(caja);
      caja.appendChild(el('p', { class: 'ayuda', texto: 'Sin conexión. FitFree sigue funcionando con los datos de este dispositivo.' }));
    });
  }

  /* Bloqueo */
  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Contraseña' })]));

  const hay = bloqueo.hayContrasena();
  const filas = [
    linea('Estado', hay ? 'Puesta' : 'Sin contraseña'),
    el('p', { class: 'ayuda', texto: hay
      ? 'FitFree te pedirá la contraseña cada vez que la abras.'
      : 'Puedes pedir una contraseña al abrir la app, para que nadie que coja tu móvil vea tu diario.' }),
    el('button', {
      class: 'btn secundario ancho',
      onclick: () => { abrirHoja(hay ? 'Cambiar contraseña' : 'Poner contraseña',
        bloqueo.formulario(() => { cerrarHoja(); refrescar(); })); }
    }, hay ? 'Cambiar o quitar' : 'Poner contraseña')
  ];

  if (hay) {
    filas.push(el('button', {
      class: 'btn secundario ancho',
      onclick: () => { bloqueo.bloquear(); refrescar(); }
    }, 'Bloquear ahora'));
  }

  filas.push(el('p', { class: 'ayuda', texto: 'Qué protege y qué no: tapa la app, pero no cifra tus datos, que siguen guardados en claro en este navegador. Y el código de FitFree es público, así que no es seguridad de verdad. Para eso haría falta un servidor con cuentas.' }));

  c.appendChild(el('div', { class: 'tarjeta' }, filas));

  /* Datos */
  c.appendChild(el('div', { class: 'seccion' }, [el('h2', { texto: 'Tus datos' })]));

  c.appendChild(el('div', { class: 'tarjeta' }, [
    el('div', { class: 'pista-caja alerta' }, [
      el('span', { texto: '⚠️' }),
      el('div', { texto: 'Todo se guarda SOLO en este navegador. Si borras los datos de navegación o cambias de ordenador, se pierde. Exporta de vez en cuando: el archivo es tuyo.' })
    ]),
    el('button', { class: 'btn ancho', style: 'margin-bottom:8px', onclick: exportar }, '⬇️ Exportar copia (JSON)'),
    el('button', { class: 'btn secundario ancho', style: 'margin-bottom:8px', onclick: exportarCSV }, '📄 Exportar diario (CSV)'),
    el('button', { class: 'btn secundario ancho', onclick: importar }, '⬆️ Importar copia')
  ]));

  c.appendChild(el('div', { class: 'tarjeta' }, [
    el('h3', { texto: 'Cuánto llevas registrado' }),
    linea('Días con comida', String(Object.keys(estado.dias).filter((d) => {
      const dd = estado.dias[d];
      return Object.values(dd.comidas).some((l) => l.length);
    }).length)),
    linea('Alimentos propios', String(estado.misAlimentos.length)),
    linea('Entrenos', String(estado.entrenos.filter((e) => e.estado !== 'activo').length)),
    linea('Registros de peso', String(estado.pesos.length))
  ]));

  c.appendChild(el('button', {
    class: 'btn peligro ancho', style: 'margin-top:8px',
    onclick: () => confirmar('Borrar todo',
      'Se borrará TODO: comidas, entrenos, peso, alimentos propios y tu perfil. No se puede deshacer. Si no has exportado una copia, hazlo antes.',
      'Borrar todo', () => {
        borrarTodo();
        location.reload();
      })
  }, 'Borrar todos mis datos'));

  /* Aviso */
  c.appendChild(el('div', { class: 'tarjeta', style: 'margin-top:22px' }, [
    el('h3', { texto: 'Un recordatorio importante' }),
    el('p', { class: 'ayuda', texto: 'FitFree calcula estimaciones a partir de fórmulas generales. No sabe nada de tu historial médico, tu analítica ni tu metabolismo real. No sustituye a un médico ni a un dietista-nutricionista, y no debe usarse para tratar ninguna condición de salud.' }),
    el('p', { class: 'ayuda', texto: 'Si notas que contar calorías te está generando ansiedad o una relación difícil con la comida, para y habla con un profesional. La app es una herramienta, no un juez.' })
  ]));

  c.appendChild(el('p', { class: 'ayuda', style: 'text-align:center;margin-top:20px', texto: 'FitFree · funciona sin conexión · tus datos no salen de aquí' }));

  return c;
}

function linea(a, b) {
  return el('div', { class: 'linea-dato' }, [el('span', { texto: a }), el('span', { texto: b })]);
}

/* ------------------------------------------------------------------- Tema */

function selectorTema() {
  const opciones = [{ id: 'auto', n: 'Automático' }, { id: 'light', n: 'Claro' }, { id: 'dark', n: 'Oscuro' }];
  const caja = el('div', { class: 'chips' });
  opciones.forEach((o) => {
    caja.appendChild(el('button', {
      class: 'chip' + (estado.ajustes.tema === o.id ? ' activo' : ''),
      onclick: () => {
        estado.ajustes.tema = o.id;
        guardar();
        aplicarTema();
        refrescar();
      }
    }, o.n));
  });
  return caja;
}

export function aplicarTema() {
  const t = estado.ajustes.tema;
  if (t === 'auto') document.documentElement.removeAttribute('data-tema');
  else document.documentElement.setAttribute('data-tema', t);
}

function interruptor(titulo, ayuda, valor, alCambiar) {
  const btn = el('button', {
    class: 'chip' + (valor ? ' activo' : ''),
    'aria-pressed': String(valor),
    onclick: () => {
      valor = !valor;
      btn.className = 'chip' + (valor ? ' activo' : '');
      btn.setAttribute('aria-pressed', String(valor));
      btn.textContent = valor ? 'Activado' : 'Desactivado';
      alCambiar(valor);
    }
  }, valor ? 'Activado' : 'Desactivado');

  return el('div', { class: 'campo' }, [
    el('label', { texto: titulo }),
    el('p', { class: 'ayuda', texto: ayuda }),
    btn
  ]);
}

/* ---------------------------------------------------------------- Perfil */

function abrirPerfil() {
  const p = Object.assign({}, estado.perfil);

  const iEdad = el('input', { type: 'number', value: String(p.edad), min: '14', max: '100' });
  const iAltura = el('input', { type: 'number', value: String(p.alturaCm) });
  const iPeso = el('input', { type: 'number', step: '0.1', value: String(pesoActual() || p.pesoKg) });
  const iObjetivo = el('input', { type: 'number', step: '0.1', value: p.pesoObjetivo ? String(p.pesoObjetivo) : '' });

  const selMeta = el('select');
  METAS.forEach((m) => {
    const o = el('option', { value: m.id, texto: m.nombre });
    if (m.id === p.meta) o.selected = true;
    selMeta.appendChild(o);
  });

  const selAct = el('select');
  ACTIVIDADES.forEach((a) => {
    const o = el('option', { value: a.id, texto: a.nombre + ' — ' + a.desc });
    if (a.id === p.actividad) o.selected = true;
    selAct.appendChild(o);
  });

  const selRitmo = el('select');
  [0.25, 0.5, 0.75].forEach((r) => {
    const o = el('option', { value: String(r), texto: r.toString().replace('.', ',') + ' kg por semana' });
    if (r === p.ritmo) o.selected = true;
    selRitmo.appendChild(o);
  });

  abrirHoja('Editar perfil', el('div', null, [
    el('div', { class: 'fila' }, [
      el('div', { class: 'campo' }, [el('label', { texto: 'Edad' }), iEdad]),
      el('div', { class: 'campo' }, [el('label', { texto: 'Altura (cm)' }), iAltura])
    ]),
    el('div', { class: 'fila' }, [
      el('div', { class: 'campo' }, [el('label', { texto: 'Peso (kg)' }), iPeso]),
      el('div', { class: 'campo' }, [el('label', { texto: 'Objetivo (kg)' }), iObjetivo])
    ]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Meta' }), selMeta]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Actividad' }), selAct]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Ritmo' }), selRitmo]),
    el('div', { class: 'pista-caja gris' }, [
      el('span', { texto: '🔄' }),
      el('div', { texto: 'Al guardar se recalculan tus calorías y macros con los datos nuevos.' })
    ]),
    el('button', {
      class: 'btn ancho',
      onclick: () => {
        estado.perfil = Object.assign(estado.perfil, {
          edad: Number(iEdad.value) || p.edad,
          alturaCm: Number(iAltura.value) || p.alturaCm,
          pesoKg: Number(iPeso.value) || p.pesoKg,
          pesoObjetivo: iObjetivo.value ? Number(iObjetivo.value) : null,
          meta: selMeta.value,
          actividad: selAct.value,
          ritmo: Number(selRitmo.value)
        });
        const plan = calcularPlan(estado.perfil);
        estado.objetivos = plan;
        guardar();
        cerrarHoja();
        refrescar();
        avisar('Plan actualizado: ' + num(plan.kcal) + ' kcal');
        if (plan.avisos.length) setTimeout(() => avisar(plan.avisos[0]), 1200);
      }
    }, 'Guardar y recalcular')
  ]));
}

/* ------------------------------------------------------------- Objetivos */

function abrirObjetivos() {
  const o = estado.objetivos;
  const iKcal = el('input', { type: 'number', value: String(o.kcal), min: '800' });
  const iP = el('input', { type: 'number', value: String(o.prote) });
  const iC = el('input', { type: 'number', value: String(o.carbs) });
  const iG = el('input', { type: 'number', value: String(o.grasa) });
  const aviso = el('p', { class: 'ayuda' });

  function comprobar() {
    const suma = (Number(iP.value) || 0) * 4 + (Number(iC.value) || 0) * 4 + (Number(iG.value) || 0) * 9;
    const kcal = Number(iKcal.value) || 0;
    const dif = Math.round(suma - kcal);
    aviso.textContent = 'Tus macros suman ' + num(Math.round(suma)) + ' kcal' +
      (Math.abs(dif) > 50 ? ' — son ' + Math.abs(dif) + ' kcal ' + (dif > 0 ? 'más' : 'menos') + ' que tu objetivo.' : ' — cuadra bien.');
  }
  [iKcal, iP, iC, iG].forEach((i) => i.addEventListener('input', comprobar));
  comprobar();

  abrirHoja('Ajustar a mano', el('div', null, [
    el('div', { class: 'pista-caja alerta' }, [
      el('span', { texto: '⚠️' }),
      el('div', { texto: 'Si pones números a mano, dejo de recalcularlos por ti. Bajar mucho de tu cálculo automático no acelera nada bueno.' })
    ]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Calorías' }), iKcal]),
    el('div', { class: 'fila' }, [
      el('div', { class: 'campo' }, [el('label', { texto: 'Proteína (g)' }), iP]),
      el('div', { class: 'campo' }, [el('label', { texto: 'Carbos (g)' }), iC])
    ]),
    el('div', { class: 'campo' }, [el('label', { texto: 'Grasa (g)' }), iG]),
    aviso,
    el('button', {
      class: 'btn ancho',
      onclick: () => {
        const kcal = Number(iKcal.value);
        if (!kcal || kcal < 800) return avisar('Pon al menos 800 kcal');
        estado.objetivos = Object.assign({}, o, {
          kcal: kcal,
          prote: Number(iP.value) || 0,
          carbs: Number(iC.value) || 0,
          grasa: Number(iG.value) || 0,
          manual: true,
          fecha: hoyISO()
        });
        guardar();
        cerrarHoja();
        refrescar();
        avisar('Objetivos guardados');
      }
    }, 'Guardar')
  ]));
}

/* ----------------------------------------------------------- Exportaciones */

function descargar(nombre, contenido, tipo) {
  const blob = new Blob([contenido], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = el('a', { href: url, download: nombre });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportar() {
  descargar('fitfree-' + hoyISO() + '.json', exportarJSON(), 'application/json');
  avisar('Copia descargada');
}

function exportarCSV() {
  const filas = [['fecha', 'comida', 'alimento', 'gramos', 'kcal', 'proteina_g', 'carbos_g', 'grasa_g']];
  Object.keys(estado.dias).sort().forEach((fecha) => {
    const d = estado.dias[fecha];
    Object.keys(d.comidas).forEach((comida) => {
      d.comidas[comida].forEach((e) => {
        filas.push([fecha, comida, e.nombre, Math.round(e.g), Math.round(e.kcal),
          e.p.toFixed(1), e.c.toFixed(1), e.f.toFixed(1)]);
      });
    });
  });
  if (filas.length === 1) return avisar('Todavía no hay comidas registradas');
  const csv = filas.map((f) => f.map((v) => {
    const s = String(v);
    return s.indexOf(';') !== -1 || s.indexOf('"') !== -1 ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(';')).join('\n');
  descargar('fitfree-diario-' + hoyISO() + '.csv', '﻿' + csv, 'text/csv;charset=utf-8');
  avisar('Diario descargado');
}

function importar() {
  const input = el('input', { type: 'file', accept: '.json,application/json' });
  input.addEventListener('change', () => {
    const f = input.files[0];
    if (!f) return;
    const lector = new FileReader();
    lector.onload = () => {
      let datos;
      try {
        datos = JSON.parse(String(lector.result));
      } catch (e) {
        return avisar('Ese archivo no es un JSON válido');
      }
      const dias = datos.dias ? Object.keys(datos.dias).length : 0;
      const entrenos = datos.entrenos ? datos.entrenos.length : 0;
      confirmar('Importar copia',
        'El archivo tiene ' + dias + ' días registrados y ' + entrenos + ' entrenos. Al importar se REEMPLAZAN todos tus datos actuales.',
        'Importar', () => {
          try {
            importarJSON(String(lector.result));
            avisar('Datos importados');
            location.reload();
          } catch (e) {
            avisar('No se pudo importar: ' + e.message);
          }
        });
    };
    lector.readAsText(f);
  });
  input.click();
}
