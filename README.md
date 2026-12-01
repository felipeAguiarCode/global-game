# Global Adventures — inglês com a Teacher Dede

Web app de **English 4 Tech**: inglês A1 e A2 para o dia a dia de devs brasileiros (dailies, reuniões, código, bugs, deploys, prazos, code review, incidentes, roadmap e entrevistas), no estilo dos apps de idiomas gamificados: caminho de lições, streak, quests, corações, moedas e vários tipos de exercício. A **Teacher Dede, do DIO Global**, acompanha você em cada passo, sempre animada.

- **HTML, CSS e JavaScript puros**: sem framework, sem build, sem dependências.
- **Sem backend**: o progresso fica no `localStorage` do navegador, com backup em arquivo `.json`.
- **Feito para o GitHub Pages**: tudo usa caminhos relativos e rotas por hash (`#/learn`).

## Funcionalidades

| | |
|---|---|
| **Learn path** | 2 seções com 5 unidades cada. **Seção 1 (A1):** Primeiro dia no time, Daily standup, Reuniões e calls, Código/bugs/deploy e Agenda e prazos. **Seção 2 (A2):** Retrospectiva da sprint (passado), Code review (sugestões e comparativos), Incidentes em produção, Planejamento e roadmap (futuro) e Entrevista em inglês (present perfect). Cada unidade tem 4 lições, 1 baú e 1 revisão. Desbloqueio linear: a Seção 2 abre quando a 1 termina. |
| **Exercícios** | Múltipla escolha (EN↔PT), montar frase com blocos, pares, completar a lacuna, digitar a resposta, sequência lógica, escuta (voz do navegador) e escolher o emoji. |
| **Lição** | 10 exercícios sorteados de um leque grande por lição (11+ palavras, 14+ frases e 7+ itens escritos à mão na Seção 1; 16+, 24+ e 12+ na Seção 2, incluindo situações do dia a dia). O sorteio lembra o que caiu nas 2 últimas sessões de cada lição, revisão e prática e puxa primeiro o que ainda não apareceu. Errou, a questão volta no fim. Combo de acertos seguidos, sons e atalhos de teclado. A Dede reage a cada resposta. |
| **Streak** | Sobe quando você bate a meta diária de XP (10/20/30/50). Streak freeze protege 1 dia perdido. |
| **Corações** | 5 corações. Cada erro custa 1, e eles regeneram 1 a cada 15 min. Praticar devolve 1, e a Loja recarrega tudo. |
| **Quests** | 3 diárias (fácil, média e difícil) que pagam moedas, mais um desafio mensal que dá medalha. |
| **Praticar** | Revisa primeiro o que você errou. Não gasta corações. |
| **Word Rush** | Mini-game: as palavras caem por 3 pistas, passando pelas zonas verde (×3), amarela (×2) e vermelha (×1). Você digita a tradução e aperta Enter, e quanto antes digitar, maior o multiplicador. Tem 3 dificuldades (velocidade e tamanho das zonas), 3 vidas, combo, recorde por dificuldade, e o XP entra na meta diária. O pacote tem ~1.090 palavras e expressões de escritório e vida de dev (mais de 250 por tema) (`data/rush-words.json`), em 4 temas: Escritório, Código, Reuniões e Carreira (ou Tudo). Palavras com a mesma tradução valem umas pelas outras ("resposta" aceita reply, answer ou response), e o sorteio puxa primeiro as palavras que não caíram nas 2 últimas partidas. A Dede reage a cada zona, ao combo de 5, a palavras perdidas, a algo digitado que não existe e à última vida. |
| **Bug Hunt** | Mini-game de code review de inglês: cada frase tem uma palavra errada (o bug), com a tradução do que a pessoa quis dizer. Toque no bug antes do tempo acabar, escolha a correção entre 3 opções e a Dede explica a regra num diff (− errado / + certo). Achar rápido vale ×3, ×2 ou ×1 (mesmas zonas do Word Rush), com combo, 3 vidas, 3 dificuldades (20 s/8 frases, 13 s/10, 8 s/12), recorde por dificuldade e XP na meta diária. No fim, a lista "Para revisar" mostra os bugs que escaparam. As ~640 frases (mais de 150 por tema) ficam em `data/bug-hunt.json`, em 4 temas com os erros mais comuns de brasileiros: Gramática, Falsos cognatos, Preposições e Inglês de dev (com traduções literais tipo "roll the tests", grafia de PR/Slack e termos de dev trocados). O sorteio evita as frases das 2 últimas partidas. |
| **Perfil** | Recordes, gráfico de XP de 7 dias, calendário de streak, medalhas, meta, som, exportar, importar e resetar. |
| **Home** | Dashboard com o streak em destaque, a Teacher Dede, a caixa para continuar o **English 4 Tech** e os exercícios feitos. O logo leva para cá. |
| **Splash** | Símbolo do DIO Global animado com "a tool from DIO Global" na abertura do app. |
| **Convite English 4 Tech** | De tempos em tempos, ao fim de uma lição, revisão, prática, Word Rush, baú ou streak, abre um modal com a Dede, uma frase motivacional e um botão para continuar no [English 4 Tech](https://web.dio.me/english-4-tech). São 14 variações. A regra fica em `js/core/promo.js`: o primeiro convite vem depois da 2ª atividade e os seguintes a cada 3, com pelo menos 6 min entre eles e no máximo 4 por dia. Revisão, streak e recorde furam a contagem. |
| **Menu** | Recolhível no desktop (vira um menu hambúrguer), e o link **English 4 Tech** abre o curso da DIO em nova aba. |

## Teacher Dede

As 144 poses vêm de quatro spritesheets 6×6 com fundo magenta: `assets/character/dede.png`, `dede-2.png`, `dede-3.png` (poses com objetos) e `dede-4.png` (vida de dev: terminal, pato de borracha, conflito de merge, deploy, hotfix, banco de dados, acessibilidade…). Elas são recortadas para `assets/character/sprites/*.webp` com fundo transparente. O recorte separa cada sprite por ilha de pixels, então braços que passam da célula não são cortados, e todas as poses usam o mesmo enquadramento para se misturarem nas animações quadro a quadro:

```bash
pip install pillow numpy
python tools/cut_sprites.py            # recorta de novo (opcional: caminho para salvar uma prévia)
```

Cada situação do app (boas-vindas, acerto, erro, combo, fim da lição, sem corações…) tem pose ou animação quadro a quadro, movimento, efeitos e entrada próprios, definidos em `SCENES` (`js/ui/dede.js`):

- **Atividades:** todo exercício tem a Dede em cena, com um balão de fala: o enunciado, a dica ou um incentivo. Ela fica pensativa enquanto você responde e reage no mesmo lugar quando você verifica. Por tipo:
  - emoji: binóculo e lupa;
  - lacuna: escrevendo e lendo;
  - sequência: pensando até ter a ideia;
  - pares: videogame e malabares;
  - escuta: pedindo silêncio e tocando gaita, com ondas de som.
- **Unidades não iniciadas:** cada unidade bloqueada tem sua cena:
  - daily: café e anotações;
  - reuniões: cantando no microfone;
  - código: lupa e cabo embolado;
  - prazos: trena e bússola.
- **Módulos:** o banner de cada unidade tem uma cena com as poses de dev (laptop e terminal, kanban, review, deploy, monitoramento…), e o popover de cada lição traz uma animação própria ligada ao tema dela.

Os efeitos visuais ficam em `css/dede.css`:

- **27 movimentos:** flutuar e virar como papel, balançar, pulinhos, quicar, pirueta, giro, andar, correr e rastejar virando nas pontas, tremer, coração batendo, deriva, esvoaçar, concordar, rebolado, cadeira de balanço, estrela no ar, dobrar papel, papel ao vento, flexão, surgir do chão, tomar um gole, quique de ioiô, chacoalhar, digitando, decolar e pânico.
- **29 efeitos:** faíscas, estrelas, corações, chuva, neve, `?`, `!`, lâmpada, notas, poeira, brasas, Zzz, confete, raios, brilho recortado, letras, folhas voando, vapor, código, suor, ✕, ✓, linhas de velocidade, ondas de som, pixels, bolhas de sabão, zeros e uns, engrenagens e fogo.
- **Entradas:** papel virando, cair do alto, livro pop-up e giro.

A galeria em **`#/dede`** (Perfil → Animações da Teacher Dede) mostra todas as combinações e a vitrine dos convites.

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
    { "type": "sequence", "items": ["one", "two", "___"], "answer": "three", "options": ["three", "five", "one"], "hint": "conte" },
    { "type": "mc", "instruction": "Qual é a melhor resposta?", "prompt": "How are you?", "promptLang": "en", "optionLang": "en", "answer": "I'm fine, thanks!", "options": ["I'm fine, thanks!", "I'm a developer.", "See you tomorrow!"] }
  ]
}
```

- Cada sessão usa só uma parte do conteúdo, então quanto maior o leque, menos a lição se repete. O teste de conteúdo exige pelo menos 11 palavras, 14 frases e 7 itens em `custom` (2+ do tipo `mc`) por lição.
- Acrescente frases e itens `custom` **no fim** das listas: as chaves deles são pela posição (`s:u1-l1:3`) e ficam salvas nos erros de quem já jogou.
- No `mc`, use `promptLang: "en"` quando o enunciado estiver em inglês (ele é lido em voz alta) e `"pt"` quando descrever uma situação em português.

- Nos exemplos com nomes, use sempre **Denize** ou o apelido **Dede**.
- `acceptEn` e `acceptPt` listam respostas alternativas. A comparação ignora maiúsculas, pontuação e espaços extras, expande contrações (`I'm` = `I am`) e trata números por extenso como algarismos (`three` = `3`, `três` = `3`). Erros de acento ou de 1 letra são aceitos com um aviso.
- `emoji` é opcional. Sem ele, a palavra não aparece no exercício "escolha o emoji". Evite bandeiras, porque o Windows mostra só as letras.
- Para criar uma nova lição, adicione o JSON e um nó em `data/course.json`.
- Bug Hunt (`data/bug-hunt.json`): cada item tem `text` (a frase com o erro), `bug` (a palavra errada, que aparece uma vez só), `fix` (uma palavra que conserta a frase sozinha), `options` (3 palavras, com o `fix` e sem o `bug`), `pt` (tradução da frase corrigida) e `why` (explicação curta). O teste exige pelo menos 150 frases por tema.
- Rode `npm test` depois de editar. O teste de conteúdo garante que toda lição gera exercícios válidos.

## Paleta e balanceamento

- **Cores:** `css/tokens.css`. Fundo `#15161b`, cards `#2d2d37`, destaque amarelo `#e5e145`.
- **Balanceamento:** `js/config.js`. XP, moedas, preços, regeneração de corações, metas e tamanhos de sessão.

## Dados do jogador

Tudo fica no navegador (chave `dede:v1` do `localStorage`). Limpar os dados do site apaga o progresso, então use **Perfil → Exportar** para fazer backup e **Importar** para restaurar ou trocar de aparelho.

Para testes automatizados, `localStorage.setItem('dede:debug', '1')` expõe `window.__dede.exercise()` durante a lição.
