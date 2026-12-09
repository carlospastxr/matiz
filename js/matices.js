/*
 * matices.js — Los personajes de Matiz.
 *
 * Cada familia de emociones tiene un personaje (un «matiz») con forma,
 * color y cara propios. La idea viene de los referentes estudiados
 * (How We Feel, Headspace, Finch, Gentler Streak): una emoción con cara se
 * entiende y se recuerda mejor que un punto de color.
 *
 * Lo importante: la cara cambia con la INTENSIDAD (0 a 10). Con intensidad
 * baja todos se suavizan; con intensidad alta la expresión se marca. Así,
 * en el resumen se ve al personaje calmarse cuando la emoción baja.
 *
 *   enfado     puntas que crecen con la intensidad
 *   tristeza   una gota; con mucha intensidad, una lágrima
 *   miedo      un contorno que tiembla; los ojos se abren
 *   verguenza  un guijarro que mira al suelo; con mucha, se tapa la boca
 *   rechazo    un cuadrado que se encoge; boca torcida
 *   calma      un círculo con los ojos cerrados y una sonrisa
 *
 * Todo es SVG generado aquí: sin imágenes, funciona sin internet.
 */
window.Matices = (function () {
  'use strict';

  const COLORS = {
    enfado: '#FF6A4D',
    tristeza: '#4C8DFF',
    miedo: '#9C6CFF',
    verguenza: '#FF77B7',
    rechazo: '#9CC23C',
    calma: '#2CCB9F'
  };
  const NAMES = {
    enfado: 'Enfado', tristeza: 'Tristeza', miedo: 'Miedo y ansiedad',
    verguenza: 'Vergüenza y culpa', rechazo: 'Rechazo', calma: 'Calma'
  };
  const INK = '#1A1626';

  // Mezcla un color con blanco (p > 0) o con negro (p < 0).
  function shade(hex, p) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = p > 0 ? 255 : 0, a = Math.abs(p);
    r = Math.round(r + (t - r) * a); g = Math.round(g + (t - g) * a); b = Math.round(b + (t - b) * a);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  const f = n => n.toFixed(2);
  function polar(cx, cy, n, r1, r2, rot) {
    const pts = [];
    for (let i = 0; i < n * 2; i++) {
      const a = rot + (Math.PI * i) / n;
      const r = i % 2 ? r2 : r1;
      pts.push(`${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`);
    }
    return 'M' + pts.join('L') + 'Z';
  }
  function wobble(cx, cy, base, amp, waves) {
    const pts = [];
    for (let i = 0; i < 120; i++) {
      const a = (Math.PI * 2 * i) / 120;
      const r = base + amp * Math.sin(waves * a);
      pts.push(`${f(cx + r * Math.cos(a))},${f(cy + r * Math.sin(a))}`);
    }
    return 'M' + pts.join('L') + 'Z';
  }

  /* Cuerpo de cada familia. Devuelve el trazado, si lleva borde redondeado
   * (para suavizar puntas) y dónde va la cara. */
  function body(id, t) {
    switch (id) {
      case 'enfado':
        return { d: polar(60, 60, 9, 44, 44 - (6 + 12 * t), -Math.PI / 2), stroke: 9, face: [60, 62] };
      case 'tristeza':
        return { d: 'M60 10C60 10 100 46 100 70A40 40 0 0 1 20 70C20 46 60 10 60 10Z', face: [60, 74] };
      case 'miedo':
        return { d: wobble(60, 60, 41, 1.2 + 3.4 * t, 12), face: [60, 60] };
      case 'verguenza':
        return { d: 'M62 16C90 15 104 38 102 63C100 90 82 104 58 104C32 104 17 88 18 61C19 33 35 17 62 16Z', face: [54, 66], tilt: -8, scale: 1 - 0.16 * t };
      case 'rechazo':
        return { d: polar(60, 60, 4, 50, 35 - 7 * t, -Math.PI / 4), stroke: 12, face: [60, 60] };
      default:
        return { d: 'M60 16A44 44 0 1 1 59.99 16Z', face: [60, 60] };
    }
  }

  /* La cara. t va de 0 (nada) a 1 (lo más intenso). */
  function face(id, t, fx, fy) {
    const ex = 12, ey = fy - 4;
    const eye = (x, rx, ry) => `<ellipse cx="${f(x)}" cy="${f(ey)}" rx="${f(rx)}" ry="${f(ry)}" fill="${INK}"/>`;
    const shine = (x, rx, ry) => `<circle cx="${f(x + rx * 0.35)}" cy="${f(ey - ry * 0.4)}" r="${f(Math.min(rx, ry) * 0.38)}" fill="#fff" opacity=".9"/>`;
    const line = (d, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w || 3}" stroke-linecap="round" stroke-linejoin="round"/>`;
    let eyes = '', extra = '', mouth = '';

    switch (id) {
      case 'calma':
        eyes = line(`M${fx - ex - 5} ${ey + 1}q5 -6 10 0`) + line(`M${fx + ex - 5} ${ey + 1}q5 -6 10 0`);
        mouth = line(`M${fx - 7} ${fy + 8}q7 7 14 0`);
        extra = `<circle cx="${fx - 22}" cy="${fy + 5}" r="5" fill="#fff" opacity=".22"/><circle cx="${fx + 22}" cy="${fy + 5}" r="5" fill="#fff" opacity=".22"/>`;
        break;

      case 'enfado': {
        const ry = 5.4 - 2.2 * t;
        eyes = eye(fx - ex, 4.4, ry) + eye(fx + ex, 4.4, ry);
        const drop = 8 * (t - 0.2);
        if (t > 0.3) {
          extra = line(`M${f(fx - ex - 7)} ${f(ey - 9)}L${f(fx - ex + 6)} ${f(ey - 9 + drop)}`, 3.2)
                + line(`M${f(fx + ex + 7)} ${f(ey - 9)}L${f(fx + ex - 6)} ${f(ey - 9 + drop)}`, 3.2);
        }
        const c = 4 - 12 * t; // curva: positiva sonríe, negativa frunce
        mouth = line(`M${fx - 8} ${f(fy + 10 + Math.max(0, -c) * 0.3)}q8 ${f(c)} 16 0`);
        break;
      }

      case 'tristeza': {
        eyes = eye(fx - ex, 4.2, 5.2) + eye(fx + ex, 4.2, 5.2) + shine(fx - ex, 4.2, 5.2) + shine(fx + ex, 4.2, 5.2);
        const lift = 1 + 6 * t;
        if (t > 0.12) {
          extra = line(`M${f(fx - ex - 6)} ${f(ey - 9)}L${f(fx - ex + 5)} ${f(ey - 9 - lift)}`, 3)
                + line(`M${f(fx + ex + 6)} ${f(ey - 9)}L${f(fx + ex - 5)} ${f(ey - 9 - lift)}`, 3);
        }
        if (t > 0.6) {
          extra += `<path d="M${fx + ex + 1} ${ey + 7}c0 0 4 5 4 8a4 4 0 0 1-8 0c0-3 4-8 4-8z" fill="#E8F2FF" opacity="${f(0.5 + (t - 0.6))}"/>`;
        }
        const c = 3 - 11 * t;
        mouth = line(`M${fx - 8} ${f(fy + 11 + Math.max(0, -c) * 0.35)}q8 ${f(c)} 16 0`);
        break;
      }

      case 'miedo': {
        const rx = 4.4 + 2.2 * t, ry = 5.6 + 3 * t;
        eyes = `<ellipse cx="${fx - ex}" cy="${ey}" rx="${f(rx + 2.4)}" ry="${f(ry + 2.4)}" fill="#fff" opacity="${f(t * 0.95)}"/>`
             + `<ellipse cx="${fx + ex}" cy="${ey}" rx="${f(rx + 2.4)}" ry="${f(ry + 2.4)}" fill="#fff" opacity="${f(t * 0.95)}"/>`
             + eye(fx - ex, rx, ry) + eye(fx + ex, rx, ry) + shine(fx - ex, rx, ry) + shine(fx + ex, rx, ry);
        if (t > 0.12) {
          const up = 4 + 5 * t;
          extra = line(`M${f(fx - ex - 7)} ${f(ey - ry - up + 3)}q6 -4 12 -1`, 3) + line(`M${f(fx + ex + 7)} ${f(ey - ry - up + 3)}q-6 -4 -12 -1`, 3);
        }
        mouth = t < 0.25
          ? line(`M${fx - 6} ${fy + 11}q6 2 12 0`)
          : `<ellipse cx="${fx}" cy="${f(fy + 12)}" rx="${f(2.5 + 2.5 * t)}" ry="${f(2 + 4.5 * t)}" fill="${INK}"/>`;
        break;
      }

      case 'verguenza': {
        // Mira hacia abajo y a un lado.
        const lx = fx - ex + 1, rx2 = fx + ex - 1, y = ey + 3;
        eyes = line(`M${lx - 4} ${y}q4 ${f(3 + 2 * t)} 8 0`) + line(`M${rx2 - 4} ${y}q4 ${f(3 + 2 * t)} 8 0`);
        extra = `<ellipse cx="${fx - 20}" cy="${fy + 7}" rx="7" ry="4.5" fill="#E8336F" opacity="${f(0.18 + 0.55 * t)}"/>`
              + `<ellipse cx="${fx + 20}" cy="${fy + 7}" rx="7" ry="4.5" fill="#E8336F" opacity="${f(0.18 + 0.55 * t)}"/>`;
        mouth = t < 0.5
          ? line(`M${fx - 5} ${fy + 12}q5 ${f(2 - 3 * t)} 10 0`, 2.8)
          : line(`M${fx - 7} ${fy + 12}q2.3 -2.4 4.6 0t4.6 0t4.6 0`, 2.8);
        if (t > 0.55) {
          // Una gota de sudor: quiere esconderse.
          extra += `<path d="M${fx + 26} ${fy - 16}c0 0 5 6 5 9.5a5 5 0 0 1-10 0c0-3.5 5-9.5 5-9.5z" fill="#fff" opacity=".85"/>`;
        }
        break;
      }

      case 'rechazo': {
        // Ojos que se entornan, una ceja que sube y la boca torcida.
        const ry = 5.2 - 3.4 * t;
        eyes = eye(fx - ex, 4.4, ry) + eye(fx + ex, 4.4, Math.max(1.4, ry - 0.8));
        if (t > 0.3) {
          extra = line(`M${f(fx - ex - 6)} ${f(ey - 9 - 4 * t)}q6 -5 12 1`, 3)
                + line(`M${f(fx + ex - 6)} ${f(ey - 7)}l12 1.5`, 3);
        }
        const a = 0.5 + 3.4 * t;
        mouth = line(`M${fx - 10} ${f(fy + 11)}q2.5 ${f(-a)} 5 0t5 0t5 0t5 0`, 3);
        if (t > 0.7) mouth += `<path d="M${fx + 1} ${fy + 12}q3 7 7 1" fill="#FF8FA3" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>`;
        break;
      }
    }
    return `<g class="mz__face"><g class="mz__eyes">${eyes}</g>${extra}${mouth}</g>`;
  }

  let uid = 0;

  /**
   * char(id, opts)
   *   opts.intensity  0-10 (por defecto 5)
   *   opts.legs       true por defecto: patitas y sombra
   *   opts.arms       bracitos (para escenas grandes)
   *   opts.label      texto accesible; sin él, el dibujo es decorativo
   *   opts.cls        clases extra
   */
  function char(id, opts) {
    opts = opts || {};
    id = COLORS[id] ? id : 'calma';
    const inten = opts.intensity == null ? 5 : opts.intensity;
    const t = id === 'calma' ? 0 : Math.max(0, Math.min(1, inten / 10));
    const base = COLORS[id];
    const b = body(id, t);
    const g = 'mzg' + (++uid);
    const legs = opts.legs !== false;
    const [fx, fy] = b.face;

    const grad = `<defs><radialGradient id="${g}" cx="34%" cy="28%" r="78%">
        <stop offset="0" stop-color="${shade(base, 0.42)}"/>
        <stop offset=".55" stop-color="${base}"/>
        <stop offset="1" stop-color="${shade(base, -0.22)}"/>
      </radialGradient></defs>`;

    const legsSvg = legs ? `
      <ellipse class="mz__shadow" cx="60" cy="143" rx="24" ry="3.6"/>
      <g class="mz__legs" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <path d="M50 98L48 140h-6"/><path d="M70 98L72 140h6"/>
      </g>` : '';
    const armsSvg = opts.arms ? `
      <g class="mz__arms" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
        <path d="M19 66q-12 6 -14 18"/><path d="M101 66q12 -8 14 -22"/>
      </g>` : '';

    const stroke = b.stroke ? ` stroke="url(#${g})" stroke-width="${b.stroke}" stroke-linejoin="round"` : '';
    const tilt = b.tilt ? ` transform="rotate(${b.tilt} 60 60)"` : '';
    const label = opts.label ? `role="img" aria-label="${String(opts.label).replace(/"/g, '&quot;')}"` : 'aria-hidden="true" focusable="false"';
    const tremble = id === 'miedo' && t > 0.6 ? ' mz--tremble' : '';
    const vb = legs ? '0 0 120 150' : '2 2 116 116';

    return `<svg class="mz mz--${id}${tremble}${opts.cls ? ' ' + opts.cls : ''}" viewBox="${vb}" ${label} style="--mz:${base}">
      ${grad}${legsSvg}${armsSvg}
      <g class="mz__body"><g${b.scale ? ` transform="translate(60 104) scale(${f(b.scale)}) translate(-60 -104)"` : ''}>
        <path class="mz__shape" d="${b.d}" fill="url(#${g})"${stroke}${tilt}/>
        ${face(id, t, fx, fy)}
      </g></g>
    </svg>`;
  }

  return { char, COLORS, NAMES, shade };
})();
