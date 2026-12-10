/*
 * triangle.js — La tríada de Matiz: tres círculos de color que se mezclan.
 *
 *   Sentir  → coral
 *   Pensar  → azul lavanda
 *   Actuar  → verde menta
 *
 * Los círculos se solapan porque las tres partes están conectadas: lo que
 * sientes, lo que piensas y lo que haces se tiñen unos a otros. De ahí el
 * nombre: un matiz es a la vez un tono de color y un pequeño cambio de mirada.
 *
 * Las etiquetas se colocan con geometría: cada una va en el centro de la
 * zona que su círculo NO comparte con los otros dos, en la dirección que
 * va desde el centro de la tríada hacia el centro de ese círculo.
 *
 * En el resumen, el tamaño del círculo de Sentir refleja la intensidad de
 * la emoción, para que se vea de un vistazo cómo encoge.
 */
window.TriTriangle = (function () {
  'use strict';

  const KEYS = ['sentir', 'pensar', 'actuar'];
  const LABELS = { sentir: 'Sentir', pensar: 'Pensar', actuar: 'Actuar' };

  // Vértices de un triángulo equilátero (lado 150) centrado en (180, 186).
  const SIDE = 150;
  const CX = 180, CY = 190;
  const RAD = SIDE / Math.sqrt(3); // distancia del centro a cada vértice
  const C = {
    sentir: { x: CX, y: CY - RAD },
    pensar: { x: CX - SIDE / 2, y: CY + RAD / 2 },
    actuar: { x: CX + SIDE / 2, y: CY + RAD / 2 }
  };

  function escText(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  }

  // Muestra de color de un vértice (para listas y etiquetas).
  function icon(key) {
    return `<span class="swatch swatch--${key}" aria-hidden="true"></span>`;
  }

  function radiusFor(v) { return 46 + 52 * Math.max(0, Math.min(1, v)); }

  // Centro (P) y radio (r) de cada círculo según su tamaño relativo.
  // Lo usan el SVG y la tríada líquida de fx.js, para que coincidan.
  function layout(size) {
    size = size || {};
    const r = {}, P = {};
    KEYS.forEach(k => {
      r[k] = radiusFor(size[k] == null ? 1 : size[k]);
      // Un círculo que encoge se acerca al centro, para seguir tocando a los otros dos.
      const t = 1 - (RAD - (98 - r[k]) * 0.75) / RAD;
      P[k] = { x: C[k].x + (CX - C[k].x) * t, y: C[k].y + (CY - C[k].y) * t };
    });
    return { r, P };
  }

  /**
   * opts.size    { sentir: 0-1, ... } tamaño relativo de cada círculo (por defecto 1)
   * opts.subs    { sentir: 'Enfado 8/10', ... } dato bajo cada etiqueta
   * opts.tone    'deep' (sobre fondo oscuro) o 'light' (sobre fondo claro)
   * opts.label   texto accesible
   */
  function svg(opts) {
    opts = opts || {};
    const size = opts.size || {};
    const subs = opts.subs || {};
    const tone = opts.tone || 'light';
    const { r, P } = layout(size);

    const circles = KEYS.map(k =>
      `<circle class="triad__c triad__c--${k}" cx="${P[k].x.toFixed(1)}" cy="${P[k].y.toFixed(1)}" r="${r[k].toFixed(1)}"/>`
    ).join('');

    // Centro de la zona de cada círculo que no comparte con los otros:
    // se mide por muestreo, así queda bien con cualquier tamaño.
    function freeCenter(k) {
      const others = KEYS.filter(o => o !== k);
      let sx = 0, sy = 0, n = 0;
      const step = 3;
      for (let y = P[k].y - r[k]; y <= P[k].y + r[k]; y += step) {
        for (let x = P[k].x - r[k]; x <= P[k].x + r[k]; x += step) {
          if ((x - P[k].x) ** 2 + (y - P[k].y) ** 2 > r[k] ** 2) continue;
          if (others.some(o => (x - P[o].x) ** 2 + (y - P[o].y) ** 2 <= r[o] ** 2)) continue;
          sx += x; sy += y; n++;
        }
      }
      return n > 20 ? { x: sx / n, y: sy / n } : { x: P[k].x, y: P[k].y };
    }

    const labels = KEYS.map(k => {
      const { x, y } = freeCenter(k);
      const hasSub = subs[k] != null && subs[k] !== '';
      // dominant-baseline central: el punto (x, y) es el centro real del texto.
      // Con dato debajo, el bloque de dos líneas se reparte a ambos lados de y.
      const labelY = hasSub ? y - 10 : y;
      return `
        <text class="triad__label" x="${x.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="middle" dominant-baseline="central">${LABELS[k]}</text>
        ${hasSub ? `<text class="triad__sub" x="${x.toFixed(1)}" y="${(y + 12).toFixed(1)}" text-anchor="middle" dominant-baseline="central">${escText(subs[k])}</text>` : ''}`;
    }).join('');

    return `
      <svg class="triad triad--${tone}" viewBox="0 0 360 340" role="img" aria-label="${escText(opts.label || 'Sentir, pensar y actuar: tres círculos que se solapan porque están conectados')}">
        <g class="triad__mix">${circles}</g>
        <g class="triad__text" aria-hidden="true">${labels}</g>
      </svg>`;
  }

  /**
   * Tríada pequeña sin texto, para indicar en qué parte del registro estás.
   * active: lista de vértices encendidos.
   */
  function mini(active) {
    const on = new Set(active || KEYS);
    const circles = KEYS.map(k =>
      `<circle class="triad__c triad__c--${k}${on.has(k) ? '' : ' is-off'}" cx="${C[k].x.toFixed(1)}" cy="${C[k].y.toFixed(1)}" r="98"/>`
    ).join('');
    return `<svg class="triad triad--mini" viewBox="0 0 360 340" aria-hidden="true"><g class="triad__mix">${circles}</g></svg>`;
  }

  /* ---------- Formas de las emociones ----------
   * Cada familia tiene una forma abstracta propia, sin caras ni emoticonos
   * (idea tomada de How We Feel): la forma cuenta cómo se vive la emoción.
   *   enfado     estallido de puntas
   *   tristeza   una gota
   *   miedo      un contorno que tiembla
   *   verguenza  una luna que se esconde
   *   rechazo    un cuadrado que se encoge hacia dentro
   *   calma      un círculo suave
   */
  function polar(n, r1, r2, rot) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (Math.PI * i) / n;
      const r = i % 2 ? r2 : r1;
      pts.push(`${(24 + r * Math.cos(a)).toFixed(2)},${(24 + r * Math.sin(a)).toFixed(2)}`);
    }
    return 'M' + pts.join('L') + 'Z';
  }
  function wobble(base, amp, waves) {
    const pts = [];
    for (let i = 0; i <= 96; i++) {
      const a = (Math.PI * 2 * i) / 96;
      const r = base + amp * Math.sin(waves * a);
      pts.push(`${(24 + r * Math.cos(a)).toFixed(2)},${(24 + r * Math.sin(a)).toFixed(2)}`);
    }
    return 'M' + pts.join('L') + 'Z';
  }
  const SHAPES = {
    enfado: { d: polar(8, 20, 11, -Math.PI / 2), round: true },
    tristeza: { d: 'M24 5C24 5 39 21 39 31A15 15 0 0 1 9 31C9 21 24 5 24 5Z' },
    miedo: { d: wobble(17, 2.6, 11) },
    verguenza: { d: 'M30 6A19 19 0 1 0 42 34A15 15 0 1 1 30 6Z' },
    rechazo: { d: polar(4, 21, 7.5, -Math.PI / 4), round: true },
    calma: { d: 'M24 6A18 18 0 1 1 23.99 6Z' }
  };

  function shape(id, cls) {
    const s = SHAPES[id] || SHAPES.calma;
    return `<svg class="shape${cls ? ' ' + cls : ''}" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><path d="${s.d}"${s.round ? ' stroke="currentColor" stroke-width="5" stroke-linejoin="round"' : ''} fill="currentColor"/></svg>`;
  }

  return { svg, mini, icon, shape, layout };
})();
