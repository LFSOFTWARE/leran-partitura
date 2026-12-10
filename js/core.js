'use strict';
/* ============================================================
   Núcleo: utilidades, notas, som, progresso e desenho da pauta
   ============================================================ */
const VF = Vex.Flow;

const COR = {
  azul: '#2563eb', verde: '#16a34a', vermelho: '#dc2626',
  tinta: '#1f2937', laranja: '#ea580c', cinza: '#9ca3af'
};

/* ---------- utilidades ---------- */
function h(tag, props, ...kids) {
  const el = document.createElement(tag);
  if (props) for (const [k, v] of Object.entries(props)) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') {
      for (const [sk, sv] of Object.entries(v)) {
        if (sk.startsWith('--')) el.style.setProperty(sk, sv); else el.style[sk] = sv;
      }
    }
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) {
    if (c == null || c === false) continue;
    el.append(c.nodeType ? c : document.createTextNode(String(c)));
  }
  return el;
}
const rand = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function estrelasPct(p) { return p >= 0.9 ? 3 : p >= 0.7 ? 2 : p >= 0.5 ? 1 : 0; }

/* ---------- notas ----------
   "passo" = índice diatônico: oitava científica * 7 + (0=Dó ... 6=Si)
   Nomenclatura brasileira: Dó3 = Dó central (C4 científico). */
const NOMES = ['Dó', 'Ré', 'Mi', 'Fá', 'Sol', 'Lá', 'Si'];
const LETRAS = ['c', 'd', 'e', 'f', 'g', 'a', 'b'];
const SEMITONS = [0, 2, 4, 5, 7, 9, 11];

function nota(passo) {
  const oct = Math.floor(passo / 7), i = passo - oct * 7;
  return {
    step: passo, i, oct,
    key: LETRAS[i] + '/' + oct,
    nome: NOMES[i],
    completo: NOMES[i] + (oct - 1),
    midi: 12 * (oct + 1) + SEMITONS[i]
  };
}

const NIVEIS_NOTAS = {
  treble: [
    { nome: 'Dó3 a Sol3', min: 28, max: 32 },
    { nome: 'Dó3 a Dó4', min: 28, max: 35 },
    { nome: 'Ré3 a Sol4 (pauta inteira)', min: 29, max: 39 },
    { nome: 'Lá2 a Dó5 (linhas suplementares)', min: 26, max: 42 }
  ],
  bass: [
    { nome: 'Dó2 a Sol2', min: 21, max: 25 },
    { nome: 'Dó2 a Dó3', min: 21, max: 28 },
    { nome: 'Fá1 a Si2 (pauta inteira)', min: 17, max: 27 },
    { nome: 'Dó1 a Mi3 (linhas suplementares)', min: 14, max: 30 }
  ]
};
// passo da 1ª linha (baixo) e da 5ª linha (topo) de cada clave
const BASE_PAUTA = { treble: { baixo: 30, topo: 38 }, bass: { baixo: 18, topo: 26 } };

function sequenciaNotas(min, max, n) {
  const out = [];
  let cur = rand(min, max);
  for (let k = 0; k < n; k++) {
    let next, guard = 0;
    do {
      next = Math.random() < 0.6 ? cur + pick([-2, -1, 1, 2]) : rand(min, max);
    } while ((next < min || next > max || next === cur) && ++guard < 100);
    out.push(next);
    cur = next;
  }
  return out;
}

/* ---------- som (Web Audio) ---------- */
const Som = {
  ctx: null,
  get c() {
    if (!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  agora() { return this.c.currentTime; },
  parar() { if (this.ctx) { try { this.ctx.close(); } catch (e) { } this.ctx = null; } },

  // som de "piano" simples
  nota(midi, dur = 0.9, quando) {
    const c = this.c, t = quando ?? c.currentTime;
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = Math.min(9000, f * 7);
    [['triangle', 1, 1], ['sine', 2, 0.35], ['sine', 3, 0.12]].forEach(([tipo, mult, amp]) => {
      const o = c.createOscillator(), og = c.createGain();
      o.type = tipo; o.frequency.value = f * mult; og.gain.value = amp;
      o.connect(og).connect(lp);
      o.start(t); o.stop(t + dur + 0.05);
    });
    lp.connect(g).connect(c.destination);
  },
  // som sustentado (para ritmos: duração audível)
  tom(midi, quando, dur) {
    const c = this.c, t = quando ?? c.currentTime;
    const f = 440 * Math.pow(2, (midi - 69) / 12);
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 0.01);
    g.gain.setValueAtTime(0.22, t + Math.max(0.02, dur * 0.8));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.05);
  },
  clique(forte = false, quando, vol = 1) {
    const c = this.c, t = quando ?? c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = forte ? 1700 : 1100;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime((forte ? 0.5 : 0.3) * vol, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.08);
  },
  batida() {
    const c = this.c, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'square'; o.frequency.setValueAtTime(420, t);
    o.frequency.exponentialRampToValueAtTime(180, t + 0.05);
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.08);
  },
  erro() {
    const c = this.c, t = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 110;
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + 0.3);
  },
  vitoria() {
    const t = this.agora();
    [60, 64, 67, 72].forEach((m, k) => this.nota(m, 0.6, t + k * 0.12));
  }
};

/* ---------- progresso (localStorage) ---------- */
const Progresso = {
  chave: 'aprenda-partitura-v1',
  ler() { try { return JSON.parse(localStorage.getItem(this.chave)) || {}; } catch (e) { return {}; } },
  get(id) { return this.ler()[id] || { stars: 0, best: 0 }; },
  salvar(id, stars, pontos) {
    const d = this.ler();
    const o = d[id] || { stars: 0, best: 0 };
    const recorde = (pontos || 0) > o.best;
    o.stars = Math.max(o.stars, stars);
    o.best = Math.max(o.best, pontos || 0);
    d[id] = o;
    try { localStorage.setItem(this.chave, JSON.stringify(d)); } catch (e) { }
    return recorde;
  },
  total() { return Object.values(this.ler()).reduce((s, o) => s + (o.stars || 0), 0); },
  doPrefixo(p) { return Object.entries(this.ler()).filter(([k]) => k.startsWith(p)).reduce((s, [, o]) => s + o.stars, 0); }
};

/* ---------- figuras rítmicas ---------- */
const FIG = {
  w: { nome: 'Semibreve', v: 4, base: 'w' },
  h: { nome: 'Mínima', v: 2, base: 'h' },
  q: { nome: 'Semínima', v: 1, base: 'q' },
  '8': { nome: 'Colcheia', v: 0.5, base: '8' },
  '16': { nome: 'Semicolcheia', v: 0.25, base: '16' },
  hd: { nome: 'Mínima pontuada', v: 3, base: 'h', dots: 1 },
  qd: { nome: 'Semínima pontuada', v: 1.5, base: 'q', dots: 1 },
  wr: { nome: 'Pausa de semibreve', v: 4, base: 'w', rest: true },
  hr: { nome: 'Pausa de mínima', v: 2, base: 'h', rest: true },
  qr: { nome: 'Pausa de semínima', v: 1, base: 'q', rest: true },
  '8r': { nome: 'Pausa de colcheia', v: 0.5, base: '8', rest: true },
  '16r': { nome: 'Pausa de semicolcheia', v: 0.25, base: '16', rest: true }
};
function fmtTempos(v) {
  return ({ 4: '4 tempos', 3: '3 tempos', 2: '2 tempos', 1.5: '1 tempo e meio', 1: '1 tempo', 0.5: '½ tempo', 0.25: '¼ de tempo' })[v] || v + ' tempos';
}
function figNota(id, extra) {
  const f = FIG[id];
  return Object.assign({ dur: f.base, dots: f.dots || 0, rest: !!f.rest, keys: ['b/4'] }, extra || {});
}

/* ---------- desenho com VexFlow ---------- */
function mkNote(n) {
  if (n.ghost) return new VF.GhostNote({ duration: n.dur + (n.dots ? 'd' : '') });
  const clef = n.clef || 'treble';
  const keys = n.keys || [n.rest ? (clef === 'bass' ? 'd/3' : 'b/4') : 'b/4'];
  const dur = n.dur + (n.dots ? 'd' : '') + (n.rest ? 'r' : '');
  const sn = new VF.StaveNote({ keys, duration: dur, clef, auto_stem: true });
  if (n.dots) {
    if (VF.Dot.buildAndAttach) VF.Dot.buildAndAttach([sn], { all: true });
    else sn.addDotToAll();
  }
  if (n.color) {
    sn.setStyle({ fillStyle: n.color, strokeStyle: n.color });
    try { sn.setLedgerLineStyle({ strokeStyle: n.color, fillStyle: n.color }); } catch (e) { }
  }
  return sn;
}

function novoSvg(el, W, H, maxW) {
  el.innerHTML = '';
  const ren = new VF.Renderer(el, VF.Renderer.Backends.SVG);
  ren.resize(W, H);
  const ctx = ren.getContext();
  const svg = el.querySelector('svg');
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('width', '100%');
  svg.removeAttribute('height');
  svg.style.width = '100%';
  svg.style.height = 'auto';
  svg.style.maxWidth = (maxW || W * 1.6) + 'px';
  svg.style.display = 'block';
  svg.style.margin = '0 auto';
  return { ctx, svg };
}

/**
 * Desenha um ou mais compassos.
 * o.compassos: [[nota,...], ...]  (ou o.notas para um só)
 */
function renderPauta(el, o) {
  const W = o.largura || 400, H = o.altura || 150;
  const { ctx, svg } = novoSvg(el, W, H, o.maxW);
  const y = o.y ?? Math.round(H / 2 - 60);
  const lista = o.compassos || [o.notas || []];
  const x0 = 5, total = W - 10;
  const extraPrimeiro = (o.clef ? 40 : 0) + (o.compasso ? 25 : 0);
  const larguraBase = (total - extraPrimeiro) / lista.length;
  let x = x0;
  const staves = [], todas = [];
  lista.forEach((notas, i) => {
    const w = larguraBase + (i === 0 ? extraPrimeiro : 0);
    const st = new VF.Stave(x, y, w);
    if (i === 0 && o.clef) st.addClef(o.clef);
    if (i === 0 && o.compasso) st.addTimeSignature(o.compasso);
    if (o.semBarras) {
      st.setBegBarType(VF.Barline.type.NONE);
      st.setEndBarType(VF.Barline.type.NONE);
    }
    st.setContext(ctx).draw();
    const sn = notas.map(n => mkNote(Object.assign({ clef: o.clef || 'treble' }, n)));
    if (sn.length) {
      let beams = [];
      if (o.beams) {
        const soNotas = sn.filter(s => s instanceof VF.StaveNote);
        beams = VF.Beam.generateBeams(soNotas, { groups: VF.Beam.getDefaultBeamGroups(o.compasso || o.agrupar || '4/4') });
      }
      VF.Formatter.FormatAndDraw(ctx, st, sn);
      beams.forEach(b => b.setContext(ctx).draw());
    }
    staves.push(st);
    todas.push(sn);
    x += w;
  });
  return { ctx, svg, stave: staves[0], staves, sn: todas[0], todas, W, H };
}

// calcula y da pauta e altura do desenho para caber as notas (e rótulos embaixo)
function alturaPara(clef, passos, rotulo = 26) {
  const b = BASE_PAUTA[clef];
  const max = Math.max(...passos, b.topo), min = Math.min(...passos, b.baixo);
  const topo = Math.max(22, (max - b.topo) * 5 + 22);
  const baixo = Math.max(18, (b.baixo - min) * 5 + 18) + rotulo;
  return { y: topo - 40, altura: topo + 40 + baixo };
}

function notaX(sn) {
  try { return (sn.getNoteHeadBeginX() + sn.getNoteHeadEndX()) / 2; }
  catch (e) { return sn.getAbsoluteX() + 7; }
}
function passoY(stave, clef, passo) {
  return stave.getYForLine(4) - (passo - BASE_PAUTA[clef].baixo) * stave.getSpacingBetweenLines() / 2;
}
const SVGNS = 'http://www.w3.org/2000/svg';
function svgEl(pai, tag, attrs) {
  const e = document.createElementNS(SVGNS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  pai.appendChild(e);
  return e;
}
function svgTexto(pai, x, y, txt, attrs = {}) {
  const t = svgEl(pai, 'text', Object.assign({ x, y, 'text-anchor': 'middle' }, attrs));
  t.textContent = txt;
  return t;
}
function svgPonto(svg, ev) {
  const pt = svg.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
// desenha uma cabeça de nota "à mão" (para o jogo de posicionar)
function desenharCabeca(svg, stave, clef, passo, x, cor, cls) {
  const g = svgEl(svg, 'g', { class: cls || '' });
  const sp = stave.getSpacingBetweenLines();
  const y = passoY(stave, clef, passo);
  const b = BASE_PAUTA[clef];
  const linha = s => {
    const yy = passoY(stave, clef, s);
    svgEl(g, 'line', { x1: x - sp * 1.1, x2: x + sp * 1.1, y1: yy, y2: yy, stroke: cor, 'stroke-width': 1.4 });
  };
  for (let s = b.baixo - 2; s >= passo; s -= 2) linha(s);
  for (let s = b.topo + 2; s <= passo; s += 2) linha(s);
  svgEl(g, 'ellipse', { cx: x, cy: y, rx: sp * 0.68, ry: sp * 0.47, fill: cor, transform: `rotate(-20 ${x} ${y})` });
  return g;
}

/* ---------- ritmo: geração e reprodução ---------- */
const RITMO_NIVEIS = [
  { nome: 'Semibreve, mínima e semínima', figs: ['w', 'h', 'q'] },
  { nome: '+ colcheias', figs: ['w', 'h', 'q', '8'] },
  { nome: '+ pausas', figs: ['w', 'h', 'q', '8', 'wr', 'hr', 'qr', '8r'] },
  { nome: '+ semicolcheias e pontuadas', figs: ['w', 'h', 'q', '8', '16', 'hd', 'qd', 'wr', 'hr', 'qr', '8r', '16r'] }
];
const BLOCOS = [
  ['w'], ['h'], ['q'], ['8', '8'], ['hd'], ['qd', '8'],
  ['16', '16', '16', '16'], ['8', '16', '16'], ['16', '16', '8'],
  ['wr'], ['hr'], ['qr'], ['8r', '8'], ['8', '8r']
];
const somaFigs = b => b.reduce((s, f) => s + FIG[f].v, 0);

function gerarCompasso(tempos, nivel) {
  const pool = RITMO_NIVEIS[nivel].figs;
  const blocos = BLOCOS.filter(b => b.every(f => pool.includes(f)));
  for (let tent = 0; tent < 60; tent++) {
    let resto = tempos, pos = 0;
    const out = [];
    while (resto > 0) {
      const ok = blocos.filter(b => {
        const L = somaFigs(b);
        return L <= resto && (L === 1 || pos === 0 || (L === 2 && pos % 2 === 0));
      });
      const b = pick(ok);
      out.push(...b);
      pos += somaFigs(b);
      resto -= somaFigs(b);
    }
    const sons = out.filter(f => !FIG[f].rest).length;
    if (sons > 0 && !(tempos === 4 && out.length === 1 && tent < 30 && Math.random() < 0.6)) return out;
  }
  return ['q', 'q', 'q', 'q'].slice(0, tempos);
}

function agendarRitmo(figs, bpm, op = {}) {
  const contagem = op.contagem ?? 4, tempos = op.tempos ?? 4;
  const spb = 60 / bpm;
  const t0 = op.inicio ?? (Som.agora() + 0.15);
  for (let k = 0; k < contagem; k++) Som.clique(k === 0, t0 + k * spb);
  const T = t0 + contagem * spb;
  if (op.metronomo !== false) for (let k = 0; k < tempos; k++) Som.clique(k === 0, T + k * spb, 0.45);
  let p = 0;
  const onsets = [];
  figs.forEach(f => {
    const F = FIG[f];
    if (!F.rest) {
      onsets.push(T + p * spb);
      if (op.som !== false) Som.tom(op.midi || 72, T + p * spb, F.v * spb * 0.9);
    }
    p += F.v;
  });
  return { t0, T, fim: T + tempos * spb, spb, onsets, contagem, tempos };
}
