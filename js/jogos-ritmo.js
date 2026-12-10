'use strict';
/* ============================================================
   Mini-games de ritmo, compasso e andamento
   ============================================================ */
const niveisRitmo = () => RITMO_NIVEIS.map(n => n.nome);

function botoesOpcoes(opcoes, onClick, cls = '') {
  const box = h('div', { class: 'opcoes ' + cls });
  opcoes.forEach((o, k) => {
    const b = h('button', { class: 'btn-opcao', 'data-k': k, onclick: () => onClick(k, b) }, o.rotulo || '');
    if (o.render) o.render(b);
    box.append(b);
  });
  return box;
}
function travarOpcoes(box, certo, escolhido) {
  box.querySelectorAll('button').forEach((b, k) => {
    b.disabled = true;
    if (k === certo) b.classList.add('certo');
    else if (k === escolhido) b.classList.add('erro');
  });
}
function botaoProximo(J, onClick, texto = 'Próximo ➜') {
  const b = h('button', { class: 'btn primario proximo', onclick: onClick }, texto);
  J.onKey(e => { if (e.key === 'Enter' && b.isConnected) { e.preventDefault(); onClick(); } });
  return b;
}

/* ---------- 1. Figuras e valores ---------- */
JOGOS.figuras = {
  titulo: 'Figuras e valores', icone: '♩',
  desc: 'Reconheça cada figura de som e de pausa: nome e quantos tempos ela vale.',
  niveis: niveisRitmo,
  iniciar(J) {
    const total = 12;
    const pool = RITMO_NIVEIS[J.nivel].figs;
    let k = 0, acertos = 0, ultima = null;
    const area = h('div');
    J.el.append(area);
    function nova() {
      area.innerHTML = '';
      J.info(`Pergunta <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      let fig;
      do { fig = pick(pool); } while (fig === ultima && pool.length > 1);
      ultima = fig;
      const F = FIG[fig];
      const tipo = Math.random() < 0.5 ? 'nome' : 'valor';
      const box = h('div', { class: 'pauta-box' });
      let opcoes, certo;
      if (tipo === 'nome') {
        const outros = shuffle(pool.filter(f => f !== fig)).slice(0, 3);
        const lista = shuffle([fig, ...outros]);
        opcoes = lista.map(f => ({ rotulo: FIG[f].nome }));
        certo = lista.indexOf(fig);
      } else {
        const valores = [...new Set(pool.map(f => FIG[f].v))];
        const outros = shuffle(valores.filter(v => v !== F.v)).slice(0, 3);
        const lista = shuffle([F.v, ...outros]);
        opcoes = lista.map(v => ({ rotulo: fmtTempos(v) }));
        certo = lista.indexOf(F.v);
      }
      const expl = h('p', { class: 'explicacao' });
      const ops = botoesOpcoes(opcoes, esc => {
        travarOpcoes(ops, certo, esc);
        const ok = esc === certo;
        if (ok) { acertos++; } else Som.erro();
        if (!F.rest) agendarRitmo([fig], 80, { contagem: 0, metronomo: false });
        expl.innerHTML = `${ok ? '✅' : '❌'} <b>${F.nome}</b> = ${fmtTempos(F.v)} <span class="sub">(a semínima vale 1 tempo)</span>`;
        area.append(botaoProximo(J, () => { k++; if (k >= total) J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos }); else nova(); }));
      });
      area.append(h('p', { class: 'enunciado' }, tipo === 'nome' ? 'Qual é o nome desta figura?' : 'Quantos tempos vale esta figura?'), box, ops, expl);
      renderPauta(box, { largura: 140, altura: 150, maxW: 210, semBarras: true, notas: [figNota(fig)] });
    }
    nova();
  }
};

/* ---------- 2. Complete o compasso ---------- */
JOGOS.completar = {
  titulo: 'Complete o compasso', icone: '🧩',
  desc: 'Falta uma figura no fim do compasso. Qual completa os tempos que faltam?',
  niveis: niveisRitmo,
  iniciar(J) {
    const total = 10;
    const formulas = [['4/4'], ['4/4', '3/4'], ['2/4', '3/4', '4/4'], ['2/4', '3/4', '4/4']][J.nivel];
    const pool = RITMO_NIVEIS[J.nivel].figs;
    let k = 0, acertos = 0;
    const area = h('div');
    J.el.append(area);
    function desenhar(box, figs, formula, ultima) {
      const r = renderPauta(box, {
        clef: 'treble', compasso: formula, largura: 480, altura: 150, maxW: 640, beams: true,
        notas: figs.map((f, i) => i === figs.length - 1 ? (ultima ? figNota(f, { color: ultima }) : figNota(f, { ghost: true })) : figNota(f))
      });
      if (!ultima) {
        const sn = r.sn[r.sn.length - 1];
        const x = sn.getAbsoluteX() + 6;
        const yt = r.stave.getYForLine(0) - 18, yb = r.stave.getYForLine(4) + 18;
        svgEl(r.svg, 'rect', { x: x - 20, y: yt, width: 40, height: yb - yt, rx: 8, fill: 'rgba(234,88,12,.08)', stroke: COR.laranja, 'stroke-dasharray': '5 4', 'stroke-width': 2 });
        svgTexto(r.svg, x, (yt + yb) / 2 + 9, '?', { class: 'interrogacao' });
      }
    }
    function nova() {
      area.innerHTML = '';
      J.info(`Compasso <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      const formula = pick(formulas);
      const tempos = parseInt(formula, 10);
      const figs = gerarCompasso(tempos, J.nivel);
      const falta = figs[figs.length - 1];
      const vFalta = FIG[falta].v;
      const pre = figs.slice(0, -1).reduce((s, f) => s + FIG[f].v, 0);
      const outros = [];
      shuffle(pool.filter(f => FIG[f].v !== vFalta)).forEach(f => {
        if (outros.length < 3 && !outros.some(o => FIG[o].v === FIG[f].v)) outros.push(f);
      });
      const lista = shuffle([falta, ...outros]);
      const certo = lista.indexOf(falta);
      const box = h('div', { class: 'pauta-box' });
      const expl = h('p', { class: 'explicacao' });
      const ops = botoesOpcoes(lista.map(f => ({
        render: b => {
          const d = h('div', { class: 'mini' });
          b.append(d, h('small', {}, FIG[f].nome));
          J.later(() => renderPauta(d, { largura: 80, altura: 130, maxW: 90, semBarras: true, notas: [figNota(f)] }), 0);
        }
      })), esc => {
        travarOpcoes(ops, certo, esc);
        const ok = esc === certo;
        if (ok) acertos++; else Som.erro();
        desenhar(box, figs, formula, ok ? COR.verde : COR.azul);
        expl.innerHTML = `${ok ? '✅ Certo!' : '❌ Não foi dessa vez.'} O compasso <b>${formula}</b> tem ${tempos} tempos. Já havia ${fmtTempos(pre)}, faltava <b>${fmtTempos(vFalta)}</b>: ${FIG[falta].nome.toLowerCase()}.`;
        agendarRitmo(figs, 80, { contagem: 0, tempos });
        area.append(botaoProximo(J, () => { k++; if (k >= total) J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos }); else nova(); }));
      }, 'figuras');
      area.append(h('p', { class: 'enunciado' }, 'Qual figura completa o compasso?'), box, ops, expl);
      desenhar(box, figs, formula, null);
    }
    nova();
  }
};

/* ---------- 3. Bata o ritmo ---------- */
JOGOS.bater = {
  titulo: 'Bata o ritmo', icone: '🥁',
  desc: 'Leia o compasso e toque no tempo certo, junto com o metrônomo.',
  niveis: niveisRitmo,
  iniciar(J) {
    const bpm = [60, 66, 72, 72][J.nivel];
    const rodadas = 5;
    let rod = 0, figs = null, fase = 'pronto', taps = [], plano = null;
    const notas = [];
    const box = h('div', { class: 'pauta-box' });
    const ind = h('div', { class: 'batidas' });
    const pontos = [];
    for (let i = 0; i < 4; i++) { const p = h('span', {}, i + 1); pontos.push(p); ind.append(p); }
    const linha = h('div', { class: 'linha-tempo' });
    const res = h('p', { class: 'explicacao' });
    const btnOuvir = h('button', { class: 'btn', onclick: ouvir }, '🔊 Ouvir');
    const btnTocar = h('button', { class: 'btn primario', onclick: tocar }, '🥁 Tocar');
    const pad = h('button', { class: 'pad' }, 'TOQUE AQUI', h('small', {}, 'ou aperte a barra de espaço'));
    pad.addEventListener('pointerdown', e => { e.preventDefault(); tap(); });
    const acoes = h('div', { class: 'acoes' }, btnOuvir, btnTocar);
    J.el.append(
      h('p', { class: 'enunciado' }, `Metrônomo a ${bpm} BPM. Primeiro vêm 4 batidas de contagem, depois toque cada nota (as pausas ficam em silêncio).`),
      box, ind, acoes, pad, linha, res);
    J.onKey(e => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) tap(); } });

    function nova() {
      figs = gerarCompasso(4, J.nivel);
      renderPauta(box, { clef: 'treble', compasso: '4/4', largura: 440, altura: 150, maxW: 620, beams: true, notas: figs.map(f => figNota(f)) });
      linha.innerHTML = ''; res.innerHTML = '';
      fase = 'pronto';
      btnOuvir.disabled = btnTocar.disabled = false;
      btnTocar.textContent = '🥁 Tocar';
      acoes.querySelector('.proximo')?.remove();
      J.info(`Compasso <b>${rod + 1}</b> de ${rodadas}` + (notas.length ? ` · Média: <b>${Math.round(notas.reduce((a, b) => a + b, 0) / notas.length)}%</b>` : ''));
    }
    function animar(p) {
      const marcar = (i, cls) => { pontos.forEach(x => x.className = ''); if (i >= 0) pontos[i].className = cls; };
      for (let k = 0; k < p.contagem; k++) J.later(() => marcar(k, 'conta'), (p.t0 + k * p.spb - Som.agora()) * 1000);
      for (let k = 0; k < p.tempos; k++) J.later(() => marcar(k, 'ativo'), (p.T + k * p.spb - Som.agora()) * 1000);
      J.later(() => marcar(-1), (p.fim - Som.agora()) * 1000);
    }
    function ouvir() {
      if (fase !== 'pronto') return;
      fase = 'ouvindo'; btnOuvir.disabled = btnTocar.disabled = true;
      plano = agendarRitmo(figs, bpm);
      animar(plano);
      J.later(() => { fase = 'pronto'; btnOuvir.disabled = btnTocar.disabled = false; }, (plano.fim - Som.agora()) * 1000 + 100);
    }
    function tocar() {
      if (fase !== 'pronto') return;
      fase = 'tocando'; taps = []; linha.innerHTML = ''; res.innerHTML = '';
      btnOuvir.disabled = btnTocar.disabled = true;
      acoes.querySelector('.proximo')?.remove();
      plano = agendarRitmo(figs, bpm, { som: false });
      animar(plano);
      J.later(avaliar, (plano.fim - Som.agora() + 0.35) * 1000);
    }
    function tap() {
      Som.batida();
      pad.classList.remove('bate'); void pad.offsetWidth; pad.classList.add('bate');
      if (fase === 'tocando') taps.push(Som.agora());
    }
    function avaliar() {
      fase = 'pronto';
      const tol = Math.min(0.2, plano.spb * 0.28);
      const ini = plano.T - plano.spb * 0.5, fimJ = plano.fim + 0.3;
      const validos = taps.filter(t => t >= ini && t <= fimJ);
      const usado = validos.map(() => false);
      let hits = 0;
      const resultados = plano.onsets.map(o => {
        let best = -1, bd = Infinity;
        validos.forEach((t, i) => { if (!usado[i] && Math.abs(t - o) < bd) { bd = Math.abs(t - o); best = i; } });
        if (best >= 0 && bd <= tol) { usado[best] = true; hits++; return { o, t: validos[best], ok: true }; }
        return { o, ok: false };
      });
      const extras = validos.filter((_, i) => !usado[i]);
      const acc = Math.round(100 * hits / (plano.onsets.length + extras.length));
      // linha do tempo
      const W = 440, H = 60, esc = t => 20 + (t - plano.T) / (plano.fim - plano.T) * (W - 40);
      linha.innerHTML = '';
      const svg = svgEl(linha, 'svg', { viewBox: `0 0 ${W} ${H}`, width: '100%' });
      svg.style.maxWidth = '620px';
      svgEl(svg, 'line', { x1: 10, x2: W - 10, y1: 30, y2: 30, stroke: '#cbd5e1', 'stroke-width': 2 });
      for (let k = 0; k <= plano.tempos; k++) {
        const x = esc(plano.T + k * plano.spb);
        svgEl(svg, 'line', { x1: x, x2: x, y1: 22, y2: 38, stroke: '#94a3b8' });
        if (k < plano.tempos) svgTexto(svg, x, 56, k + 1, { class: 'num-tempo' });
      }
      resultados.forEach(r => svgEl(svg, 'circle', { cx: esc(r.o), cy: 30, r: 8, fill: 'none', stroke: r.ok ? COR.verde : COR.vermelho, 'stroke-width': 2.5 }));
      validos.forEach((t, i) => svgEl(svg, 'circle', { cx: clamp(esc(t), 4, W - 4), cy: 30, r: 4, fill: usado[i] ? COR.verde : COR.vermelho }));
      const msg = acc >= 90 ? '🎯 Perfeito!' : acc >= 70 ? '👏 Muito bom!' : acc >= 40 ? '🙂 Quase lá.' : '💪 Tente de novo.';
      res.innerHTML = `${msg} Precisão: <b>${acc}%</b> — ${hits} de ${plano.onsets.length} notas no tempo${extras.length ? `, ${extras.length} toque(s) a mais` : ''}. <span class="sub">Círculos = onde as notas deveriam soar; pontos = seus toques.</span>`;
      btnOuvir.disabled = btnTocar.disabled = false;
      btnTocar.textContent = '🔁 Tentar de novo';
      acoes.querySelector('.proximo')?.remove();
      acoes.append(botaoProximo(J, () => {
        notas.push(acc); rod++;
        if (rod >= rodadas) {
          const media = Math.round(notas.reduce((a, b) => a + b, 0) / notas.length);
          J.fim({ stars: media >= 85 ? 3 : media >= 65 ? 2 : media >= 40 ? 1 : 0, pontos: media, titulo: `Precisão média: ${media}%`, detalhes: notas.map((n, i) => `Compasso ${i + 1}: ${n}%`) });
        } else nova();
      }, rod + 1 >= rodadas ? 'Ver resultado ➜' : 'Próximo compasso ➜'));
    }
    nova();
  }
};

/* ---------- 4. Qual é a fórmula de compasso? ---------- */
JOGOS.formula = {
  titulo: 'Qual é o compasso?', icone: '📏',
  desc: 'Conte os tempos de cada compasso e descubra a fórmula: 2/4, 3/4 ou 4/4.',
  niveis: niveisRitmo,
  iniciar(J) {
    const total = 10, formulas = ['2/4', '3/4', '4/4'];
    let k = 0, acertos = 0, ultima = null;
    const area = h('div');
    J.el.append(area);
    function nova() {
      area.innerHTML = '';
      J.info(`Pergunta <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      let formula;
      do { formula = pick(formulas); } while (formula === ultima && Math.random() < 0.6);
      ultima = formula;
      const tempos = parseInt(formula, 10);
      const c1 = gerarCompasso(tempos, J.nivel), c2 = gerarCompasso(tempos, J.nivel);
      const box = h('div', { class: 'pauta-box' });
      const expl = h('p', { class: 'explicacao' });
      const certo = formulas.indexOf(formula);
      const ops = botoesOpcoes(formulas.map(f => ({ render: b => b.append(h('span', { class: 'formula' }, h('b', {}, f.split('/')[0]), h('b', {}, f.split('/')[1]))) })), esc => {
        travarOpcoes(ops, certo, esc);
        const ok = esc === certo;
        if (ok) acertos++; else Som.erro();
        expl.innerHTML = `${ok ? '✅' : '❌'} Cada compasso soma <b>${fmtTempos(tempos)}</b> de semínima, então a fórmula é <b>${formula}</b>.`;
        agendarRitmo([...c1, ...c2], 84, { contagem: 0, tempos: tempos * 2 });
        area.append(botaoProximo(J, () => { k++; if (k >= total) J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos }); else nova(); }));
      }, 'formulas');
      area.append(h('p', { class: 'enunciado' }, 'Que fórmula de compasso cabe aqui? (a semínima vale 1 tempo)'), box, ops, expl);
      renderPauta(box, { clef: 'treble', largura: 560, altura: 150, maxW: 720, beams: true, agrupar: formula, compassos: [c1.map(f => figNota(f)), c2.map(f => figNota(f))] });
    }
    nova();
  }
};

/* ---------- 5. Ouça e escolha ---------- */
JOGOS.ouvir = {
  titulo: 'Ouça e escolha', icone: '👂',
  desc: 'Escute um ritmo e descubra qual partitura corresponde ao que você ouviu.',
  niveis: niveisRitmo,
  iniciar(J) {
    const total = 8;
    let k = 0, acertos = 0, tocando = false;
    const area = h('div');
    J.el.append(area);
    function nova() {
      area.innerHTML = '';
      J.info(`Ritmo <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      const ritmos = [];
      let guard = 0;
      while (ritmos.length < 3 && guard++ < 100) {
        const r = gerarCompasso(4, J.nivel);
        if (!ritmos.some(x => x.join() === r.join())) ritmos.push(r);
      }
      const certo = rand(0, ritmos.length - 1);
      const expl = h('p', { class: 'explicacao' });
      const tocar = () => {
        if (tocando) return;
        tocando = true;
        const p = agendarRitmo(ritmos[certo], 80);
        J.later(() => tocando = false, (p.fim - Som.agora()) * 1000);
      };
      const btn = h('button', { class: 'btn primario grande', onclick: tocar }, '🔊 Ouvir o ritmo');
      const ops = botoesOpcoes(ritmos.map(r => ({
        render: b => { const d = h('div', { class: 'mini-larga' }); b.append(d); J.later(() => renderPauta(d, { compasso: '4/4', clef: 'treble', largura: 360, altura: 130, maxW: 520, beams: true, notas: r.map(f => figNota(f)) }), 0); }
      })), esc => {
        travarOpcoes(ops, certo, esc);
        const ok = esc === certo;
        if (ok) acertos++; else Som.erro();
        expl.innerHTML = ok ? '✅ Isso mesmo!' : '❌ Era a partitura marcada em verde. Ouça de novo e compare.';
        area.append(botaoProximo(J, () => { k++; if (k >= total) J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos }); else nova(); }));
      }, 'ritmos');
      area.append(h('p', { class: 'enunciado' }, 'Você vai ouvir 4 batidas de contagem e depois o ritmo. Qual partitura é essa?'), h('div', { class: 'acoes' }, btn), ops, expl);
    }
    nova();
  }
};

/* ---------- 6. Andamento ---------- */
const ANDAMENTOS = [
  { nome: 'Largo', bpm: 50, desc: 'muito lento, largo' },
  { nome: 'Adagio', bpm: 70, desc: 'lento, à vontade' },
  { nome: 'Andante', bpm: 92, desc: 'no passo de quem caminha' },
  { nome: 'Moderato', bpm: 114, desc: 'moderado' },
  { nome: 'Allegro', bpm: 140, desc: 'rápido e alegre' },
  { nome: 'Presto', bpm: 184, desc: 'muito rápido' }
];
JOGOS.andamento = {
  titulo: 'Qual é o andamento?', icone: '🐢',
  desc: 'Ouça o metrônomo e diga o andamento: Largo, Andante, Allegro, Presto...',
  niveis: () => ['Largo, Andante, Presto', '+ Allegro', 'Todos os 6 andamentos'],
  iniciar(J) {
    const total = 8;
    const conj = [['Largo', 'Andante', 'Presto'], ['Largo', 'Andante', 'Allegro', 'Presto'], ANDAMENTOS.map(a => a.nome)][J.nivel];
    const lista = ANDAMENTOS.filter(a => conj.includes(a.nome));
    let k = 0, acertos = 0, ultimo = null, tocando = false;
    const area = h('div');
    J.el.append(area);
    function nova() {
      area.innerHTML = '';
      J.info(`Rodada <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      let alvo;
      do { alvo = pick(lista); } while (alvo === ultimo && Math.random() < 0.7);
      ultimo = alvo;
      const bpm = alvo.bpm + rand(-3, 3);
      const pulso = h('div', { class: 'pulso' }, '♩');
      const expl = h('p', { class: 'explicacao' });
      const tocar = () => {
        if (tocando) return;
        tocando = true;
        const spb = 60 / bpm, t0 = Som.agora() + 0.1;
        for (let i = 0; i < 8; i++) {
          Som.clique(i % 4 === 0, t0 + i * spb);
          J.later(() => { pulso.classList.remove('bate'); void pulso.offsetWidth; pulso.classList.add('bate'); }, (t0 + i * spb - Som.agora()) * 1000);
        }
        J.later(() => tocando = false, 8 * spb * 1000 + 100);
      };
      const certo = lista.indexOf(alvo);
      const ops = botoesOpcoes(lista.map(a => ({ rotulo: a.nome })), esc => {
        travarOpcoes(ops, certo, esc);
        const ok = esc === certo;
        if (ok) acertos++; else Som.erro();
        expl.innerHTML = `${ok ? '✅' : '❌'} Era <b>${alvo.nome}</b> (${alvo.desc}) — ${bpm} batidas por minuto.`;
        area.append(botaoProximo(J, () => { k++; if (k >= total) J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos }); else nova(); }));
      });
      area.append(h('p', { class: 'enunciado' }, 'Ouça o metrônomo. Qual é o andamento?'), pulso,
        h('div', { class: 'acoes' }, h('button', { class: 'btn primario grande', onclick: tocar }, '🔊 Ouvir')), ops, expl);
      tocar();
    }
    nova();
  }
};
