/* Ejercicios y rutinas.
 *
 * Instrucciones escritas desde cero, cortas y prácticas. No son una prescripción:
 * si algo te duele (dolor, no esfuerzo), para y consulta con un profesional.
 */

export const EJERCICIOS = [
  // Empuje (pecho, hombro, tríceps)
  { id: 'p1', n: 'Press de banca con barra', musculo: 'Pecho', tipo: 'empuje', equipo: 'Barra',
    ins: 'Tumbado, escápulas juntas y pies firmes. Baja la barra al esternón controlando y empuja sin bloquear de golpe.' },
  { id: 'p2', n: 'Press de banca con mancuernas', musculo: 'Pecho', tipo: 'empuje', equipo: 'Mancuernas',
    ins: 'Permite más recorrido que la barra. Baja hasta notar estiramiento en el pecho, sin forzar el hombro.' },
  { id: 'p3', n: 'Press inclinado con mancuernas', musculo: 'Pecho superior', tipo: 'empuje', equipo: 'Mancuernas',
    ins: 'Banco a 30-45°. Más inclinación no es más pecho superior: es más hombro.' },
  { id: 'p4', n: 'Press militar', musculo: 'Hombro', tipo: 'empuje', equipo: 'Barra',
    ins: 'De pie, abdomen apretado para no arquear la espalda. Empuja sobre la cabeza, no por delante.' },
  { id: 'p5', n: 'Press de hombro con mancuernas', musculo: 'Hombro', tipo: 'empuje', equipo: 'Mancuernas',
    ins: 'Sentado con respaldo si te cuesta mantener la postura. Codos ligeramente adelantados.' },
  { id: 'p6', n: 'Elevaciones laterales', musculo: 'Hombro lateral', tipo: 'empuje', equipo: 'Mancuernas',
    ins: 'Peso ligero y control. Sube hasta la altura del hombro guiando con el codo, no con la muñeca.' },
  { id: 'p7', n: 'Fondos en paralelas', musculo: 'Pecho y tríceps', tipo: 'empuje', equipo: 'Peso corporal',
    ins: 'Inclínate hacia delante para pecho, vertical para tríceps. Baja solo hasta donde controles.' },
  { id: 'p8', n: 'Extensión de tríceps en polea', musculo: 'Tríceps', tipo: 'empuje', equipo: 'Polea',
    ins: 'Codos pegados al cuerpo y quietos. Solo se mueve el antebrazo.' },
  { id: 'p9', n: 'Extensión de tríceps sobre la cabeza', musculo: 'Tríceps', tipo: 'empuje', equipo: 'Mancuernas',
    ins: 'Estira bien el tríceps arriba. Si molesta el codo, reduce recorrido y peso.' },
  { id: 'p10', n: 'Flexiones', musculo: 'Pecho', tipo: 'empuje', equipo: 'Peso corporal',
    ins: 'Cuerpo en línea recta, sin arquear la lumbar. Manos algo más anchas que los hombros.' },

  // Tirón (espalda, bíceps)
  { id: 't1', n: 'Dominadas', musculo: 'Espalda', tipo: 'tiron', equipo: 'Peso corporal',
    ins: 'Empieza desde brazos estirados. Piensa en llevar los codos al bolsillo, no en subir la barbilla.' },
  { id: 't2', n: 'Jalón al pecho', musculo: 'Espalda', tipo: 'tiron', equipo: 'Polea',
    ins: 'Pecho arriba y sin balanceo. Baja la barra al pecho, nunca detrás de la nuca.' },
  { id: 't3', n: 'Remo con barra', musculo: 'Espalda', tipo: 'tiron', equipo: 'Barra',
    ins: 'Tronco inclinado unos 45°, espalda neutra. Lleva la barra al ombligo.' },
  { id: 't4', n: 'Remo con mancuerna a una mano', musculo: 'Espalda', tipo: 'tiron', equipo: 'Mancuernas',
    ins: 'Apoya rodilla y mano en el banco. Tira con la espalda, sin girar el tronco.' },
  { id: 't5', n: 'Remo en polea sentado', musculo: 'Espalda', tipo: 'tiron', equipo: 'Polea',
    ins: 'Sin echar el cuerpo atrás. Junta las escápulas al final del movimiento.' },
  { id: 't6', n: 'Face pull', musculo: 'Hombro posterior', tipo: 'tiron', equipo: 'Polea',
    ins: 'Muy útil para el equilibrio del hombro si haces mucho press. Peso ligero, mucho control.' },
  { id: 't7', n: 'Curl con barra', musculo: 'Bíceps', tipo: 'tiron', equipo: 'Barra',
    ins: 'Codos quietos a los lados. Si necesitas balancearte, es demasiado peso.' },
  { id: 't8', n: 'Curl con mancuernas', musculo: 'Bíceps', tipo: 'tiron', equipo: 'Mancuernas',
    ins: 'Puedes alternar brazos. Gira ligeramente la muñeca al subir.' },
  { id: 't9', n: 'Curl martillo', musculo: 'Bíceps y antebrazo', tipo: 'tiron', equipo: 'Mancuernas',
    ins: 'Palmas enfrentadas todo el recorrido.' },

  // Pierna
  { id: 'l1', n: 'Sentadilla con barra', musculo: 'Cuádriceps y glúteo', tipo: 'pierna', equipo: 'Barra',
    ins: 'Pies a la anchura de los hombros. Baja como si te sentaras, rodillas siguiendo la punta del pie.' },
  { id: 'l2', n: 'Prensa de piernas', musculo: 'Cuádriceps', tipo: 'pierna', equipo: 'Máquina',
    ins: 'No bloquees las rodillas arriba ni despegues la lumbar del respaldo abajo.' },
  { id: 'l3', n: 'Peso muerto rumano', musculo: 'Femoral y glúteo', tipo: 'pierna', equipo: 'Barra',
    ins: 'Rodillas casi rectas, empuja la cadera hacia atrás. Notarás el estiramiento detrás del muslo.' },
  { id: 'l4', n: 'Peso muerto convencional', musculo: 'Cadena posterior', tipo: 'pierna', equipo: 'Barra',
    ins: 'Espalda neutra siempre. Es el ejercicio donde peor sienta la técnica floja: no subas peso con prisa.' },
  { id: 'l5', n: 'Zancadas', musculo: 'Cuádriceps y glúteo', tipo: 'pierna', equipo: 'Mancuernas',
    ins: 'Paso largo, tronco erguido. La rodilla de atrás baja hacia el suelo sin tocarlo.' },
  { id: 'l6', n: 'Sentadilla búlgara', musculo: 'Cuádriceps y glúteo', tipo: 'pierna', equipo: 'Mancuernas',
    ins: 'Pie de atrás sobre un banco. Duele lo justo y trabaja muchísimo con poco peso.' },
  { id: 'l7', n: 'Curl femoral', musculo: 'Femoral', tipo: 'pierna', equipo: 'Máquina',
    ins: 'Movimiento controlado, sin rebotes. Aguanta un instante arriba.' },
  { id: 'l8', n: 'Extensión de cuádriceps', musculo: 'Cuádriceps', tipo: 'pierna', equipo: 'Máquina',
    ins: 'Ajusta el respaldo para que la rodilla quede alineada con el eje de la máquina.' },
  { id: 'l9', n: 'Elevación de gemelos', musculo: 'Gemelos', tipo: 'pierna', equipo: 'Máquina',
    ins: 'Recorrido completo: abajo estira, arriba aguanta un segundo.' },
  { id: 'l10', n: 'Hip thrust', musculo: 'Glúteo', tipo: 'pierna', equipo: 'Barra',
    ins: 'Espalda apoyada en el banco, barbilla metida. Aprieta el glúteo arriba sin arquear la lumbar.' },

  // Core y peso corporal
  { id: 'x1', n: 'Plancha', musculo: 'Core', tipo: 'core', equipo: 'Peso corporal', porTiempo: true,
    ins: 'Cuerpo en línea, glúteo y abdomen apretados. Mejor 30 segundos bien que 2 minutos hundido.' },
  { id: 'x2', n: 'Crunch abdominal', musculo: 'Abdomen', tipo: 'core', equipo: 'Peso corporal',
    ins: 'Sube despegando las escápulas, sin tirar del cuello con las manos.' },
  { id: 'x3', n: 'Elevación de piernas colgado', musculo: 'Abdomen', tipo: 'core', equipo: 'Peso corporal',
    ins: 'Sin balanceo. Si es muy duro, sube las rodillas dobladas.' },
  { id: 'x4', n: 'Burpees', musculo: 'Cuerpo completo', tipo: 'core', equipo: 'Peso corporal',
    ins: 'Ritmo constante mejor que ir a tope y pararse.' },
  { id: 'x5', n: 'Sentadilla sin peso', musculo: 'Piernas', tipo: 'pierna', equipo: 'Peso corporal',
    ins: 'Baja despacio, sube con intención. Ideal para empezar o entrenar en casa.' }
];

/** Rutinas de partida. Son plantillas editables, no un plan cerrado. */
export const PLANTILLAS = [
  { id: 'push', nombre: 'Push (empuje)', desc: 'Pecho, hombro y tríceps',
    ejercicios: ['p1', 'p3', 'p4', 'p6', 'p8', 'p9'] },
  { id: 'pull', nombre: 'Pull (tirón)', desc: 'Espalda y bíceps',
    ejercicios: ['t1', 't3', 't5', 't6', 't7', 't9'] },
  { id: 'legs', nombre: 'Piernas', desc: 'Cuádriceps, femoral y glúteo',
    ejercicios: ['l1', 'l3', 'l5', 'l7', 'l9'] },
  { id: 'torso', nombre: 'Torso', desc: 'Todo el tren superior',
    ejercicios: ['p1', 't2', 'p4', 't3', 'p6', 't7'] },
  { id: 'full', nombre: 'Cuerpo completo', desc: 'Todo en una sesión',
    ejercicios: ['l1', 'p1', 't3', 'p4', 'x1'] },
  { id: 'casa', nombre: 'En casa', desc: 'Sin material',
    ejercicios: ['p10', 'x5', 'l5', 'x1', 'x4'] }
];

export function ejercicioPorId(id) {
  return EJERCICIOS.find((e) => e.id === id) || null;
}

/** Ejercicios agrupados por tipo, para el selector. */
export function porGrupos() {
  const grupos = [
    { id: 'empuje', nombre: 'Empuje' },
    { id: 'tiron', nombre: 'Tirón' },
    { id: 'pierna', nombre: 'Pierna' },
    { id: 'core', nombre: 'Core y cuerpo completo' }
  ];
  return grupos.map((g) => ({
    nombre: g.nombre,
    lista: EJERCICIOS.filter((e) => e.tipo === g.id)
  }));
}
