/*
 * app.js — La aplicación: pantallas, navegación y registro guiado.
 *
 * Cómo está organizado:
 *   1. Utilidades (escapar texto, fechas, iconos, avisos)
 *   2. El registro guiado: los 8 pasos del triángulo
 *   3. El resumen (antes y después)
 *   4. Las demás pantallas: inicio, historial, aprender, ayuda, privacidad
 *   5. El router: decide qué pantalla mostrar según la dirección (#/...)
 *   6. Eventos: clics y escritura, gestionados en un solo sitio
 */
(function () {
  'use strict';

  const D = window.TRIANGULO_DATA;
  const S = window.TriStore;
  const T = window.TriTriangle;
  const M = window.Matices;
  const FX = window.MatizFx;   // efectos de movimiento (js/fx.js)
  const main = document.getElementById('main');

  /* =================================================================
   * 1. Utilidades
   * ================================================================= */

  // Escapa el texto que escribe la persona antes de meterlo en el HTML.
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => (
      { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
    ));
  }
  // Texto con saltos de línea respetados.
  function escMultiline(s) { return esc(s).replace(/\n/g, '<br>'); }

  // Quita tildes y pasa a minúsculas, para comparar textos.
  function norm(s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  function familyOf(name) { return D.families.find(f => f.emotions.includes(name)) || null; }
  function colorOf(name) {
    const f = familyOf(name);
    if (f) return f.color;
    return D.calmEmotions.includes(name) ? 'var(--fam-calma)' : 'var(--pensar)';
  }
  // Personaje (matiz) de la familia de una emoción.
  function famIdOf(name) { const f = familyOf(name); return f ? f.id : 'calma'; }
  // Color en hexadecimal (para la aurora, que se dibuja con WebGL).
  function auraColorOf(name) { return M.COLORS[famIdOf(name)] || '#8A8CFF'; }
  function charOf(name, intensity, opts) {
    return M.char(famIdOf(name), Object.assign({ intensity }, opts || {}));
  }
  // Personaje pequeño, sin patitas, para etiquetas y textos.
  function shapeOf(name, cls, intensity) {
    return `<span class="emo-shape${cls ? ' ' + cls : ''}">${charOf(name, intensity == null ? 5 : intensity, { legs: false })}</span>`;
  }
  // Fila de personajes que asoman (portada, bienvenida, aprender).
  function crowd(opts) {
    opts = opts || {};
    const ids = ['enfado', 'tristeza', 'calma', 'miedo', 'verguenza', 'rechazo'];
    const inten = { enfado: 6, tristeza: 6, calma: 0, miedo: 6, verguenza: 4, rechazo: 5 };
    return `<div class="crowd"${opts.hidden ? ' aria-hidden="true"' : ''}>${ids.map((id, i) => `
      <button type="button" class="crowd__m" style="--i:${i}" data-act="hop" ${opts.hidden ? 'tabindex="-1"' : ''} aria-label="${esc(M.NAMES[id])}">
        <span class="crowd__name" aria-hidden="true">${esc(M.NAMES[id])}</span>
        ${M.char(id, { intensity: inten[id], arms: i === 2 || i === 4 })}
      </button>`).join('')}</div>`;
  }
  // Etiqueta de emoción: forma + nombre (+ dato opcional).
  function emoTag(name, extra) {
    return `<span class="tag" style="--chip:${colorOf(name)}">${shapeOf(name)}${esc(name)}${extra != null && extra !== '' ? ` <b>${esc(String(extra))}</b>` : ''}</span>`;
  }

  const dateFmt = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const dateShortFmt = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
  const timeFmt = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });
  const monthFmt = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' });
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  function fmtDate(ts) { return cap(dateFmt.format(ts)); }
  function fmtWhen(ts) {
    const d = new Date(ts), now = new Date();
    const sameDay = (a, b) => a.toDateString() === b.toDateString();
    const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
    if (sameDay(d, now)) return 'Hoy, ' + timeFmt.format(d);
    if (sameDay(d, yesterday)) return 'Ayer, ' + timeFmt.format(d);
    return cap(dateShortFmt.format(d)) + ', ' + timeFmt.format(d);
  }

  // Iconos en línea (sin dependencias externas, funcionan sin internet).
  const I = {
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    right: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    left: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    down: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14m-6-6 6 6 6-6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    check: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    phone: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25 11.4 11.4 0 0 0 3.6.57 1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z" fill="currentColor"/></svg>',
    print: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 8V3h10v5M7 17H4v-7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v7h-3M7 14h10v7H7z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4h6v3m-8 0 1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    download: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m-5-5 5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    upload: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20V9m-5 5 5-5 5 5M5 4h14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    info: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
    lock: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>',
    book: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5C6.5 4.5 9.5 4.5 12 6c2.5-1.5 5.5-1.5 8-.5V19c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5z M12 6v13.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    heart: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.3-8.9-8.7C1.7 8.2 3.7 4.8 7 4.8c2 0 3.3 1.1 4 2.2h2c.7-1.1 2-2.2 4-2.2 3.3 0 5.3 3.4 3.9 6.5C19 15.7 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>',
    person: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>'
  };

  /* ---------- Dictado por voz ----------
   * Usa el reconocimiento de voz del navegador (Chrome, Edge, Safari).
   * El texto dictado se escribe en el campo como si lo hubieras tecleado. */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canDictate = !!SR;
  let rec = null, recBtn = null;

  function setListening(btn, on) {
    if (!btn || !btn.isConnected) return;
    btn.classList.toggle('is-listening', on);
    btn.setAttribute('aria-pressed', String(on));
    const lab = btn.querySelector('[data-mic-label]');
    if (lab) lab.textContent = on ? 'Escuchando… toca para parar' : (btn.dataset.idle || 'Hablar');
  }

  function stopDictation() {
    if (rec) { try { rec.stop(); } catch (e) { /* ya parado */ } }
  }

  function toggleDictation(btn) {
    if (rec) {
      const same = recBtn === btn;
      stopDictation();
      if (same) return;
    }
    const ta = document.getElementById(btn.dataset.target);
    if (!ta) return;
    const r = new SR();
    r.lang = 'es-ES';
    r.continuous = true;
    r.interimResults = true;
    const base = ta.value && !/\s$/.test(ta.value) ? ta.value + ' ' : ta.value;
    let finalText = '';
    r.onresult = ev => {
      let interim = '';
      for (let i = ev.resultIndex; i < ev.results.length; i++) {
        const t = ev.results[i][0].transcript;
        if (ev.results[i].isFinal) finalText += t; else interim += t;
      }
      let text = finalText + interim;
      if (!base) text = text.charAt(0).toUpperCase() + text.slice(1);
      ta.value = base + text;
      ta.dispatchEvent(new Event('input', { bubbles: true }));
    };
    r.onerror = ev => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') toast('No hay permiso para usar el micrófono. Puedes darlo en el navegador o usar el micrófono del teclado.');
      else if (ev.error === 'no-speech') toast('No te he oído. Prueba otra vez.');
      else if (ev.error === 'network') toast('En este navegador, el dictado necesita conexión a internet.');
    };
    r.onend = () => {
      setListening(btn, false);
      if (rec === r) { rec = null; recBtn = null; }
    };
    rec = r; recBtn = btn;
    setListening(btn, true);
    try { r.start(); } catch (e) { setListening(btn, false); rec = null; recBtn = null; }
  }

  // Campo de texto con botón de micrófono.
  function textbox(o) {
    return `
      <div class="textbox">
        <textarea id="${o.id}" data-bind="${o.bind}" rows="${o.rows || 4}" placeholder="${esc(o.placeholder || '')}"${o.labelledby ? ` aria-labelledby="${o.labelledby}"` : ''}>${esc(o.value)}</textarea>
        ${canDictate ? `<button type="button" class="mic" data-act="mic" data-target="${o.id}" aria-pressed="false" aria-label="Dictar con la voz">${I.mic}<span data-mic-label>Hablar</span></button>` : ''}
      </div>`;
  }

  // Emociones que aparecen en lo que cuenta la persona.
  function detectEmotions(text) {
    const t = norm(text);
    if (t.length < 3) return [];
    const found = [];
    D.lexicon.forEach(([pattern, name]) => {
      const m = new RegExp(pattern).exec(t);
      if (m && !found.some(f => f.name === name)) found.push({ name, at: m.index });
    });
    return found.sort((a, b) => a.at - b.at).map(f => f.name);
  }

  // Aviso breve en la parte de abajo.
  function toast(msg) {
    const region = document.querySelector('.toast-region');
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    region.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  // Deslizador 0-10 o 0-100% con su valor visible.
  function scale(o) {
    const max = o.max || 10;
    const pct = (o.value / max) * 100;
    const unit = max === 100 ? '%' : '';
    return `
      <div class="scale" style="--chip:${o.color || 'var(--pensar)'}">
        <div class="scale__top">
          <span class="scale__name">${o.labelHtml}</span>
          <span class="scale__value" data-out>${o.value}<small>${unit || '/10'}</small></span>
        </div>
        ${o.desc ? `<p class="scale__desc">${esc(o.desc)}</p>` : ''}
        <input type="range" min="0" max="${max}" step="${max === 100 ? 5 : 1}" value="${o.value}"
          ${o.attr} style="--pct:${pct}%" aria-label="${esc(o.label)}">
        <div class="scale__ends"><span>${o.ends[0]}</span><span>${o.ends[1]}</span></div>
      </div>`;
  }

  // Vaso de intensidad: fx.js lo dibuja y lo une a la barra de su tarjeta.
  // Es decorativo para los lectores de pantalla: la barra sigue siendo el control.
  function gaugeHtml() { return '<div class="gauge" data-gauge aria-hidden="true"></div>'; }

  function chip(label, pressed, act, color) {
    const def = D.definitions[label];
    return `<button type="button" class="chip" data-act="${act}" data-name="${esc(label)}" aria-pressed="${pressed}" style="--chip:${color}"${def ? ` title="${esc(def)}"` : ''}>${esc(label)}</button>`;
  }

  // ¿El texto contiene alguna expresión de riesgo?
  function hasRisk(text) {
    const t = norm(text);
    return t.length > 3 && D.riskPatterns.some(p => t.includes(p));
  }
  function draftHasRisk(d) {
    if (!d) return false;
    return [d.story, d.situation, d.thought.text, d.action.text, d.explore.evidenceFor, d.explore.evidenceAgainst, d.alternative.text, d.after.action].some(hasRisk);
  }
  let careDismissed = false;

  function careBanner() {
    return `
      <section class="care" aria-labelledby="care-title">
        <h2 id="care-title">Parece que estás pasando por un momento muy duro</h2>
        <p>No tienes por qué pasar por esto en soledad. Hablar con alguien ahora puede ayudar. Estas líneas son gratuitas, confidenciales y atienden las 24 horas.</p>
        <div class="btn-row">
          <a class="btn btn--primary btn--sm" href="tel:024" style="background:var(--danger)">${I.phone} Llamar al 024</a>
          <a class="btn btn--secondary btn--sm" href="tel:112">Emergencias 112</a>
          <a class="btn btn--ghost btn--sm" href="#/ayuda">Más recursos</a>
          <button type="button" class="btn btn--ghost btn--sm" data-act="care-dismiss">Ocultar</button>
        </div>
      </section>`;
  }

  /* =================================================================
   * 2. El registro guiado
   * ================================================================= */

  let draft = null;

  function newDraft() {
    return {
      id: S.newId(),
      createdAt: Date.now(),
      step: 0,
      story: '',                              // lo que cuenta con sus palabras (hablando o escribiendo)
      before: { emotions: [], body: [] },     // emociones [{name, intensity}] y sensaciones
      situation: '',
      thought: { text: '', belief: 70 },      // pensamiento automático y cuánto me lo creo (%)
      action: { chips: [], text: '', effect: null },
      explore: { distortions: [], evidenceFor: '', evidenceAgainst: '' },
      alternative: { text: '', belief: 50, originalBelief: null },
      after: { emotions: {}, calm: [], action: '' },
      ui: { family: 'enfado', q: 0 }
    };
  }

  let saveTimer = null;
  function persistDraft(now) {
    clearTimeout(saveTimer);
    if (now) S.saveDraft(draft);
    else saveTimer = setTimeout(() => S.saveDraft(draft), 250);
  }

  function setPath(obj, path, value) {
    const keys = path.split('.');
    let o = obj;
    for (let i = 0; i < keys.length - 1; i++) o = o[keys[i]];
    o[keys[keys.length - 1]] = value;
  }

  function toggle(list, value) {
    const i = list.indexOf(value);
    if (i >= 0) list.splice(i, 1); else list.push(value);
  }

  const STEPS = [
    {
      id: 'sentir', phase: 'Antes', stop: 'Para y siente', vertex: ['sentir'],
      title: '¿Cómo te sientes?',
      intro: 'Cuéntalo como te salga, hablando o escribiendo. Después buscamos el nombre exacto de lo que sientes.',
      render: stepFeel,
      validate: d => d.before.emotions.length ? null : 'Elige al menos una emoción para continuar.'
    },
    {
      id: 'situacion', phase: 'Antes', stop: 'Busca de dónde viene', vertex: ['sentir'],
      title: '¿Qué ha pasado?',
      intro: 'Lo que ha ocurrido justo antes de sentirte así. Solo los hechos, como los grabaría una cámara.',
      render: stepSituation,
      validate: d => d.situation.trim() ? null : 'Escribe brevemente qué ha pasado.'
    },
    {
      id: 'pensar', phase: 'Antes', stop: 'Escucha lo que te dices', vertex: ['pensar'],
      title: '¿Qué te estás diciendo?',
      intro: 'El pensamiento automático que llega con la emoción. Escríbelo tal cual, sin filtrarlo.',
      render: stepThought,
      validate: d => d.thought.text.trim() ? null : 'Escribe el pensamiento, aunque sea con pocas palabras.'
    },
    {
      id: 'actuar', phase: 'Antes', stop: 'Mira cómo reaccionas', vertex: ['actuar'],
      title: '¿Cómo te hace actuar?',
      intro: 'Lo que haces es el reflejo de cómo te sientes. Míralo sin juzgarte.',
      render: stepAction,
      validate: d => (d.action.chips.length || d.action.text.trim()) ? null : 'Elige o escribe cómo has reaccionado.'
    },
    {
      id: 'explorar', phase: 'El cambio', stop: 'Ponlo a prueba', vertex: ['pensar'],
      title: 'Mira el pensamiento con lupa',
      intro: 'Un pensamiento no siempre es un hecho. Este paso es opcional, pero suele ayudar mucho.',
      render: stepExplore,
      validate: () => null
    },
    {
      id: 'reformular', phase: 'El cambio', stop: 'Encuentra otra mirada', vertex: ['pensar'],
      title: '¿Puedes verlo de otra forma?',
      intro: 'Busca un pensamiento más justo. No tiene que ser positivo: basta con que sea más realista.',
      render: stepReframe,
      validate: d => d.alternative.text.trim() ? null : 'Escribe tu nueva forma de verlo, aunque no sea perfecta.'
    },
    {
      id: 'ahora', phase: 'Después', stop: 'Nota el cambio', vertex: ['sentir', 'actuar'],
      title: '¿Cómo te sientes ahora?',
      intro: 'Vuelve a mirar cómo te sientes, con el nuevo pensamiento en mente.',
      render: stepAfter,
      validate: d => d.after.action.trim() ? null : 'Escribe cómo te gustaría actuar ahora.'
    },
    {
      id: 'resumen', phase: 'Resumen', stop: 'Resumen', vertex: ['sentir', 'pensar', 'actuar'],
      title: 'Antes y después',
      intro: 'Esto es lo que has descubierto. Revísalo antes de guardarlo.',
      render: d => renderSummary(d, { live: true }),
      validate: () => null
    }
  ];

  // Prepara los datos que dependen de pasos anteriores.
  function enterStep(d) {
    const step = STEPS[d.step];
    if (step.id === 'reformular' && d.alternative.originalBelief == null) {
      d.alternative.originalBelief = d.thought.belief;
    }
    if (step.id === 'ahora') {
      d.before.emotions.forEach(e => {
        if (d.after.emotions[e.name] == null) d.after.emotions[e.name] = e.intensity;
      });
    }
  }

  /* ---------- Paso 1: Sentir ---------- */
  // Sugerencias de emociones según lo que la persona ha contado.
  function suggestHtml(d) {
    const found = detectEmotions(d.story).filter(n => !d.before.emotions.some(e => e.name === n));
    if (!found.length) return '';
    return `
      <div class="suggest">
        <div class="suggest__title">Por lo que cuentas, puede que sientas… <span class="optional">Toca para elegir</span></div>
        <div class="chips">${found.map(n => chip(n, false, 'emo', colorOf(n))).join('')}</div>
      </div>`;
  }

  /* Mapa del cuerpo: dónde se nota cada sensación. Se inspira en los
   * mapas corporales de las emociones (Nummenmaa y cols., PNAS 2014). */
  const BODY_POINTS = {
    'Dolor de cabeza': [100, 24],
    'Ganas de llorar': [88, 46],
    'Calor en la cara': [116, 56],
    'Mandíbula apretada': [100, 70],
    'Nudo en la garganta': [100, 92],
    'Tensión en hombros o cuello': [62, 106],
    'Respiración rápida': [80, 128],
    'Corazón acelerado': [120, 128],
    'Opresión en el pecho': [100, 148],
    'Nudo en el estómago': [100, 178],
    'Inquietud, no poder parar': [34, 200],
    'Pesadez o cansancio': [78, 268]
  };
  function bodyMap(selected, color) {
    const pts = D.bodySensations.map(b => {
      const p = BODY_POINTS[b];
      if (!p) return '';
      return `<g class="bodymap__pt${selected.includes(b) ? ' is-on' : ''}" data-act="body" data-name="${esc(b)}" transform="translate(${p[0]} ${p[1]})">
        <title>${esc(b)}</title><circle class="halo" r="15"/><circle class="dot" r="6.5"/><circle r="16" fill="transparent"/></g>`;
    }).join('');
    return `
      <div class="bodymap" style="--pt:${color}">
        <svg class="bodymap__fig" viewBox="0 0 200 330" aria-hidden="true">
          <g class="silhouette">
            <circle cx="100" cy="48" r="29"/>
            <rect x="89" y="72" width="22" height="20" rx="7"/>
            <path d="M58 96Q100 84 142 96Q153 100 151 122L141 200Q100 212 59 200L49 122Q47 100 58 96Z"/>
            <path d="M56 100Q39 104 35 130L27 196Q26 207 35 207Q44 207 45 197L55 138Z"/>
            <path d="M144 100Q161 104 165 130L173 196Q174 207 165 207Q156 207 155 197L145 138Z"/>
            <path d="M63 196L60 310Q60 321 72 321Q83 321 83 310L97 206Z"/>
            <path d="M137 196L140 310Q140 321 128 321Q117 321 117 310L103 206Z"/>
          </g>
          ${pts}
        </svg>
        <div class="chips">${D.bodySensations.map(b => chip(b, selected.includes(b), 'body', color)).join('')}</div>
      </div>`;
  }

  let bubblesEnter = true;   // las burbujas entran animadas al cambiar de familia

  function stepFeel(d) {
    const fam = D.families.find(f => f.id === d.ui.family) || D.families[0];
    const selected = n => d.before.emotions.some(e => e.name === n);
    const main1 = d.before.emotions.length ? mainEmotion(d) : null;

    // Las familias, cada una con su personaje.
    const tabs = D.families.map(f => {
      const count = d.before.emotions.filter(e => f.emotions.includes(e.name)).length;
      return `<button type="button" class="fam-btn" role="tab" id="tab-${f.id}" aria-controls="fam-panel"
        aria-selected="${f.id === fam.id}" data-act="family" data-id="${f.id}" style="--chip:${f.color}">
        ${M.char(f.id, { intensity: f.id === fam.id ? 6 : 4, legs: false })}<span>${esc(f.name)}</span>${count ? `<span class="count" aria-label="${count} elegidas">${count}</span>` : ''}</button>`;
    }).join('');

    // Burbujas alrededor del personaje de la familia (How We Feel).
    const n = fam.emotions.length;
    const dsize = n <= 4 ? 30 : n <= 6 ? 27 : 24.5;
    const R = 50 - dsize / 2 - 1.5;
    const bubbles = fam.emotions.map((name, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
      const x = 50 + R * Math.cos(a) - dsize / 2;
      const y = 50 + R * Math.sin(a) - dsize / 2;
      const def = D.definitions[name];
      return `<button type="button" class="bubble${name.length > 11 ? ' bubble--long' : ''}" data-act="emo" data-name="${esc(name)}" aria-pressed="${selected(name)}"
        style="--d:${dsize}%;left:${x.toFixed(2)}%;top:${y.toFixed(2)}%;--k:${i};--mix:${22 + (i % 3) * 9}%"${def ? ` title="${esc(def)}"` : ''}>${esc(name)}</button>`;
    }).join('');
    const enter = bubblesEnter; bubblesEnter = false;

    const story = `
      <section class="story" aria-labelledby="story-title">
        <div class="aura" aria-hidden="true"><i></i><i></i><i></i></div>
        <div class="story__head">
          ${canDictate ? `<button type="button" class="mic-big" data-act="mic" data-target="f-story" data-idle="Hablar" aria-pressed="false" aria-label="Contarlo hablando">${I.mic}<span class="visually-hidden" data-mic-label>Hablar</span></button>` : ''}
          <div>
            <h2 id="story-title">Cuéntame qué te pasa</h2>
            <p>${canDictate ? 'Toca el micrófono y habla con tranquilidad, o escríbelo si lo prefieres.' : 'Escríbelo con tus palabras. También puedes usar el micrófono del teclado de tu móvil.'}</p>
          </div>
        </div>
        <label class="visually-hidden" for="f-story">Cuéntalo con tus palabras</label>
        <textarea id="f-story" data-bind="story" rows="4" placeholder="Por ejemplo: «Me enfada que haya tanta gente en casa, no puedo trabajar. Al final he contestado mal a mi familia.»">${esc(d.story)}</textarea>
        <div class="starters" aria-label="Frases para empezar">
          ${['Ahora mismo me siento ', 'Lo que ha pasado es que ', 'Lo que más me pesa es ', 'Lo noto en el cuerpo como '].map(s =>
            `<button type="button" class="starter" data-act="starter" data-text="${esc(s)}">${esc(s.trim())}…</button>`).join('')}
        </div>
        <div class="suggest-slot" aria-live="polite">${suggestHtml(d)}</div>
        ${canDictate ? '<p class="story__note">Para pasar tu voz a texto, el navegador usa su servicio de reconocimiento de voz. Lo que se escribe se guarda solo en tu dispositivo.</p>' : ''}
      </section>`;

    const cards = d.before.emotions.map(e => `
      <div class="feel-card" style="--chip:${colorOf(e.name)}">
        <div class="feel-card__char" data-char-slot="${esc(e.name)}">${charOf(e.name, e.intensity)}</div>
        ${scale({
          value: e.intensity, color: colorOf(e.name),
          label: 'Intensidad de ' + e.name,
          labelHtml: esc(e.name),
          attr: `data-emo="${esc(e.name)}"`,
          desc: D.definitions[e.name],
          ends: ['Muy leve', 'Muy intensa']
        })}
        ${gaugeHtml()}
      </div>`).join('');

    return `
      ${story}

      <h2 class="divider">Ponle nombre</h2>
      <p class="field__hint">Elige una familia y toca las emociones que encajen. Puedes elegir varias.</p>
      <div class="fam-picker" role="tablist" aria-label="Familias de emociones">${tabs}</div>
      <div id="fam-panel" class="bubbles-panel" role="tabpanel" aria-labelledby="tab-${fam.id}" style="--chip:${fam.color}">
        <div class="bubbles${enter ? ' is-enter' : ''}">
          <div class="bubbles__core" aria-hidden="true">${M.char(fam.id, { intensity: 6, legs: false })}<span>${esc(fam.name)}</span></div>
          ${bubbles}
        </div>
        <p class="family-help">${esc(fam.function)}</p>
      </div>

      ${d.before.emotions.length ? `
        <div class="field">
          <span class="field__label">¿Con cuánta intensidad?</span>
          <span class="field__hint">0 es nada y 10 es lo más intenso que puedas imaginar. Fíjate en la cara de tu matiz.</span>
          <div class="feel-cards">${cards}</div>
        </div>` : ''}

      <div class="field">
        <span class="field__label">¿Dónde lo notas en el cuerpo? <span class="optional">Opcional</span></span>
        <span class="field__hint">Las emociones se sienten primero en el cuerpo. Notarlo ayuda a reconocerlas antes.</span>
        ${bodyMap(d.before.body, main1 ? colorOf(main1.name) : 'var(--sentir)')}
      </div>`;
  }
  /* ---------- Paso 2: Situación ---------- */
  function stepSituation(d) {
    const prefilled = d.ui.prefilled && d.situation === d.story.trim();
    return `
      ${prefilled ? `<div class="notice" style="margin-bottom:6px">${I.info}<p>Hemos copiado aquí lo que contaste. Puedes dejarlo así o quedarte solo con los hechos.</p></div>` : ''}
      <div class="field"${prefilled ? '' : ' style="margin-top:0"'}>
        <label for="f-situation">¿Qué ha pasado?</label>
        <span class="field__hint">${esc(D.prompts.situation[2])}</span>
        ${textbox({ id: 'f-situation', bind: 'situation', rows: 5, value: d.situation, placeholder: 'Por ejemplo: «Estoy en casa, hay mucha gente y tengo trabajo pendiente.»' })}
      </div>
      <div class="field">
        <span class="field__label">Preguntas que pueden ayudarte</span>
        <ul class="prompt-list">${D.prompts.situation.slice(0, 2).map(p => `<li>${esc(p)}</li>`).join('')}</ul>
      </div>`;
  }

  /* ---------- Paso 3: Pensar ---------- */
  function stepThought(d) {
    const m = mainEmotion(d);
    return `
      <div class="notice" style="margin-bottom:6px">
        ${I.info}
        <p>Sientes <strong>${esc(m.name.toLowerCase())}</strong> con una intensidad de <strong>${m.intensity}/10</strong>. ¿Qué pasa por tu cabeza cuando lo sientes?</p>
      </div>
      <div class="field">
        <label for="f-thought">El pensamiento</label>
        <span class="field__hint">Escríbelo tal y como te viene, sin filtrarlo.</span>
        ${textbox({ id: 'f-thought', bind: 'thought.text', rows: 4, value: d.thought.text, placeholder: 'Por ejemplo: «No puedo hacer nada de lo que tenía que hacer.»' })}
      </div>
      <div class="field">
        <details class="disclosure">
          <summary>¿No sabes qué escribir?</summary>
          <div class="disclosure__body"><ul class="prompt-list">${D.prompts.thought.map(p => `<li>${esc(p)}</li>`).join('')}</ul></div>
        </details>
      </div>
      <div class="field">
        <span class="field__label">¿Cuánto te lo crees ahora mismo?</span>
        <div class="card">${scale({
          value: d.thought.belief, max: 100, label: 'Cuánto te crees el pensamiento',
          labelHtml: 'Credibilidad', attr: 'data-bind="thought.belief" data-num', ends: ['Nada', 'Totalmente']
        })}</div>
      </div>`;
  }

  /* ---------- Paso 4: Actuar ---------- */
  function stepAction(d) {
    const effects = [['perjudica', 'Me perjudica'], ['ayuda', 'Me ayuda'], ['nose', 'No lo sé']];
    return `
      <div class="field" style="margin-top:0">
        <span class="field__label">¿Qué has hecho o qué te dan ganas de hacer?</span>
        <div class="chips">${D.actions.map(a => chip(a, d.action.chips.includes(a), 'action', 'var(--actuar)')).join('')}</div>
      </div>
      <div class="field">
        <label for="f-action">Cuéntalo con tus palabras <span class="optional">Opcional</span></label>
        ${textbox({ id: 'f-action', bind: 'action.text', rows: 3, value: d.action.text, placeholder: 'Por ejemplo: «He contestado mal a mi familia.»' })}
      </div>
      <div class="field">
        <span class="field__label" id="effect-label">Esta reacción, ¿te ayuda o te perjudica?</span>
        <div class="segmented" role="group" aria-labelledby="effect-label">
          ${effects.map(([v, l]) => `<button type="button" data-act="effect" data-val="${v}" aria-pressed="${d.action.effect === v}">${l}</button>`).join('')}
        </div>
      </div>`;
  }

  /* ---------- Paso 5: Explorar ---------- */
  function stepExplore(d) {
    return `
      <blockquote class="quote">${escMultiline(d.thought.text)}</blockquote>

      <div class="field">
        <span class="field__label">¿Reconoces alguna de estas trampas?</span>
        <span class="field__hint">Son formas de pensar en las que cae cualquier mente cuando hay emociones intensas. Marca las que encajen.</span>
        <div class="distortions">
          ${D.distortions.map(x => `
            <button type="button" class="distortion" data-act="dist" data-id="${x.id}" aria-pressed="${d.explore.distortions.includes(x.id)}">
              <span class="distortion__name">${esc(x.name)}</span>
              <span class="distortion__short">${esc(x.short)}</span>
              <span class="distortion__ex">${esc(x.example)}</span>
            </button>`).join('')}
        </div>
      </div>

      <div class="field">
        <span class="field__label">Las pruebas</span>
        <span class="field__hint">Como si fueras un detective: hechos, no sensaciones.</span>
        <div class="two-col">
          <div>
            <label class="visually-hidden" for="f-for">Hechos a favor del pensamiento</label>
            ${textbox({ id: 'f-for', bind: 'explore.evidenceFor', rows: 4, value: d.explore.evidenceFor, placeholder: '¿Qué hechos lo apoyan?' })}
          </div>
          <div>
            <label class="visually-hidden" for="f-against">Hechos que no encajan con el pensamiento</label>
            ${textbox({ id: 'f-against', bind: 'explore.evidenceAgainst', rows: 4, value: d.explore.evidenceAgainst, placeholder: '¿Qué hechos no encajan del todo?' })}
          </div>
        </div>
      </div>`;
  }

  /* ---------- Paso 6: Reformular ---------- */
  function allQuestions(d) {
    // Primero las preguntas de las trampas marcadas, después las socráticas.
    const fromDist = d.explore.distortions
      .map(id => D.distortions.find(x => x.id === id))
      .filter(Boolean)
      .map(x => ({ group: x.name, q: x.question }));
    const generic = [];
    D.socratic.forEach(g => g.questions.forEach(q => generic.push({ group: g.title, q })));
    return fromDist.concat(generic);
  }

  function stepReframe(d) {
    const qs = allQuestions(d);
    const idx = d.ui.q % qs.length;
    const cur = qs[idx];
    const tip = D.prompts.alternative;
    return `
      <blockquote class="quote">${escMultiline(d.thought.text)}</blockquote>

      <div class="field">
        <div class="qdeck" aria-live="polite">
          <div class="qdeck__group">${esc(cur.group)}</div>
          <p class="qdeck__q">${esc(cur.q)}</p>
          <div class="qdeck__foot">
            <span class="qdeck__n">Pregunta ${idx + 1} de ${qs.length}</span>
            <button type="button" class="btn btn--secondary btn--sm" data-act="q-next">Otra pregunta ${I.arrow}</button>
          </div>
        </div>
      </div>

      <div class="field">
        <label for="f-alt">Tu nueva forma de verlo</label>
        <span class="field__hint">${esc(tip.tip)}</span>
        ${textbox({ id: 'f-alt', bind: 'alternative.text', rows: 5, value: d.alternative.text, placeholder: 'Tu pensamiento alternativo…' })}
      </div>

      <div class="field">
        <details class="disclosure">
          <summary>Ver un ejemplo</summary>
          <div class="disclosure__body">
            <p class="field__hint" style="margin:0 0 6px">Pensamiento original</p>
            <blockquote class="quote">${esc(tip.exampleBefore)}</blockquote>
            <p class="field__hint" style="margin:14px 0 6px">Otra forma de verlo</p>
            <blockquote class="quote quote--after">${esc(tip.exampleAfter)}</blockquote>
          </div>
        </details>
      </div>

      <div class="field">
        <span class="field__label">¿Cuánto te crees cada pensamiento ahora?</span>
        <div class="card">
          ${scale({ value: d.alternative.belief, max: 100, label: 'Cuánto te crees el nuevo pensamiento', labelHtml: 'El nuevo pensamiento', attr: 'data-bind="alternative.belief" data-num', ends: ['Nada', 'Totalmente'], color: 'var(--fam-calma)' })}
          ${scale({ value: d.alternative.originalBelief, max: 100, label: 'Cuánto te crees ahora el pensamiento original', labelHtml: 'El pensamiento original', attr: 'data-bind="alternative.originalBelief" data-num', ends: ['Nada', 'Totalmente'], color: 'var(--muted)' })}
        </div>
      </div>`;
  }

  /* ---------- Paso 7: Después ---------- */
  function stepAfter(d) {
    const cards = d.before.emotions.map(e => `
      <div class="feel-card" style="--chip:${colorOf(e.name)}">
        <div class="feel-card__char" data-char-slot="${esc(e.name)}">${charOf(e.name, d.after.emotions[e.name])}</div>
        ${scale({
          value: d.after.emotions[e.name], color: colorOf(e.name),
          label: 'Intensidad ahora de ' + e.name,
          labelHtml: `${esc(e.name)} <small class="muted">antes ${e.intensity}</small>`,
          attr: `data-after="${esc(e.name)}"`,
          ends: ['Muy leve', 'Muy intensa']
        })}
        ${gaugeHtml()}
      </div>`).join('');

    return `
      <div class="field" style="margin-top:0">
        <span class="field__label">La intensidad de lo que sentías</span>
        <span class="field__hint">Muévelo y mira cómo cambia tu matiz.</span>
        <div class="feel-cards">${cards}</div>
      </div>
      <div class="field">
        <span class="field__label">¿Aparece alguna emoción nueva? <span class="optional">Opcional</span></span>
        <span class="field__hint">No tiene que ser positiva. Basta con que sea más neutra o más llevadera.</span>
        <div class="chips">${D.calmEmotions.map(n => chip(n, d.after.calm.includes(n), 'calm', 'var(--fam-calma)')).join('')}</div>
      </div>
      <div class="field">
        <label for="f-after-action">Con esta nueva mirada, ¿cómo vas a actuar?</label>
        <span class="field__hint">Antes: ${esc(actionSummary(d) || '—')}</span>
        ${textbox({ id: 'f-after-action', bind: 'after.action', rows: 3, value: d.after.action, placeholder: 'Por ejemplo: «Voy a disfrutar del rato con mi familia y mañana retomo el trabajo.»' })}
      </div>`;
  }

  /* ---------- Pantalla del registro ---------- */
  function viewFlow() {
    draft = S.getDraft() || newDraft();
    if (!draft.ui) draft.ui = { family: 'enfado', q: 0 };
    if (draft.story == null) draft.story = '';
    enterStep(draft);
    persistDraft(true);
    return renderFlow();
  }

  function renderFlow() {
    const d = draft;
    const step = STEPS[d.step];
    const total = STEPS.length - 1; // el resumen no cuenta como paso
    const isSummary = step.id === 'resumen';
    const pct = isSummary ? 100 : Math.round((d.step / total) * 100);
    const showCare = !careDismissed && draftHasRisk(d);
    const names = { sentir: 'Sentir', pensar: 'Pensar', actuar: 'Actuar' };
    const where = step.vertex.length === 3 ? 'Los tres' : step.vertex.map(k => names[k]).join(' y ');
    const vClass = step.vertex.length === 1 ? 'v-' + step.vertex[0] : '';

    // Barra por tramos, como las historias: cada tramo con el color de su parte.
    const segs = STEPS.slice(0, total).map((s, i) => {
      const v = s.vertex.length === 1 ? s.vertex[0] : 'actuar';
      return `<li class="v-${v}${i < d.step || isSummary ? ' is-done' : i === d.step ? ' is-now' : ''}"></li>`;
    }).join('');
    // El personaje de la emoción principal acompaña desde arriba.
    const m = d.before.emotions.length ? mainEmotion(d) : null;
    const buddyInt = m ? (step.id === 'ahora' || isSummary ? (d.after.emotions[m.name] ?? m.intensity) : m.intensity) : 0;
    const buddy = m && step.id !== 'sentir' && !isSummary ? charOf(m.name, buddyInt) : '';
    const auraV = step.vertex.length === 1 ? step.vertex[0] : 'actuar';

    return `
      <div class="view flow v-${auraV}" data-step="${step.id}">
        <div class="flow-aura" aria-hidden="true"></div>
        <div class="flow-head no-print">
          <button type="button" class="icon-btn" data-act="flow-close" aria-label="Salir del registro (se guarda como borrador)">${I.close}</button>
          <ol class="segbar" role="progressbar" aria-label="Progreso del registro" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}">${segs}</ol>
          <span class="progress__count">${isSummary ? 'Fin' : `${d.step + 1}/${total}`}</span>
        </div>

        <div class="care-slot">${showCare ? careBanner() : ''}</div>

        <div class="flow-intro">
          <span class="phase phase--liq ${vClass}"><span class="liq liq--mini" data-liquid="mini" data-focus="${step.vertex.join(',')}" aria-hidden="true"></span>${step.stop}<span class="visually-hidden">, </span><span class="phase__v">${where}</span></span>
          <h1 tabindex="-1">${step.title}</h1>
          <p class="flow-intro__text">${step.intro}</p>
          <div class="flow-buddy" aria-hidden="true">${buddy}</div>
        </div>

        <div class="flow-body">${step.render(d)}</div>

        <p class="flow-error" role="alert" data-error></p>

        <div class="flow-nav no-print">
          ${d.step > 0
            ? `<button type="button" class="btn btn--ghost" data-act="flow-back">${I.left} Atrás</button>`
            : '<span></span>'}
          ${isSummary
            ? `<button type="button" class="btn btn--primary" data-act="flow-save">${I.check} Guardar registro</button>`
            : `<button type="button" class="btn btn--primary" data-act="flow-next">${step.id === 'explorar' && !d.explore.distortions.length && !d.explore.evidenceFor.trim() && !d.explore.evidenceAgainst.trim() ? 'Saltar' : 'Continuar'} ${I.right}</button>`}
        </div>
      </div>`;
  }

  // Vuelve a dibujar el registro sin perder el foco ni la posición.
  function rerenderFlow() {
    const active = document.activeElement;
    let key = null;
    if (active && main.contains(active)) {
      key = active.id ? '#' + active.id
        : active.dataset.act ? `[data-act="${active.dataset.act}"]${active.dataset.name ? `[data-name="${CSS.escape(active.dataset.name)}"]` : ''}${active.dataset.id ? `[data-id="${active.dataset.id}"]` : ''}${active.dataset.val ? `[data-val="${active.dataset.val}"]` : ''}`
          : null;
    }
    const y = window.scrollY;
    stopDictation();
    main.innerHTML = renderFlow();
    main.firstElementChild.style.animation = 'none';
    FX.mount(main, T);
    window.scrollTo(0, y);
    if (key) { const el = main.querySelector(key); if (el) el.focus({ preventScroll: true }); }
  }

  function goStep(n) {
    stopDictation();
    // Lo que contó en el paso 1 sirve como punto de partida de la situación.
    if (draft.step === 0 && n > 0 && !draft.situation.trim() && draft.story.trim()) {
      draft.situation = draft.story.trim();
      draft.ui.prefilled = true;
    }
    if (stepping) return;
    const forward = n >= draft.step;
    draft.step = Math.max(0, Math.min(STEPS.length - 1, n));
    enterStep(draft);
    persistDraft(true);
    // Lo de ahora sale y, cuando ha salido, entra el paso nuevo (fx.js).
    stepping = true;
    FX.leave(main.querySelector('.flow')).then(() => {
      stepping = false;
      main.innerHTML = renderFlow();
      FX.scrollTop();
      // Sin GSAP (o con «reducir movimiento»), la entrada sencilla de CSS.
      if (!FX.enter(main.firstElementChild)) main.firstElementChild.classList.add(forward ? 'enter-forward' : 'enter-back');
      const h = main.querySelector('h1');
      if (h) h.focus({ preventScroll: true });
      enhance();
    });
  }
  let stepping = false;

  /* ---------- Animación del cambio ----------
   * En el resumen, la tríada grande pasa del "antes" al "después": el
   * círculo de Sentir encoge (o crece) y la cifra cuenta hasta su valor. */
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function enhance() {
    FX.mount(main, T);
    main.querySelectorAll('[data-shift]').forEach(playShift);
    setupScrollFx();
    setupHow();
  }

  /* ---------- Efectos ligados al scroll ----------
   * La historia del triángulo avanza al bajar y las frases se iluminan
   * palabra a palabra. Sin librerías: un solo listener con requestAnimationFrame.
   * Con «reducir movimiento», todo se muestra quieto y completo. */
  let fxHandler = null;
  function teardownScrollFx() {
    if (!fxHandler) return;
    window.removeEventListener('scroll', fxHandler);
    window.removeEventListener('resize', fxHandler);
    fxHandler = null;
  }
  function setupScrollFx() {
    teardownScrollFx();
    const story = main.querySelector('[data-story]');
    const reveals = [...main.querySelectorAll('.reveal-words p')];
    if (!story && !reveals.length) return;
    if (reduceMotion) {
      if (story) story.classList.add('story-scroll--static');
      main.querySelectorAll('.reveal-words .w').forEach(w => w.classList.add('is-lit'));
      return;
    }
    const steps = story ? [...story.querySelectorAll('[data-story-step]')] : [];
    const art = story && story.querySelector('[data-story-art]');
    const charSlot = story && story.querySelector('[data-story-char]');
    const triadSlot = story && story.querySelector('[data-story-triad]');
    const barFill = story ? [...story.querySelectorAll('.story-scroll__bar b')] : [];
    const more = story && story.querySelector('[data-story-more]');
    const revealWords = reveals.map(p => [p, [...p.querySelectorAll('.w')]]);
    let lastCh = -1, lastInt = -1, ticking = false;

    const run = () => {
      ticking = false;
      const vh = window.innerHeight;
      if (story) {
        const r = story.getBoundingClientRect();
        const total = Math.max(1, r.height - vh);
        const prog = Math.max(0, Math.min(0.9999, -r.top / total));
        const ch = Math.floor(prog * 4);
        const local = prog * 4 - ch;
        // Barra de progreso: cada tramo se llena mientras bajas.
        barFill.forEach((b, i) => { b.style.transform = `scaleX(${Math.max(0, Math.min(1, prog * 4 - i)).toFixed(3)})`; });
        if (more) more.classList.toggle('is-end', prog > 0.94);
        if (ch !== lastCh) {
          lastCh = ch;
          steps.forEach((s, i) => s.classList.toggle('is-on', i === ch));
          art.classList.remove('lit-sentir', 'lit-pensar', 'lit-actuar');
          if (ch < 3) art.classList.add('lit-' + ['sentir', 'pensar', 'actuar'][ch]);
          if (triadSlot._fx) triadSlot._fx.focus(ch < 3 ? ['sentir', 'pensar', 'actuar'][ch] : '');
        }
        const inten = ch < 3 ? 8 : Math.round((8 - 5 * Math.min(1, local * 1.6)) * 2) / 2;
        if (inten !== lastInt) {
          lastInt = inten;
          charSlot.innerHTML = M.char('enfado', { intensity: inten, arms: true });
          if (triadSlot._fx) {
            triadSlot._fx.scale('sentir', 0.6 + inten * 0.05);
            triadSlot._fx.sub('sentir', `Enfado ${String(inten).replace('.', ',')}/10`);
          }
        }
      }
      revealWords.forEach(([p, ws]) => {
        const r = p.getBoundingClientRect();
        const startY = vh * 0.9, endY = vh * 0.3;
        const k = Math.max(0, Math.min(1, (startY - r.top) / (startY - endY)));
        const lit = Math.round(k * ws.length);
        ws.forEach((w, i) => w.classList.toggle('is-lit', i < lit));
      });
    };
    fxHandler = () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } };
    window.addEventListener('scroll', fxHandler, { passive: true });
    window.addEventListener('resize', fxHandler);
    run();
  }

  /* Antes → después: el personaje se calma, el círculo de Sentir encoge,
   * la cifra cuenta hacia atrás y la aurora pasa del color de la emoción
   * al verde de la calma. Empieza cuando el bloque se ve en pantalla. */
  function playShift(box) {
    const from = Number(box.dataset.from), to = Number(box.dataset.to);
    const labels = box.querySelector('.triad-gl__labels');
    const num = box.querySelector('[data-shift-num]');
    const ch = box.querySelector('[data-shift-char]');
    const who = box.querySelector('[data-shift-who]');
    const meta = box.querySelector('[data-meta-triad]');
    const aura = box.querySelector('.aura');
    let lastChar = null, lastLabels = null;
    const draw = v => {
      const size = { sentir: v / 10, pensar: 0.85, actuar: 0.85 };
      if (meta && meta._fx) meta._fx.set(size);
      // Los textos de la tríada se recolocan en pasos de medio punto.
      const half = Math.round(v * 2) / 2;
      if (half !== lastLabels) { lastLabels = half; labels.innerHTML = T.svg({ size, tone: 'deep', label: box.dataset.label }); }
      if (num) num.textContent = Math.round(v);
      if (ch && half !== lastChar) { lastChar = half; ch.innerHTML = charOf(box.dataset.name, half); }
    };
    const done = () => { box.classList.add('is-done'); if (to < from) confetti(box.querySelector('.confetti')); };
    if (reduceMotion || from === to || !FX.gsap) { draw(to); if (who) who.textContent = 'Después'; return; }
    draw(from);
    const G = FX.gsap;
    const st = { v: from };
    const calm = ['#2CCB9F', '#8A8CFF', '#5FE0BC'];
    const io = new IntersectionObserver(es => {
      if (!es[0].isIntersecting) return;
      io.disconnect();
      const tl = G.timeline({ delay: 0.5, onComplete: done });
      if (who) {
        tl.to(who, { opacity: 0, filter: 'blur(6px)', duration: 0.35 })
          .add(() => { who.textContent = 'Después'; })
          .to(who, { opacity: 1, filter: 'blur(0px)', duration: 0.5 });
      }
      tl.to(st, { v: to, duration: 2.6, ease: 'power2.inOut', onUpdate: () => { if (box.isConnected) draw(st.v); } }, '<')
        .to(ch, { y: -6, duration: 1.3, ease: 'sine.inOut', yoyo: true, repeat: 1 }, '<')
        .add(() => { if (to < from && aura && aura._fx && aura._fx.to) aura._fx.to(calm, 2.6); }, '<');
    }, { threshold: 0.35 });
    io.observe(box);
  }

  // Una pequeña celebración cuando la emoción baja (Gentler Streak).
  function confetti(el) {
    if (!el || reduceMotion) return;
    const cols = ['#FF7A66', '#8A8CFF', '#2CCB9F', '#FFC857', '#FF77B7'];
    el.innerHTML = Array.from({ length: 26 }, (_, i) => {
      const s = 6 + Math.random() * 8;
      return `<i style="--x:${(Math.random() * 100).toFixed(1)}%;--s:${s.toFixed(1)}px;--c:${cols[i % cols.length]};--t:${(1.6 + Math.random() * 1.4).toFixed(2)}s;--dl:${(Math.random() * .5).toFixed(2)}s;--br:${i % 3 ? '50%' : '3px'}"></i>`;
    }).join('');
    setTimeout(() => { if (el.isConnected) el.innerHTML = ''; }, 3800);
  }

  function saveDraftAsEntry() {
    const entry = JSON.parse(JSON.stringify(draft));
    delete entry.ui;
    delete entry.step;
    entry.completedAt = Date.now();
    const ok = S.saveEntry(entry);
    S.clearDraft();
    draft = null;
    location.hash = '#/registro/' + entry.id;
    toast(ok ? 'Registro guardado en tu dispositivo' : 'No se ha podido guardar. Revisa el espacio del navegador.');
  }

  /* =================================================================
   * 3. Resumen (se usa al terminar y al abrir un registro guardado)
   * ================================================================= */

  function mainEmotion(e) {
    return e.before.emotions.slice().sort((a, b) => b.intensity - a.intensity)[0] || { name: '—', intensity: 0 };
  }
  function afterOf(e, name) {
    const v = e.after.emotions[name];
    return v == null ? null : v;
  }
  function actionSummary(e) {
    const parts = e.action.chips.slice();
    if (e.action.text.trim()) parts.push(e.action.text.trim());
    return parts.join(' · ');
  }

  function sideCard(kind, e) {
    const before = kind === 'before';
    const m = mainEmotion(e);
    const effectShort = { ayuda: 'Me ayuda', perjudica: 'Me perjudica', nose: 'Reacción' }[e.action.effect] || 'Reacción';
    const subs = before
      ? { sentir: `${m.name} ${m.intensity}/10`, pensar: `Lo creo al ${e.thought.belief}%`, actuar: effectShort }
      : { sentir: `${m.name} ${afterOf(e, m.name) ?? '—'}/10`, pensar: `Lo creo al ${e.alternative.belief}%`, actuar: 'Nueva acción' };
    const feel = before
      ? e.before.emotions.map(x => emoTag(x.name, x.intensity)).join(' ')
      : e.before.emotions.map(x => emoTag(x.name, afterOf(e, x.name) ?? '—'))
          .concat(e.after.calm.map(n => emoTag(n))).join(' ');
    const think = before ? e.thought.text : e.alternative.text;
    const act = before ? actionSummary(e) : e.after.action;
    const row = (k, label, body) => `
      <div class="vertex v-${k}">
        ${T.icon(k)}
        <div><div class="vertex__label">${label}</div>${body}</div>
      </div>`;
    // El círculo de Sentir crece o encoge con la intensidad de la emoción.
    const intensity = before ? m.intensity : (afterOf(e, m.name) ?? m.intensity);
    const size = { sentir: intensity / 10, pensar: 0.85, actuar: 0.85 };
    return `
      <article class="side side--${kind}">
        <div class="side__head"><h3>${before ? 'Antes' : 'Después'}</h3></div>
        ${T.svg({ subs, size, tone: 'light', label: (before ? 'Antes: ' : 'Después: ') + m.name + ' con intensidad ' + intensity + ' de 10' })}
        ${row('sentir', 'Sentir', `<div class="chips">${feel || '—'}</div>`)}
        ${row('pensar', 'Pensar', `<p>${escMultiline(think) || '—'}</p>`)}
        ${row('actuar', 'Actuar', `<p>${esc(act) || '—'}</p>`)}
      </article>`;
  }

  function changeRows(e) {
    const rows = e.before.emotions.map(x => {
      const to = afterOf(e, x.name);
      return `<div class="change__row">
        <span class="change__label">${shapeOf(x.name)}${esc(x.name)}</span>
        <span class="change__nums"><span class="from">${x.intensity}</span>${I.arrow}<span>${to ?? '—'}</span><small class="muted">/10</small></span>
      </div>`;
    });
    if (e.alternative.originalBelief != null) {
      rows.push(`<div class="change__row">
        <span class="change__label">Credibilidad del pensamiento original</span>
        <span class="change__nums"><span class="from">${e.thought.belief}%</span>${I.arrow}<span>${e.alternative.originalBelief}%</span></span>
      </div>`);
    }
    return `<div class="change">${rows.join('')}</div>`;
  }

  function reflection(e) {
    const m = mainEmotion(e);
    const to = afterOf(e, m.name);
    const drop = to == null ? 0 : m.intensity - to;
    const n = esc(m.name.toLowerCase());
    if (drop >= 3) {
      return `<p><strong>La intensidad de ${n} ha bajado de ${m.intensity} a ${to}.</strong> Lo que ha cambiado no es la situación, sino la forma de mirarla. Esa es la fuerza del triángulo.</p>`;
    }
    if (drop > 0) {
      return `<p><strong>La intensidad de ${n} ha bajado de ${m.intensity} a ${to}.</strong> Los cambios pequeños también cuentan. Con la práctica, a tu mente le resultará más fácil encontrar otra mirada.</p>`;
    }
    return `<p><strong>Esta vez la intensidad no ha bajado, y eso también está bien.</strong> A veces el sentimiento necesita su tiempo. Haberlo mirado de cerca ya es un paso. Puedes volver a este registro más adelante o llevarlo a tu próxima consulta.</p>`;
  }

  function renderSummary(e, opts) {
    opts = opts || {};
    const dists = e.explore.distortions.map(id => D.distortions.find(x => x.id === id)).filter(Boolean);
    const effectText = { ayuda: 'Me ayuda', perjudica: 'Me perjudica', nose: 'No lo sé' }[e.action.effect];
    const m = mainEmotion(e);
    const to = afterOf(e, m.name);
    const toVal = to == null ? m.intensity : to;
    return `
      <section class="shift" data-shift data-from="${m.intensity}" data-to="${toVal}" data-name="${esc(m.name)}"
        data-label="${esc(m.name)}: de ${m.intensity} a ${toVal} sobre 10">
        <div class="aura" aria-hidden="true" data-colors="${auraColorOf(m.name)},#8A8CFF,#FF7A66"><i></i><i></i><i></i></div>
        <div class="shift__stage">
          <span class="shift__who" data-shift-who aria-hidden="true">Antes</span>
          <div class="shift__char" data-shift-char aria-hidden="true">${charOf(m.name, toVal)}</div>
          <div class="shift__art">
            <div class="triad-gl" data-meta-triad><div class="triad-gl__labels">${T.svg({ size: { sentir: toVal / 10, pensar: 0.85, actuar: 0.85 }, tone: 'deep' })}</div></div>
          </div>
        </div>
        <div class="confetti" aria-hidden="true"></div>
        <div class="shift__text">
          <span class="kicker">El cambio</span>
          <div class="shift__nums" aria-hidden="true">
            <span class="shift__emo">${shapeOf(m.name)}${esc(m.name)}</span>
            <span class="shift__count"><span class="shift__from">${m.intensity}</span>${I.arrow}<strong data-shift-num>${toVal}</strong><small>/10</small></span>
          </div>
          <div class="reflection">${reflection(e)}</div>
        </div>
      </section>

      <div class="compare">${sideCard('before', e)}${sideCard('after', e)}</div>

      <section class="card" style="margin-top:16px">
        <h2 style="font-size:1.2rem">Todos los cambios</h2>
        ${changeRows(e)}
      </section>

      <section class="card card--soft" style="margin-top:16px">
        <div class="detail-block" style="margin-top:0">
          <h3>Situación</h3>
          <p>${escMultiline(e.situation) || '—'}</p>
        </div>
        ${e.before.body.length ? `<div class="detail-block"><h3>En el cuerpo</h3><div class="chips">${e.before.body.map(b => `<span class="chip chip--static">${esc(b)}</span>`).join('')}</div></div>` : ''}
        ${effectText ? `<div class="detail-block"><h3>¿La reacción ayudaba?</h3><p>${effectText}</p></div>` : ''}
        ${dists.length ? `<div class="detail-block"><h3>Trampas del pensamiento</h3><div class="chips">${dists.map(x => `<span class="chip chip--static">${esc(x.name)}</span>`).join('')}</div></div>` : ''}
        ${e.explore.evidenceFor.trim() ? `<div class="detail-block"><h3>Hechos a favor</h3><p>${escMultiline(e.explore.evidenceFor)}</p></div>` : ''}
        ${e.explore.evidenceAgainst.trim() ? `<div class="detail-block"><h3>Hechos que no encajan</h3><p>${escMultiline(e.explore.evidenceAgainst)}</p></div>` : ''}
        <div class="detail-block"><h3>Credibilidad del nuevo pensamiento</h3><p>${e.alternative.belief}%</p></div>
      </section>
      ${opts.live ? `<p class="muted center" style="margin-top:18px;font-size:.92rem">${I.lock.replace('<svg', '<svg style="width:16px;height:16px;vertical-align:-3px"')} Se guardará solo en este dispositivo.</p>` : ''}`;
  }

  /* =================================================================
   * 4. Pantallas
   * ================================================================= */

  /* ---------- Bienvenida: tres pantallas ---------- */
  let onbStep = 0;

  function viewOnboarding() {
    const dots = `<div class="onb-dots" aria-hidden="true">${[0, 1, 2].map(i => `<span class="${i === onbStep ? 'is-on' : ''}"></span>`).join('')}</div>`;
    const screens = [
      `
        <div class="onb-art">${crowd({ hidden: true })}</div>
        ${dots}
        <h1 tabindex="-1">Hola, esto es <span class="serif">Matiz</span></h1>
        <p class="lead">Un espacio para parar un momento, entender lo que sientes y encontrar otra forma de mirarlo.</p>
        <p class="muted">Un matiz es un tono de color, y también un pequeño cambio en cómo ves las cosas. Cada emoción tiene aquí su propio personaje, y su cara cambia según lo intensa que sea.</p>`,
      `
        <div class="onb-art"><div class="onb-liq liq" data-liquid="play" aria-hidden="true"><span class="liq__hint">Arrastra un círculo</span></div></div>
        ${dots}
        <h1 tabindex="-1">Sentir, pensar y actuar están conectados</h1>
        <p class="lead">Ante lo que te pasa, aparece una emoción. Con ella llega un pensamiento, y los dos te empujan a actuar de una manera.</p>
        ${vertexCards()}
        <p style="margin-top:18px">Si cambias el pensamiento por uno más justo, la emoción se suaviza y tu forma de actuar cambia con ella. Es la base de la terapia cognitivo-conductual.</p>`,
      `
        <div class="onb-art"><div style="width:120px">${M.char('calma', { arms: true })}</div></div>
        ${dots}
        <h1 tabindex="-1">Antes de <span class="serif">empezar</span></h1>
        <ul class="promise">
          <li><span class="ic">${I.mic}</span><div><strong>Puedes hablar en lugar de escribir</strong><span>Cuenta cómo te sientes con tu voz y Matiz te ayuda a ponerle nombre.</span></div></li>
          <li><span class="ic">${I.lock}</span><div><strong>Lo que escribes es tuyo</strong><span>Tus registros se guardan solo en este dispositivo. No hay cuentas ni servidores, y nadie más puede verlos.</span></div></li>
          <li><span class="ic">${I.person}</span><div><strong>Un apoyo, no un sustituto</strong><span>Matiz no reemplaza a un profesional de la salud mental. Funciona mejor como complemento de tu terapia.</span></div></li>
          <li><span class="ic">${I.heart}</span><div><strong>Ayuda siempre a mano</strong><span>Si en algún momento lo pasas muy mal, pulsa «Ayuda ahora», arriba a la derecha.</span></div></li>
        </ul>`
    ];
    return `
      <div class="view onboarding">
        ${onbStep < 2 ? '<button type="button" class="onb-skip" data-act="onboard">Saltar</button>' : ''}
        ${screens[onbStep]}
        <div class="onb-actions">
          ${onbStep > 0 ? `<button type="button" class="btn btn--secondary" data-act="onb-back">${I.left}<span class="visually-hidden">Atrás</span></button>` : ''}
          ${onbStep < 2
            ? `<button type="button" class="btn btn--primary" data-act="onb-next">Siguiente ${I.right}</button>`
            : `<button type="button" class="btn btn--primary" data-act="onboard">Empezar ${I.right}</button>`}
        </div>
      </div>`;
  }

  // Los tres vértices explicados en una frase.
  function vertexCards() {
    const v = [
      ['sentir', 'Sentir', 'Lo que sientes: emociones y sensaciones en el cuerpo. Es el punto de partida.'],
      ['pensar', 'Pensar', 'Lo que te dices sobre lo que pasa. Interpretaciones, muchas veces automáticas.'],
      ['actuar', 'Actuar', 'Lo que haces. El reflejo de cómo te sientes y de lo que piensas.']
    ];
    return `<div class="vertices">${v.map(([k, t, p]) => `
      <div class="vertex-card v-${k}">
        <h3>${t}</h3>
        <p>${p}</p>
      </div>`).join('')}</div>`;
  }

  // Las siete paradas del registro.
  const STOPS = [
    ['sentir', 'Para y siente', 'Sentir', 'Cuenta lo que te pasa, hablando o escribiendo, y ponle nombre exacto a la emoción y a su intensidad.'],
    ['sentir', 'Busca de dónde viene', 'Sentir', 'Qué ha pasado justo antes. Solo los hechos, como los grabaría una cámara.'],
    ['pensar', 'Escucha lo que te dices', 'Pensar', 'El pensamiento automático que acompaña a esa emoción, tal y como aparece.'],
    ['actuar', 'Mira cómo reaccionas', 'Actuar', 'Lo que haces o te dan ganas de hacer. Es el reflejo de lo que sientes, sin juzgarte.'],
    ['pensar', 'Ponlo a prueba', 'Pensar', '¿Es un hecho o una interpretación? Busca pruebas y reconoce las trampas típicas del pensamiento.'],
    ['pensar', 'Encuentra otra mirada', 'Pensar', 'Un pensamiento más justo. No tiene que ser positivo: basta con que sea más realista.'],
    ['all', 'Nota el cambio', 'Los tres', 'Vuelve a puntuar la emoción y decide cómo quieres actuar ahora. Verás el antes y el después.']
  ];
  function routeCards() {
    return `<ol class="route-x" aria-label="Las siete paradas de un registro">${STOPS.map(([k, t, tag, p], i) => `
      <li class="${k === 'all' ? 'all' : 'v-' + k}">
        <span class="num" aria-hidden="true">${String(i + 1).padStart(2, '0')}</span>
        <h3><small>${tag}</small><br>${t}</h3>
        <p>${p}</p>
      </li>`).join('')}</ol>`;
  }

  // Un borrador solo cuenta si ya tiene algo escrito.
  function startedDraft() {
    const d = S.getDraft();
    return d && (d.before.emotions.length || d.situation.trim()) ? d : null;
  }

  /* La historia del triángulo, contada con el scroll. */
  const STORY = [
    { v: 'sentir', n: 'Sentir', h: 'Algo pasa y aparece una emoción.', p: 'Hay mucha gente en casa y no puedes trabajar. Sientes enfado: un 8 sobre 10.', q: 'Hay mucha gente en casa y tengo trabajo pendiente.' },
    { v: 'pensar', n: 'Pensar', h: 'Con ella llega un pensamiento.', p: 'Aparece solo, muy rápido, y suena a verdad absoluta.', q: '«No voy a poder hacer nada de lo que tenía que hacer.»' },
    { v: 'actuar', n: 'Actuar', h: 'Y los dos te empujan a actuar.', p: 'La acción es el reflejo de lo que sientes: contestas mal a tu familia.', q: 'Contesto mal y pongo mala cara.' },
    { v: 'actuar', n: 'El cambio', h: 'Cambia el pensamiento y la emoción se suaviza.', p: 'No cambia la situación, cambia la forma de mirarla. El enfado baja de 8 a 3.', q: '<s>No voy a poder hacer nada.</s> Hace tiempo que no estamos todos juntos. Puedo disfrutar de este rato y retomar el trabajo mañana.' }
  ];
  /* «Así funciona» (v3.5): cuatro pasos que se recorren con botones, puntos
   * o deslizando el dedo a los lados. Sin scroll oculto: todo a la vista. */
  function howItWorks() {
    const arrowL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    return `
      <section class="section how" id="como-funciona" data-how aria-labelledby="how-title" aria-roledescription="carrusel">
        <div class="section__head"><h2 id="how-title">Así funciona <span class="serif">el triángulo</span></h2></div>
        <p class="section__intro">Un ejemplo en cuatro pasos. Pulsa «Siguiente» o desliza.</p>
        <div class="how__box">
          <div class="how__art" aria-hidden="true">
            <div class="how__char" data-how-char>${M.char('enfado', { intensity: 8, arms: true })}</div>
            <div class="how__liq liq" data-liquid="story" data-focus="sentir" data-how-triad></div>
          </div>
          <div class="how__panel">
            <div class="how__nav">
              <button type="button" class="how__prev" data-how-prev aria-label="Paso anterior" disabled>${arrowL}</button>
              <div class="how__dots">${STORY.map((s, i) => `<button type="button" data-how-dot="${i}" aria-label="Paso ${i + 1}: ${s.n}"${i === 0 ? ' aria-current="step"' : ''}></button>`).join('')}</div>
              <button type="button" class="btn btn--primary btn--sm how__next" data-how-next><span>Siguiente</span> ${I.right}</button>
            </div>
            <div class="how__cards" data-how-cards aria-live="polite">
              ${STORY.map((s, i) => `
                <article class="how__card v-${s.v}${i === 0 ? ' is-on' : ''}" data-how-card="${i}" aria-hidden="${i === 0 ? 'false' : 'true'}" aria-label="Paso ${i + 1} de ${STORY.length}">
                  <span class="n">${String(i + 1).padStart(2, '0')} · ${s.n}</span>
                  <h3>${s.h}</h3>
                  <p>${s.p}</p>
                  <span class="bubble-q">${s.q}</span>
                </article>`).join('')}
            </div>

          </div>
        </div>
      </section>`;
  }

  function setupHow() {
    const box = main.querySelector('[data-how]');
    if (!box) return;
    const cards = [...box.querySelectorAll('[data-how-card]')];
    const dots = [...box.querySelectorAll('[data-how-dot]')];
    const prev = box.querySelector('[data-how-prev]');
    const next = box.querySelector('[data-how-next]');
    const charSlot = box.querySelector('[data-how-char]');
    const triad = box.querySelector('[data-how-triad]');
    let cur = 0, lastInt = 8, tween = null;
    const KEYS = ['sentir', 'pensar', 'actuar'];

    const setInt = v => {
      const half = Math.round(v * 2) / 2;
      if (triad._fx) { triad._fx.scale('sentir', 0.6 + v * 0.05); triad._fx.sub('sentir', `Enfado ${String(half).replace('.', ',')}/10`); }
      if (half !== lastInt) { lastInt = half; charSlot.innerHTML = M.char('enfado', { intensity: half, arms: true }); }
    };
    function go(i) {
      i = Math.max(0, Math.min(cards.length - 1, i));
      const back = i < cur;
      cur = i;
      cards.forEach((c, k) => {
        c.classList.toggle('is-on', k === i);
        c.classList.toggle('is-back', back && k === i);
        c.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      });
      dots.forEach((d, k) => { if (k === i) d.setAttribute('aria-current', 'step'); else d.removeAttribute('aria-current'); });
      prev.disabled = i === 0;
      next.querySelector('span').textContent = i === cards.length - 1 ? 'Ver otra vez' : 'Siguiente';
      if (triad._fx) triad._fx.focus(i < 3 ? KEYS[i] : '');
      // En «El cambio» el enfado baja de 8 a 3 poco a poco.
      if (tween) { tween.kill ? tween.kill() : null; tween = null; }
      if (i === 3) {
        if (FX.gsap && !reduceMotion) { const st = { v: 8 }; tween = FX.gsap.to(st, { v: 3, duration: 2.2, delay: .35, ease: 'power2.inOut', onUpdate: () => setInt(st.v) }); }
        else setInt(3);
      } else setInt(8);
    }
    next.addEventListener('click', () => go(cur === cards.length - 1 ? 0 : cur + 1));
    prev.addEventListener('click', () => go(cur - 1));
    dots.forEach((d, k) => d.addEventListener('click', () => go(k)));
    box.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { go(cur + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(cur - 1); e.preventDefault(); }
    });
    // Deslizar el dedo a los lados sobre la tarjeta.
    const area = box.querySelector('.how__panel');
    let sx = 0, sy = 0, on = false;
    area.addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; on = true; }, { passive: true });
    area.addEventListener('touchend', e => {
      if (!on) return; on = false;
      const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.3) go(cur + (dx < 0 ? 1 : -1));
    }, { passive: true });
    go(0);
  }

  function storyScroll() {
    return `
      <section class="story-scroll" id="como-funciona" data-story aria-labelledby="story-scroll-title">
        <div class="story-scroll__sticky">
          <div class="story-scroll__head">
            <h2 class="story-scroll__title" id="story-scroll-title">Así funciona <span class="serif">el triángulo</span></h2>
            <div class="story-scroll__meta" aria-hidden="true">
              <div class="story-scroll__bar">${STORY.map(() => '<i><b></b></i>').join('')}</div>
              <span class="story-scroll__more" data-story-more>Sigue bajando <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg></span>
            </div>
          </div>
          <div class="story-scroll__art lit-sentir" data-story-art>
            <div class="story-scroll__char" data-story-char aria-hidden="true">${M.char('enfado', { intensity: 8, arms: true })}</div>
            <div class="story-liq liq" data-liquid="story" data-focus="sentir" data-story-triad aria-hidden="true"></div>
          </div>
          <ol class="story-scroll__steps">
            ${STORY.map((s, i) => `
              <li class="v-${s.v}${i === 0 ? ' is-on' : ''}" data-story-step="${i}">
                <span class="n">${String(i + 1).padStart(2, '0')} · ${s.n}</span>
                <h3>${s.h}</h3>
                <p>${s.p}</p>
                <span class="bubble-q">${s.q}</span>
              </li>`).join('')}
          </ol>
        </div>
      </section>`;
  }

  // Frase partida en palabras para iluminarlas al bajar.
  function words(text, cls) {
    return text.split(' ').map(w => `<span class="w${cls ? ' ' + cls : ''}">${esc(w)}</span>`).join(' ');
  }

  function marquee() {
    const all = D.families.flatMap(f => f.emotions.slice(0, 5)).concat(D.calmEmotions.slice(0, 6));
    const half = Math.ceil(all.length / 2);
    const row = list => list.map(n => `<span class="marquee__item">${shapeOf(n, '', 6)}${esc(n)}</span>`).join('');
    const a = row(all.slice(0, half)), b = row(all.slice(half));
    return `
      <section class="marquee" aria-hidden="true">
        <div class="marquee__track">${a}${a}</div>
        <div class="marquee__track marquee__track--rev">${b}${b}</div>
      </section>`;
  }

  function viewHome() {
    const entries = S.entries();
    const d = startedDraft();
    const recent = entries.slice(0, 3);
    const hour = new Date().getHours();
    const hello = hour < 6 ? 'Buenas noches' : hour < 14 ? 'Buenos días' : hour < 21 ? 'Buenas tardes' : 'Buenas noches';

    return `
      <div class="view home">
        <section class="stage bleed hero-x">
          <div class="aura" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="hero-x__inner">
            <span class="eyebrow">${hello}</span>
            <h1 class="display" tabindex="-1" aria-label="Lo que sientes tiene matices">
              <span class="line" aria-hidden="true"><span style="--i:0">Lo que</span></span>
              <span class="line" aria-hidden="true"><span style="--i:1">sientes tiene</span></span>
              <span class="line" aria-hidden="true"><span style="--i:2"><em>matices</em>.</span></span>
            </h1>
            <p class="hero-x__lead">Cuéntalo hablando o escribiendo, descubre qué pensamiento hay detrás y encuentra otra forma de mirarlo.</p>
            <div class="btn-row">
              <a class="btn btn--light" href="#/nuevo" data-act="new-entry">${d ? 'Empezar uno nuevo' : 'Empezar un registro'} ${I.right}</a>
              <a class="btn btn--glass" href="#como-funciona" data-scroll>Cómo funciona</a>
            </div>
          </div>
          <div class="hero-x__art liq" data-liquid="play" aria-hidden="true">
            <span class="liq__hint">Arrastra un círculo</span>
          </div>
          ${crowd()}
        </section>

        ${!S.isAvailable() ? `<div class="card card--warn" style="margin-top:20px"><strong>Este navegador no permite guardar datos.</strong> Puedes usar la herramienta, pero los registros se perderán al cerrar. Prueba con otro navegador o desactiva el modo privado.</div>` : ''}

        ${d ? `
          <section class="card draft-banner">
            <p><strong>Tienes un registro a medias.</strong><br><span class="muted">Empezado ${fmtWhen(d.createdAt).toLowerCase()} · paso ${Math.min(d.step + 1, STEPS.length - 1)} de ${STEPS.length - 1}</span></p>
            <div class="btn-row">
              <button type="button" class="btn btn--ghost btn--sm" data-act="discard-draft">Descartar</button>
              <a class="btn btn--primary btn--sm" href="#/nuevo">Continuar ${I.right}</a>
            </div>
          </section>` : ''}

        ${recent.length ? `
          <section class="section">
            <div class="section__head"><h2>Tus últimos <span class="serif">matices</span></h2><a href="#/historial">Ver todos</a></div>
            <ul class="tapiz">${recent.map(entryItem).join('')}</ul>
          </section>` : ''}

        ${marquee()}

        ${howItWorks()}

        <section class="section reveal-words" aria-label="Cómo te trata Matiz">
          <p class="v-sentir">${words('Sin prisa.', 'lead-w')} ${words('Cada registro va a tu ritmo. Puedes dejarlo a medias y volver cuando quieras.')}</p>
          <p class="v-pensar">${words('Sin culpa.', 'lead-w')} ${words('No hay rachas ni avisos. Un día sin registro nunca es un fallo.')}</p>
          <p class="v-actuar">${words('Sin miradas ajenas.', 'lead-w')} ${words('Todo se queda en tu dispositivo. Sin cuentas, sin servidores.')}</p>
        </section>

        <section class="section ringed">
          <div class="ring" aria-hidden="true">
            <svg class="ring__text" viewBox="0 0 300 300">
              <defs><path id="ring-path" d="M150 150m-128 0a128 128 0 1 1 256 0a128 128 0 1 1-256 0"/></defs>
              <text><textPath href="#ring-path" textLength="800" lengthAdjust="spacing">Un pensamiento no es un hecho · Un pensamiento no es un hecho ·</textPath></text>
            </svg>
            <div class="ring__char">${M.char('calma', { arms: true })}</div>
          </div>
          <div>
            <span class="eyebrow">La idea clave</span>
            <h2>Un pensamiento <span class="serif">no es</span> un hecho.</h2>
            <p class="lead">Es una interpretación, y casi siempre hay más de una. Esta es la base de la terapia cognitivo-conductual: si encuentras una mirada más justa, lo que sientes cambia con ella.</p>
            <div class="btn-row" style="margin-top:22px">
              <a class="btn btn--primary" href="#/nuevo" data-act="new-entry">Probarlo ahora ${I.right}</a>
              <a class="btn btn--secondary" href="#/aprender">Saber más</a>
            </div>
          </div>
        </section>

        <section class="section">
          <div class="section__head"><h2>Siete paradas <span class="serif">cortas</span></h2><span class="route-hint" aria-hidden="true">Desliza ${I.arrow}</span></div>
          <p class="section__intro">De lo que sientes a una forma más justa de mirarlo. Se tarda entre cinco y diez minutos.</p>
          ${routeCards()}
        </section>

        <footer class="bigfoot">
          <span class="bigfoot__word" aria-hidden="true">matiz</span>
          <p class="footer-note">Matiz es una herramienta de apoyo y no sustituye la atención de un profesional.<br>Si estás en peligro, llama al <a href="tel:112">112</a>. Si tienes pensamientos de suicidio, llama al <a href="tel:024">024</a>.</p>
          <p class="footer-note footer-note--legal">© ${LEGAL_YEAR} ${LEGAL_OWNER} · <a href="#/ajustes/legal">Aviso legal y privacidad</a></p>
        </footer>
      </div>`;
  }

  // Cada registro es una franja de color: del color de la emoción (antes)
  // al verde de la calma (después). Juntas forman un tapiz (Every day is a gift).
  function entryItem(e) {
    const m = mainEmotion(e);
    const to = afterOf(e, m.name);
    const drop = to == null ? 0 : m.intensity - to;
    const toMix = Math.max(10, Math.min(40, 10 + drop * 6));
    return `
      <li>
        <a class="ribbon" href="#/registro/${e.id}" style="--from:${colorOf(m.name)};--to:var(--fam-calma);--to-mix:${toMix}%"
           aria-label="${esc(m.name)}, de ${m.intensity} a ${to ?? 'sin dato'}. ${esc(fmtWhen(e.createdAt))}">
          <span class="ribbon__char" aria-hidden="true">${charOf(m.name, to ?? m.intensity, { legs: false })}</span>
          <span class="ribbon__main">
            <span class="ribbon__emo">${esc(m.name)}</span>
            <span class="ribbon__thought">${esc(e.thought.text)}</span>
          </span>
          <span class="ribbon__side">
            <span class="ribbon__nums"><span class="from">${m.intensity}</span> → ${to ?? '—'}</span>
            <span class="ribbon__date">${fmtWhen(e.createdAt)}</span>
          </span>
        </a>
      </li>`;
  }
  function countTop(list, n) {
    const map = new Map();
    list.forEach(x => map.set(x, (map.get(x) || 0) + 1));
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
  }

  function bars(items, colorFn) {
    const max = Math.max(...items.map(i => i[1]), 1);
    return `<ul class="bars">${items.map(([label, n]) => `
      <li class="bar" style="--chip:${colorFn(label)}">
        <span>${esc(label)}</span>
        <span class="bar__track"><span class="bar__fill" style="display:block;width:${(n / max) * 100}%"></span></span>
        <span class="bar__n">${n}</span>
      </li>`).join('')}</ul>`;
  }

  /* Evolución: un trazo por registro, de la intensidad de antes (anillo)
   * a la de después (punto relleno). Cuanto más largo el trazo, más bajó. */
  function evolution(entries) {
    const list = entries.slice(0, 14).reverse();
    const monthShort = new Intl.DateTimeFormat('es-ES', { month: 'short' });
    let lastMonth = '';
    const cols = list.map(e => {
      const d = new Date(e.createdAt);
      const mon = monthShort.format(d).replace('.', '');
      const showMon = mon !== lastMonth;
      lastMonth = mon;
      const m = mainEmotion(e);
      const to = afterOf(e, m.name);
      const a = m.intensity, b = to == null ? a : to;
      const hi = Math.max(a, b), lo = Math.min(a, b);
      const label = `${fmtWhen(e.createdAt)}. ${m.name}: de ${a} a ${b} sobre 10`;
      return `
        <li>
          <a class="evo__col" href="#/registro/${e.id}" aria-label="${esc(label)}" data-tip="${esc(label)}">
            <span class="evo__stem" style="bottom:${lo * 10}%;height:${(hi - lo) * 10}%"></span>
            <span class="evo__dot evo__dot--before" style="bottom:${a * 10}%"></span>
            <span class="evo__dot evo__dot--after" style="bottom:${b * 10}%"></span>
          </a>
          <span class="evo__x" aria-hidden="true">${d.getDate()}${showMon ? `<small>${mon}</small>` : ''}</span>
        </li>`;
    }).join('');
    return `
      <section class="evo" aria-labelledby="evo-title">
        <div class="evo__head">
          <h2 id="evo-title">Tu evolución</h2>
          <div class="evo__legend" aria-hidden="true">
            <span><i class="evo__key evo__key--before"></i>Antes</span>
            <span><i class="evo__key evo__key--after"></i>Después</span>
          </div>
        </div>
        <p class="evo__sub">Intensidad de la emoción principal en cada registro (0 a 10). Toca uno para abrirlo.</p>
        <div class="evo__plot">
          <div class="evo__grid" aria-hidden="true"><span data-v="10"></span><span data-v="5"></span><span data-v="0"></span></div>
          <ol class="evo__cols">${cols}</ol>
        </div>
      </section>`;
  }

  function viewHistory() {
    const entries = S.entries();
    if (!entries.length) {
      return `
        <div class="view">
          <div class="page-head"><span class="eyebrow">Tu tapiz</span><h1 tabindex="-1">Historial</h1></div>
          <div class="card empty">
            ${crowd({ hidden: true })}
            <p><strong>Todavía no hay registros.</strong><br>Cuando completes el primero, aparecerá aquí junto con tu evolución.</p>
            <a class="btn btn--primary" href="#/nuevo">Empezar un registro</a>
          </div>
        </div>`;
    }

    // Indicadores generales
    const drops = entries.map(e => {
      const m = mainEmotion(e); const to = afterOf(e, m.name);
      return to == null ? 0 : m.intensity - to;
    });
    const avgDrop = drops.reduce((a, b) => a + b, 0) / drops.length;
    const improved = drops.filter(x => x > 0).length;
    const topEmotions = countTop(entries.flatMap(e => e.before.emotions.map(x => x.name)), 5);
    const topDist = countTop(entries.flatMap(e => e.explore.distortions), 4)
      .map(([id, n]) => [(D.distortions.find(x => x.id === id) || { name: id }).name, n]);
    const topActions = countTop(entries.flatMap(e => e.action.chips), 4);

    // Agrupar por mes
    const groups = [];
    entries.forEach(e => {
      const label = cap(monthFmt.format(e.createdAt));
      let g = groups[groups.length - 1];
      if (!g || g.label !== label) { g = { label, items: [] }; groups.push(g); }
      g.items.push(e);
    });

    // Resumen en lenguaje sencillo (como Gentler Streak): sin rachas ni
    // comparaciones, solo cómo te ha ido a ti.
    const weekAgo = Date.now() - 7 * 86400000;
    const thisWeek = entries.filter(e => e.createdAt >= weekAgo).length;
    const topName = topEmotions.length ? topEmotions[0][0].toLowerCase() : '';
    const plain = [
      thisWeek
        ? `Esta semana has parado a mirar lo que sientes <strong>${thisWeek} ${thisWeek === 1 ? 'vez' : 'veces'}</strong>.`
        : `Esta semana no has hecho ningún registro, y está bien: Matiz está aquí cuando lo necesites.`,
      avgDrop > 0
        ? `Después de cambiar el pensamiento, la emoción ha bajado de media <strong>${avgDrop.toFixed(1).replace(/\.0$/, '').replace('.', ',')} puntos</strong>.`
        : `Por ahora la intensidad no ha bajado de media. Mirarlo de cerca ya es un paso.`,
      topName && entries.length >= 3 ? `La emoción que más aparece es <strong>${esc(topName)}</strong>. Puede ser un buen tema para tu próxima consulta.` : ''
    ].filter(Boolean).join(' ');

    return `
      <div class="view">
        <div class="page-head"><span class="eyebrow">Tu tapiz</span><h1 tabindex="-1">Tus <span class="serif">matices</span></h1></div>
        <p class="plain">${plain}</p>

        <div class="stats" style="margin-top:20px">
          <div class="stat"><div class="stat__value">${entries.length}</div><div class="stat__label">registro${entries.length === 1 ? '' : 's'}</div></div>
          <div class="stat"><div class="stat__value">${avgDrop > 0 ? '−' : ''}${Math.abs(avgDrop).toFixed(1).replace('.', ',')}</div><div class="stat__label">puntos de intensidad de media</div></div>
          <div class="stat"><div class="stat__value">${Math.round((improved / entries.length) * 100)}%</div><div class="stat__label">de las veces te sentiste mejor</div></div>
        </div>

        ${evolution(entries)}

        ${entries.length >= 2 ? `
          <div class="two-col" style="margin-top:14px">
            <section class="card"><h2 style="font-size:1.1rem">Emociones más frecuentes</h2>${bars(topEmotions, colorOf)}</section>
            <section class="card"><h2 style="font-size:1.1rem">Trampas que más se repiten</h2>${topDist.length ? bars(topDist, () => 'var(--pensar)') : '<p class="muted" style="margin:0">Aún no has marcado ninguna.</p>'}</section>
          </div>
          ${topActions.length ? `<section class="card" style="margin-top:14px"><h2 style="font-size:1.1rem">Reacciones más habituales</h2>${bars(topActions, () => 'var(--fam-rechazo)')}</section>` : ''}
        ` : ''}

        ${groups.map(g => `
          <h2 class="month-label">${g.label}</h2>
          <ul class="tapiz">${g.items.map(entryItem).join('')}</ul>`).join('')}
      </div>`;
  }

  function viewEntry(id) {
    const e = S.getEntry(id);
    if (!e) {
      return `<div class="view"><h1 tabindex="-1">Registro no encontrado</h1><p>Puede que se haya borrado.</p><a class="btn btn--secondary" href="#/historial">Volver al historial</a></div>`;
    }
    return `
      <div class="view">
        <div class="no-print" style="margin-bottom:10px"><a class="btn btn--ghost btn--sm" href="#/historial" style="padding-left:6px">${I.left} Historial</a></div>
        <div class="print-only"><strong>Matiz · Registro de pensamientos</strong></div>
        <span class="kicker">Registro</span>
        <h1 tabindex="-1">${fmtDate(e.createdAt)}</h1>
        <div class="detail-meta">${timeFmt.format(e.createdAt)} · ${esc(mainEmotion(e).name)}</div>
        ${renderSummary(e)}
        <div class="btn-row no-print" style="margin-top:22px">
          <button type="button" class="btn btn--secondary" data-act="print">${I.print} Imprimir o guardar en PDF</button>
          <button type="button" class="btn btn--danger" data-act="delete-entry" data-id="${e.id}">${I.trash} Borrar</button>
        </div>
      </div>`;
  }

  function viewLearn() {
    return `
      <div class="view home">
        <section class="stage bleed page-hero">
          <div class="aura" aria-hidden="true"><i></i><i></i><i></i></div>
          <div class="hero-x__inner">
            <span class="eyebrow">Aprender</span>
            <h1 class="display" tabindex="-1" aria-label="Sentir, pensar y actuar">
              <span class="line" aria-hidden="true"><span style="--i:0">Sentir, <em>pensar</em></span></span>
              <span class="line" aria-hidden="true"><span style="--i:1">y actuar.</span></span>
            </h1>
            <p class="hero-x__lead">Lo que sentimos, lo que pensamos y lo que hacemos están conectados. Si cambia uno, cambian los otros dos.</p>
            <nav class="toc" aria-label="En esta página">
              <a href="#l-triangulo" data-scroll>El triángulo cognitivo</a>
              <a href="#l-emociones" data-scroll>Las emociones</a>
              <a href="#l-trampas" data-scroll>Trampas del pensamiento</a>
              <a href="#l-consejos" data-scroll>Consejos</a>
              <a href="#l-base" data-scroll>Base científica</a>
            </nav>
          </div>
          ${crowd({ hidden: true })}
        </section>

        <section class="section learn-section" id="l-triangulo">
          <h2>El triángulo <span class="serif">cognitivo</span></h2>
          <div class="card">
            <p>Ante una misma situación, dos personas pueden sentirse de forma muy distinta. La diferencia está en <strong>cómo la interpretan</strong>. Ese pensamiento, muchas veces automático y rapidísimo, despierta una emoción, y la emoción nos empuja a actuar de una manera.</p>
            <p>Cuando el sentimiento es negativo, suele venir acompañado de pensamientos negativos, y acabamos actuando de una forma que no nos beneficia, ni a quienes nos rodean. Es un círculo que se alimenta solo.</p>
            <p style="margin:0">La buena noticia es que también funciona al revés. <strong>Si encontramos un pensamiento más justo, el sentimiento se suaviza</strong> y, con él, cambia nuestra forma de actuar.</p>
          </div>
          <div style="margin-top:16px">${vertexCards()}</div>
          <div class="card card--soft">
            <h3>Un ejemplo</h3>
            <div class="detail-block"><h3>Sentir</h3><p>Enfado, 8/10.</p></div>
            <div class="detail-block"><h3>Pensar</h3><p>«Hay mucha gente en casa y no puedo hacer nada de lo que tenía que hacer.»</p></div>
            <div class="detail-block"><h3>Actuar</h3><p>Contestar mal y poner mala cara a la familia.</p></div>
            <div class="detail-block"><h3>Otra forma de verlo</h3><p>«Hace tiempo que no estamos todos juntos. Puedo disfrutar de este rato y retomar el trabajo mañana.»</p></div>
            <div class="detail-block"><h3>Después</h3><p>Enfado, 3/10, con algo de aceptación. En lugar de contestar mal, disfrutar del rato con la familia.</p></div>
          </div>
        </section>

        <section class="section learn-section" id="l-emociones">
          <h2>Las <span class="serif">emociones</span></h2>
          <p>Todas las emociones tienen una función, también las desagradables. El objetivo no es dejar de sentir, sino <strong>reconocer lo que sentimos</strong> para que no nos arrastre.</p>
          <div class="family-list">
            ${D.families.map(f => `
              <div class="family-item" style="--chip:${f.color}">
                <div class="family-item__head">
                  ${M.char(f.id, { intensity: 6 })}
                  <div><h3>${esc(f.name)}</h3><p>${esc(f.function)}</p></div>
                </div>
                <dl class="emo-defs">${f.emotions.map(n => `<div><dt>${esc(n)}</dt><dd>${esc(D.definitions[n] || '')}</dd></div>`).join('')}</dl>
              </div>`).join('')}
          </div>
        </section>

        <section class="section learn-section" id="l-trampas">
          <h2>Trampas del <span class="serif">pensamiento</span></h2>
          <p>En psicología se llaman <strong>distorsiones cognitivas</strong>. Todo el mundo cae en ellas, sobre todo cuando las emociones son intensas. Reconocerlas ayuda a tomar distancia.</p>
          <div class="dist-full">
            ${D.distortions.map(x => `
              <div class="card">
                <h3>${esc(x.name)}</h3>
                <p>${esc(x.short)}</p>
                <p><em>${esc(x.example)}</em></p>
                <p class="q">${esc(x.question)}</p>
              </div>`).join('')}
          </div>
        </section>

        <section class="section learn-section" id="l-consejos">
          <h2>Consejos para un buen registro</h2>
          <div class="card">
            <ul class="prompt-list">
              <li><strong>Hazlo cerca del momento.</strong> La mejor señal para empezar es un cambio brusco en cómo te sientes.</li>
              <li><strong>Separa hechos de interpretaciones.</strong> «Me ha contestado seco» es un hecho; «está harto de mí» es una interpretación.</li>
              <li><strong>El nuevo pensamiento no tiene que ser positivo.</strong> Tiene que ser más justo y tener en cuenta toda la información.</li>
              <li><strong>No esperes que el sentimiento desaparezca.</strong> Que baje unos puntos ya es un buen resultado.</li>
              <li><strong>La práctica cuenta.</strong> Al principio cuesta. Con el tiempo, encontrar otra mirada sale casi solo.</li>
              <li><strong>Llévalo a consulta.</strong> Tus registros son un material muy valioso para trabajar con tu psicólogo o psicóloga.</li>
            </ul>
          </div>
        </section>

        <section class="section learn-section" id="l-base">
          <h2>Base científica</h2>
          <div class="card">
            <p>Esta herramienta se inspira en la <strong>terapia cognitivo-conductual (TCC)</strong>, desarrollada por Aaron T. Beck en los años sesenta y hoy una de las terapias psicológicas más estudiadas.</p>
            <p>El registro sigue la estructura del <strong>registro de pensamientos</strong> de Beck, ampliado por Christine Padesky con la búsqueda de pruebas y el pensamiento alternativo. Las trampas del pensamiento se basan en la clasificación de David Burns.</p>
            <p style="margin:0" class="muted"><small>Lecturas recomendadas: Greenberger y Padesky, <em>El control de tu estado de ánimo</em>. Burns, <em>Sentirse bien</em>. Beck, <em>Terapia cognitiva de la depresión</em>.</small></p>
          </div>
          <div class="notice" style="margin-top:14px">${I.info}<p>Matiz es una herramienta de apoyo y no sustituye la evaluación ni el tratamiento de un profesional de la salud mental.</p></div>
        </section>
      </div>`;
  }

  function viewHelp() {
    return `
      <div class="view">
        <span class="kicker" style="color:var(--danger)">Ayuda ahora</span>
        <h1 tabindex="-1">No tienes por qué pasarlo <span class="serif">en soledad</span></h1>
        <p class="lead">Si estás pasando por un momento muy difícil, hablar con alguien puede ayudar. Estas líneas son gratuitas y confidenciales.</p>

        <div class="crisis-list" style="margin-top:20px">
          ${D.crisis.map(c => `
            <a class="card crisis" href="tel:${c.tel}">
              <span class="crisis__num">${c.number}</span>
              <span><span class="crisis__name">${esc(c.name)}</span><br><span class="crisis__detail">${esc(c.detail)}</span></span>
              <span class="crisis__call" aria-hidden="true">${I.phone}</span>
            </a>`).join('')}
        </div>
        <p class="muted" style="font-size:.9rem;margin-top:10px">Teléfonos de España. Si estás en otro país, llama al número de emergencias local.</p>

        <section class="section">
          <h2>Respira un momento</h2>
          <div class="breath" data-breath>
            <div class="aura" aria-hidden="true"><i></i><i></i><i></i></div>
            <p class="muted" style="margin:0">Mantén pulsado el círculo mientras inspiras, unos 4 segundos. Suelta y deja salir el aire despacio, unos 6. Alargar la exhalación ayuda al cuerpo a calmarse.</p>
            <button type="button" class="breath__stage breath__hold" data-breath-hold aria-label="Mantén pulsado para inspirar y suelta para espirar" aria-describedby="breath-say">
              <svg class="breath__prog" viewBox="0 0 240 240" aria-hidden="true">
                <circle cx="120" cy="120" r="116" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="4"/>
                <circle class="breath__prog-ring" cx="120" cy="120" r="116" fill="none" stroke="#8FF0D2" stroke-width="4" stroke-linecap="round" stroke-dasharray="728.8" stroke-dashoffset="728.8"/>
              </svg>
              <span class="breath__circle" aria-hidden="true"></span>
              <span class="breath__char" aria-hidden="true">${M.char('calma', { legs: false })}</span>
              <span class="breath__label" data-breath-label aria-hidden="true">Mantén</span>
            </button>
            <p class="breath__say" id="breath-say" aria-live="polite" data-breath-say>Mantén pulsado e inspira</p>
            <p class="muted" style="margin:6px 0 0;font-size:.85rem" data-breath-count></p>
          </div>
        </section>

        <section class="section">
          <h2>Vuelve al presente: 5, 4, 3, 2, 1</h2>
          <div class="card">
            <p class="muted">Cuando la ansiedad sube, usar los sentidos ayuda a volver al aquí y ahora. Tómate tu tiempo con cada paso.</p>
            <ol class="grounding">
              <li><span class="n">5</span><span>cosas que puedas <strong>ver</strong> a tu alrededor.</span></li>
              <li><span class="n">4</span><span>cosas que puedas <strong>tocar</strong>. Nota su textura.</span></li>
              <li><span class="n">3</span><span>sonidos que puedas <strong>oír</strong>.</span></li>
              <li><span class="n">2</span><span>cosas que puedas <strong>oler</strong>.</span></li>
              <li><span class="n">1</span><span>cosa que puedas <strong>saborear</strong>.</span></li>
            </ol>
          </div>
        </section>
      </div>`;
  }

  function viewSettings() {
    const n = S.entries().length;
    return `
      <div class="view">
        <span class="kicker">Privacidad y datos</span>
        <h1 tabindex="-1">Tus datos son <span class="serif">solo tuyos</span></h1>
        <p class="lead">Matiz no tiene cuentas ni servidores. Todo lo que escribes se guarda únicamente en el navegador de este dispositivo.</p>

        <div class="notice" style="margin:18px 0">${I.lock}<div><p><strong>Qué significa esto:</strong> nadie más puede leer tus registros, ni siquiera quien ha creado la app. A cambio, si borras los datos del navegador o cambias de dispositivo, se pierden. Haz una copia de seguridad de vez en cuando.</p><p><strong>Sobre el dictado por voz:</strong> para convertir tu voz en texto, el navegador usa su propio servicio de reconocimiento de voz (por ejemplo, el de Google en Chrome o el de Apple en Safari), que puede procesar el audio en sus servidores. El texto resultante se guarda solo aquí. Si prefieres que tu voz no salga del dispositivo, escribe o usa el dictado del teclado de tu móvil.</p></div></div>

        <div class="settings-list">
          <div class="card settings-item">
            <div><strong>Copia de seguridad</strong><p>Descarga un archivo con tus ${n} registro${n === 1 ? '' : 's'}. Guárdalo en un lugar seguro.</p></div>
            <button type="button" class="btn btn--secondary" data-act="export" ${n ? '' : 'disabled'}>${I.download} Descargar</button>
          </div>
          <div class="card settings-item">
            <div><strong>Restaurar una copia</strong><p>Recupera registros desde un archivo de copia de seguridad. No borra los que ya tienes.</p></div>
            <label class="btn btn--secondary">${I.upload} Elegir archivo<input type="file" accept="application/json,.json" data-act="import" class="visually-hidden"></label>
          </div>
          <div class="card settings-item">
            <div><strong>Volver a ver la bienvenida</strong><p>La presentación inicial de la herramienta.</p></div>
            <button type="button" class="btn btn--secondary" data-act="show-onboarding">Ver</button>
          </div>
          <div class="card settings-item">
            <div><strong>Borrar todo</strong><p>Elimina todos tus registros y el borrador de este dispositivo. No se puede deshacer.</p></div>
            <button type="button" class="btn btn--danger" data-act="clear-all">${I.trash} Borrar todo</button>
          </div>
        </div>

        ${legalSection()}

        <p class="footer-note">Matiz · versión 3.5<br>Herramienta de apoyo basada en la terapia cognitivo-conductual. No sustituye la atención de un profesional.<br>© ${LEGAL_YEAR} ${LEGAL_OWNER}. Todos los derechos reservados.</p>
      </div>`;
  }

  /* ---------- Aviso legal y privacidad ----------
   * Va al final de «Privacidad» (sin pestaña propia). Se puede enlazar con
   * #/ajustes/legal: la página baja sola hasta aquí. */
  const LEGAL_OWNER = 'carlospastxr';
  const LEGAL_YEAR = 2026;
  function legalSection() {
    const item = (title, body, open) => `
      <details class="legal__item"${open ? ' open' : ''}>
        <summary>${title}<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></summary>
        <div class="legal__body">${body}</div>
      </details>`;
    const ext = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;
    return `
      <section class="legal" id="legal" aria-labelledby="legal-title">
        <h2 id="legal-title">Aviso legal y <span class="serif">privacidad</span></h2>
        <p class="muted">Lo importante, en pocas palabras. Última actualización: diciembre de ${LEGAL_YEAR}.</p>
        <div class="legal__list">
          ${item('Qué es Matiz y qué no es', `
            <p>Matiz es una herramienta gratuita de apoyo y autorregistro, inspirada en ideas de la terapia cognitivo-conductual, pensada para uso personal.</p>
            <p><strong>No es un producto sanitario.</strong> No diagnostica, no trata ni previene ninguna enfermedad o trastorno, y no sustituye la atención de un psicólogo, médico u otro profesional de la salud. Los contenidos son divulgativos.</p>
            <p>Si estás en tratamiento, úsala como complemento y coméntalo con tu profesional.</p>`, true)}
          ${item('Si lo estás pasando muy mal', `
            <p>Matiz no puede atender emergencias. Si estás en peligro, llama al <a href="tel:112">112</a>. Si tienes pensamientos de suicidio, llama al <a href="tel:024">024</a>: es gratuito, confidencial y atiende las 24 horas.</p>
            <p>Tienes más recursos en <a href="#/ayuda">Ayuda ahora</a>.</p>`)}
          ${item('Tus datos', `
            <p>Matiz no tiene cuentas, servidores ni base de datos. Tus registros se guardan solo en el almacenamiento del navegador de este dispositivo. Quien ha creado Matiz no puede verlos ni los recibe.</p>
            <p>Tú decides qué hacer con ellos: puedes descargar una copia o borrarlos cuando quieras desde esta misma página.</p>
            <p>Matiz no usa cookies, publicidad, analítica ni rastreadores. Solo guarda en el navegador lo necesario para funcionar (tus registros y preferencias), por eso no verás ningún aviso de cookies.</p>`)}
          ${item('Dictado por voz', `
            <p>Si decides hablar en lugar de escribir, el navegador usa su propio servicio de reconocimiento de voz (por ejemplo, el de Google en Chrome o el de Apple en Safari), que puede procesar el audio en sus servidores según sus propias condiciones. Matiz solo recibe el texto, que se guarda en tu dispositivo.</p>
            <p>Si prefieres que tu voz no salga del dispositivo, escribe o usa el dictado del teclado de tu móvil.</p>`)}
          ${item('Dónde está alojada la web', `
            <p>La web se sirve desde GitHub Pages (GitHub, Inc.). Como cualquier servidor, GitHub puede registrar datos técnicos de las visitas, como la dirección IP, por motivos de seguridad. Matiz no tiene acceso a esos datos. Más información en la ${ext('https://docs.github.com/es/site-policy/privacy-policies/github-general-privacy-statement', 'declaración de privacidad de GitHub')}.</p>`)}
          ${item('Propiedad intelectual', `
            <p>© ${LEGAL_YEAR} ${LEGAL_OWNER}. El nombre, el diseño, los textos, los personajes, las ilustraciones y el código de Matiz están protegidos por la ley de propiedad intelectual. <strong>Todos los derechos reservados.</strong></p>
            <p>Puedes usar Matiz libremente para tu uso personal. No está permitido copiarla, modificarla, redistribuirla ni usarla con fines comerciales, total o parcialmente, sin permiso expreso.</p>
            <p>Las librerías y tipografías de terceros conservan sus propias licencias (ver «Créditos»).</p>`)}
          ${item('Créditos', `
            <ul>
              <li>${ext('https://gsap.com', 'GSAP')} y SplitText, de GreenSock: ${ext('https://gsap.com/standard-license', 'licencia estándar gratuita de GSAP')}.</li>
              <li>${ext('https://github.com/darkroomengineering/lenis', 'Lenis')}, de darkroom.engineering: licencia MIT.</li>
              <li>Tipografías Bricolage Grotesque y Figtree: SIL Open Font License 1.1.</li>
              <li>Algunos efectos de movimiento están inspirados en ${ext('https://reactbits.dev', 'React Bits')} y se han reescrito para Matiz.</li>
            </ul>`)}
          ${item('Sin garantías', `
            <p>Matiz se ofrece tal cual y de forma gratuita. En la medida en que lo permita la ley, no se garantiza que esté siempre disponible o libre de errores, ni se asume responsabilidad por las decisiones tomadas a partir de su uso.</p>`)}
        </div>
      </section>`;
  }

  /* ---------- Respiración guiada ---------- */
  let breathTimer = null;
  function stopBreath() {
    clearTimeout(breathTimer);
    breathTimer = null;
  }
  function toggleBreath(btn) {
    const box = main.querySelector('[data-breath]');
    const label = box.querySelector('[data-breath-label]');
    const live = box.querySelector('[data-breath-live]');
    const count = box.querySelector('[data-breath-count]');
    if (breathTimer) {
      stopBreath();
      box.classList.remove('is-in', 'is-hold', 'is-out');
      label.textContent = 'Cuando quieras';
      label.classList.add('is-idle');
      btn.textContent = 'Empezar';
      return;
    }
    let cycles = 0;
    const phases = [['is-in', 'Inspira', 4000], ['is-hold', 'Mantén', 2000], ['is-out', 'Suelta el aire', 6000]];
    let i = 0;
    btn.textContent = 'Parar';
    label.classList.remove('is-idle');
    const run = () => {
      const [cls, text, ms] = phases[i];
      box.classList.remove('is-in', 'is-hold', 'is-out');
      box.classList.add(cls);
      label.textContent = text;
      live.textContent = text;
      i = (i + 1) % phases.length;
      if (i === 0) { cycles++; count.textContent = cycles + (cycles === 1 ? ' respiración' : ' respiraciones'); }
      breathTimer = setTimeout(run, ms);
    };
    run();
  }

  /* =================================================================
   * 5. Router
   * ================================================================= */

  const TITLES = {
    inicio: 'Inicio', nuevo: 'Nuevo registro', historial: 'Historial', registro: 'Registro',
    aprender: 'Aprender', ayuda: 'Ayuda ahora', ajustes: 'Privacidad', bienvenida: 'Bienvenida'
  };

  // Ancho de la barra de scroll, para que las bandas a sangre no se salgan.
  function measureScrollbar() { document.documentElement.style.setProperty('--sbw', (window.innerWidth - document.documentElement.clientWidth) + 'px'); }
  window.addEventListener('resize', measureScrollbar);

  function route() {
    teardownScrollFx();
    stopBreath();
    stopDictation();
    const hash = location.hash.replace(/^#\/?/, '');
    let [name, arg] = hash.split('/');
    if (!name) name = 'inicio';

    let html;
    if (!S.isOnboarded() && name !== 'ayuda') { name = 'bienvenida'; html = viewOnboarding(); }
    else {
      switch (name) {
        case 'nuevo': html = viewFlow(); break;
        case 'historial': html = viewHistory(); break;
        case 'registro': html = viewEntry(arg); break;
        case 'aprender': html = viewLearn(); break;
        case 'ayuda': html = viewHelp(); break;
        case 'ajustes': html = viewSettings(); break;
        case 'bienvenida': html = viewOnboarding(); break;
        default: name = 'inicio'; html = viewHome();
      }
    }

    main.innerHTML = html;
    measureScrollbar();
    enhance();
    document.body.classList.toggle('is-flow', name === 'nuevo' || name === 'bienvenida');
    document.title = (TITLES[name] || 'Inicio') + ' · Matiz';
    document.querySelectorAll('[data-nav]').forEach(a => {
      const on = a.dataset.nav === name || (name === 'registro' && a.dataset.nav === 'historial');
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    FX.scrollTop();
    const h = main.querySelector('h1');
    if (h) h.focus({ preventScroll: true });
    // #/ajustes/legal: baja hasta el aviso legal.
    if (name === 'ajustes' && arg === 'legal') {
      const legal = main.querySelector('#legal');
      if (legal) setTimeout(() => FX.scrollToEl(legal), 350);
    }
  }

  /* =================================================================
   * 6. Eventos
   * ================================================================= */

  main.addEventListener('click', ev => {
    const el = ev.target.closest('[data-act], [data-scroll]');
    if (!el) return;
    // Una vibración mínima al elegir, en los móviles que lo permiten.
    if (el.matches('.chip, .fam-btn, .bubble, .seg, .bodymap__pt') && navigator.vibrate) { try { navigator.vibrate(8); } catch (_) {} }

    // Enlaces internos de la página "Aprender"
    if (el.hasAttribute('data-scroll')) {
      ev.preventDefault();
      const target = document.querySelector(el.getAttribute('href'));
      if (target) FX.scrollToEl(target);
      return;
    }

    const act = el.dataset.act;
    const name = el.dataset.name;
    // Pequeño "pop" en la opción que se acaba de marcar (tras redibujar).
    if (el.matches('.chip') && name) {
      requestAnimationFrame(() => {
        const c = main.querySelector(`.chip[data-act="${act}"][data-name="${CSS.escape(name)}"]`);
        if (c && c.getAttribute('aria-pressed') === 'true') c.classList.add('is-pop');
      });
    }

    switch (act) {
      /* --- Registro --- */
      case 'family': if (draft.ui.family !== el.dataset.id) bubblesEnter = true; draft.ui.family = el.dataset.id; persistDraft(true); rerenderFlow(); break;
      case 'emo': {
        const list = draft.before.emotions;
        const i = list.findIndex(e => e.name === name);
        if (i >= 0) list.splice(i, 1); else list.push({ name, intensity: 5 });
        // Si viene de una sugerencia, se abre su familia para que se vea marcada.
        if (el.closest('.suggest')) { const f = familyOf(name); if (f && f.id !== draft.ui.family) { draft.ui.family = f.id; bubblesEnter = true; } }
        persistDraft(true); rerenderFlow(); break;
      }
      case 'mic': toggleDictation(el); break;
      case 'body': toggle(draft.before.body, name); persistDraft(true); rerenderFlow(); break;
      case 'action': toggle(draft.action.chips, name); persistDraft(true); rerenderFlow(); break;
      case 'effect': draft.action.effect = draft.action.effect === el.dataset.val ? null : el.dataset.val; persistDraft(true); rerenderFlow(); break;
      case 'dist': toggle(draft.explore.distortions, el.dataset.id); persistDraft(true); rerenderFlow(); break;
      case 'calm': toggle(draft.after.calm, name); persistDraft(true); rerenderFlow(); break;
      case 'starter': {
        // Frase para empezar: se añade al relato y se deja el cursor al final.
        const ta = main.querySelector('#f-story');
        const sep = draft.story && !/\s$/.test(draft.story) ? ' ' : '';
        draft.story = (draft.story || '') + sep + el.dataset.text;
        ta.value = draft.story;
        persistDraft(true);
        ta.focus();
        ta.setSelectionRange(ta.value.length, ta.value.length);
        break;
      }
      case 'q-next': draft.ui.q++; persistDraft(true); rerenderFlow(); { const q = main.querySelector('.qdeck'); if (q) q.classList.add('is-flip'); } break;
      case 'hop': el.classList.remove('is-hop'); void el.offsetWidth; el.classList.add('is-hop'); setTimeout(() => el.classList.remove('is-hop'), 900); break;
      case 'care-dismiss': careDismissed = true; main.querySelector('.care-slot').innerHTML = ''; break;
      case 'flow-next': {
        const err = STEPS[draft.step].validate(draft);
        const box = main.querySelector('[data-error]');
        if (err) { box.textContent = err; return; }
        goStep(draft.step + 1); break;
      }
      case 'flow-back': goStep(draft.step - 1); break;
      case 'flow-close': {
        persistDraft(true);
        const empty = !draft.before.emotions.length && !draft.situation.trim();
        if (empty) S.clearDraft();
        location.hash = '#/inicio';
        if (!empty) toast('Tu registro queda guardado como borrador');
        break;
      }
      case 'flow-save':
        // El check salta y, un instante después, se guarda.
        if (FX.animate) { FX.springCheck(el); el.disabled = true; setTimeout(saveDraftAsEntry, 450); }
        else saveDraftAsEntry();
        break;

      /* --- Resto de pantallas --- */
      case 'onb-next': onbStep = Math.min(2, onbStep + 1); route(); break;
      case 'onb-back': onbStep = Math.max(0, onbStep - 1); route(); break;
      case 'onboard': S.setOnboarded(); onbStep = 0; location.hash = '#/inicio'; route(); break;
      case 'show-onboarding': location.hash = '#/bienvenida'; break;
      case 'new-entry':
        if (startedDraft()) {
          ev.preventDefault();
          if (confirm('Tienes un registro a medias. ¿Quieres descartarlo y empezar uno nuevo?')) {
            S.clearDraft(); location.hash = '#/nuevo';
          }
        }
        break;
      case 'discard-draft':
        if (confirm('¿Descartar el registro a medias? Se perderá lo que hayas escrito.')) {
          S.clearDraft(); route(); toast('Borrador descartado');
        }
        break;
      case 'delete-entry':
        if (confirm('¿Borrar este registro? No se puede deshacer.')) {
          S.deleteEntry(el.dataset.id); location.hash = '#/historial'; toast('Registro borrado');
        }
        break;
      case 'print': window.print(); break;
      case 'export': {
        const blob = new Blob([S.exportJSON()], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'triangulo-copia-' + new Date().toISOString().slice(0, 10) + '.json';
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        toast('Copia de seguridad descargada');
        break;
      }
      case 'clear-all':
        if (confirm('¿Borrar todos tus registros de este dispositivo? No se puede deshacer.')) {
          S.clearAll(); S.setOnboarded(); route(); toast('Se han borrado todos los datos');
        }
        break;
      case 'breath': toggleBreath(el); break;
    }
  });

  // Escritura y deslizadores: se guardan sin volver a dibujar la pantalla.
  // Etiqueta flotante del gráfico de evolución (ratón y teclado).
  let tipEl = null;
  function showTip(el) {
    if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'evo__tip'; tipEl.setAttribute('aria-hidden', 'true'); document.body.appendChild(tipEl); }
    tipEl.textContent = el.dataset.tip;
    const r = el.getBoundingClientRect();
    tipEl.style.display = 'block';
    const w = tipEl.offsetWidth;
    tipEl.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tipEl.style.top = Math.max(8, r.top - tipEl.offsetHeight - 8) + 'px';
  }
  function hideTip() { if (tipEl) tipEl.style.display = 'none'; }
  main.addEventListener('mouseover', ev => { const el = ev.target.closest('[data-tip]'); if (el) showTip(el); else hideTip(); });
  main.addEventListener('mouseleave', hideTip);
  main.addEventListener('focusin', ev => { const el = ev.target.closest('[data-tip]'); if (el) showTip(el); else hideTip(); });
  window.addEventListener('hashchange', hideTip);
  window.addEventListener('scroll', hideTip, { passive: true });

  main.addEventListener('input', ev => {
    const el = ev.target;
    if (!draft || !main.querySelector('.flow')) return;

    if (el.type === 'range') {
      const v = Number(el.value);
      el.style.setProperty('--pct', (v / Number(el.max)) * 100 + '%');
      const out = el.closest('.scale').querySelector('[data-out]');
      // Si hay vaso, la cifra la cuenta el vaso (sube o baja con el líquido).
      if (!out.dataset.gaugeOut) out.innerHTML = v + `<small>${el.max === '100' ? '%' : '/10'}</small>`;
    }

    if (el.dataset.emo || el.dataset.after) {
      const name = el.dataset.emo || el.dataset.after;
      const slot = main.querySelector(`[data-char-slot="${CSS.escape(name)}"]`);
      if (slot && slot.dataset.v !== el.value) { slot.dataset.v = el.value; slot.innerHTML = charOf(name, Number(el.value)); }
      // El acompañante de arriba también se calma al bajar la emoción principal.
      const buddy = main.querySelector('.flow-buddy');
      if (buddy && el.dataset.after && draft && mainEmotion(draft).name === name && buddy.dataset.v !== el.value) {
        buddy.dataset.v = el.value; buddy.innerHTML = charOf(name, Number(el.value));
      }
    }
    if (el.dataset.emo) {
      const e = draft.before.emotions.find(x => x.name === el.dataset.emo);
      if (e) e.intensity = Number(el.value);
    } else if (el.dataset.after) {
      draft.after.emotions[el.dataset.after] = Number(el.value);
    } else if (el.dataset.bind) {
      setPath(draft, el.dataset.bind, el.hasAttribute('data-num') ? Number(el.value) : el.value);
    }
    persistDraft();

    // Al contar lo que pasa, se actualizan las emociones sugeridas.
    if (el.id === 'f-story') {
      const slot = main.querySelector('.suggest-slot');
      if (slot) slot.innerHTML = suggestHtml(draft);
    }

    // Si lo que se escribe indica riesgo, se muestran los recursos de ayuda.
    if (el.tagName === 'TEXTAREA' && !careDismissed && hasRisk(el.value)) {
      const slot = main.querySelector('.care-slot');
      if (slot && !slot.innerHTML.trim()) slot.innerHTML = careBanner();
    }
    const box = main.querySelector('[data-error]');
    if (box && box.textContent) box.textContent = '';
  });

  // Importar una copia de seguridad.
  main.addEventListener('change', ev => {
    const el = ev.target;
    if (el.dataset.act !== 'import' || !el.files[0]) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const added = S.importJSON(reader.result);
        toast(added ? `Se han recuperado ${added} registro${added === 1 ? '' : 's'}` : 'No había registros nuevos en el archivo');
        route();
      } catch (e) {
        toast('No se ha podido leer el archivo. ¿Es una copia de Matiz?');
      }
    };
    reader.readAsText(el.files[0]);
  });

  // Línea bajo la cabecera al hacer scroll.
  const header = document.querySelector('.app-header');
  window.addEventListener('scroll', () => header.classList.toggle('is-scrolled', window.scrollY > 4), { passive: true });

  window.addEventListener('hashchange', route);
  route();

  // Modo sin conexión e instalación como app (solo funciona servida por http/https).
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
  }
})();
