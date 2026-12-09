/*
 * data.js — Contenido clínico de la aplicación.
 *
 * Aquí vive todo el "conocimiento" de la herramienta, separado del código:
 * emociones, sensaciones corporales, distorsiones cognitivas, preguntas
 * socráticas y recursos de ayuda. Si un profesional quiere revisar o cambiar
 * algún texto, solo tiene que tocar este archivo.
 *
 * Base: Terapia Cognitivo-Conductual (A. T. Beck), registro de pensamientos
 * de siete columnas (C. Padesky) y distorsiones cognitivas (D. Burns).
 */
window.TRIANGULO_DATA = (function () {
  'use strict';

  /* ------------------------------------------------------------------
   * Familias de emociones.
   * Cada familia agrupa emociones parecidas para que sea más fácil
   * ponerle nombre exacto a lo que se siente.
   * ------------------------------------------------------------------ */
  const families = [
    {
      id: 'enfado',
      name: 'Enfado',
      color: 'var(--fam-enfado)',
      function: 'Aparece cuando algo nos parece injusto o bloquea lo que queremos. Nos da energía para poner límites y defender lo que nos importa.',
      emotions: ['Enfado', 'Irritación', 'Frustración', 'Rabia', 'Impaciencia', 'Indignación', 'Resentimiento', 'Celos', 'Envidia']
    },
    {
      id: 'tristeza',
      name: 'Tristeza',
      color: 'var(--fam-tristeza)',
      function: 'Aparece ante una pérdida o una decepción. Nos invita a parar, recogernos y buscar apoyo en otras personas.',
      emotions: ['Tristeza', 'Pena', 'Decepción', 'Desánimo', 'Soledad', 'Nostalgia', 'Vacío', 'Desesperanza', 'Dolor']
    },
    {
      id: 'miedo',
      name: 'Miedo y ansiedad',
      color: 'var(--fam-miedo)',
      function: 'Nos alerta de un peligro, real o imaginado, y prepara al cuerpo para protegerse. Cuando se dispara sin peligro real, se vive como ansiedad.',
      emotions: ['Ansiedad', 'Agobio', 'Preocupación', 'Nerviosismo', 'Inseguridad', 'Inquietud', 'Miedo', 'Pánico']
    },
    {
      id: 'verguenza',
      name: 'Vergüenza y culpa',
      color: 'var(--fam-verguenza)',
      function: 'Surgen cuando sentimos que hemos fallado a nuestros valores o a otras personas. Nos ayudan a reparar y a cuidar nuestras relaciones.',
      emotions: ['Culpa', 'Vergüenza', 'Arrepentimiento', 'Humillación', 'Inferioridad', 'Ridículo']
    },
    {
      id: 'rechazo',
      name: 'Rechazo',
      color: 'var(--fam-rechazo)',
      function: 'Nos aleja de lo que percibimos como dañino o desagradable, tanto en lo físico como en lo moral.',
      emotions: ['Desagrado', 'Asco', 'Desprecio', 'Aversión']
    }
  ];

  /* Emociones neutras o agradables para el paso "¿Cómo te sientes ahora?".
   * El objetivo no es forzar una emoción positiva: basta con que sea
   * más neutra o más llevadera que la del principio. */
  const calmEmotions = [
    'Calma', 'Alivio', 'Aceptación', 'Resignación', 'Tranquilidad', 'Serenidad',
    'Comprensión', 'Esperanza', 'Confianza', 'Gratitud', 'Ilusión', 'Alegría'
  ];

  /* Qué significa cada emoción, en una frase. Ponerle el nombre exacto a
   * lo que sentimos ya reduce su intensidad (Lieberman y cols., 2007), y
   * una definición ayuda a distinguir emociones parecidas. */
  const definitions = {
    'Enfado': 'Malestar ante algo que sientes injusto o que se interpone en lo que quieres.',
    'Irritación': 'Enfado leve y molesto, como un roce que se repite.',
    'Frustración': 'Lo que aparece cuando algo que querías o esperabas no sale.',
    'Rabia': 'Enfado muy intenso, con ganas de explotar o de atacar.',
    'Impaciencia': 'Dificultad para esperar; sientes que todo va demasiado lento.',
    'Indignación': 'Enfado por algo que va contra lo que consideras justo.',
    'Resentimiento': 'Enfado antiguo que vuelve al recordar un daño que no se ha cerrado.',
    'Celos': 'Miedo a perder a alguien importante en favor de otra persona.',
    'Envidia': 'Malestar porque otra persona tiene algo que tú querrías tener.',
    'Tristeza': 'Pesadez y ganas de recogerte ante una pérdida o una decepción.',
    'Pena': 'Tristeza suave, a menudo por algo o alguien que te importa.',
    'Decepción': 'Tristeza porque algo o alguien no ha estado a la altura de lo que esperabas.',
    'Desánimo': 'Falta de fuerzas o de ganas para seguir intentándolo.',
    'Soledad': 'Sentir que te falta compañía o que nadie te entiende de verdad.',
    'Nostalgia': 'Tristeza dulce al echar de menos algo del pasado.',
    'Vacío': 'Sensación de que nada te llena ni tiene mucho sentido ahora.',
    'Desesperanza': 'Sentir que las cosas no van a mejorar hagas lo que hagas.',
    'Dolor': 'Sufrimiento profundo por una herida emocional o una pérdida.',
    'Ansiedad': 'Alerta constante ante algo que podría pasar, aunque no sepas bien qué.',
    'Agobio': 'Sentir que hay más de lo que puedes abarcar y que no llegas.',
    'Preocupación': 'Pensar una y otra vez en algo que podría salir mal.',
    'Nerviosismo': 'Inquietud en el cuerpo ante algo que está a punto de pasar.',
    'Inseguridad': 'Dudar de ti, de tu valor o de si vas a ser capaz.',
    'Inquietud': 'Desasosiego difícil de explicar que no te deja estar en calma.',
    'Miedo': 'Alarma ante un peligro concreto, real o imaginado.',
    'Pánico': 'Miedo muy intenso y repentino, con mucha reacción en el cuerpo.',
    'Culpa': 'Malestar por algo que hiciste, o dejaste de hacer, y que va contra tus valores.',
    'Vergüenza': 'Sentir que hay algo malo en ti y querer esconderte de la mirada de los demás.',
    'Arrepentimiento': 'Desear haber actuado de otra manera en algo que ya pasó.',
    'Humillación': 'Sentir que te han rebajado o dejado en evidencia delante de otras personas.',
    'Inferioridad': 'Sentir que vales menos que los demás.',
    'Ridículo': 'Sentir que has quedado mal y que los demás se ríen o te juzgan.',
    'Desagrado': 'Rechazo suave hacia algo que no te gusta.',
    'Asco': 'Rechazo intenso, físico o moral, con ganas de apartarte.',
    'Desprecio': 'Sentir que alguien está por debajo de ti o no merece tu respeto.',
    'Aversión': 'Rechazo fuerte y duradero hacia algo o alguien.',
    'Calma': 'El cuerpo y la mente bajan el ritmo.',
    'Alivio': 'Se suelta un peso que llevabas encima.',
    'Aceptación': 'Dejar de pelear con lo que no puedes cambiar.',
    'Resignación': 'Asumir algo que no te gusta, sin seguir luchando contra ello.',
    'Tranquilidad': 'Sensación de que, por ahora, todo está en orden.',
    'Serenidad': 'Calma profunda que te permite mirar las cosas con claridad.',
    'Comprensión': 'Entender mejor lo que pasa, o a la otra persona.',
    'Esperanza': 'Confiar en que las cosas pueden ir a mejor.',
    'Confianza': 'Sentir que puedes con ello o que puedes contar con alguien.',
    'Gratitud': 'Reconocer algo bueno que tienes o que has recibido.',
    'Ilusión': 'Ganas de algo que está por venir.',
    'Alegría': 'Bienestar que se nota en el cuerpo y en las ganas de compartir.'
  };

  /* Sensaciones físicas frecuentes. Notar el cuerpo ayuda a identificar
   * la emoción antes de que llegue el pensamiento. */
  const bodySensations = [
    'Tensión en hombros o cuello', 'Mandíbula apretada', 'Nudo en el estómago',
    'Opresión en el pecho', 'Corazón acelerado', 'Respiración rápida',
    'Nudo en la garganta', 'Calor en la cara', 'Ganas de llorar',
    'Pesadez o cansancio', 'Inquietud, no poder parar', 'Dolor de cabeza'
  ];

  /* Reacciones habituales. La acción es el reflejo de cómo nos sentimos:
   * no es lo que queremos cambiar directamente, pero nos dice mucho. */
  const actions = [
    'Contestar mal o discutir', 'Aislarme', 'Evitar la situación', 'Quejarme',
    'Darle vueltas sin parar', 'Refugiarme en el móvil', 'Dejar las cosas a medias',
    'Comer sin hambre', 'Llorar', 'Hacer como si nada', 'Irme o alejarme', 'Pedir ayuda'
  ];

  /* ------------------------------------------------------------------
   * Distorsiones cognitivas (adaptadas de D. Burns, 1980).
   * Son "trampas" en las que cae cualquier mente cuando hay emociones
   * intensas. Reconocerlas ayuda a tomar distancia del pensamiento.
   * ------------------------------------------------------------------ */
  const distortions = [
    {
      id: 'todo-nada',
      name: 'Todo o nada',
      short: 'Ver las cosas en blanco o negro, sin términos medios. Si no es perfecto, es un fracaso.',
      example: '«Si no lo hago perfecto, no vale para nada.»',
      question: '¿Hay algún punto intermedio entre los dos extremos?'
    },
    {
      id: 'generalizar',
      name: 'Generalizar',
      short: 'Sacar una conclusión general a partir de un solo hecho. Aparecen palabras como «siempre», «nunca», «todo» o «nadie».',
      example: '«Siempre me sale todo mal.»',
      question: '¿De verdad pasa siempre? ¿Recuerdo alguna vez en la que no fue así?'
    },
    {
      id: 'filtro',
      name: 'Filtro mental',
      short: 'Fijarse solo en lo negativo y dejar fuera todo lo demás.',
      example: 'Recibir diez comentarios buenos y uno malo, y pensar solo en el malo.',
      question: '¿Qué estoy dejando fuera de la foto?'
    },
    {
      id: 'descalificar',
      name: 'Quitar valor a lo positivo',
      short: 'Restar importancia a lo que sale bien, como si no contara.',
      example: '«Me ha salido bien, pero ha sido suerte.»',
      question: 'Si le pasara a otra persona, ¿también diría que no cuenta?'
    },
    {
      id: 'leer-mente',
      name: 'Leer la mente',
      short: 'Dar por hecho lo que otras personas piensan o sienten, sin comprobarlo.',
      example: '«Seguro que piensa que soy un desastre.»',
      question: '¿Cómo sé lo que piensa? ¿Hay otras explicaciones posibles?'
    },
    {
      id: 'adivinar',
      name: 'Adivinar el futuro',
      short: 'Predecir que las cosas saldrán mal, como si ya fuera un hecho.',
      example: '«Va a salir fatal, ya lo sé.»',
      question: '¿Qué es lo más probable que pase, y no solo lo peor?'
    },
    {
      id: 'catastrofizar',
      name: 'Catastrofizar',
      short: 'Imaginar lo peor y sentir que sería insoportable.',
      example: '«Si me equivoco, será un desastre del que no podré recuperarme.»',
      question: 'Si pasara lo peor, ¿cómo lo afrontaría? ¿Lo veré igual dentro de un año?'
    },
    {
      id: 'emocional',
      name: 'Razonamiento emocional',
      short: 'Tomar lo que sentimos como prueba de que algo es verdad.',
      example: '«Me siento inútil, así que debo de serlo.»',
      question: '¿Sentirlo lo convierte en un hecho?'
    },
    {
      id: 'deberia',
      name: 'Los «debería»',
      short: 'Exigencias rígidas sobre cómo tendríamos que ser, cómo deberían comportarse los demás o cómo debería ser el mundo.',
      example: '«Debería poder con todo.» «No deberían hacerme esto.»',
      question: '¿Qué cambia si lo digo como «me gustaría» o «preferiría»?'
    },
    {
      id: 'etiquetar',
      name: 'Etiquetar',
      short: 'Definir a una persona entera, a ti o a otra, por un solo hecho.',
      example: '«Soy un desastre.» «Es una persona egoísta.»',
      question: '¿Ese hecho define a la persona entera?'
    },
    {
      id: 'personalizar',
      name: 'Personalizar o culpar',
      short: 'Sentirte responsable de lo que no depende de ti, o culpar por completo a otra persona sin ver el resto de factores.',
      example: '«Están de mal humor por mi culpa.»',
      question: '¿Qué otros factores han influido? ¿Qué parte depende realmente de mí?'
    }
  ];

  /* ------------------------------------------------------------------
   * Preguntas socráticas: preguntas abiertas que ayudan a mirar el
   * pensamiento desde otros ángulos, sin imponer una respuesta.
   * ------------------------------------------------------------------ */
  const socratic = [
    {
      id: 'evidencia',
      title: 'Las pruebas',
      questions: [
        '¿Qué hechos apoyan este pensamiento?',
        '¿Qué hechos no encajan del todo con él?',
        '¿Estoy confundiendo un pensamiento con un hecho?'
      ]
    },
    {
      id: 'otra-mirada',
      title: 'Otra mirada',
      questions: [
        '¿Hay otra forma de ver esta situación?',
        '¿Cómo lo vería alguien que me quiere?',
        '¿Qué le diría a un amigo o una amiga que pensara esto?'
      ]
    },
    {
      id: 'distancia',
      title: 'Tomar distancia',
      questions: [
        '¿Cómo veré esto dentro de una semana? ¿Y dentro de un año?',
        '¿Qué es lo peor que podría pasar, lo mejor y lo más probable?',
        'Si pasara lo peor, ¿qué podría hacer para afrontarlo?'
      ]
    },
    {
      id: 'valor',
      title: 'Lo que sí hay',
      questions: [
        '¿Hay algo en esta situación que pueda valorar o aprovechar?',
        '¿Qué parte de esto depende de mí, y cuál no?',
        '¿Qué me aporta pensar así? ¿Y qué me quita?'
      ]
    }
  ];

  /* Ayudas para cada paso del registro. */
  const prompts = {
    situation: [
      '¿Dónde estabas y con quién?',
      '¿Qué estaba pasando justo antes de sentirte así?',
      'Descríbelo como lo grabaría una cámara: hechos, sin interpretaciones.'
    ],
    thought: [
      '¿Qué te estás diciendo sobre lo que ha pasado?',
      '¿Qué temes que pase?',
      '¿Qué dice esto de ti, de los demás o de tu futuro?',
      'Si el sentimiento pudiera hablar, ¿qué diría?'
    ],
    alternative: {
      tip: 'No hace falta que sea positivo. Busca un pensamiento más justo y equilibrado, que tenga en cuenta toda la información. Puede ser más largo que el original.',
      exampleBefore: '«Hay mucha gente en casa y no puedo hacer nada de lo que tenía que hacer.»',
      exampleAfter: '«Hace tiempo que no estamos todos juntos. Puedo disfrutar de este rato y retomar el trabajo mañana.»'
    }
  };

  /* ------------------------------------------------------------------
   * Recursos de ayuda en España (verificados en diciembre de 2026).
   * ------------------------------------------------------------------ */
  const crisis = [
    {
      number: '024',
      tel: '024',
      name: 'Línea de atención a la conducta suicida',
      detail: 'Gratuita y confidencial. 24 horas, todos los días. También para familiares y allegados.'
    },
    {
      number: '112',
      tel: '112',
      name: 'Emergencias',
      detail: 'Si hay un peligro inmediato para tu vida o la de otra persona.'
    },
    {
      number: '717 003 717',
      tel: '717003717',
      name: 'Teléfono de la Esperanza',
      detail: 'Apoyo emocional en momentos de crisis. Gratuito, anónimo y 24 horas.'
    }
  ];

  /* Expresiones que pueden indicar riesgo. Si aparecen en lo que escribe
   * la persona, la app muestra con calma los recursos de ayuda.
   * Se comparan sin tildes y en minúsculas. */
  const riskPatterns = [
    'suicid', 'matarme', 'quitarme la vida', 'no quiero vivir', 'quiero morir',
    'quiero morirme', 'ganas de morir', 'acabar con todo', 'acabar con mi vida',
    'hacerme dano', 'autolesion', 'cortarme', 'no merece la pena vivir',
    'mejor sin mi', 'desaparecer para siempre', 'no quiero seguir viviendo'
  ];

  /* ------------------------------------------------------------------
   * Palabras que suelen indicar cada emoción. Cuando la persona cuenta
   * con sus palabras cómo se siente (hablando o escribiendo), la app
   * le sugiere estas emociones para que elija. Nunca las marca sola.
   * Se comparan sin tildes y en minúsculas.
   * ------------------------------------------------------------------ */
  const lexicon = [
    ['\\b(enfad|cabre)', 'Enfado'],
    ['\\b(molest|irrit|mosque)', 'Irritación'],
    ['\\bfrustr', 'Frustración'],
    ['\\b(rabia|furi|ira\\b|colera)', 'Rabia'],
    ['\\bimpacien', 'Impaciencia'],
    ['\\bindign', 'Indignación'],
    ['\\b(resentim|rencor)', 'Resentimiento'],
    ['\\bcelos', 'Celos'],
    ['\\benvidi', 'Envidia'],
    ['\\b(triste|tristeza|llorar|lloro|llorando)', 'Tristeza'],
    ['\\b(apenad|me da pena|que pena|siento pena)', 'Pena'],
    ['\\b(decepcion|decepcionad|defraudad)', 'Decepción'],
    ['\\b(desanim|desmotiv|bajon|sin ganas|hundid)', 'Desánimo'],
    ['\\b(soledad|me siento sol[oa]\\b|muy sol[oa]\\b)', 'Soledad'],
    ['\\b(nostalgi|echo de menos|extran)', 'Nostalgia'],
    ['\\bvaci[oa]\\b', 'Vacío'],
    ['\\b(desesperanz|sin esperanza|no tiene sentido|no hay salida)', 'Desesperanza'],
    ['\\b(ansiedad|ansios)', 'Ansiedad'],
    ['\\b(agobi|abrumad|estres|saturad|desbordad)', 'Agobio'],
    ['\\bpreocup', 'Preocupación'],
    ['\\bnervios', 'Nerviosismo'],
    ['\\binsegur', 'Inseguridad'],
    ['\\b(inquiet|intranquil)', 'Inquietud'],
    ['\\b(miedo|asustad|aterrad|temo\\b)', 'Miedo'],
    ['\\bpanico', 'Pánico'],
    ['\\b(culpa|culpable)', 'Culpa'],
    ['\\b(verguenza|avergonzad)', 'Vergüenza'],
    ['\\barrepent', 'Arrepentimiento'],
    ['\\bhumill', 'Humillación'],
    ['\\b(inferior|inutil|no valgo|poca cosa)', 'Inferioridad'],
    ['\\bridicul', 'Ridículo'],
    ['\\basco\\b', 'Asco'],
    ['\\bdesagrad', 'Desagrado'],
    ['\\bdesprecio', 'Desprecio']
  ];

  return { families, calmEmotions, definitions, bodySensations, actions, distortions, socratic, prompts, crisis, riskPatterns, lexicon };
})();
