'use strict';
/* ============================================================
   App: módulos, navegação, telas e resultados
   ============================================================ */
const MODULOS = {
  sol: {
    titulo: 'Clave de Sol', cor: '#2563eb', clef: 'treble', passo: 32,
    desc: 'Leia as notas da clave de Sol — do Dó central até as linhas suplementares agudas.',
    jogos: ['nomear', 'relogio', 'teclado', 'posicionar', 'memoria']
  },
  fa: {
    titulo: 'Clave de Fá', cor: '#7c3aed', clef: 'bass', passo: 24,
    desc: 'As notas graves: mão esquerda do piano, baixo, violoncelo e tuba.',
    jogos: ['nomear', 'relogio', 'teclado', 'posicionar', 'memoria']
  },
  ritmo: {
    titulo: 'Ritmo e Tempo', cor: '#ea580c',
    desc: 'Figuras, pausas, compassos, ponto de aumento e andamento.',
    jogos: ['figuras', 'completar', 'bater', 'formula', 'ouvir', 'andamento']
  },
  musicas: {
    titulo: 'Músicas', cor: '#db2777',
    desc: 'Toque músicas de verdade na grande pauta: Brilha Brilha Estrelinha, Ode à Alegria e a Pequena Serenata de Mozart.',
    jogos: ['acompanhar', 'lerMusica', 'tocarMusica', 'dedos'],
    extra: () => cartaoArranjo()
  },
  acordes: {
    titulo: 'Acordes', cor: '#0d9488',
    desc: 'Acordes maiores e menores de Dó a Si: na pauta, no teclado, nas cifras e no ouvido.',
    jogos: ['qualAcorde', 'montarAcorde', 'maiorMenor', 'cifras']
  },
  misto: {
    titulo: 'Desafio Misto', cor: '#059669',
    desc: 'Clave de Sol e de Fá misturadas, como na grande pauta do piano.',
    jogos: ['nomear', 'relogio', 'teclado', 'posicionar', 'memoria']
  }
};

const app = document.getElementById('app');
let limpeza = [];

function limpar() {
  limpeza.forEach(f => { try { f(); } catch (e) { } });
  limpeza = [];
  Som.parar();
}
function atualizarTotal() {
  document.getElementById('total-estrelas').textContent = '★ ' + Progresso.total();
}
function ir(hash) {
  if (location.hash === hash) rota(); else location.hash = hash;
}
function estrelasHtml(n, max = 3) {
  return '<span class="estrelas">' + '★'.repeat(n) + '<span class="vazia">' + '★'.repeat(max - n) + '</span></span>';
}
function maxEstrelasModulo(id) {
  return MODULOS[id].jogos.reduce((s, j) => s + (JOGOS[j].semEstrelas ? 0 : JOGOS[j].niveis(id).length * 3), 0);
}

/* ---------- tela inicial ---------- */
function telaInicio() {
  const grid = h('div', { class: 'modulos' });
  Object.entries(MODULOS).forEach(([id, m]) => {
    const icone = h('div', { class: 'modulo-icone' });
    const card = h('a', { class: 'modulo', href: `#/m/${id}`, style: { '--cor': m.cor } },
      icone,
      h('div', { class: 'modulo-txt' },
        h('h2', {}, m.titulo),
        h('p', {}, m.desc),
        h('div', { class: 'modulo-prog', html: `★ ${Progresso.doPrefixo(id + ':')} / ${maxEstrelasModulo(id)}` })));
    grid.append(card);
    if (m.clef) {
      setTimeout(() => renderPauta(icone, { clef: m.clef, largura: 150, altura: 150, y: 20, maxW: 150, notas: [{ keys: [nota(m.passo).key], dur: 'w', color: m.cor }] }), 0);
    } else if (id === 'ritmo') {
      setTimeout(() => renderPauta(icone, { largura: 150, altura: 150, y: 20, maxW: 150, semBarras: true, beams: true, notas: [figNota('q'), figNota('8'), figNota('8')] }), 0);
    } else if (id === 'musicas') {
      icone.append(h('span', { class: 'emoji' }, '🎵'));
    } else if (id === 'acordes') {
      setTimeout(() => pautaAcordes(icone, [ACORDES_M[0]], { largura: 150, maxW: 150, semBarra: true }), 0);
    } else {
      icone.append(h('span', { class: 'emoji' }, '🎹'));
    }
  });
  app.append(
    h('section', { class: 'hero' },
      h('h1', {}, 'Aprenda a ler partitura jogando'),
      h('p', {}, 'Escolha um módulo. Cada um tem uma lição curta e vários mini-games com 3 ou 4 níveis. Ganhe estrelas e volte todo dia para treinar a leitura!')),
    grid,
    h('section', { class: 'dicas-home' },
      h('h3', {}, 'Sugestão de caminho'),
      h('ol', {},
        h('li', { html: '<b>Clave de Sol</b>: leia a lição e jogue "Dar nome às notas" no nível 1 (Dó3 a Sol3).' }),
        h('li', { html: '<b>Ritmo e Tempo</b>: aprenda as figuras e bata ritmos simples.' }),
        h('li', { html: 'Avance os níveis da clave de Sol e depois passe para a <b>Clave de Fá</b>.' }),
        h('li', { html: 'Treine o <b>Desafio Misto</b>, lendo as duas claves.' }),
        h('li', { html: 'Aprenda os <b>Acordes</b> de Dó a Si: monte no teclado e reconheça maior × menor pelo ouvido.' }),
        h('li', { html: 'Toque as <b>Músicas</b>: comece por Brilha Brilha Estrelinha e chegue à Pequena Serenata de Mozart.' }))));
}

/* ---------- tela de módulo ---------- */
function telaModulo(id) {
  const m = MODULOS[id];
  if (!m) return ir('#/');
  const lista = h('div', { class: 'jogos' });
  m.jogos.forEach(jid => {
    const j = JOGOS[jid];
    const niveis = j.niveis(id);
    const chips = h('div', { class: 'niveis' });
    niveis.forEach((nome, n) => {
      const pr = Progresso.get(`${id}:${jid}:${n}`);
      chips.append(h('a', { class: 'nivel' + (pr.stars ? ' feito' : ''), href: `#/j/${id}/${jid}/${n}`, title: nome },
        h('b', {}, j.semEstrelas ? nome : `Nível ${n + 1}`), j.semEstrelas ? null : h('small', {}, nome), j.semEstrelas ? h('small', {}, '▶ abrir') : h('span', { html: estrelasHtml(pr.stars) })));
    });
    lista.append(h('div', { class: 'jogo-card' },
      h('div', { class: 'jogo-cab' }, h('span', { class: 'jogo-icone' }, j.icone), h('div', {}, h('h3', {}, j.titulo), h('p', {}, j.desc))),
      chips));
  });
  app.append(
    h('div', { class: 'cab-modulo', style: { '--cor': m.cor } },
      h('a', { href: '#/', class: 'voltar' }, '← Início'),
      h('h1', {}, m.titulo),
      h('p', {}, m.desc)),
    h('a', { class: 'licao-card', href: `#/licao/${id}`, style: { '--cor': m.cor } },
      h('span', { class: 'jogo-icone' }, '📖'),
      h('div', {}, h('h3', {}, 'Aprender (lição)'), h('p', {}, 'Comece aqui: explicação curta com exemplos que você pode ouvir.'))),
    m.extra ? m.extra() : null,
    h('h2', { class: 'subtitulo' }, 'Mini-games'),
    lista);
}

/* ---------- lição ---------- */
function telaLicao(id) {
  const m = MODULOS[id];
  if (!m) return ir('#/');
  app.append(
    h('div', { class: 'cab-modulo', style: { '--cor': m.cor } },
      h('a', { href: `#/m/${id}`, class: 'voltar' }, '← ' + m.titulo),
      h('h1', {}, '📖 Lição: ' + m.titulo)),
    h('article', { class: 'licao' }, ...LICOES[id]()),
    h('div', { class: 'acoes centro' }, h('a', { class: 'btn primario grande', href: `#/m/${id}` }, 'Praticar com os mini-games ➜')));
}

/* ---------- jogo ---------- */
function telaJogo(mod, jid, nivel) {
  const m = MODULOS[mod], j = JOGOS[jid];
  if (!m || !j || !m.jogos.includes(jid)) return ir('#/');
  const niveis = j.niveis(mod);
  nivel = clamp(nivel | 0, 0, niveis.length - 1);
  const id = `${mod}:${jid}:${nivel}`;
  const info = h('div', { class: 'info' });
  const area = h('div', { class: 'area' });
  app.append(h('section', { class: 'tela-jogo', style: { '--cor': m.cor } },
    h('div', { class: 'jogo-topo' },
      h('a', { href: `#/m/${mod}`, class: 'voltar' }, '← ' + m.titulo),
      h('h1', {}, j.icone + ' ' + j.titulo),
      h('span', { class: 'nivel-tag' }, j.semEstrelas ? niveis[nivel] : `Nível ${nivel + 1} · ${niveis[nivel]}`)),
    info, area));

  const J = {
    mod, nivel, el: area, id,
    info: html => { info.innerHTML = html; },
    later(fn, ms) { const t = setTimeout(fn, Math.max(0, ms)); limpeza.push(() => clearTimeout(t)); return t; },
    onKey(fn) {
      const f = e => { if (e.target && e.target.tagName === 'INPUT') return; fn(e); };
      document.addEventListener('keydown', f);
      limpeza.push(() => document.removeEventListener('keydown', f));
    },
    intro(texto, go) {
      const b = h('button', { class: 'btn primario grande', onclick: () => { area.innerHTML = ''; go(); } }, '▶ Começar');
      area.append(h('div', { class: 'intro' }, h('p', { html: texto }), b));
      J.info('Prepare-se!');
    },
    fim(res) {
      const recorde = Progresso.salvar(id, res.stars, res.pontos);
      atualizarTotal();
      area.innerHTML = '';
      info.innerHTML = '';
      const frases = ['Continue praticando!', 'Bom começo!', 'Muito bem!', 'Excelente!'];
      if (res.stars >= 2) Som.vitoria();
      area.append(h('div', { class: 'resultado' },
        h('div', { class: 'grandes-estrelas', html: estrelasHtml(res.stars) }),
        h('h2', {}, frases[res.stars]),
        h('p', { class: 'placar' }, res.titulo || `${res.acertos} de ${res.total} certas`),
        recorde && Progresso.get(id).best > 0 ? h('p', { class: 'recorde' }, '🏆 Novo recorde!') : null,
        res.detalhes ? h('ul', {}, res.detalhes.map(d => h('li', {}, d))) : null,
        h('div', { class: 'acoes centro' },
          h('button', { class: 'btn primario', onclick: () => ir(`#/j/${mod}/${jid}/${nivel}`) }, '🔁 Jogar de novo'),
          nivel + 1 < niveis.length ? h('a', { class: 'btn', href: `#/j/${mod}/${jid}/${nivel + 1}` }, `Nível ${nivel + 2} ➜`) : null,
          h('a', { class: 'btn', href: `#/m/${mod}` }, 'Outros jogos'))));
    }
  };
  j.iniciar(J);
}

/* ---------- roteador ---------- */
function rota() {
  limpar();
  app.innerHTML = '';
  window.scrollTo(0, 0);
  atualizarTotal();
  const partes = (location.hash || '#/').slice(2).split('/');
  try {
    if (partes[0] === 'm') telaModulo(partes[1]);
    else if (partes[0] === 'licao') telaLicao(partes[1]);
    else if (partes[0] === 'j') telaJogo(partes[1], partes[2], parseInt(partes[3], 10) || 0);
    else telaInicio();
  } catch (e) {
    console.error(e);
    app.append(h('div', { class: 'erro-box' }, 'Ops, algo deu errado: ' + e.message));
  }
}

window.addEventListener('hashchange', rota);
if (typeof Vex === 'undefined') {
  app.innerHTML = '<div class="erro-box">Não foi possível carregar a biblioteca de partitura (VexFlow). Verifique sua conexão com a internet e recarregue a página.</div>';
} else {
  rota();
}
