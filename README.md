# Global Adventures — inglês com a Teacher Dede

Web app para brasileiros aprenderem inglês do zero (nível A1), no estilo dos apps de idiomas gamificados: caminho de lições, streak, quests, corações, moedas e vários tipos de exercício. A **Teacher Dede, do DIO Global**, acompanha você em cada passo, sempre animada.

- **HTML, CSS e JavaScript puros**: sem framework, sem build, sem dependências.
- **Sem backend**: o progresso fica no `localStorage` do navegador, com backup em arquivo `.json`.
- **Feito para o GitHub Pages**: tudo usa caminhos relativos e rotas por hash (`#/learn`).

## Funcionalidades

| | |
|---|---|
| **Learn path** | 1 seção A1 com 5 unidades (cumprimentos, verbo *to be*, família, comida, números e cores). Cada unidade tem 4 lições, 1 baú e 1 revisão. Desbloqueio linear. |
| **Exercícios** | Múltipla escolha (EN↔PT), montar frase com blocos, pares, completar a lacuna, digitar a resposta, sequência lógica, escuta (voz do navegador) e escolher o emoji. |
| **Lição** | 10 exercícios. Errou, a questão volta no fim. Combo de acertos seguidos, sons e atalhos de teclado. A Dede reage a cada resposta. |
| **Streak** | Sobe quando você bate a meta diária de XP (10/20/30/50). Streak freeze protege 1 dia perdido. |
| **Corações** | 5 corações. Cada erro custa 1, e eles regeneram 1 a cada 15 min. Praticar devolve 1, e a Loja recarrega tudo. |
| **Quests** | 3 diárias (fácil, média e difícil) que pagam moedas, mais um desafio mensal que dá medalha. |
| **Praticar** | Revisa primeiro o que você errou. Não gasta corações. |
| **Perfil** | Recordes, gráfico de XP de 7 dias, calendário de streak, medalhas, meta, som, exportar, importar e resetar. |
| **Home** | Dashboard com o streak em destaque, a Teacher Dede, a caixa para continuar o **English 4 Tech** e os exercícios feitos. O logo leva para cá. |
| **Menu** | Recolhível no desktop (vira um menu hambúrguer), e o link **English 4 Tech** abre o curso da DIO em nova aba. |

## Teacher Dede

As 72 poses vêm de dois spritesheets 6×6 com fundo magenta: `assets/character/dede.png` e `dede-2.png`. Elas são recortadas para `assets/character/sprites/*.webp` com fundo transparente. O recorte separa cada sprite por ilha de pixels, então braços que passam da célula não são cortados, e todas as poses usam o mesmo enquadramento para se misturarem nas animações quadro a quadro:

```bash
pip install pillow numpy
python tools/cut_sprites.py            # recorta de novo (opcional: caminho para salvar uma prévia)
```

Cada situação do app (boas-vindas, acerto, erro, combo, fim da lição, sem corações…) tem pose ou animação quadro a quadro, movimento, efeitos e entrada próprios, definidos em `SCENES` (`js/ui/dede.js`):

- **Atividades:** todo tipo de exercício tem a Dede. Nos enunciados com balão ela fala; nos outros aparece como treinadora ao lado do título:
  - emoji: olhando ao longe;
  - lacuna: escrevendo e lendo;
  - sequência: pensando até ter a ideia;
  - pares: jogando videogame;
  - escuta: pedindo silêncio, com ondas de som.
- **Unidades não iniciadas:** cada unidade bloqueada tem sua cena:
  - to be: estudando;
  - família: sonhando com corações;
  - comida: tomando café;
  - números: jogando.

Os efeitos visuais ficam em `css/dede.css`:

- **22 movimentos:** flutuar e virar como papel, balançar, pulinhos, quicar, pirueta, giro, andar, correr e rastejar virando nas pontas, tremer, coração batendo, deriva, esvoaçar, concordar, rebolado, cadeira de balanço, estrela no ar, dobrar papel, papel ao vento, flexão, surgir do chão e tomar um gole.
- **25 efeitos:** faíscas, estrelas, corações, chuva, neve, `?`, `!`, lâmpada, notas, poeira, brasas, Zzz, confete, raios, brilho recortado, letras, folhas voando, vapor, código, suor, ✕, ✓, linhas de velocidade, ondas de som e pixels.
- **Entradas:** papel virando, cair do alto, livro pop-up e giro.

A galeria em **`#/dede`** (Perfil → Animações da Teacher Dede) mostra todas as combinações.

## Rodar localmente

O app usa ES modules e carrega JSON com `fetch`, por isso **não funciona abrindo o `index.html` com duplo-clique** (`file://`). Use qualquer servidor estático na pasta do projeto:

```bash
npx serve .            # ou: npm run dev
python -m http.server  # alternativa sem Node
```

## Testes

A lógica pura (`js/core/`) e o conteúdo são testados com o test runner nativo do Node (18+), sem dependências:

```bash
npm test   # ou: node --test
```

Os testes cobrem datas e virada de dia, streak e freeze, regeneração de corações, normalização e checagem de respostas, quests e o gerador de exercícios rodando sobre **todas** as lições reais com muitas sementes aleatórias.

## Publicar no GitHub Pages

O Pages publica a branch `main` direto da raiz (**Settings → Pages → Deploy from a branch → `main` / `/ (root)`**), sem build. O arquivo `.nojekyll` desliga o processamento Jekyll.

## Estrutura

```
index.html           shell (menu lateral, barra inferior, painel lateral)
css/                 tokens (paleta), layout, componentes, telas, dede.css (animações)
js/
  main.js            boot, rotas e moldura
  config.js          constantes de balanceamento (XP, moedas, preços, regeneração)
  store.js           estado + localStorage + exportar/importar
  game.js            regras aplicadas ao estado (streak, corações, quests, recompensas)
  content.js         carrega curso/lições e monta sessões
  core/              lógica pura, sem DOM (testada no Node)
  exercises/         um componente por tipo de exercício
  views/             telas: learn, lesson, practice, quests, shop, profile, onboarding, gallery
  ui/                Teacher Dede, ícones, sons (Web Audio), voz, confete, modal, toast
data/
  course.json        seções → unidades → nós (lição, baú, revisão)
  lessons/*.json     conteúdo de cada lição
assets/character/    spritesheet original + sprites recortados
tools/               cut_sprites.py
tests/               node:test
```

## Adicionar ou editar conteúdo

Cada lição é um JSON em `data/lessons/`. O gerador monta exercícios variados a partir das palavras e frases. Os itens em `custom` são escritos à mão:

```json
{
  "id": "u1-l1",
  "title": "Olá!",
  "words": [
    { "en": "hello", "pt": "olá", "emoji": "👋", "acceptEn": ["hi"], "acceptPt": ["oi"] }
  ],
  "sentences": [
    { "en": "Hi, I am Dede.", "pt": "Oi, eu sou a Dede.", "acceptEn": ["Hi, I'm Dede."], "acceptPt": ["Oi, sou a Dede."] }
  ],
  "custom": [
    { "type": "fill", "en": "How ___ you?", "pt": "Como vai você?", "answer": "are", "options": ["are", "is", "am"] },
    { "type": "sequence", "items": ["one", "two", "___"], "answer": "three", "options": ["three", "five", "one"], "hint": "conte" }
  ]
}
```

- Nos exemplos com nomes, use sempre **Denize** ou o apelido **Dede**.
- `acceptEn` e `acceptPt` listam respostas alternativas. A comparação ignora maiúsculas, pontuação e espaços extras, e expande contrações (`I'm` = `I am`). Erros de acento ou de 1 letra são aceitos com um aviso.
- `emoji` é opcional. Sem ele, a palavra não aparece no exercício "escolha o emoji". Evite bandeiras, porque o Windows mostra só as letras.
- Para criar uma nova lição, adicione o JSON e um nó em `data/course.json`.
- Rode `npm test` depois de editar. O teste de conteúdo garante que toda lição gera exercícios válidos.

## Paleta e balanceamento

- **Cores:** `css/tokens.css`. Fundo `#15161b`, cards `#2d2d37`, destaque amarelo `#e5e145`.
- **Balanceamento:** `js/config.js`. XP, moedas, preços, regeneração de corações, metas e tamanhos de sessão.

## Dados do jogador

Tudo fica no navegador (chave `dede:v1` do `localStorage`). Limpar os dados do site apaga o progresso, então use **Perfil → Exportar** para fazer backup e **Importar** para restaurar ou trocar de aparelho.

Para testes automatizados, `localStorage.setItem('dede:debug', '1')` expõe `window.__dede.exercise()` durante a lição.
