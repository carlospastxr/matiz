/*
 * fx.js — Los efectos de movimiento de Matiz (versión 3.1).
 *
 * Inspirados en React Bits (reactbits.dev) y rehechos sin React con:
 *   - GSAP (js/vendor/gsap.min.js + SplitText): animaciones encadenadas.
 *   - WebGL: la aurora y los círculos líquidos se dibujan con la tarjeta
 *     gráfica, con un programa pequeño ("shader") escrito aquí.
 *   - Lenis (js/vendor/lenis.min.js): scroll suave con la rueda del ratón.
 *     En el móvil no hace nada: deja el scroll del propio sistema.
 *
 * Qué hay:
 *   1. Aurora         fondos de noche (.aura) con auroras en movimiento lento
 *   2. Tríada líquida los tres círculos del resumen se funden como líquido
 *   2b. Tríada viva   portada, «Así funciona», bienvenida y pasos: flotan y se arrastran
 *   3. Vaso           la intensidad 0-10 como un líquido que se agita
 *   4. Respirar       mantener pulsado para inspirar, soltar para espirar
 *   5. Pasos          el contenido sale y entra escalonado; el título se enfoca
 *
 * Todo respeta «reducir movimiento»: con esa opción, los efectos se quedan
 * quietos y los cambios son instantáneos. Si el navegador no tiene WebGL, se
 * quedan las auras de CSS de siempre.
 */
window.MatizFx = (function () {
  'use strict';

  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const G = window.gsap || null;
  if (G && window.SplitText) G.registerPlugin(window.SplitText);
  const animate = !!G && !reduce;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function rgb(color) {
    const m = String(color).trim().match(/^#?([0-9a-f]{6})$/i);
    const n = m ? parseInt(m[1], 16) : 0x8A8CFF;
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  /* ---------- Registro de efectos vivos ----------
   * Cada efecto apunta aquí cómo apagarse. Al cambiar de pantalla se apagan
   * los que ya no están en la página (así no gastan batería ni memoria). */
  const live = new Set();
  function track(el, destroy) {
    const item = { el, destroy };
    live.add(item);
    return item;
  }
  function sweep(all) {
    live.forEach(item => {
      if (all || !item.el.isConnected) { try { item.destroy(); } catch (_) {} live.delete(item); }
    });
  }

  /* Bucle de dibujo que solo corre mientras el elemento se ve en pantalla. */
  function loop(el, draw) {
    let on = false, raf = 0;
    const tick = now => {
      if (!el.isConnected) { stop(); return; }
      draw(now);
      if (on) raf = requestAnimationFrame(tick);
    };
    const io = new IntersectionObserver(es => {
      on = es[es.length - 1].isIntersecting && !reduce;
      cancelAnimationFrame(raf);
      if (on) raf = requestAnimationFrame(tick);
    });
    io.observe(el);
    function stop() { on = false; cancelAnimationFrame(raf); io.disconnect(); }
    draw(performance.now());
    return { stop, redraw: () => draw(performance.now()) };
  }

  /* Programa WebGL que pinta un rectángulo a pantalla completa con un shader. */
  function glProgram(canvas, frag) {
    let gl = null;
    try { gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: true, alpha: true }); } catch (_) {}
    if (!gl) return null;
    const mk = (type, src) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null;
    };
    const vs = mk(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
    const fs = mk(gl.FRAGMENT_SHADER, frag);
    if (!vs || !fs) return null;
    const pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const cache = {};
    const u = name => (name in cache ? cache[name] : (cache[name] = gl.getUniformLocation(pr, name)));
    const destroy = () => { const ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); };
    return { gl, u, destroy };
  }

  /* =================================================================
   * 1. Aurora (inspirada en «Soft Aurora»)
   * Sustituye las manchas de color de .aura por cortinas de luz que se
   * mueven muy despacio. Colores: data-colors="#hex,#hex,#hex".
   * ================================================================= */
  const AURORA = `precision mediump float;
    uniform vec2 r; uniform float t; uniform float k; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<5;i++){v+=a*n(p);p=p*2.03+vec2(1.7,9.2);a*=.5;}return v;}
    void main(){
      vec2 uv=gl_FragCoord.xy/r; vec2 p=uv; p.x*=r.x/r.y;
      float tt=t*.05;
      float w=fbm(vec2(p.x*1.2+tt,p.y*.7-tt*.6));
      float band=fbm(vec2(p.x*2.2+w*2.4+tt*1.6,uv.y*.35+tt*.4));
      float top=smoothstep(.25,.75,uv.y+w*.25);
      float curtain=smoothstep(.3,.72,band)*top*(1.-smoothstep(.95,1.3,uv.y+w*.1))*1.6;
      vec3 col=mix(c1,c2,smoothstep(.15,.85,uv.x+(w-.5)*.9));
      col=mix(col,c3,smoothstep(.5,.85,fbm(p*1.3-tt*1.2)));
      vec3 o=(col*curtain*.85+col*.16*top*w)*k;
      o*=1.-.55*smoothstep(.6,0.,uv.y);
      float a=clamp(max(o.r,max(o.g,o.b))*1.15,0.,1.);
      o+=(h(gl_FragCoord.xy+fract(t))-.5)*.02*a;
      gl_FragColor=vec4(o,a);
    }`;

  function aurora(el) {
    if (el._fx) return;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    el.appendChild(canvas);
    const P = glProgram(canvas, AURORA);
    if (!P) { canvas.remove(); el._fx = { none: true }; return; }
    el.classList.add('aura--gl');
    const { gl, u } = P;
    // Colores y fuerza: del propio elemento o del tema (variables --aura-* del CSS).
    const cs = getComputedStyle(el);
    const themeCols = cs.getPropertyValue('--aura-colors').trim();
    const themeK = parseFloat(cs.getPropertyValue('--aura-k'));
    const cols = (el.dataset.colors || themeCols || '#8A8CFF,#2CCB9F,#FF7A66').split(',').map(rgb);
    const state = { c: cols, k: Number(el.dataset.strength || (isNaN(themeK) ? 1 : themeK)) };
    const scale = 0.5; // media resolución: una aurora no necesita nitidez y así va fluida
    function size() {
      const w = Math.max(1, Math.round(canvas.clientWidth * scale)), h = Math.max(1, Math.round(canvas.clientHeight * scale));
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); }
      gl.uniform2f(u('r'), w, h);
    }
    const ro = new ResizeObserver(() => { size(); ctl.redraw(); });
    const draw = now => {
      gl.uniform3fv(u('c1'), state.c[0]); gl.uniform3fv(u('c2'), state.c[1]); gl.uniform3fv(u('c3'), state.c[2]);
      gl.uniform1f(u('k'), state.k);
      gl.uniform1f(u('t'), 20 + now / 1000);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    size();
    const ctl = loop(el, draw);
    ro.observe(canvas);
    el._fx = {
      // Cambia los colores poco a poco (por ejemplo, del enfado a la calma).
      to(colors, dur) {
        const target = colors.map(rgb);
        if (!animate) { state.c = target; ctl.redraw(); return; }
        const from = state.c.map(c => c.slice());
        const p = { v: 0 };
        G.to(p, { v: 1, duration: dur || 2.4, ease: 'power2.inOut', onUpdate: () => {
          state.c = from.map((c, i) => c.map((x, j) => x + (target[i][j] - x) * p.v));
          if (reduce) ctl.redraw();
        } });
      }
    };
    track(el, () => { ctl.stop(); ro.disconnect(); P.destroy(); });
  }

  /* =================================================================
   * 2. Tríada líquida (inspirada en «Meta Balls»)
   * Los círculos de sentir, pensar y actuar se funden donde se tocan.
   * Se dibuja detrás del SVG de la tríada, que solo deja ver los textos.
   * ================================================================= */
  const META = `precision highp float;
    uniform vec2 r; uniform vec3 b0; uniform vec3 b1; uniform vec3 b2;
    uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform float px; uniform float hk;
    float fld(vec3 b){vec2 d=gl_FragCoord.xy-b.xy;return b.z*b.z/(dot(d,d)+1.);}
    void main(){
      float f0=fld(b0),f1=fld(b1),f2=fld(b2),F=f0+f1+f2;
      vec3 col=(c0*f0*f0+c1*f1*f1+c2*f2*f2)/(f0*f0+f1*f1+f2*f2+1e-6);
      float edge=smoothstep(1.,1.+.05*px,F);
      col*=.84+.28*smoothstep(1.,3.5,F);
      col+=vec3(.1)*smoothstep(1.6,6.,F);
      float halo=smoothstep(.4,1.,F)*(1.-edge)*.28*hk;
      float a=max(edge,halo);
      gl_FragColor=vec4(col*a,a);
    }`;
  const META_COLORS = { sentir: '#FF7A66', pensar: '#8A8CFF', actuar: '#2CCB9F' };

  function metaTriad(box, T) {
    if (box._fx || !T || !T.layout) return box._fx;
    const canvas = document.createElement('canvas');
    canvas.className = 'triad-gl__canvas';
    canvas.setAttribute('aria-hidden', 'true');
    box.prepend(canvas);
    const P = glProgram(canvas, META);
    if (!P) { canvas.remove(); box._fx = null; return null; }
    box.classList.add('triad-gl--on');
    const { gl, u } = P;
    const keys = ['sentir', 'pensar', 'actuar'];
    keys.forEach((k, i) => gl.uniform3fv(u('c' + i), rgb(META_COLORS[k])));
    // Brillo alrededor de los círculos: pleno sobre fondo oscuro, casi nada sobre claro.
    const themeHalo = parseFloat(getComputedStyle(box).getPropertyValue('--meta-halo'));
    gl.uniform1f(u('hk'), box.dataset.halo != null ? Number(box.dataset.halo) : (isNaN(themeHalo) ? 1 : themeHalo));
    let sizes = { sentir: 1, pensar: 1, actuar: 1 };
    let dpr = 1, W = 1, H = 1;
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(u('px'), dpr);
    }
    const draw = now => {
      const L = T.layout(sizes);
      const sx = W / 360, sy = H / 340, t = now / 1000;
      keys.forEach((k, i) => {
        // Una respiración muy suave: los círculos laten un poco, cada uno a su ritmo.
        const beat = reduce ? 1 : 1 + Math.sin(t * 0.9 + i * 2.1) * 0.035;
        const p = L.P[k];
        gl.uniform3f(u('b' + i), p.x * sx * dpr, (340 - p.y) * sy * dpr, L.r[k] * 0.74 * beat * sx * dpr);
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    size();
    const ctl = loop(box, draw);
    const ro = new ResizeObserver(() => { size(); ctl.redraw(); });
    ro.observe(canvas);
    box._fx = { set(s) { sizes = Object.assign({}, sizes, s); if (reduce) ctl.redraw(); } };
    track(box, () => { ctl.stop(); ro.disconnect(); P.destroy(); });
    return box._fx;
  }

  /* =================================================================
   * 2b. Tríada viva (la del borrador «Los tres círculos, líquidos»)
   * Tres bolas que flotan, se funden donde se tocan y se pueden arrastrar
   * con el dedo: al soltarlas vuelven a su sitio con un rebote.
   *   <div class="liq" data-liquid="play|story|mini" data-focus="pensar">
   *   play  → portada y bienvenida: flotan y se arrastran
   *   story → «Así funciona»: flotan, sin arrastrar (no estorba al scroll)
   *   mini  → el puntito de cada paso: la bola del paso crece
   * box._fx.focus('pensar'), .scale('sentir', 0.7), .sub('sentir', 'Enfado 8/10')
   * ================================================================= */
  const LIQ_KEYS = ['sentir', 'pensar', 'actuar'];
  const LIQ_NAMES = { sentir: 'Sentir', pensar: 'Pensar', actuar: 'Actuar' };
  let lastMini = null; // la mini recuerda el paso anterior para animar el cambio

  function liquidTriad(box, T) {
    if (box._fx) return box._fx;
    const mode = box.dataset.liquid || 'play';
    const mini = mode === 'mini';
    const canDrag = mode === 'play' && !reduce;
    const canvas = document.createElement('canvas');
    canvas.setAttribute('aria-hidden', 'true');
    box.prepend(canvas);
    const P = glProgram(canvas, META);
    if (!P) {
      canvas.remove();
      if (!mini && T) box.insertAdjacentHTML('afterbegin', T.svg({ tone: 'light' }));
      box.classList.add('liq--flat');
      return (box._fx = { focus() {}, scale() {}, sub() {} });
    }
    box.classList.add('liq--on');
    const { gl, u } = P;
    LIQ_KEYS.forEach((k, i) => gl.uniform3fv(u('c' + i), rgb(META_COLORS[k])));
    const themeHalo = parseFloat(getComputedStyle(box).getPropertyValue('--meta-halo'));
    gl.uniform1f(u('hk'), mini ? 0 : (isNaN(themeHalo) ? 1 : themeHalo));

    // Etiquetas en HTML que siguen a cada bola.
    const labels = {};
    if (!mini) LIQ_KEYS.forEach(k => {
      const s = document.createElement('span');
      s.className = 'liq__lbl';
      s.setAttribute('aria-hidden', 'true');
      s.innerHTML = `${LIQ_NAMES[k]}<small></small>`;
      box.appendChild(s);
      labels[k] = s;
    });

    // Tamaño de cada bola: «objetivo» y «actual» (se acerca poco a poco).
    const focusOf = f => {
      const on = String(f || '').split(',').filter(Boolean);
      const o = {};
      LIQ_KEYS.forEach(k => { o[k] = !on.length || on.length === 3 ? 1 : on.includes(k) ? (mini ? 1.28 : 1.14) : (mini ? 0.72 : 0.86); });
      return o;
    };
    const extra = { sentir: 1, pensar: 1, actuar: 1 };
    let target = focusOf(box.dataset.focus);
    let cur = mini && lastMini ? focusOf(lastMini) : Object.assign({}, target);
    if (mini) lastMini = box.dataset.focus || '';
    const pop = { sentir: 0, pensar: 0, actuar: 0 }; // rebote al tocar

    let W = 1, H = 1, dpr = 1;
    function size() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(u('px'), dpr);
    }
    // Sitio de reposo de cada bola: las esquinas de un triángulo que gira y respira un poco.
    function home(i, t) {
      const m = Math.min(W, H);
      const R = m * (mini ? 0.25 : 0.225);
      const cx = W / 2, cy = H / 2 + R * 0.12;
      const sway = reduce || mini ? 0 : Math.sin(t * 0.35) * 0.16;
      const a = -Math.PI / 2 - i * (Math.PI * 2 / 3) + sway;
      const br = reduce ? 1 : 1 + Math.sin(t * 0.8 + i * 2.1) * (mini ? 0.03 : 0.07);
      return [cx + Math.cos(a) * R * br, cy + Math.sin(a) * R * br];
    }
    const balls = LIQ_KEYS.map(() => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0 }));
    size();
    balls.forEach((b, i) => { [b.x, b.y] = home(i, performance.now() / 1000); });

    // Arrastrar con el dedo o el ratón.
    let grab = -1, gx = 0, gy = 0, moved = 0;
    const pos = (x, y) => { const rc = canvas.getBoundingClientRect(); return [x - rc.left, y - rc.top]; };
    const hit = (x, y) => {
      let best = -1, bd = 1e9;
      balls.forEach((b, i) => { const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = i; } });
      return bd < balls[best].r * 1.25 ? best : -1;
    };
    const onTouch = e => { // en el móvil, si el dedo cae en una bola, no mueve la página
      const t = e.touches[0];
      if (t && hit(...pos(t.clientX, t.clientY)) >= 0) e.preventDefault();
    };
    const onDown = e => {
      const [x, y] = pos(e.clientX, e.clientY);
      const i = hit(x, y);
      if (i < 0) return;
      grab = i; gx = x; gy = y; moved = 0;
      try { box.setPointerCapture(e.pointerId); } catch (_) {}
      box.classList.add('is-grab', 'is-touched');
    };
    const onMove = e => {
      const [x, y] = pos(e.clientX, e.clientY);
      if (grab >= 0) {
        // La bola no sale del recuadro (si no, se vería cortada).
        const m = balls[grab].r * 0.95;
        const nx = clamp(x, m, W - m), ny = clamp(y, m, H - m);
        moved += Math.hypot(nx - gx, ny - gy); gx = nx; gy = ny;
      }
      else if (e.pointerType === 'mouse') box.style.cursor = hit(x, y) >= 0 ? 'grab' : '';
    };
    const onUp = () => {
      if (grab >= 0 && moved < 6) pop[LIQ_KEYS[grab]] = 1; // un toque: la bola late
      grab = -1; box.classList.remove('is-grab');
    };
    if (canDrag) {
      box.addEventListener('touchstart', onTouch, { passive: false });
      box.addEventListener('pointerdown', onDown);
      box.addEventListener('pointermove', onMove);
      box.addEventListener('pointerup', onUp);
      box.addEventListener('pointercancel', onUp);
    }

    let last = performance.now();
    const draw = now => {
      const dt = Math.min(0.033, Math.max(0, (now - last) / 1000)); last = now;
      const t = now / 1000;
      const base = Math.min(W, H) * (mini ? 0.2 : 0.18);
      balls.forEach((b, i) => {
        const k = LIQ_KEYS[i];
        cur[k] += (target[k] * extra[k] - cur[k]) * (reduce ? 1 : Math.min(1, dt * 5));
        pop[k] = Math.max(0, pop[k] - dt * 2.2);
        const bounce = Math.sin(pop[k] * Math.PI * 3) * pop[k] * 0.12;
        b.r = base * cur[k] * (1 + bounce);
        const [hx, hy] = grab === i ? [gx, gy] : home(i, t);
        if (reduce) { b.x = hx; b.y = hy; }
        else {
          const sk = grab === i ? 260 : 55, damp = grab === i ? 22 : 6.5;
          b.vx += ((hx - b.x) * sk - b.vx * damp) * dt; b.vy += ((hy - b.y) * sk - b.vy * damp) * dt;
          b.x += b.vx * dt; b.y += b.vy * dt;
        }
        gl.uniform3f(u('b' + i), b.x * dpr, (H - b.y) * dpr, b.r * dpr);
        if (labels[k]) labels[k].style.transform = `translate(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px) translate(-50%, -50%)`;
      });
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const ctl = loop(box, draw);
    const ro = new ResizeObserver(() => { size(); ctl.redraw(); });
    ro.observe(canvas);
    box._fx = {
      focus(f) { target = focusOf(f); if (reduce) ctl.redraw(); },
      scale(k, s) { extra[k] = s; if (reduce) ctl.redraw(); },
      sub(k, text) { if (labels[k]) labels[k].querySelector('small').textContent = text || ''; }
    };
    track(box, () => {
      ctl.stop(); ro.disconnect(); P.destroy();
      box.removeEventListener('touchstart', onTouch);
    });
    return box._fx;
  }

  /* =================================================================
   * 3. Vaso de intensidad (inspirado en «Slosh Gauge» y «Count Up»)
   * Un vaso que se llena del 0 al 10 con el color de la emoción. Al cambiar
   * el valor, el líquido se pasa un poco, se agita y vuelve; el número cuenta.
   * Va unido a la barra (input range) de la misma tarjeta.
   * ================================================================= */
  let gid = 0;
  function gauge(el) {
    if (el._fx) return;
    const card = el.closest('.feel-card') || el.parentElement;
    const range = card.querySelector('input[type=range]');
    const out = card.querySelector('[data-out]');
    if (!range) return;
    const id = 'gclip' + (++gid);
    const NS = 'http://www.w3.org/2000/svg';
    el.innerHTML = `<svg viewBox="0 0 64 120" aria-hidden="true">
        <defs><clipPath id="${id}"><rect x="2" y="2" width="60" height="116" rx="22"/></clipPath>
          <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>
        <rect class="gauge__glass" x="2" y="2" width="60" height="116" rx="22"/>
        <g clip-path="url(#${id})">
          <path class="gauge__back"/><path class="gauge__liquid"/><path class="gauge__shine" fill="url(#${id}g)"/>
          <g class="gauge__bubbles"></g>
        </g>
        <rect class="gauge__rim" x="2" y="2" width="60" height="116" rx="22"/>
        <rect x="10" y="12" width="4.5" height="34" rx="2.2" fill="#fff" opacity=".14"/>
      </svg>`;
    const back = el.querySelector('.gauge__back'), liq = el.querySelector('.gauge__liquid'), shine = el.querySelector('.gauge__shine');
    const bg = el.querySelector('.gauge__bubbles');
    const TOP = 4, BOT = 118;
    const bubbles = Array.from({ length: 4 }, () => {
      const c = document.createElementNS(NS, 'circle');
      c.setAttribute('r', (1 + Math.random() * 1.6).toFixed(1)); c.setAttribute('fill', '#fff'); c.setAttribute('opacity', '.4');
      bg.appendChild(c);
      return { el: c, x: 10 + Math.random() * 44, y: 40 + Math.random() * 80, s: 8 + Math.random() * 12 };
    });
    let target = Number(range.value), level = target, vel = 0, tilt = 0, amp = 1, shown = -1, last = performance.now();
    if (out) out.dataset.gaugeOut = '1';

    function wave(y, a, ph, k, tl) {
      let d = `M0 ${BOT + 6}`;
      for (let x = 0; x <= 64; x += 4) d += `L${x} ${(y + Math.sin(x * k + ph) * a + (x - 32) * tl).toFixed(2)}`;
      return d + `L64 ${BOT + 6}Z`;
    }
    const draw = now => {
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      const t = now / 1000;
      if (reduce) { level = target; vel = 0; }
      else { vel += ((target - level) * 90 - vel * 11) * dt; level += vel * dt; }
      tilt += (clamp(-vel * 0.05, -0.35, 0.35) - tilt) * Math.min(1, dt * 6);
      amp += ((0.9 + Math.min(5, Math.abs(vel) * 0.9)) - amp) * Math.min(1, dt * 3);
      const y = BOT - (clamp(level, -0.3, 10.3) / 10) * (BOT - TOP - 8) - 3;
      const a = reduce ? 0.8 : amp;
      liq.setAttribute('d', wave(y, a, t * 3.1, 0.13, tilt));
      back.setAttribute('d', wave(y - 2.2, a * 0.8, -t * 2.3 + 1.5, 0.1, tilt * 0.6));
      shine.setAttribute('d', wave(y, a, t * 3.1, 0.13, tilt));
      bubbles.forEach(b => {
        if (!reduce) b.y -= b.s * dt;
        if (b.y < y + 4) { b.y = BOT + 4 + Math.random() * 16; b.x = 10 + Math.random() * 44; }
        b.el.setAttribute('cx', (b.x + Math.sin(t * 2 + b.s) * 1.5).toFixed(1));
        b.el.setAttribute('cy', b.y.toFixed(1));
        b.el.style.opacity = level < 0.6 ? 0 : '';
      });
      const n = clamp(Math.round(level), 0, 10);
      if (out && n !== shown) { shown = n; out.innerHTML = n + '<small>/10</small>'; }
    };
    const ctl = loop(el, draw);
    const onInput = () => { target = Number(range.value); if (reduce) ctl.redraw(); };
    range.addEventListener('input', onInput);

    // Arrastrar el vaso hacia arriba o hacia abajo también cambia el valor.
    let dragging = false;
    const fromY = e => {
      const rc = el.getBoundingClientRect();
      return Math.round(clamp((1 - (e.clientY - rc.top - rc.height * 0.06) / (rc.height * 0.88)) * 10, 0, 10));
    };
    const set = v => {
      if (String(v) === range.value) return;
      range.value = v;
      range.dispatchEvent(new Event('input', { bubbles: true }));
      if (navigator.vibrate) { try { navigator.vibrate(5); } catch (_) {} }
    };
    el.addEventListener('pointerdown', e => { dragging = true; try { el.setPointerCapture(e.pointerId); } catch (_) {} set(fromY(e)); });
    el.addEventListener('pointermove', e => { if (dragging) set(fromY(e)); });
    const end = () => { dragging = false; };
    el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);

    el._fx = true;
    track(el, () => { ctl.stop(); range.removeEventListener('input', onInput); });
  }

  /* =================================================================
   * 4. Respirar (inspirado en «Hold Button»)
   * Mantener pulsado = inspirar (4 s). Soltar = espirar (6 s).
   * Tu dedo marca el ritmo; el círculo, el anillo y el personaje lo siguen.
   * ================================================================= */
  function breathHold(box) {
    if (box._fx) return;
    const btn = box.querySelector('[data-breath-hold]');
    const circle = box.querySelector('.breath__circle'), ch = box.querySelector('.breath__char');
    const ring = box.querySelector('.breath__prog-ring'), label = box.querySelector('[data-breath-label]');
    const say = box.querySelector('[data-breath-say]'), count = box.querySelector('[data-breath-count]');
    const C = 2 * Math.PI * 116, IN = 4, OUT = 6;
    ring.setAttribute('stroke-dasharray', C.toFixed(1));
    let state = 'idle', tw = null, cycles = 0;
    const p = { v: 0 };
    const apply = () => {
      circle.style.transform = `scale(${(1 + p.v * 0.95).toFixed(3)})`;
      ch.style.transform = `scale(${(1 + p.v * 0.45).toFixed(3)})`;
      ring.setAttribute('stroke-dashoffset', (C * (1 - p.v)).toFixed(1));
    };
    const tween = (to, dur, onUpdate, onComplete) => {
      if (tw) tw.kill();
      if (!animate) { p.v = to; apply(); onComplete && onComplete(); return; }
      tw = G.to(p, { v: to, duration: Math.max(0.2, dur), ease: 'sine.inOut', onUpdate: () => { apply(); onUpdate && onUpdate(); }, onComplete });
    };
    apply();
    function inhale() {
      if (state === 'in') return;
      state = 'in'; box.classList.add('is-holding');
      say.textContent = 'Inspira por la nariz, despacio';
      tween(1, IN * (1 - p.v), () => { label.textContent = Math.max(1, Math.ceil(IN * (1 - p.v))); }, () => {
        label.textContent = 'Suelta'; say.textContent = 'Ahora suelta y deja salir el aire';
      });
      label.textContent = animate ? IN : 'Suelta';
    }
    function exhale() {
      if (state !== 'in') return;
      const full = p.v > 0.95;
      state = 'out'; box.classList.remove('is-holding');
      say.textContent = full ? 'Suelta el aire por la boca, más lento que al entrar' : 'Prueba a mantenerlo hasta que se cierre el anillo';
      tween(0, OUT * p.v, () => { label.textContent = full ? Math.max(1, Math.ceil(OUT * p.v)) : ''; }, () => {
        state = 'idle'; label.textContent = 'Mantén';
        if (full) { cycles++; count.textContent = cycles + (cycles === 1 ? ' respiración' : ' respiraciones'); }
        say.textContent = cycles >= 3 ? 'Bien. Fíjate en cómo estás ahora' : 'Mantén pulsado e inspira';
      });
    }
    btn.addEventListener('pointerdown', e => { e.preventDefault(); try { btn.setPointerCapture(e.pointerId); } catch (_) {} inhale(); });
    btn.addEventListener('pointerup', exhale);
    btn.addEventListener('pointercancel', exhale);
    btn.addEventListener('contextmenu', e => e.preventDefault());
    btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); inhale(); } });
    btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); exhale(); } });
    box._fx = true;
    track(box, () => { if (tw) tw.kill(); });
  }

  /* =================================================================
   * 5. Pasos que fluyen (inspirado en «Stepper», «Animated Content» y
   * «Blur Text»). Al cambiar de paso, lo de ahora sale hacia arriba y lo
   * nuevo entra escalonado; el título aparece palabra a palabra.
   * ================================================================= */
  function pieces(view) {
    const body = view.querySelector('.flow-body');
    return [
      view.querySelector('.phase'),
      view.querySelector('.flow-intro__text'),
      view.querySelector('.flow-buddy'),
      ...(body ? [...body.children].slice(0, 6) : [])
    ].filter(Boolean);
  }
  function leave(view) {
    if (!animate || !view) return Promise.resolve();
    const els = pieces(view).concat(view.querySelector('.flow-intro h1') || []);
    return new Promise(res => {
      G.to(els, { opacity: 0, y: -14, filter: 'blur(6px)', duration: 0.18, ease: 'power2.in', stagger: 0.015, onComplete: res });
      setTimeout(res, 600); // por si la pestaña está en segundo plano
    });
  }
  function enter(view) {
    if (!animate || !view) return false;
    const h = view.querySelector('.flow-intro h1');
    const tl = G.timeline();
    if (h && window.SplitText) {
      const split = new window.SplitText(h, { type: 'words' });
      tl.fromTo(split.words, { opacity: 0, y: 14, filter: 'blur(12px)' },
        { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.8, ease: 'power3.out', stagger: 0.07, onComplete: () => split.revert() }, 0);
    }
    tl.fromTo(pieces(view), { opacity: 0, y: 22, filter: 'blur(10px)' },
      { opacity: 1, y: 0, filter: 'blur(0px)', duration: 0.7, ease: 'power3.out', stagger: 0.06, clearProps: 'filter,transform,opacity' }, 0.12);
    // El tramo nuevo de la barra de progreso da un pequeño salto.
    const seg = view.querySelector('.segbar li.is-now');
    if (seg) tl.fromTo(seg, { scaleY: 2.2 }, { scaleY: 1, duration: 0.9, ease: 'elastic.out(1, 0.45)', clearProps: 'transform' }, 0.1);
    return true;
  }

  /* El check de «Guardar» salta (inspirado en «Spring Check»). */
  function springCheck(btn) {
    if (!animate || !btn) return;
    const svg = btn.querySelector('svg');
    G.fromTo(btn, { scale: 0.94 }, { scale: 1, duration: 0.7, ease: 'elastic.out(1.2, 0.4)' });
    if (svg) G.fromTo(svg, { rotate: -25, scale: 0.4 }, { rotate: 0, scale: 1, duration: 0.6, ease: 'back.out(3)' });
  }

  /* =================================================================
   * Scroll suave (Lenis). Solo con rueda de ratón o trackpad; en pantallas
   * táctiles se queda el scroll nativo. Se apaga con «reducir movimiento».
   * ================================================================= */
  let lenis = null;
  if (window.Lenis && !reduce) {
    try {
      lenis = new window.Lenis({
        autoRaf: true,
        lerp: 0.12,
        prevent: node => node.tagName === 'TEXTAREA' || node.tagName === 'SELECT'
      });
    } catch (_) { lenis = null; }
  }
  function scrollTop() {
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    window.scrollTo(0, 0);
  }
  function scrollToEl(el) {
    if (lenis) lenis.scrollTo(el, { offset: -20 });
    else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
  }

  /* =================================================================
   * Montar: busca en la pantalla los elementos con efecto y los activa.
   * Se llama cada vez que se dibuja una pantalla.
   * ================================================================= */
  function mount(root, T) {
    sweep(false);
    root.querySelectorAll('.aura').forEach(aurora);
    root.querySelectorAll('[data-meta-triad]').forEach(b => metaTriad(b, T));
    root.querySelectorAll('[data-liquid]').forEach(b => liquidTriad(b, T));
    root.querySelectorAll('[data-gauge]').forEach(gauge);
    root.querySelectorAll('[data-breath-hold]').forEach(b => breathHold(b.closest('[data-breath]')));
  }

  return { mount, sweep, leave, enter, springCheck, metaTriad, liquidTriad, scrollTop, scrollToEl, animate, reduce, gsap: G };
})();
