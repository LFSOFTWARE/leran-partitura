'use strict';
/* ============================================================
   Módulo Acordes: tríades maiores e menores de Dó a Si
   ============================================================ */
const CIFRAS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const SIMB_ACID = { '-1': '♭', '0': '', '1': '♯' };
const VF_ACID = { '-1': 'b', '1': '#' };

// tríade sobre a nota natural i (0=Dó ... 6=Si), oitava do Dó central
function acorde(i, tipo) {
  const base = 28 + i;                         // passo da tônica (Dó3 = 28)
  const alvo = tipo === 'm' ? [0, 3, 7] : [0, 4, 7];
  const notas = [0, 2, 4].map((salto, k) => {
    const n = nota(base + salto);
    const raizMidi = nota(base).midi;
    const acid = (raizMidi + alvo[k]) - n.midi;  // -1, 0 ou +1
    return {
      passo: n.step, acid, midi: n.midi + acid,
      nome: n.nome + SIMB_ACID[acid],
      key: LETRAS[n.i] + (VF_ACID[acid] || '') + '/' + n.oct
    };
  });
  return {
    i, tipo, notas,
    cifra: CIFRAS[i] + (tipo === 'm' ? 'm' : ''),
    nome: NOMES[i] + (tipo === 'm' ? ' menor' : ' maior'),
    id: CIFRAS[i] + tipo
  };
}
const ACORDES_M = [0, 1, 2, 3, 4, 5, 6].map(i => acorde(i, 'M'));
const ACORDES_MENORES = [0, 1, 2, 3, 4, 5, 6].map(i => acorde(i, 'm'));

const NIVEIS_ACORDES = [
  { nome: 'Dó, Fá e Sol maiores', lista: [ACORDES_M[0], ACORDES_M[3], ACORDES_M[4]] },
  { nome: 'Maiores de Dó a Si', lista: ACORDES_M },
  { nome: 'Menores de Dó a Si', lista: ACORDES_MENORES },
  { nome: 'Maiores e menores', lista: [...ACORDES_M, ...ACORDES_MENORES] }
];
const niveisAcordes = () => NIVEIS_ACORDES.map(n => n.nome);
const pitchClass = m => ((m % 12) + 12) % 12;

function tocarAcorde(a, modo = 'bloco') {
  const t = Som.agora() + 0.02;
  a.notas.forEach((n, k) => Som.nota(n.midi, modo === 'arpejo' ? 1.6 - k * 0.3 : 1.6, modo === 'arpejo' ? t + k * 0.32 : t));
  if (modo === 'ambos') a.notas.forEach(n => Som.nota(n.midi, 1.6, t + 1.1));
}
function sortearAcorde(lista, anterior) {
  let a, guard = 0;
  do a = pick(lista); while (lista.length > 1 && anterior && a.id === anterior.id && ++guard < 50);
  return a;
}

/* ---------- desenho: acordes na pauta ---------- */
function staveNoteAcorde(a, op = {}) {
  const sn = new VF.StaveNote({ keys: a.notas.map(n => n.key), duration: op.dur || 'w', clef: 'treble' });
  a.notas.forEach((n, k) => { if (n.acid) sn.addModifier(new VF.Accidental(VF_ACID[n.acid]), k); });
  if (op.cor) sn.setStyle({ fillStyle: op.cor, strokeStyle: op.cor });
  if (op.cores) op.cores.forEach((c, k) => c && sn.setKeyStyle(k, { fillStyle: c, strokeStyle: c }));
  return sn;
}
// desenha uma lista de acordes (bloco) ou um acorde arpejado; devolve posições x
function pautaAcordes(box, acordes, op = {}) {
  const passos = acordes.flatMap(a => a.notas.map(n => n.passo));
  const { y, altura } = alturaPara('treble', passos, !!op.rotulos);
  const W = op.largura || Math.max(240, 90 + acordes.length * (op.arpejo ? 150 : 72));
  const { ctx, svg } = novoSvg(box, W, altura + (op.rotulos ? 6 : 0), op.maxW || W * 1.3);
  const st = new VF.Stave(5, y, W - 10);
  st.addClef('treble');
  if (op.semBarra) st.setEndBarType(VF.Barline.type.NONE);
  st.setContext(ctx).draw();
  let notas;
  if (op.arpejo) {
    const a = acordes[0];
    notas = a.notas.map((n, k) => {
      const sn = new VF.StaveNote({ keys: [n.key], duration: 'q', clef: 'treble' });
      if (n.acid) sn.addModifier(new VF.Accidental(VF_ACID[n.acid]), 0);
      if (op.cores && op.cores[k]) sn.setStyle({ fillStyle: op.cores[k], strokeStyle: op.cores[k] });
      return sn;
    });
    notas.push(staveNoteAcorde(a, { dur: 'q', cores: op.cores }));
    const v = new VF.Voice({ num_beats: 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(notas);
    new VF.Formatter().joinVoices([v]).format([v], W - st.getNoteStartX() - 30);
    v.draw(ctx, st);
  } else {
    notas = acordes.map((a, k) => staveNoteAcorde(a, { cor: op.corDe ? op.corDe(a, k) : null }));
    const v = new VF.Voice({ num_beats: notas.length * 4, beat_value: 4 }).setMode(VF.Voice.Mode.SOFT).addTickables(notas);
    new VF.Formatter().joinVoices([v]).format([v], W - st.getNoteStartX() - 30);
    v.draw(ctx, st);
  }
  if (op.rotulos) notas.forEach((sn, k) => {
    const txt = op.rotulos[k];
    if (txt) svgTexto(svg, notaX(sn), altura, txt, { class: 'rotulo' });
  });
  return { svg, notas, W };
}

/* ---------- teclado com sustenidos ---------- */
// lo e hi = midi de teclas brancas (ex.: 60 = Dó3 ... 83 = Si4)
function pianoMidi(lo, hi, onClick, op = {}) {
  const piano = h('div', { class: 'piano' + (op.mini ? ' mini' : '') });
  const teclas = {};
  const brancasMidi = [];
  for (let m = lo; m <= hi; m++) if (SEMITONS.includes(pitchClass(m))) brancasMidi.push(m);
  const nB = brancasMidi.length;
  brancasMidi.forEach(m => {
    const i = SEMITONS.indexOf(pitchClass(m));
    const oct = Math.floor(m / 12) - 2;          // nomenclatura brasileira: 60 = Dó3
    const rot = op.rotulos ? h('span', { class: 'rot' + (m === 60 ? ' central' : '') }, i === 0 ? NOMES[i] + oct : NOMES[i]) : (i === 0 && !op.mini ? h('span', { class: 'rot' + (m === 60 ? ' central' : '') }, 'Dó' + oct) : null);
    const el = h(op.mini ? 'div' : 'button', { class: 'branca', onclick: onClick ? () => onClick(m, el) : null }, rot);
    teclas[m] = el; piano.append(el);
  });
  brancasMidi.forEach((m, k) => {
    if (k === nB - 1 || ![0, 2, 5, 7, 9].includes(pitchClass(m))) return;
    const pos = k + 1;
    const el = h(op.mini ? 'div' : 'button', {
      class: 'preta', onclick: onClick ? () => onClick(m + 1, el) : null,
      style: { left: `calc(${(pos / nB) * 100}% - ${(0.62 / nB) * 50}%)`, width: `${(0.62 / nB) * 100}%` }
    });
    teclas[m + 1] = el; piano.append(el);
  });
  if (!op.mini) piano.style.minWidth = nB * 30 + 'px';
  return { el: piano, teclas };
}
function tecladoAcorde(a) {
  const p = pianoMidi(60, 83, null, { mini: true });
  a.notas.forEach(n => p.teclas[n.midi] && p.teclas[n.midi].classList.add('on'));
  return p.el;
}

/* ---------- cartões de acordes (lição) ---------- */
function gradeAcordes(lista) {
  return h('div', { class: 'grade-acordes' }, lista.map(a => {
    const box = h('div', { class: 'pauta-box mini-acorde' });
    setTimeout(() => pautaAcordes(box, [a], { largura: 150, maxW: 180, semBarra: true }), 0);
    return h('button', { class: 'cartao-acorde', title: 'Ouvir ' + a.nome, onclick: () => tocarAcorde(a, 'ambos') },
      h('div', { class: 'cifra' }, a.cifra),
      h('div', { class: 'nome-acorde' }, a.nome),
      box,
      tecladoAcorde(a),
      h('div', { class: 'notas-acorde' }, a.notas.map(n => n.nome).join(' – ')),
      h('small', {}, '🔊 ouvir'));
  }));
}
function exemploAcordes(lista, op = {}) {
  const box = h('div', { class: 'pauta-box exemplo' });
  setTimeout(() => pautaAcordes(box, lista, Object.assign({ rotulos: lista.map(a => a.cifra) }, op)), 0);
  return h('div', { class: 'exemplo-wrap' }, box,
    h('button', {
      class: 'btn ouvir', onclick: () => {
        if (op.arpejo) return tocarAcorde(lista[0], 'ambos');
        lista.forEach((a, k) => setTimeout(() => tocarAcorde(a), k * 900));
      }
    }, '🔊 Ouvir'));
}

LICOES.acordes = function () {
  const C = ACORDES_M[0], Cm = ACORDES_MENORES[0];
  return [
    secao('1. O que é um acorde',
      p('<b>Acorde</b> é quando tocamos <b>3 ou mais notas ao mesmo tempo</b>. O acorde mais comum é a <b>tríade</b>: três notas empilhadas "pulando uma": a <b>tônica</b> (a nota que dá nome ao acorde), a <b>terça</b> e a <b>quinta</b>.'),
      p('Dó maior = <b>Dó</b> (tônica) + <b>Mi</b> (terça) + <b>Sol</b> (quinta). Na pauta as três notas ficam como um "boneco de neve": linha-linha-linha ou espaço-espaço-espaço.'),
      exemploAcordes([C], { arpejo: true, cores: [COR.azul, COR.verde, COR.laranja], rotulos: ['tônica', 'terça', 'quinta', 'C'] })),
    secao('2. Cifras: as letras dos acordes',
      p('Na música popular os acordes são escritos com <b>letras</b> (cifras):'),
      h('div', { class: 'tabela-cifras' }, CIFRAS.map((c, i) => h('div', {}, h('b', {}, c), h('span', {}, NOMES[i])))),
      p('Uma letra sozinha é acorde <b>maior</b> (C = Dó maior). Com um <b>m</b> minúsculo é <b>menor</b> (Cm = Dó menor).')),
    secao('3. Maior × menor',
      p('A diferença está só na <b>terça</b>. No acorde <b>maior</b> a terça fica <b>4 meios-tons</b> acima da tônica; no <b>menor</b>, <b>3 meios-tons</b>. A quinta é igual nos dois.'),
      p('O maior costuma soar <b>alegre</b>, aberto; o menor soa <b>triste</b>, mais escuro. Ouça a diferença:'),
      exemploAcordes([C, Cm]),
      gradeAcordes([C, Cm])),
    secao('4. Sustenido (♯) e bemol (♭)',
      p('Para formar a terça e a quinta certas, alguns acordes usam <b>teclas pretas</b>. O <b>sustenido ♯</b> sobe meio-tom (tecla logo à direita); o <b>bemol ♭</b> desce meio-tom (tecla logo à esquerda).'),
      p('Ré maior precisa de <b>Fá♯</b>, Mi maior de <b>Sol♯</b>, Lá maior de <b>Dó♯</b> e Si maior de <b>Ré♯ e Fá♯</b>. Nos menores aparecem <b>Mi♭</b> (Dó menor), <b>Lá♭</b> (Fá menor), <b>Si♭</b> (Sol menor) e <b>Fá♯</b> (Si menor).')),
    secao('5. Os acordes maiores de Dó a Si',
      p('Clique em cada cartão para ouvir (primeiro arpejado, depois junto).'),
      exemploAcordes(ACORDES_M),
      gradeAcordes(ACORDES_M)),
    secao('6. Os acordes menores de Dó a Si',
      exemploAcordes(ACORDES_MENORES),
      gradeAcordes(ACORDES_MENORES)),
    secao('7. Os acordes da escala de Dó',
      p('Usando só as teclas brancas, cada nota da escala de Dó vira um acorde: <b>C, Dm, Em, F, G, Am</b> (e Si diminuto, B°). É com eles que se tocam muitas músicas em Dó — por exemplo <b>C – F – G – C</b> ou <b>C – Am – F – G</b>.'),
      exemploAcordes([ACORDES_M[0], ACORDES_MENORES[1], ACORDES_MENORES[2], ACORDES_M[3], ACORDES_M[4], ACORDES_MENORES[5]]))
  ];
};

/* ---------- 1. Qual é o acorde? ---------- */
JOGOS.qualAcorde = {
  titulo: 'Qual é o acorde?', icone: '🎼',
  desc: 'Leia o acorde na pauta e escolha a cifra certa.',
  niveis: niveisAcordes,
  iniciar(J) {
    const total = 12, lista = NIVEIS_ACORDES[J.nivel].lista;
    let k = 0, acertos = 0, atual = null;
    const msg = h('p', { class: 'enunciado' });
    const box = h('div', { class: 'pauta-box clicavel', title: 'Clique para ouvir' });
    const area = h('div');
    box.addEventListener('click', () => atual && tocarAcorde(atual));
    J.el.append(msg, box, area, h('p', { class: 'dica' }, 'Clique na pauta para ouvir o acorde. Teclas 1–4 escolhem a opção.'));

    function nova() {
      atual = sortearAcorde(lista, atual);
      const pool = (J.nivel === 0 ? NIVEIS_ACORDES[1].lista : lista).filter(a => a.id !== atual.id);
      // nos menores/mistos inclui o "irmão" (C × Cm) como pegadinha
      const irmao = (J.nivel >= 2) ? (atual.tipo === 'M' ? ACORDES_MENORES : ACORDES_M)[atual.i] : null;
      const outras = shuffle(pool.filter(a => !irmao || a.id !== irmao.id)).slice(0, irmao ? 2 : 3);
      const opcoes = shuffle([atual, ...(irmao ? [irmao] : []), ...outras]);
      msg.textContent = 'Que acorde é este?';
      pautaAcordes(box, [atual], { largura: 220, maxW: 300 });
      J.info(`Acorde <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      area.innerHTML = '';
      const ops = botoesOpcoes(opcoes.map(a => ({ rotulo: h('span', {}, h('b', { class: 'cifra-op' }, a.cifra), h('small', {}, a.nome)) })), (i, b) => responder(opcoes, i, ops));
      area.append(ops);
    }
    function responder(opcoes, i, ops) {
      if (ops.dataset.travado) return;
      ops.dataset.travado = 1;
      const certo = opcoes.indexOf(atual), ok = i === certo;
      travarOpcoes(ops, certo, i);
      tocarAcorde(atual);
      if (ok) { acertos++; msg.innerHTML = `Isso! <b>${atual.cifra}</b> = ${atual.nome} (${atual.notas.map(n => n.nome).join(', ')})`; }
      else { Som.erro(); msg.innerHTML = `Era <b>${atual.cifra}</b> = ${atual.nome} (${atual.notas.map(n => n.nome).join(', ')})`; }
      J.later(() => { k++; k >= total ? J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos }) : nova(); }, ok ? 1100 : 2200);
    }
    J.onKey(e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= 4) { const b = area.querySelectorAll('button')[n - 1]; if (b) b.click(); } });
    nova();
  }
};

/* ---------- 2. Monte o acorde no teclado ---------- */
JOGOS.montarAcorde = {
  titulo: 'Monte o acorde', icone: '🎹',
  desc: 'Veja a cifra e toque as 3 notas do acorde no teclado (incluindo as teclas pretas).',
  niveis: niveisAcordes,
  iniciar(J) {
    const total = 10, lista = NIVEIS_ACORDES[J.nivel].lista;
    let k = 0, acertos = 0, atual = null, sel = [], travado = false, ajudas = 0;
    const alvo = h('div', { class: 'alvo' });
    const msg = h('p', { class: 'enunciado' });
    const p = pianoMidi(60, 83, (m, el) => clicar(m, el), { rotulos: true });
    const box = h('div', { class: 'pauta-box' });
    const ajuda = h('button', { class: 'btn', onclick: () => { if (travado) return; ajudas++; msg.innerHTML = `Dica: comece pelo <b>${atual.notas[0].nome}</b> e pule uma tecla branca de cada vez (terça e quinta).`; } }, '💡 Dica');
    J.el.append(alvo, msg, h('div', { class: 'piano-wrap' }, p.el), h('div', { class: 'acoes centro' }, ajuda), box);

    function nova() {
      atual = sortearAcorde(lista, atual);
      sel = []; travado = false;
      Object.values(p.teclas).forEach(t => t.classList.remove('sel', 'ok', 'erro', 'certo'));
      alvo.innerHTML = `<span class="cifra-grande">${atual.cifra}</span> ${atual.nome}`;
      msg.textContent = 'Toque as 3 notas do acorde (em qualquer oitava).';
      box.innerHTML = '';
      J.info(`Acorde <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
    }
    function clicar(m, el) {
      if (travado) return;
      Som.nota(m, 0.7);
      const i = sel.indexOf(m);
      if (i >= 0) { sel.splice(i, 1); el.classList.remove('sel'); return; }
      sel.push(m); el.classList.add('sel');
      if (sel.length === 3) conferir();
    }
    function conferir() {
      travado = true;
      const quer = atual.notas.map(n => pitchClass(n.midi)).sort().join();
      const tem = sel.map(pitchClass).sort().join();
      const ok = quer === tem;
      sel.forEach(m => p.teclas[m].classList.add(atual.notas.some(n => pitchClass(n.midi) === pitchClass(m)) ? 'ok' : 'erro'));
      if (ok) { acertos++; msg.innerHTML = `Perfeito! ${atual.notas.map(n => '<b>' + n.nome + '</b>').join(' + ')}`; }
      else {
        Som.erro();
        atual.notas.forEach(n => { if (!sel.includes(n.midi)) p.teclas[n.midi].classList.add('certo'); });
        msg.innerHTML = `As notas são ${atual.notas.map(n => '<b>' + n.nome + '</b>').join(' + ')} (em verde).`;
      }
      pautaAcordes(box, [atual], { largura: 200, maxW: 260 });
      J.later(() => tocarAcorde(atual), ok ? 150 : 600);
      J.later(() => {
        k++;
        if (k >= total) J.fim({ acertos, total, stars: estrelasPct((acertos - ajudas * 0.25) / total), pontos: acertos, detalhes: ajudas ? `Dicas usadas: ${ajudas}` : '' });
        else nova();
      }, ok ? 1600 : 2800);
    }
    nova();
  }
};

/* ---------- 3. Maior ou menor? ---------- */
JOGOS.maiorMenor = {
  titulo: 'Maior ou menor?', icone: '👂',
  desc: 'Treine o ouvido: o acorde soa alegre (maior) ou triste (menor)?',
  niveis: () => ['Ouvindo e vendo a pauta', 'Só ouvindo (arpejado)', 'Só ouvindo (notas juntas)'],
  iniciar(J) {
    const total = 12;
    let k = 0, acertos = 0, atual = null;
    const modo = J.nivel === 2 ? 'bloco' : 'arpejo';
    const msg = h('p', { class: 'enunciado' });
    const box = h('div', { class: 'pauta-box' });
    const ouvir = h('button', { class: 'btn grande', onclick: () => tocarAcorde(atual, modo) }, '🔊 Ouvir de novo');
    const area = h('div');
    J.el.append(msg, h('div', { class: 'acoes centro' }, ouvir), box, area,
      h('p', { class: 'dica' }, 'Tecla 1 = maior, 2 = menor, espaço = ouvir de novo.'));

    function nova() {
      atual = sortearAcorde([...ACORDES_M, ...ACORDES_MENORES], atual);
      msg.textContent = 'Este acorde é maior ou menor?';
      box.innerHTML = '';
      box.style.display = J.nivel === 0 ? '' : 'none';
      if (J.nivel === 0) pautaAcordes(box, [atual], { largura: 220, maxW: 300 });
      J.info(`Acorde <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      area.innerHTML = '';
      const ops = botoesOpcoes([{ rotulo: '😀 Maior (alegre)' }, { rotulo: '😢 Menor (triste)' }], i => responder(i, ops), 'duas');
      area.append(ops);
      J.later(() => tocarAcorde(atual, modo), 300);
    }
    function responder(i, ops) {
      if (ops.dataset.travado) return;
      ops.dataset.travado = 1;
      const certo = atual.tipo === 'M' ? 0 : 1, ok = i === certo;
      travarOpcoes(ops, certo, i);
      box.style.display = '';
      pautaAcordes(box, [atual], { largura: 220, maxW: 300 });
      if (ok) { acertos++; msg.innerHTML = `Isso! <b>${atual.cifra}</b> — ${atual.nome}`; }
      else { Som.erro(); msg.innerHTML = `Era <b>${atual.cifra}</b> — ${atual.nome}`; J.later(() => tocarAcorde(atual, 'ambos'), 400); }
      J.later(() => { k++; k >= total ? J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos }) : nova(); }, ok ? 1300 : 3200);
    }
    J.onKey(e => {
      if (e.key === ' ') { e.preventDefault(); tocarAcorde(atual, modo); }
      const n = parseInt(e.key, 10); if (n === 1 || n === 2) { const b = area.querySelectorAll('button')[n - 1]; if (b) b.click(); }
    });
    nova();
  }
};

/* ---------- 4. Cifras ---------- */
JOGOS.cifras = {
  titulo: 'Cifras', icone: '🔤',
  desc: 'Associe a cifra ao nome: G = Sol, Am = Lá menor…',
  niveis: () => ['Letras das notas (C a B)', 'Acordes maiores', 'Maiores e menores'],
  iniciar(J) {
    const total = 15;
    let k = 0, acertos = 0, atual = null;
    const alvo = h('div', { class: 'alvo' });
    const area = h('div');
    J.el.append(h('p', { class: 'enunciado' }, 'O que significa esta cifra?'), alvo, area);
    const itens = J.nivel === 0 ? CIFRAS.map((c, i) => ({ id: c, cifra: c, nome: NOMES[i], a: ACORDES_M[i] }))
      : (J.nivel === 1 ? ACORDES_M : [...ACORDES_M, ...ACORDES_MENORES]).map(a => ({ id: a.id, cifra: a.cifra, nome: a.nome, a }));

    function nova() {
      atual = sortearAcorde(itens, atual);
      alvo.innerHTML = `<span class="cifra-grande">${atual.cifra}</span>`;
      J.info(`Pergunta <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      let outras = itens.filter(x => x.id !== atual.id);
      if (J.nivel === 2) { // o irmão maior/menor sempre aparece
        const irmao = outras.find(x => x.a.i === atual.a.i);
        outras = [irmao, ...shuffle(outras.filter(x => x !== irmao)).slice(0, 2)];
      } else outras = shuffle(outras).slice(0, 3);
      const opcoes = shuffle([atual, ...outras]);
      area.innerHTML = '';
      const ops = botoesOpcoes(opcoes.map(o => ({ rotulo: o.nome })), i => responder(opcoes, i, ops));
      area.append(ops);
    }
    function responder(opcoes, i, ops) {
      if (ops.dataset.travado) return;
      ops.dataset.travado = 1;
      const certo = opcoes.indexOf(atual), ok = i === certo;
      travarOpcoes(ops, certo, i);
      if (J.nivel === 0) Som.nota(atual.a.notas[0].midi); else tocarAcorde(atual.a);
      if (ok) acertos++; else Som.erro();
      J.later(() => { k++; k >= total ? J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos }) : nova(); }, ok ? 800 : 1800);
    }
    J.onKey(e => { const n = parseInt(e.key, 10); if (n >= 1 && n <= 4) { const b = area.querySelectorAll('button')[n - 1]; if (b) b.click(); } });
    nova();
  }
};
