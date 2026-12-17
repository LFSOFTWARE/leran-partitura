'use strict';
/* ============================================================
   Módulo Músicas: repertório em grande pauta + jogos
   Melodias de domínio público; acompanhamento simplificado
   escrito para este app.
   Notação: "c4:q" = Dó3 (C4) semínima · "r:8" = pausa de colcheia
   durações: w h q 8 16, com "d" no fim = pontuada (qd, hd)
   ============================================================ */
const DUR_V = { w: 4, h: 2, q: 1, '8': 0.5, '16': 0.25 };

function lerToken(t) {
  const [tok, dedo] = t.split('@');           // "c4:q@1" = dedo 1
  const [n, d] = tok.split(':');
  const dots = d.endsWith('d') ? 1 : 0;
  const dur = dots ? d.slice(0, -1) : d;
  const v = DUR_V[dur] * (dots ? 1.5 : 1);
  if (n === 'r') return { rest: true, dur, dots, v };
  const letra = n[0], oct = parseInt(n.slice(1), 10);
  return Object.assign(nota(oct * 7 + LETRAS.indexOf(letra)), { dur, dots, v, dedo: dedo ? +dedo : null });
}

const MUSICAS_FONTE = [
  {
    id: 'estrelinha', titulo: 'Brilha, Brilha, Estrelinha', autor: 'Canção tradicional',
    formula: '4/4', bpm: 92,
    conceitos: ['Semínima e mínima', 'Notas Dó3 a Lá3', 'Grande pauta', 'Barra final'],
    md: [
      'c4:q c4:q g4:q g4:q', 'a4:q a4:q g4:h', 'f4:q f4:q e4:q e4:q', 'd4:q d4:q c4:h',
      'g4:q g4:q f4:q f4:q', 'e4:q e4:q d4:h', 'g4:q g4:q f4:q f4:q', 'e4:q e4:q d4:h',
      'c4:q c4:q g4:q g4:q', 'a4:q a4:q g4:h', 'f4:q f4:q e4:q e4:q', 'd4:q d4:q c4:h'],
    me: [
      'c3:w', 'f3:h c3:h', 'g2:h c3:h', 'g2:h c3:h',
      'c3:h f3:h', 'c3:h g2:h', 'c3:h f3:h', 'c3:h g2:h',
      'c3:w', 'f3:h c3:h', 'g2:h c3:h', 'g2:h c3:h']
  },
  {
    id: 'alegria', titulo: 'Ode à Alegria', autor: 'L. van Beethoven (9ª Sinfonia)',
    formula: '4/4', bpm: 100,
    conceitos: ['Dedilhado (posição de Dó)', 'Semínima pontuada + colcheia', 'Mão direita e esquerda'],
    dedosMD: s => s - 27,            // Dó3=1 ... Sol3=5
    dedosME: s => 5 - (s - 18),      // Sol1=5 ... Dó2=2
    md: [
      'e4:q e4:q f4:q g4:q', 'g4:q f4:q e4:q d4:q', 'c4:q c4:q d4:q e4:q', 'e4:qd d4:8 d4:h',
      'e4:q e4:q f4:q g4:q', 'g4:q f4:q e4:q d4:q', 'c4:q c4:q d4:q e4:q', 'd4:qd c4:8 c4:h'],
    me: ['c3:w', 'g2:w', 'c3:w', 'g2:w', 'c3:w', 'g2:w', 'c3:w', 'g2:h c3:h']
  },
  {
    id: 'serenata', titulo: 'Pequena Serenata (Eine Kleine Nachtmusik)', autor: 'W. A. Mozart — K. 525, 1º movimento',
    formula: '4/4', bpm: 96,
    conceitos: ['Contratempo (pausa de colcheia + colcheia)', 'Semínima pontuada', 'Colcheias agrupadas', 'Linhas suplementares (Sol2, Si2)', 'Números de compasso', 'Barra final'],
    md: [
      'c4:q r:8 g3:8 c4:q r:8 g3:8', 'c4:8 g3:8 c4:8 e4:8 g4:h',
      'f4:q r:8 d4:8 f4:q r:8 d4:8', 'f4:8 d4:8 b3:8 d4:8 g3:h',
      'c4:q c4:qd e4:8 d4:8 c4:8', 'c4:8 b3:8 b3:qd d4:8 f4:8 b3:8',
      'd4:8 c4:8 c4:qd e4:8 d4:8 c4:8', 'c4:8 b3:8 b3:qd d4:8 f4:8 b3:8',
      'c4:8 e4:8 d4:8 b3:8 c4:8 e4:8 d4:8 b3:8', 'c4:8 e4:8 d4:8 b3:8 c4:8 e4:8 d4:8 b3:8',
      'c4:h e4:h', 'c4:w'],
    me: [
      'c3:w', 'c3:w', 'g2:w', 'g2:h b2:h',
      'c3:w', 'g2:w', 'c3:w', 'g2:w',
      'c3:h g2:h', 'c3:h g2:h', 'c3:h g2:h', 'c3:w']
  }
];

// Arranjo local (não versionado): js/local/arranjos.js pode trocar uma música da lista
// por uma transcrição pessoal. Só é carregado quando o site roda no próprio computador.
// Arranjo protegido: depois de desbloqueado com a senha, fica guardado neste navegador.
const CHAVE_ARRANJOS = 'aprenda-partitura-arranjos';
function arranjosDesbloqueados() {
  try { return JSON.parse(localStorage.getItem(CHAVE_ARRANJOS)) || []; } catch (e) { return []; }
}
[...arranjosDesbloqueados(), ...(window.ARRANJOS_LOCAIS || [])].forEach(a => {
  const i = MUSICAS_FONTE.findIndex(f => f.id === a.id);
  if (i >= 0) MUSICAS_FONTE[i] = a; else MUSICAS_FONTE.push(a);
});

const MUSICAS = MUSICAS_FONTE.map(f => {
  const m = Object.assign({}, f);
  m.tempos = parseInt(f.formula, 10);
  ['md', 'me'].forEach(mao => {
    let t = 0, k = 0;
    m[mao] = f[mao].map((txt, c) => txt.trim().split(/\s+/).map(tok => {
      const n = Object.assign(lerToken(tok), { t, c, k: k++, mao });
      t += n.v;
      return n;
    }));
    const total = m[mao].flat().reduce((s, n) => s + n.v, 0);
    if (total !== m.tempos * m[mao].length) console.warn(`Compassos incompletos em ${m.id}/${mao}: ${total}`);
  });
  // todas as notas (sem pausas) em ordem de tempo; mão direita primeiro quando simultâneas
  m.temDedos = !!m.dedosMD || [...m.md.flat(), ...m.me.flat()].some(n => n.dedo);
  m.sequencia = [...m.md.flat(), ...m.me.flat()].filter(n => !n.rest).sort((a, b) => a.t - b.t || (a.mao === 'md' ? -1 : 1));
  return m;
});

async function abrirArranjo(senha) {
  const c = window.ARRANJOS_CIFRADOS;
  const b64 = s => Uint8Array.from(atob(s), ch => ch.charCodeAt(0));
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']);
  const chave = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(c.salt), iterations: c.iter, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  const txt = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(c.iv) }, chave, b64(c.dados)));
  return JSON.parse(txt);
}

// cartão na página do módulo: desbloquear / bloquear o arranjo protegido
function cartaoArranjo() {
  const c = window.ARRANJOS_CIFRADOS;
  if (!c || !window.crypto || !crypto.subtle) return null;
  if (arranjosDesbloqueados().length) {
    return h('div', { class: 'cadeado aberto' },
      h('span', { class: 'jogo-icone' }, '🔓'),
      h('div', {}, h('h3', {}, c.titulo), h('p', {}, 'Desbloqueado neste navegador: a Pequena Serenata usa o arranjo original.')),
      h('button', { class: 'btn', onclick: () => { localStorage.removeItem(CHAVE_ARRANJOS); location.reload(); } }, 'Bloquear'));
  }
  const msg = h('p', { class: 'cadeado-msg' });
  const inp = h('input', { type: 'password', placeholder: 'Senha', autocomplete: 'current-password' });
  const btn = h('button', { class: 'btn primario', type: 'submit' }, 'Desbloquear');
  const form = h('form', {
    onsubmit: async e => {
      e.preventDefault();
      btn.disabled = true; msg.textContent = 'Conferindo…'; msg.className = 'cadeado-msg';
      try {
        const arr = await abrirArranjo(inp.value);
        localStorage.setItem(CHAVE_ARRANJOS, JSON.stringify(arr));
        location.reload();
      } catch (err) {
        msg.textContent = 'Senha incorreta.'; msg.className = 'cadeado-msg erro'; btn.disabled = false; inp.select();
      }
    }
  }, inp, btn);
  return h('div', { class: 'cadeado' },
    h('span', { class: 'jogo-icone' }, '🔒'),
    h('div', {}, h('h3', {}, c.titulo), h('p', {}, 'Arranjo protegido por senha. Desbloqueie para usar a partitura idêntica à original.'), form, msg));
}

/* ---------- desenho da grande pauta ---------- */
const ALT_SISTEMA = 262;
function renderMusica(el, m, op = {}) {
  const porLinha = op.porLinha || ((el.clientWidth || 800) < 620 ? 2 : 4);
  const nComp = m.md.length;
  const linhas = Math.ceil(nComp / porLinha);
  const W = porLinha === 2 ? 440 : 800, H = linhas * ALT_SISTEMA;
  const { ctx, svg } = novoSvg(el, W, H, W * 1.3);
  const pos = { md: [], me: [] };
  for (let L = 0; L < linhas; L++) {
    const y0 = L * ALT_SISTEMA;
    const ini = L * porLinha, fim = Math.min(nComp, ini + porLinha);
    const extra = 45 + (L === 0 ? 30 : 0);
    const wBase = (W - 30 - extra) / porLinha;
    let x = 25;
    for (let c = ini; c < fim; c++) {
      const w = wBase + (c === ini ? extra : 0);
      const sT = new VF.Stave(x, y0 + 10, w), sB = new VF.Stave(x, y0 + 130, w);
      if (c === ini) {
        sT.addClef('treble'); sB.addClef('bass');
        if (L === 0) { sT.addTimeSignature(m.formula); sB.addTimeSignature(m.formula); }
      }
      if (c === nComp - 1) { sT.setEndBarType(VF.Barline.type.END); sB.setEndBarType(VF.Barline.type.END); }
      sT.setContext(ctx).draw(); sB.setContext(ctx).draw();
      if (c === ini) {
        new VF.StaveConnector(sT, sB).setType(VF.StaveConnector.type.BRACE).setContext(ctx).draw();
        new VF.StaveConnector(sT, sB).setType(VF.StaveConnector.type.SINGLE_LEFT).setContext(ctx).draw();
        svgTexto(svg, x + 2, y0 + 22, c + 1, { class: 'num-compasso', 'text-anchor': 'start' });
      }
      new VF.StaveConnector(sT, sB).setType(c === nComp - 1 ? VF.StaveConnector.type.BOLD_DOUBLE_RIGHT : VF.StaveConnector.type.SINGLE_RIGHT).setContext(ctx).draw();

      const fazer = (mao, clef) => m[mao][c].map(n => ({
        n, sn: (n.rest && n.dur === 'w')
          ? new VF.StaveNote({ keys: [clef === 'bass' ? 'd/3' : 'b/4'], duration: 'wr', clef, align_center: true })
          : mkNote({ keys: n.rest ? null : [n.key], dur: n.dur, dots: n.dots, rest: n.rest, clef, color: op.cor ? op.cor(n) : null })
      }));
      const aT = fazer('md', 'treble'), aB = fazer('me', 'bass');
      const voz = arr => new VF.Voice({ num_beats: m.tempos, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(arr.map(a => a.sn));
      const vT = voz(aT), vB = voz(aB);
      const grupos = VF.Beam.getDefaultBeamGroups(m.formula);
      // pausas entram na lista para quebrar as barras (colcheia isolada fica com bandeirola)
      const beams = [aT, aB].flatMap(arr => VF.Beam.generateBeams(arr.map(a => a.sn), { groups: grupos, beam_rests: false }));
      new VF.Formatter().joinVoices([vT]).joinVoices([vB]).formatToStave([vT, vB], sT);
      vT.draw(ctx, sT); vB.draw(ctx, sB);
      beams.forEach(b => b.setContext(ctx).draw());
      aT.forEach(a => pos.md[a.n.k] = { x: notaX(a.sn), y0, linha: L, stave: sT });
      aB.forEach(a => pos.me[a.n.k] = { x: notaX(a.sn), y0, linha: L, stave: sB });
      x += w;
    }
  }
  // nomes e dedilhado
  ['md', 'me'].forEach(mao => m[mao].flat().forEach(n => {
    if (n.rest) return;
    const p = pos[mao][n.k];
    const rot = op.rotulo ? op.rotulo(n) : (op.nomes ? { txt: n.nome.toLowerCase(), cls: '' } : null);
    if (rot) svgTexto(svg, p.x, p.y0 + (mao === 'md' || m.nomesNoMeio ? 128 : 236), rot.txt, { class: 'rotulo-musica ' + (rot.cls || '') });
    const fd = mao === 'md' ? m.dedosMD : m.dedosME;
    const dedo = n.dedo || (fd ? fd(n.step) : null);
    if (op.dedos && dedo) svgTexto(svg, p.x, p.y0 + (mao === 'md' ? 34 : (m.nomesNoMeio ? 238 : 120)), dedo, { class: 'dedo' });
  }));
  const cursor = svgEl(svg, 'rect', { class: 'cursor-musica', x: -100, y: 0, width: 26, height: 232, rx: 7 });
  return {
    svg, pos, W, H,
    escala() { return svg.getBoundingClientRect().width / W; },
    marcar(n) {
      if (!n) { cursor.setAttribute('x', -100); return; }
      const p = pos[n.mao][n.k];
      cursor.setAttribute('x', p.x - 13);
      cursor.setAttribute('y', p.y0 + 8);
      return p;
    }
  };
}

function rolarPara(box, r, p) {
  if (!p) return;
  const e = r.escala();
  const alvo = p.y0 * e - 10;
  if (alvo < box.scrollTop || alvo + ALT_SISTEMA * e > box.scrollTop + box.clientHeight) box.scrollTo({ top: alvo, behavior: 'smooth' });
}

function cabecalhoMusica(m) {
  return h('div', { class: 'musica-cab' },
    h('h2', {}, m.titulo),
    h('p', { class: 'autor' }, m.autor + ' · ' + (m.arranjo || 'arranjo simplificado')),
    h('div', { class: 'chips' }, m.conceitos.map(c => h('span', { class: 'chip' }, c))));
}

const niveisMusicas = () => MUSICAS.map(m => m.titulo.split(' (')[0]);

/* ---------- 1. Ouvir e acompanhar ---------- */
JOGOS.acompanhar = {
  titulo: 'Ouvir e acompanhar', icone: '🎧', semEstrelas: true,
  desc: 'Veja a partitura inteira, ouça cada mão separada ou as duas juntas e acompanhe com os olhos.',
  niveis: niveisMusicas,
  iniciar(J) {
    const m = MUSICAS[J.nivel];
    let timers = [], tocando = false, r = null;
    const opt = { md: true, me: true, vel: 1, nomes: !!m.nomesNoMeio, dedos: m.temDedos };
    const box = h('div', { class: 'partitura-scroll' });
    const btn = h('button', { class: 'btn primario', onclick: () => tocando ? parar() : tocar() }, '▶ Tocar');
    const chk = (rot, chave) => h('label', { class: 'chk' },
      h('input', { type: 'checkbox', checked: opt[chave] ? true : null, onchange: e => { opt[chave] = e.target.checked; if (chave === 'nomes' || chave === 'dedos') desenhar(); } }), rot);
    const vel = h('select', { onchange: e => { opt.vel = parseFloat(e.target.value); } },
      [['0.5', 'Bem devagar'], ['0.75', 'Devagar'], ['1', 'Normal']].map(([v, t]) => h('option', { value: v, selected: v === '1' ? true : null }, t)));
    J.el.append(cabecalhoMusica(m),
      h('div', { class: 'controles' }, btn, chk('Mão direita', 'md'), chk('Mão esquerda', 'me'), vel,
        chk('Nomes das notas', 'nomes'), m.temDedos ? chk('Dedilhado', 'dedos') : null),
      box, h('p', { class: 'dica' }, 'Clique numa nota para ouvi-la. Dica: estude mãos separadas, devagar, e só depois junte.'));
    J.info(`${m.md.length} compassos · ${m.formula} · ♩ = ${m.bpm}`);
    function desenhar() {
      r = renderMusica(box, m, { nomes: opt.nomes, dedos: opt.dedos });
      r.svg.addEventListener('click', ev => {
        const pt = svgPonto(r.svg, ev);
        let melhor = null, d = Infinity;
        m.sequencia.forEach(n => {
          const p = r.pos[n.mao][n.k];
          const yc = p.y0 + (n.mao === 'md' ? 70 : 190);
          const dd = Math.abs(p.x - pt.x) + Math.abs(yc - pt.y) * 0.5;
          if (dd < d) { d = dd; melhor = n; }
        });
        if (melhor && d < 60) { Som.nota(melhor.midi, 0.8); r.marcar(melhor); }
      });
    }
    function parar() {
      timers.forEach(clearTimeout); timers = [];
      Som.parar(); tocando = false; btn.textContent = '▶ Tocar';
      if (r) r.marcar(null);
    }
    function tocar() {
      if (!opt.md && !opt.me) return;
      tocando = true; btn.textContent = '⏹ Parar';
      const spb = 60 / (m.bpm * opt.vel);
      const t0 = Som.agora() + 0.3;
      const notas = m.sequencia.filter(n => opt[n.mao]);
      notas.forEach(n => {
        Som.nota(n.midi, Math.max(0.35, n.v * spb * 1.1), t0 + n.t * spb);
        timers.push(setTimeout(() => rolarPara(box, r, r.marcar(n)), (t0 + n.t * spb - Som.agora()) * 1000));
      });
      const fim = m.md.length * m.tempos * spb;
      timers.push(setTimeout(parar, (t0 + fim - Som.agora()) * 1000 + 400));
    }
    J.onKey(e => { if (e.code === 'Space') { e.preventDefault(); tocando ? parar() : tocar(); } });
    desenhar();
    window.addEventListener('hashchange', parar, { once: true });
  }
};

/* ---------- 2. Leia a música ---------- */
JOGOS.lerMusica = {
  titulo: 'Leia a música', icone: '📜',
  desc: 'Diga o nome de cada nota da música, na ordem em que ela soa — nas duas claves.',
  niveis: niveisMusicas,
  iniciar(J) {
    const m = MUSICAS[J.nivel];
    const seq = m.sequencia;
    const est = new Map();
    let idx = 0, acertos = 0, r = null;
    const box = h('div', { class: 'partitura-scroll' });
    const botoes = botoesNomes(responder);
    J.el.append(cabecalhoMusica(m), h('p', { class: 'enunciado' }, 'Qual é o nome da nota azul? (notas da mão direita e da esquerda, na ordem da música)'), box, botoes);
    teclasNomes(J, responder);
    const t0 = performance.now();
    function desenhar() {
      const atual = seq[idx];
      r = renderMusica(box, m, {
        cor: n => n === atual ? COR.azul : est.get(n) === 'ok' ? COR.verde : est.get(n) === 'erro' ? COR.vermelho : null,
        rotulo: n => est.has(n) ? { txt: n.nome.toLowerCase(), cls: est.get(n) } : null
      });
      rolarPara(box, r, r.marcar(atual));
      J.info(`Nota <b>${Math.min(idx + 1, seq.length)}</b> de ${seq.length} · Acertos: <b>${acertos}</b>` + (atual ? ` · ${atual.mao === 'md' ? 'clave de Sol (mão direita)' : 'clave de Fá (mão esquerda)'}` : ''));
    }
    function responder(i) {
      if (idx >= seq.length) return;
      const n = seq[idx], ok = n.i === i;
      est.set(n, ok ? 'ok' : 'erro');
      if (ok) { acertos++; Som.nota(n.midi, 0.6); } else Som.erro();
      marcarBotao(botoes, i, ok, n.i);
      idx++;
      desenhar();
      if (idx >= seq.length) J.later(() => {
        const seg = (performance.now() - t0) / 1000;
        J.fim({ acertos, total: seq.length, stars: estrelasPct(acertos / seq.length), pontos: acertos, detalhes: [m.titulo, `Tempo: ${Math.round(seg)} s`] });
      }, 900);
    }
    desenhar();
  }
};

/* ---------- 3. Toque a música ---------- */
JOGOS.tocarMusica = {
  titulo: 'Toque a música', icone: '🎹',
  desc: 'Siga a partitura tocando no teclado, nota por nota. A música só avança quando você acerta.',
  niveis: niveisMusicas,
  iniciar(J) {
    const m = MUSICAS[J.nivel];
    const seq = m.sequencia;
    let idx = 0, erros = 0, r = null;
    const box = h('div', { class: 'partitura-scroll baixa' });
    const steps = seq.map(n => n.step);
    const lo = Math.min(...steps), hi = Math.max(...steps);
    const ini = Math.floor(lo / 7) * 7, fimS = hi % 7 === 0 ? hi : Math.ceil((hi + 1) / 7) * 7 - 1;
    const piano = h('div', { class: 'piano' });
    const brancas = fimS - ini + 1;
    const teclas = {};
    for (let s = ini; s <= fimS; s++) {
      const n = nota(s);
      const el = h('button', { class: 'branca', onclick: () => apertar(s, el) },
        n.i === 0 ? h('span', { class: 'rot' + (s === 28 ? ' central' : '') }, n.completo) : null);
      teclas[s] = el; piano.append(el);
    }
    for (let s = ini; s < fimS; s++) if ([0, 1, 3, 4, 5].includes(s % 7)) {
      const p = s - ini + 1;
      const el = h('button', { class: 'preta', style: { left: `calc(${(p / brancas) * 100}% - ${(0.62 / brancas) * 50}%)`, width: `${(0.62 / brancas) * 100}%` } });
      el.addEventListener('click', () => apertar(null, el));
      piano.append(el);
    }
    piano.style.minWidth = brancas * 30 + 'px';
    const dicaTecla = h('label', { class: 'chk' }, h('input', { type: 'checkbox', onchange: () => desenhar() }), 'Mostrar a tecla (ajuda)');
    J.el.append(cabecalhoMusica(m), box, h('div', { class: 'controles' }, dicaTecla), h('div', { class: 'piano-wrap' }, piano));
    function desenhar() {
      const atual = seq[idx];
      r = renderMusica(box, m, { cor: n => n === atual ? COR.azul : (seq.indexOf(n) < idx && !n.rest ? COR.verde : null) });
      rolarPara(box, r, r.marcar(atual));
      Object.values(teclas).forEach(t => t.classList.remove('dica-tecla'));
      if (atual && dicaTecla.querySelector('input').checked) teclas[atual.step].classList.add('dica-tecla');
      J.info(`Nota <b>${Math.min(idx + 1, seq.length)}</b> de ${seq.length} · Erros: <b>${erros}</b>`);
    }
    function apertar(s, el) {
      if (idx >= seq.length) return;
      const n = seq[idx];
      if (s === n.step) {
        Som.nota(n.midi, 0.7);
        el.classList.add('ok'); setTimeout(() => el.classList.remove('ok'), 200);
        idx++;
        desenhar();
        if (idx >= seq.length) J.later(() => J.fim({
          stars: erros <= 2 ? 3 : erros <= 6 ? 2 : erros <= 12 ? 1 : 0, pontos: Math.max(1, 100 - erros * 5),
          titulo: `Música completa com ${erros} erro${erros === 1 ? '' : 's'}!`, detalhes: [m.titulo, `${seq.length} notas`]
        }), 700);
      } else {
        erros++;
        if (s != null) Som.nota(nota(s).midi, 0.3);
        Som.erro();
        el.classList.add('erro'); setTimeout(() => el.classList.remove('erro'), 300);
        J.info(`Nota <b>${idx + 1}</b> de ${seq.length} · Erros: <b>${erros}</b> · era <b>${n.completo}</b>`);
      }
    }
    desenhar();
  }
};

/* ---------- 4. Dedilhado ---------- */
const NOMES_DEDOS = ['', 'polegar', 'indicador', 'médio', 'anelar', 'mínimo'];
JOGOS.dedos = {
  titulo: 'Qual dedo?', icone: '🖐️',
  desc: 'Dedilhado na posição de Dó: descubra qual dedo toca cada nota (1 = polegar ... 5 = mínimo).',
  niveis: () => ['Mão direita (Dó3 a Sol3)', 'Mão esquerda (Dó2 a Sol2)', 'As duas mãos'],
  iniciar(J) {
    const total = 12;
    let k = 0, acertos = 0, atual = null, travado = false;
    const box = h('div', { class: 'pauta-box' });
    const maoEl = h('div', { class: 'mao' });
    const titulo = h('p', { class: 'enunciado' });
    const expl = h('p', { class: 'explicacao' });
    const botoes = h('div', { class: 'botoes-notas cinco' });
    for (let d = 1; d <= 5; d++) botoes.append(h('button', { class: 'btn-nota', 'data-i': d, onclick: () => responder(d) }, h('span', { class: 'atalho' }, d), d, h('small', {}, NOMES_DEDOS[d])));
    J.el.append(titulo, box, maoEl, botoes, expl, h('p', { class: 'dica' }, 'Mão direita: Dó3 no polegar (1). Mão esquerda: Dó2 no mínimo (5). Teclas 1 a 5 também funcionam.'));
    J.onKey(e => { const d = parseInt(e.key, 10); if (d >= 1 && d <= 5) responder(d); });
    function desenharMao(mao, destaque) {
      maoEl.innerHTML = '';
      const ordem = mao === 'md' ? [1, 2, 3, 4, 5] : [5, 4, 3, 2, 1];
      const alturas = { 1: 46, 2: 74, 3: 84, 4: 76, 5: 58 };
      ordem.forEach(d => maoEl.append(h('div', { class: 'dedo-bar' + (d === destaque ? ' ativo' : ''), style: { height: alturas[d] + 'px' } }, d)));
      maoEl.append(h('div', { class: 'palma' }, mao === 'md' ? 'mão direita' : 'mão esquerda'));
    }
    function nova() {
      const mao = J.nivel === 0 ? 'md' : J.nivel === 1 ? 'me' : pick(['md', 'me']);
      let s;
      do { s = mao === 'md' ? rand(28, 32) : rand(21, 25); } while (atual && s === atual.step && mao === atual.mao);
      const n = nota(s);
      atual = Object.assign(n, { mao, dedo: mao === 'md' ? s - 27 : 26 - s });
      titulo.innerHTML = `Com a <b>${mao === 'md' ? 'mão direita' : 'mão esquerda'}</b> na posição de Dó, qual dedo toca esta nota?`;
      renderPauta(box, { clef: mao === 'md' ? 'treble' : 'bass', largura: 230, altura: 170, y: 20, maxW: 330, notas: [{ keys: [n.key], dur: 'w' }] });
      desenharMao(mao, null);
      expl.innerHTML = '';
      J.info(`Pergunta <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      travado = false;
    }
    function responder(d) {
      if (travado || !atual) return;
      travado = true;
      const ok = d === atual.dedo;
      if (ok) { acertos++; Som.nota(atual.midi); } else Som.erro();
      marcarBotao(botoes, d, ok, atual.dedo);
      desenharMao(atual.mao, atual.dedo);
      expl.innerHTML = `${ok ? '✅' : '❌'} <b>${atual.completo}</b> = dedo <b>${atual.dedo}</b> (${NOMES_DEDOS[atual.dedo]}).`;
      J.later(() => { k++; if (k >= total) J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos }); else nova(); }, ok ? 900 : 1800);
    }
    nova();
  }
};

/* ---------- lição do módulo ---------- */
function exemploDedos(mao) {
  const passos = mao === 'md' ? [28, 29, 30, 31, 32] : [21, 22, 23, 24, 25];
  const wrap = exemploNotas(mao === 'md' ? 'treble' : 'bass', passos);
  setTimeout(() => {
    const svg = wrap.querySelector('svg');
    if (!svg) return;
    const xs = [...svg.querySelectorAll('text.rotulo')].map(t => +t.getAttribute('x'));
    xs.forEach((x, i) => svgTexto(svg, x, 16, mao === 'md' ? i + 1 : 5 - i, { class: 'dedo' }));
  }, 30);
  return wrap;
}
function exemploSistema() {
  const box = h('div', { class: 'pauta-box exemplo' });
  setTimeout(() => {
    const m = MUSICAS.find(x => x.id === 'serenata');
    const recorte = Object.assign({}, m, { md: m.md.slice(0, 2), me: m.me.slice(0, 2) });
    renderMusica(box, recorte, { porLinha: 2, nomes: true });
  }, 0);
  return box;
}

LICOES.musicas = () => [
  secao('1. Lendo uma música de verdade',
    p('Músicas para piano são escritas na <b>grande pauta</b>: duas pautas unidas por uma <b>chave</b>. A de cima (clave de Sol) é da <b>mão direita</b>; a de baixo (clave de Fá), da <b>mão esquerda</b>. Esse conjunto de pautas tocadas juntas forma um <b>sistema</b>.'),
    p('Leia como um texto, da esquerda para a direita — mas olhe as duas pautas ao mesmo tempo: notas <b>alinhadas na vertical</b> soam juntas.'),
    exemploSistema()),
  secao('2. Números de compasso',
    p('O número pequeno no começo de cada sistema diz <b>qual compasso</b> começa ali (1, 5, 9...). Ele ajuda a combinar com o professor "vamos do compasso 5" e a encontrar onde você parou.')),
  secao('3. Dedilhado',
    p('Os números <b>acima das notas</b> indicam o <b>dedo</b> que toca cada nota: <b>1 = polegar</b>, 2 = indicador, 3 = médio, 4 = anelar, <b>5 = mínimo</b> — nas duas mãos.'),
    p('Na <b>posição de Dó</b>, a mão direita põe o polegar no Dó3 e cada dedo cai na nota seguinte, até o Sol3 no mínimo:'),
    exemploDedos('md'),
    p('A mão esquerda é espelhada: o <b>mínimo (5)</b> fica no Dó2 e o <b>polegar (1)</b> no Sol2:'),
    exemploDedos('me')),
  secao('4. Contratempo',
    p('Na Pequena Serenata aparece muito a <b>pausa de colcheia seguida de colcheia</b>: o som cai <b>entre</b> os tempos (no "e" de "1 e 2 e"). Isso se chama <b>contratempo</b>. Conte alto: "um-<b>e</b>, dois-<b>e</b>" e toque no "e".'),
    compassoExemplo('4/4', [['8r', '8', '8r', '8', '8r', '8', '8r', '8'], ['q', '8r', '8', 'q', '8r', '8']])),
  secao('5. Barra final',
    p('Uma barra fina seguida de uma <b>barra grossa</b> marca o <b>fim da música</b>. A <b>barra dupla</b> (duas finas) separa partes. Veja as três barras:'),
    exemploBarras()),
  secao('6. Como estudar uma música',
    h('ol', {},
      h('li', { html: 'Ouça a música primeiro (jogo <b>Ouvir e acompanhar</b>).' }),
      h('li', { html: 'Leia os nomes das notas sem tocar (<b>Leia a música</b>).' }),
      h('li', { html: 'Toque <b>mãos separadas</b>, devagar, compasso por compasso.' }),
      h('li', { html: 'Junte as mãos devagar e só então aumente a velocidade.' })))
];
