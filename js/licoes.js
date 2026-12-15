'use strict';
/* ============================================================
   Lições (teoria) de cada módulo
   ============================================================ */

function secao(titulo, ...conteudo) {
  return h('section', { class: 'licao-secao' }, h('h3', {}, titulo), ...conteudo);
}
function p(html) { return h('p', { html }); }

// exemplo de notas na pauta, com nomes e clique para ouvir
function exemploNotas(clef, passos, op = {}) {
  const box = h('div', { class: 'pauta-box exemplo' });
  const W = op.largura || Math.max(260, 70 + passos.length * 50);
  const { y, altura: H } = alturaPara(clef, passos);
  const desenhar = () => {
    const r = renderPauta(box, {
      clef, largura: W, altura: H, y, maxW: W * 1.3,
      notas: passos.map((s, i) => ({ keys: [nota(s).key], dur: 'w', color: op.cores ? op.cores[i] : null }))
    });
    if (op.rotulos !== false) r.sn.forEach((sn, i) => svgTexto(r.svg, notaX(sn), H - 8, op.rotulos ? op.rotulos[i] : nota(passos[i]).completo, { class: 'rotulo' }));
    r.svg.addEventListener('click', ev => {
      const pt = svgPonto(r.svg, ev);
      let melhor = 0, d = Infinity;
      r.sn.forEach((sn, i) => { const dx = Math.abs(notaX(sn) - pt.x); if (dx < d) { d = dx; melhor = i; } });
      Som.nota(nota(passos[melhor]).midi);
    });
  };
  box.title = 'Clique numa nota para ouvir';
  setTimeout(desenhar, 0);
  const tocarTudo = h('button', { class: 'btn mini-btn', onclick: () => { const t = Som.agora(); passos.forEach((s, i) => Som.nota(nota(s).midi, 0.7, t + i * 0.45)); } }, '🔊 Ouvir');
  return h('div', { class: 'exemplo-wrap' }, box, tocarTudo);
}

function pautaVazia(clef, rotular) {
  const box = h('div', { class: 'pauta-box exemplo' });
  setTimeout(() => {
    const r = renderPauta(box, { clef, largura: 360, altura: 150, y: 10, maxW: 480 });
    if (rotular) {
      const st = r.stave, x = st.getNoteStartX() + 30, x2 = st.getNoteStartX() + 160;
      for (let l = 0; l < 5; l++) svgTexto(r.svg, x, st.getYForLine(4 - l) + 4, `${l + 1}ª linha`, { class: 'mini-rot', 'text-anchor': 'start' });
      for (let e = 0; e < 4; e++) svgTexto(r.svg, x2, st.getYForLine(4 - e) - 1, `${e + 1}º espaço`, { class: 'mini-rot azul', 'text-anchor': 'start' });
    }
  }, 0);
  return box;
}

function grandePauta() {
  const box = h('div', { class: 'pauta-box exemplo' });
  setTimeout(() => {
    const W = 420, H = 260;
    const { ctx, svg } = novoSvg(box, W, H, 520);
    const sTop = new VF.Stave(40, 10, W - 50).addClef('treble');
    const sBot = new VF.Stave(40, 130, W - 50).addClef('bass');
    sTop.setContext(ctx).draw(); sBot.setContext(ctx).draw();
    new VF.StaveConnector(sTop, sBot).setType(VF.StaveConnector.type.BRACE).setContext(ctx).draw();
    new VF.StaveConnector(sTop, sBot).setType(VF.StaveConnector.type.SINGLE_LEFT).setContext(ctx).draw();
    const n1 = [mkNote({ keys: ['c/4'], dur: 'w', color: COR.azul }), mkNote({ keys: ['g/4'], dur: 'w' }), mkNote({ keys: ['c/5'], dur: 'w' })];
    const n2 = [mkNote({ keys: ['c/4'], dur: 'w', clef: 'bass', color: COR.azul }), mkNote({ keys: ['f/3'], dur: 'w', clef: 'bass' }), mkNote({ keys: ['c/3'], dur: 'w', clef: 'bass' })];
    VF.Formatter.FormatAndDraw(ctx, sTop, n1);
    VF.Formatter.FormatAndDraw(ctx, sBot, n2);
    [['Dó3', 'Sol3', 'Dó4'], ['Dó3', 'Fá2', 'Dó2']].forEach((rots, j) => {
      const ns = j ? n2 : n1, yy = j ? 245 : 122;
      ns.forEach((n, i) => svgTexto(svg, notaX(n), yy, rots[i], { class: 'rotulo' + (i === 0 ? ' ok' : '') }));
    });
  }, 0);
  return box;
}

function compassoExemplo(formula, figs) {
  const box = h('div', { class: 'pauta-box exemplo' });
  const tempos = parseInt(formula, 10);
  setTimeout(() => renderPauta(box, { clef: 'treble', compasso: formula, largura: 520, altura: 140, maxW: 600, beams: true, agrupar: formula, compassos: figs.map(c => c.map(f => figNota(f))) }), 0);
  return h('div', { class: 'exemplo-wrap' }, box,
    h('button', { class: 'btn mini-btn', onclick: () => agendarRitmo(figs.flat(), 80, { contagem: tempos, tempos: tempos * figs.length }) }, `🔊 Ouvir ${formula}`));
}

function exemploBarras() {
  const box = h('div', { class: 'pauta-box exemplo' });
  setTimeout(() => {
    const W = 520, H = 130;
    const { ctx, svg } = novoSvg(box, W, H, 600);
    const tipos = [['Barra simples', VF.Barline.type.SINGLE], ['Barra dupla', VF.Barline.type.DOUBLE], ['Barra final', VF.Barline.type.END]];
    let x = 5;
    tipos.forEach(([nome, tipo], i) => {
      const w = i === 0 ? 190 : 160;
      const st = new VF.Stave(x, 0, w);
      if (i === 0) st.addClef('treble');
      st.setEndBarType(tipo);
      st.setContext(ctx).draw();
      VF.Formatter.FormatAndDraw(ctx, st, [mkNote({ keys: ['c/5'], dur: 'h' }), mkNote({ keys: ['a/4'], dur: 'h' })]);
      svgTexto(svg, x + w - 8, 118, nome, { class: 'mini-rot', 'text-anchor': 'end' });
      x += w;
    });
  }, 0);
  return box;
}

function tabelaFiguras() {
  const ids = [['w', 'wr'], ['h', 'hr'], ['q', 'qr'], ['8', '8r'], ['16', '16r']];
  const tb = h('table', { class: 'tabela-figuras' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Figura'), h('th', {}, 'Nome'), h('th', {}, 'Pausa'), h('th', {}, 'Valor'), h('th', {}, ''))));
  const corpo = h('tbody');
  ids.forEach(([n, r]) => {
    const c1 = h('div', { class: 'mini' }), c2 = h('div', { class: 'mini' });
    corpo.append(h('tr', {},
      h('td', {}, c1), h('td', {}, h('b', {}, FIG[n].nome)), h('td', {}, c2), h('td', {}, fmtTempos(FIG[n].v)),
      h('td', {}, h('button', { class: 'btn mini-btn', onclick: () => agendarRitmo([n], 60, { contagem: 4, tempos: Math.max(1, FIG[n].v) }) }, '🔊'))));
    setTimeout(() => {
      renderPauta(c1, { largura: 70, altura: 120, maxW: 70, semBarras: true, notas: [figNota(n)] });
      renderPauta(c2, { largura: 70, altura: 120, maxW: 70, semBarras: true, notas: [figNota(r)] });
    }, 0);
  });
  tb.append(corpo);
  return h('div', { class: 'tabela-wrap' }, tb);
}

function tabelaAndamentos() {
  const tb = h('table', { class: 'tabela-figuras' },
    h('thead', {}, h('tr', {}, h('th', {}, 'Termo'), h('th', {}, 'Significado'), h('th', {}, '≈ BPM'), h('th', {}, ''))));
  const corpo = h('tbody');
  ANDAMENTOS.forEach(a => corpo.append(h('tr', {},
    h('td', {}, h('b', {}, a.nome)), h('td', {}, a.desc), h('td', {}, a.bpm),
    h('td', {}, h('button', { class: 'btn mini-btn', onclick: () => { const t = Som.agora() + 0.05, spb = 60 / a.bpm; for (let i = 0; i < 8; i++) Som.clique(i % 4 === 0, t + i * spb); } }, '🔊')))));
  tb.append(corpo);
  return h('div', { class: 'tabela-wrap' }, tb);
}

const LICOES = {
  sol() {
    return [
      secao('1. A pauta',
        p('A música é escrita na <b>pauta</b> (ou pentagrama): <b>5 linhas</b> e <b>4 espaços</b>, sempre contados <b>de baixo para cima</b>. Quanto mais alta a nota na pauta, mais agudo é o som.'),
        pautaVazia(null, true)),
      secao('2. A clave de Sol',
        p('A <b>clave</b> diz o nome das notas. A clave de Sol começa a ser desenhada na <b>2ª linha</b> e avisa: <b>nesta linha está o Sol3</b>. A partir dele, descobrimos todas as outras notas, subindo ou descendo um degrau de cada vez (linha → espaço → linha...).'),
        exemploNotas('treble', [32], { largura: 260 })),
      secao('3. Primeiras notas: Dó3 a Sol3',
        p('Comece por estas 5 notas, as mesmas do caderno de leitura. O <b>Dó3</b> fica numa pequena linha embaixo da pauta (linha suplementar) — ele é o <b>Dó central</b> do piano.'),
        exemploNotas('treble', [28, 29, 30, 31, 32])),
      secao('4. A pauta inteira',
        p('Continuando a subir: Lá3, Si3, Dó4... Depois do Si sempre vem o Dó de novo, e o número aumenta (nova <b>oitava</b>).'),
        exemploNotas('treble', [28, 29, 30, 31, 32, 33, 34, 35, 36, 37, 38, 39])),
      secao('5. Truque para memorizar',
        p('<b>Notas nas linhas</b> (de baixo para cima): <b>Mi – Sol – Si – Ré – Fá</b>.'),
        exemploNotas('treble', [30, 32, 34, 36, 38], { cores: Array(5).fill(COR.azul) }),
        p('<b>Notas nos espaços</b>: <b>Fá – Lá – Dó – Mi</b>.'),
        exemploNotas('treble', [31, 33, 35, 37], { cores: Array(4).fill(COR.verde) })),
      secao('6. Linhas suplementares',
        p('Quando a nota não cabe na pauta, usamos pequenas <b>linhas suplementares</b>, acima ou abaixo. Conte-as como se a pauta continuasse.'),
        exemploNotas('treble', [26, 27, 28, 40, 41, 42])),
      secao('7. Os números das notas',
        p('No Brasil, o <b>Dó central</b> do piano se chama <b>Dó3</b>. Todas as notas de Dó3 até Si3 ficam na oitava 3; do Dó4 até o Si4, na oitava 4, e assim por diante. Nos jogos, o nome basta (Dó, Ré, Mi...), mas no teclado a oitava faz diferença!'))
    ];
  },
  fa() {
    return [
      secao('1. A clave de Fá',
        p('A clave de Fá é usada para os sons <b>graves</b> (mão esquerda do piano, violoncelo, contrabaixo, tuba...). Ela fica na <b>4ª linha</b>, entre os dois pontinhos, e avisa: <b>nesta linha está o Fá2</b>.'),
        exemploNotas('bass', [24], { largura: 260 })),
      secao('2. Primeiras notas: Dó2 a Sol2',
        p('A partir do Fá2, desça e suba degrau por degrau. Comece por estas cinco:'),
        exemploNotas('bass', [21, 22, 23, 24, 25])),
      secao('3. A pauta inteira',
        p('Da 1ª linha (Sol1) até a 5ª linha (Lá2), passando pelos espaços:'),
        exemploNotas('bass', [17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27])),
      secao('4. Truque para memorizar',
        p('<b>Notas nas linhas</b> (de baixo para cima): <b>Sol – Si – Ré – Fá – Lá</b>.'),
        exemploNotas('bass', [18, 20, 22, 24, 26], { cores: Array(5).fill(COR.azul) }),
        p('<b>Notas nos espaços</b>: <b>Lá – Dó – Mi – Sol</b>.'),
        exemploNotas('bass', [19, 21, 23, 25], { cores: Array(4).fill(COR.verde) })),
      secao('5. O Dó central nas duas claves',
        p('O <b>Dó3</b> (Dó central) fica numa linha suplementar <b>abaixo</b> da clave de Sol e <b>acima</b> da clave de Fá. É o ponto de encontro das duas pautas do piano (a <b>grande pauta</b>).'),
        grandePauta()),
      secao('6. Notas graves com linhas suplementares',
        p('Abaixo da pauta, as linhas suplementares levam ao Mi1, Ré1, Dó1...'),
        exemploNotas('bass', [14, 15, 16, 28, 29, 30]))
    ];
  },
  ritmo() {
    return [
      secao('1. Pulso e tempo',
        p('O <b>pulso</b> é a batida constante da música, como o tique-taque de um relógio ou o seu coração. Cada batida é um <b>tempo</b>. O <b>metrônomo</b> marca esse pulso.'),
        h('div', { class: 'acoes' }, h('button', { class: 'btn', onclick: () => { const t = Som.agora() + 0.05; for (let i = 0; i < 8; i++) Som.clique(i % 4 === 0, t + i * 0.75); } }, '🔊 Ouvir o pulso (80 BPM)'))),
      secao('2. Figuras de som e de pausa',
        p('A <b>figura</b> mostra quanto tempo a nota dura. Cada figura tem uma <b>pausa</b> (silêncio) com o mesmo valor. Considerando a <b>semínima = 1 tempo</b>:'),
        tabelaFiguras(),
        p('Cada figura vale a <b>metade</b> da anterior: 1 semibreve = 2 mínimas = 4 semínimas = 8 colcheias = 16 semicolcheias.')),
      secao('3. Compasso e fórmula de compasso',
        p('A música é dividida em <b>compassos</b>, separados por <b>barras</b>. A <b>fórmula de compasso</b> aparece no começo: o número de <b>cima</b> diz quantos tempos há em cada compasso; o de <b>baixo</b> diz qual figura vale 1 tempo (4 = semínima).'),
        compassoExemplo('2/4', [['q', 'q'], ['h']]),
        p('<b>2/4</b> — binário: forte, fraco (marcha).'),
        compassoExemplo('3/4', [['h', 'q'], ['q', 'q', 'q']]),
        p('<b>3/4</b> — ternário: forte, fraco, fraco (valsa).'),
        compassoExemplo('4/4', [['q', 'q', 'h'], ['8', '8', '8', '8', 'h']]),
        p('<b>4/4</b> — quaternário: o mais comum (pop, rock, samba-canção...).')),
      secao('4. Ponto de aumento',
        p('Um <b>ponto</b> ao lado da figura aumenta a <b>metade</b> do seu valor. Mínima pontuada = 2 + 1 = <b>3 tempos</b>. Semínima pontuada = 1 + ½ = <b>1 tempo e meio</b>.'),
        compassoExemplo('3/4', [['hd'], ['qd', '8', 'q']])),
      secao('5. Colcheias agrupadas e contratempo',
        p('Colcheias vizinhas são unidas por uma <b>barra</b> (em vez de bandeirinhas) para mostrar os tempos: duas colcheias = 1 tempo. Quando uma <b>pausa de colcheia</b> vem antes da colcheia, o som cai <b>entre</b> os tempos — é o <b>contratempo</b>. Conte "1 <b>e</b> 2 <b>e</b>" e toque no "e".'),
        compassoExemplo('4/4', [['8', '8', '8', '8', '8', '8', '8', '8'], ['8r', '8', '8r', '8', '8r', '8', '8r', '8']])),
      secao('6. Barras de compasso',
        p('A <b>barra simples</b> separa os compassos; a <b>barra dupla</b> separa partes da música; a <b>barra final</b> (fina + grossa) mostra que a música acabou.'),
        exemploBarras()),
      secao('7. Andamento',
        p('O <b>andamento</b> é a velocidade do pulso, medida em <b>BPM</b> (batidas por minuto). Os músicos usam termos em italiano:'),
        tabelaAndamentos())
    ];
  },
  misto() {
    return [
      secao('A grande pauta',
        p('O piano usa <b>duas pautas ao mesmo tempo</b>, unidas por uma chave: a clave de Sol em cima (mão direita, agudos) e a clave de Fá embaixo (mão esquerda, graves). O <b>Dó3</b> central fica no meio das duas.'),
        grandePauta()),
      secao('Como treinar',
        p('Neste desafio cada nota pode aparecer em qualquer uma das claves. <b>Olhe primeiro para a clave</b>, depois para a nota! Se tiver dúvida, volte às lições da clave de Sol e da clave de Fá.'))
    ];
  }
};
