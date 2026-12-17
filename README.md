# leran-partitura

🎼 **Aprenda Partitura** — jogos no navegador para aprender a ler música: clave de Sol, clave de Fá, ritmo, compasso e andamento.

Nomenclatura brasileira: **Dó3 = Dó central** do piano.

## Módulos

| Módulo | Lição | Mini-games |
|---|---|---|
| **Clave de Sol** | pauta, clave, notas Dó3–Sol3, pauta inteira, truques (Mi-Sol-Si-Ré-Fá / Fá-Lá-Dó-Mi), linhas suplementares | Dar nome às notas · Contra o relógio · Toque no teclado · Onde fica a nota? · Jogo da memória |
| **Clave de Fá** | clave na 4ª linha (Fá2), pauta inteira, truques (Sol-Si-Ré-Fá-Lá / Lá-Dó-Mi-Sol), Dó central na grande pauta | os mesmos 5 jogos, na clave de Fá |
| **Ritmo e Tempo** | pulso, figuras e pausas, compasso 2/4 · 3/4 · 4/4, ponto de aumento, andamento (BPM) | Figuras e valores · Complete o compasso · Bata o ritmo · Qual é o compasso? · Ouça e escolha · Qual é o andamento? |
| **Músicas** | grande pauta, sistema, números de compasso, dedilhado, contratempo, barra final, como estudar | Ouvir e acompanhar · Leia a música · Toque a música · Qual dedo? — com Brilha Brilha Estrelinha, Ode à Alegria e Pequena Serenata (Mozart) |
| **Acordes** | tríade (tônica, terça, quinta), cifras A–G, maior × menor, sustenido e bemol, os maiores e menores de Dó a Si, acordes da escala de Dó | Qual é o acorde? · Monte o acorde (teclado) · Maior ou menor? (ouvido) · Cifras |
| **Desafio Misto** | grande pauta | os 5 jogos de notas com as duas claves misturadas |

Cada jogo tem 3 ou 4 níveis (ex.: Clave de Sol nível 1 = Dó3 a Sol3, como no caderno de leitura). As estrelas ficam salvas no navegador (localStorage).

## Rodar localmente

É um site estático, sem build:

```bash
python -m http.server 8000
# abra http://localhost:8000
```

A partitura é desenhada com [VexFlow](https://www.vexflow.com/) (carregado por CDN) e os sons são gerados com a Web Audio API.
