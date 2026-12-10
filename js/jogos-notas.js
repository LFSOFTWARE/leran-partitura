'use strict';
/* ============================================================
   Mini-games de leitura de notas (clave de sol, fá e misto)
   ============================================================ */
const JOGOS = {};

function clefsDo(mod) { return mod === 'misto' ? ['treble', 'bass'] : [mod === 'fa' ? 'bass' : 'treble']; }
function faixa(clef, nivel) { const n = NIVEIS_NOTAS[clef][nivel]; return [n.min, n.max]; }
function niveisNotas(mod) {
  if (mod === 'misto') return NIVEIS_NOTAS.treble.map((n, i) => `Sol ${n.nome.split(' (')[0]} + Fá ${NIVEIS_NOTAS.bass[i].nome.split(' (')[0]}`);
  return NIVEIS_NOTAS[mod === 'fa' ? 'bass' : 'treble'].map(n => n.nome);
}
function sortearNota(mod, nivel, evitar) {
  const clef = pick(clefsDo(mod));
  const [a, b] = faixa(clef, nivel);
  let s, guard = 0;
  do { s = rand(a, b); } while (evitar && s === evitar.step && clef === evitar.clef && ++guard < 50);
  return Object.assign({ clef }, nota(s));
}
const nomeClef = c => c === 'bass' ? 'clave de Fá' : 'clave de Sol';

function botoesNomes(onClick) {
  const box = h('div', { class: 'botoes-notas' });
  NOMES.forEach((n, i) => {
    box.append(h('button', { class: 'btn-nota', 'data-i': i, onclick: () => onClick(i) },
      h('span', { class: 'atalho' }, i + 1), n));
  });
  return box;
}
function marcarBotao(box, i, ok, certo) {
  const b = box.querySelector(`[data-i="${i}"]`);
  const c = box.querySelector(`[data-i="${certo}"]`);
  b.classList.add(ok ? 'ok' : 'erro');
  if (!ok && c) c.classList.add('certo');
  setTimeout(() => { b.classList.remove('ok', 'erro'); c && c.classList.remove('certo'); }, 450);
}
function teclasNomes(J, fn) {
  J.onKey(e => { const k = parseInt(e.key, 10); if (k >= 1 && k <= 7) fn(k - 1); });
}

/* ---------- 1. Dar nome às notas (linha de leitura) ---------- */
JOGOS.nomear = {
  titulo: 'Dar nome às notas', icone: '🔤',
  desc: 'Uma linha inteira de notas, como no caderno de leitura. Diga o nome de cada uma, da esquerda para a direita.',
  niveis: niveisNotas,
  iniciar(J) {
    const total = window.innerWidth < 640 ? 8 : 14;
    const clef = pick(clefsDo(J.mod));
    const [a, b] = faixa(clef, J.nivel);
    const seq = sequenciaNotas(a, b, total).map(nota);
    const est = [];
    let idx = 0, acertos = 0;
    const t0 = performance.now();
    const box = h('div', { class: 'pauta-box' });
    const botoes = botoesNomes(responder);
    J.el.append(
      h('p', { class: 'enunciado' }, `Leia na ${nomeClef(clef)}: qual é o nome da nota azul?`),
      box, botoes,
      h('p', { class: 'dica' }, 'Dica: use as teclas 1 a 7 do teclado do computador.'));
    teclasNomes(J, responder);

    function desenhar() {
      const W = 60 + total * 40;
      const dim = alturaPara(clef, [a, b]);
      const H = dim.altura + 14;
      const r = renderPauta(box, {
        clef, largura: W, altura: H, y: dim.y + 14, maxW: W * 1.5,
        notas: seq.map((n, k) => ({
          keys: [n.key], dur: 'w',
          color: k === idx ? COR.azul : est[k] === 'ok' ? COR.verde : est[k] === 'erro' ? COR.vermelho : COR.tinta
        }))
      });
      r.sn.forEach((sn, k) => {
        const x = notaX(sn);
        if (est[k]) svgTexto(r.svg, x, H - 8, seq[k].nome, { class: 'rotulo ' + est[k] });
        if (k === idx) svgTexto(r.svg, x, passoY(r.stave, clef, seq[k].step) - 14, '▼', { class: 'seta' });
      });
      J.info(`Nota <b>${Math.min(idx + 1, total)}</b> de ${total} · Acertos: <b>${acertos}</b>`);
    }
    function responder(i) {
      if (idx >= total) return;
      const n = seq[idx], ok = n.i === i;
      est[idx] = ok ? 'ok' : 'erro';
      if (ok) { acertos++; Som.nota(n.midi); } else Som.erro();
      marcarBotao(botoes, i, ok, n.i);
      idx++;
      desenhar();
      if (idx >= total) J.later(() => {
        const seg = (performance.now() - t0) / 1000;
        J.fim({
          acertos, total, stars: estrelasPct(acertos / total), pontos: acertos,
          detalhes: [`Tempo total: ${seg.toFixed(0)} s`, `Média: ${(seg / total).toFixed(1)} s por nota`]
        });
      }, 800);
    }
    desenhar();
  }
};

/* ---------- 2. Contra o relógio ---------- */
JOGOS.relogio = {
  titulo: 'Contra o relógio', icone: '⏱️',
  desc: '60 segundos para acertar o máximo de notas. Acertos seguidos formam combos!',
  niveis: niveisNotas,
  iniciar(J) {
    J.intro('Você tem <b>60 segundos</b>. Leia cada nota e clique no nome certo o mais rápido que puder.', comecar);
    function comecar() {
      let atual = null, acertos = 0, erros = 0, combo = 0, melhor = 0, pontos = 0;
      const fimEm = performance.now() + 60000;
      const fill = h('div', { class: 'tempo-fill' });
      const box = h('div', { class: 'pauta-box' });
      const comboEl = h('div', { class: 'combo' });
      const botoes = botoesNomes(responder);
      J.el.append(h('div', { class: 'tempo' }, fill), comboEl, box, botoes,
        h('p', { class: 'dica' }, 'Teclas 1 a 7 também funcionam.'));
      teclasNomes(J, responder);
      function nova() {
        atual = sortearNota(J.mod, J.nivel, atual);
        renderPauta(box, { clef: atual.clef, largura: 230, altura: 200, y: 30, maxW: 380, notas: [{ keys: [atual.key], dur: 'w' }] });
      }
      function info() {
        J.info(`Acertos: <b>${acertos}</b> · Erros: <b>${erros}</b> · Pontos: <b>${pontos}</b>`);
        comboEl.textContent = combo >= 3 ? `🔥 Combo x${combo}` : '';
      }
      function responder(i) {
        if (!atual) return;
        const ok = atual.i === i;
        if (ok) { acertos++; combo++; melhor = Math.max(melhor, combo); pontos += 10 + Math.min(combo, 10) * 2; Som.nota(atual.midi, 0.5); }
        else { erros++; combo = 0; Som.erro(); }
        marcarBotao(botoes, i, ok, atual.i);
        info(); nova();
      }
      function tick() {
        const resto = fimEm - performance.now();
        fill.style.width = Math.max(0, resto / 600) + '%';
        fill.classList.toggle('acabando', resto < 10000);
        if (resto <= 0) {
          atual = null;
          const stars = acertos >= 30 ? 3 : acertos >= 18 ? 2 : acertos >= 8 ? 1 : 0;
          J.fim({
            stars: erros > acertos ? Math.max(0, stars - 1) : stars, pontos,
            titulo: `${acertos} notas certas!`,
            detalhes: [`Pontos: ${pontos}`, `Erros: ${erros}`, `Maior combo: ${melhor}`]
          });
          return;
        }
        J.later(tick, 100);
      }
      info(); nova(); tick();
    }
  }
};

/* ---------- 3. Teclado (encontre a tecla) ---------- */
JOGOS.teclado = {
  titulo: 'Toque no teclado', icone: '🎹',
  desc: 'Leia a nota e toque a tecla certa do piano — na oitava certa!',
  niveis: niveisNotas,
  iniciar(J) {
    const total = 15;
    let k = 0, acertos = 0, atual = null, travado = false;
    const clefs = clefsDo(J.mod);
    let lo = Infinity, hi = -Infinity;
    clefs.forEach(c => { const [a, b] = faixa(c, J.nivel); lo = Math.min(lo, a); hi = Math.max(hi, b); });
    const ini = Math.floor(lo / 7) * 7;
    const fimS = hi % 7 === 0 ? hi : Math.ceil((hi + 1) / 7) * 7 - 1;
    const box = h('div', { class: 'pauta-box' });
    const msg = h('p', { class: 'enunciado' }, 'Qual tecla toca esta nota?');
    const piano = h('div', { class: 'piano' });
    const brancas = fimS - ini + 1;
    const teclas = {};
    for (let s = ini; s <= fimS; s++) {
      const n = nota(s);
      const el = h('button', { class: 'branca', onclick: () => responder(s, el) },
        n.i === 0 ? h('span', { class: 'rot' + (s === 28 ? ' central' : '') }, n.completo) : null);
      teclas[s] = el;
      piano.append(el);
    }
    for (let s = ini; s < fimS; s++) {
      if ([0, 1, 3, 4, 5].includes(s % 7)) {
        const pos = s - ini + 1;
        const el = h('button', { class: 'preta', style: { left: `calc(${(pos / brancas) * 100}% - ${(0.62 / brancas) * 50}%)`, width: `${(0.62 / brancas) * 100}%` } });
        el.addEventListener('click', () => responder(null, el));
        piano.append(el);
      }
    }
    piano.style.minWidth = brancas * 30 + 'px';
    J.el.append(msg, box, h('div', { class: 'piano-wrap' }, piano),
      h('p', { class: 'dica' }, 'As teclas Dó estão marcadas. Dó3 é o Dó central.'));

    function nova() {
      atual = sortearNota(J.mod, J.nivel, atual);
      renderPauta(box, { clef: atual.clef, largura: 230, altura: 200, y: 30, maxW: 340, notas: [{ keys: [atual.key], dur: 'w' }] });
      msg.textContent = 'Qual tecla toca esta nota?';
      J.info(`Nota <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
    }
    function responder(s, el) {
      if (travado || !atual) return;
      travado = true;
      const ok = s === atual.step;
      if (ok) { acertos++; el.classList.add('ok'); Som.nota(atual.midi); msg.innerHTML = `Isso! <b>${atual.completo}</b>`; }
      else {
        el.classList.add('erro');
        teclas[atual.step].classList.add('certo');
        Som.erro(); J.later(() => Som.nota(atual.midi), 250);
        msg.innerHTML = `Era o <b>${atual.completo}</b> (tecla verde).`;
      }
      J.later(() => {
        piano.querySelectorAll('.ok,.erro,.certo').forEach(x => x.classList.remove('ok', 'erro', 'certo'));
        k++;
        travado = false;
        if (k >= total) J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos });
        else nova();
      }, ok ? 650 : 1500);
    }
    nova();
  }
};

/* ---------- 4. Onde está a nota? (posicionar na pauta) ---------- */
JOGOS.posicionar = {
  titulo: 'Onde fica a nota?', icone: '🎯',
  desc: 'Agora é ao contrário: dado o nome, clique no lugar certo da pauta.',
  niveis: niveisNotas,
  iniciar(J) {
    const total = 12;
    let k = 0, acertos = 0, alvo = null, travado = false, r = null, ghost = null, faixaClique = [0, 0], xNota = 0;
    const prompt = h('div', { class: 'alvo' });
    const box = h('div', { class: 'pauta-box clicavel' });
    J.el.append(prompt, box, h('p', { class: 'dica' }, 'Passe o mouse (ou arraste o dedo) sobre a pauta e clique onde a nota deve ficar.'));

    function passo(ev) {
      const p = svgPonto(r.svg, ev);
      const sp = r.stave.getSpacingBetweenLines();
      const s = Math.round((r.stave.getYForLine(4) - p.y) / (sp / 2)) + BASE_PAUTA[alvo.clef].baixo;
      return clamp(s, faixaClique[0], faixaClique[1]);
    }
    function mostrarGhost(s) {
      if (ghost && ghost.dataset.s == s) return;
      if (ghost) ghost.remove();
      ghost = desenharCabeca(r.svg, r.stave, alvo.clef, s, xNota, 'rgba(37,99,235,.45)', 'ghost');
      ghost.dataset.s = s;
    }
    function nova() {
      alvo = sortearNota(J.mod, J.nivel, alvo);
      prompt.innerHTML = `Coloque o <b>${alvo.completo}</b> na ${nomeClef(alvo.clef)}`;
      J.info(`Rodada <b>${k + 1}</b> de ${total} · Acertos: <b>${acertos}</b>`);
      r = renderPauta(box, { clef: alvo.clef, largura: 300, altura: 220, y: 35, maxW: 480 });
      ghost = null;
      const [a, b] = faixa(alvo.clef, J.nivel);
      const base = BASE_PAUTA[alvo.clef];
      faixaClique = [Math.min(a - 2, base.baixo - 2), Math.max(b + 2, base.topo + 2)];
      xNota = r.stave.getNoteStartX() + (r.stave.getNoteEndX() - r.stave.getNoteStartX()) / 2;
      r.svg.addEventListener('pointermove', ev => { if (!travado) mostrarGhost(passo(ev)); });
      r.svg.addEventListener('pointerdown', ev => { if (!travado) mostrarGhost(passo(ev)); });
      r.svg.addEventListener('pointerleave', () => { if (!travado && ghost) { ghost.remove(); ghost = null; } });
      r.svg.addEventListener('click', ev => { if (!travado) escolher(passo(ev)); });
    }
    function escolher(s) {
      travado = true;
      if (ghost) { ghost.remove(); ghost = null; }
      const ok = s === alvo.step;
      const sp = r.stave.getSpacingBetweenLines();
      if (ok) {
        acertos++;
        desenharCabeca(r.svg, r.stave, alvo.clef, s, xNota, COR.verde);
        Som.nota(alvo.midi);
        prompt.innerHTML = `✅ Isso! <b>${alvo.completo}</b>`;
      } else {
        desenharCabeca(r.svg, r.stave, alvo.clef, s, xNota - sp * 2.5, COR.vermelho);
        svgTexto(r.svg, xNota - sp * 2.5, r.H - 10, nota(s).completo, { class: 'rotulo erro' });
        desenharCabeca(r.svg, r.stave, alvo.clef, alvo.step, xNota + sp * 2.5, COR.verde);
        svgTexto(r.svg, xNota + sp * 2.5, r.H - 10, alvo.completo, { class: 'rotulo ok' });
        Som.erro(); J.later(() => Som.nota(alvo.midi), 250);
        prompt.innerHTML = `Quase! Você marcou <b>${nota(s).completo}</b>. O ${alvo.completo} fica no lugar verde.`;
      }
      J.later(() => {
        k++; travado = false;
        if (k >= total) J.fim({ acertos, total, stars: estrelasPct(acertos / total), pontos: acertos });
        else nova();
      }, ok ? 800 : 2000);
    }
    nova();
  }
};

/* ---------- 5. Jogo da memória ---------- */
JOGOS.memoria = {
  titulo: 'Jogo da memória', icone: '🃏',
  desc: 'Encontre os pares: a nota na pauta e o seu nome.',
  niveis: niveisNotas,
  iniciar(J) {
    const pool = [];
    clefsDo(J.mod).forEach(c => { const [a, b] = faixa(c, J.nivel); for (let s = a; s <= b; s++) pool.push({ clef: c, step: s }); });
    shuffle(pool);
    const usados = new Set(), pares = [];
    for (const p of pool) {
      if (usados.has(p.step)) continue;
      usados.add(p.step);
      pares.push(Object.assign({ clef: p.clef }, nota(p.step)));
      if (pares.length === 6) break;
    }
    const cartas = shuffle(pares.flatMap((p, id) => [{ id, tipo: 'pauta', p }, { id, tipo: 'nome', p }]));
    let abertas = [], movimentos = 0, achados = 0, travado = false;
    const grid = h('div', { class: 'memoria' + (cartas.length <= 10 ? ' poucas' : '') });
    J.el.append(h('p', { class: 'enunciado' }, 'Vire duas cartas por vez. Junte cada nota da pauta com o seu nome.'), grid);
    const info = () => J.info(`Pares: <b>${achados}</b> de ${pares.length} · Jogadas: <b>${movimentos}</b>`);
    const faces = [];
    cartas.forEach(c => {
      const frente = h('div', { class: 'frente' });
      const el = h('button', { class: 'carta' }, h('div', { class: 'carta-in' }, h('div', { class: 'verso' }, '🎵'), frente));
      el.addEventListener('click', () => virar(c, el));
      grid.append(el);
      faces.push([c, frente]);
    });
    faces.forEach(([c, frente]) => {
      if (c.tipo === 'pauta') renderPauta(frente, { clef: c.p.clef, largura: 150, altura: 190, y: 25, maxW: 150, notas: [{ keys: [c.p.key], dur: 'w' }] });
      else frente.append(h('span', { class: 'nome-carta' }, c.p.completo));
    });
    function virar(c, el) {
      if (travado || el.classList.contains('virada')) return;
      el.classList.add('virada');
      abertas.push([c, el]);
      if (c.tipo === 'pauta') Som.nota(c.p.midi, 0.5);
      if (abertas.length === 2) {
        movimentos++;
        const [[c1, e1], [c2, e2]] = abertas;
        abertas = [];
        if (c1.id === c2.id) {
          achados++;
          J.later(() => { e1.classList.add('par'); e2.classList.add('par'); }, 300);
          if (achados === pares.length) J.later(() => {
            const n = pares.length;
            J.fim({ stars: movimentos <= n + 3 ? 3 : movimentos <= n + 7 ? 2 : 1, pontos: Math.max(1, 100 - movimentos), titulo: `Completo em ${movimentos} jogadas!`, detalhes: [`Pares: ${n}`] });
          }, 900);
        } else {
          travado = true;
          J.later(() => { e1.classList.remove('virada'); e2.classList.remove('virada'); travado = false; }, 1100);
        }
      }
      info();
    }
    info();
  }
};
