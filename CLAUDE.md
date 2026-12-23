# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado do projeto

Poupa é uma PWA de orçamento pessoal que responde a "Quanto posso gastar hoje?" (esse valor chama-se **folga**). Estado a 22 dez 2026: **passos 1 a 9 feitos: Começar, botão + (registar), Hoje, Movimentos (lista, editar, apagar com Anular), Definições (rendimento e cópia de segurança), Contas fixas, Objetivos, Orçamentos e Fim do mês; falta a versão de computador completa**. O Ricardo autorizou a construção em 22 dez 2026. Cada ecrã novo deve seguir os mocks.

Língua da app e da conversa: português de Portugal.

## Comandos

```powershell
npm run dev        # servidor de desenvolvimento
npm run build      # tsc -b + vite build (gera também o service worker)
npm run lint       # oxlint
npm test           # vitest run
npx vitest run src/calc/allowance.test.ts -t "22 December"   # um só teste
```

## Stack e arquitetura

**Convenção: o código (nomes, comentários, testes, mensagens de commit) é em inglês; só o texto visível na app é em português de Portugal.** "Folga" = `allowance`.

Vite + React + TypeScript; PWA com vite-plugin-pwa (config e manifest em `vite.config.ts`); dados locais no aparelho com Dexie/IndexedDB (tabelas `transactions` e `settings` em `src/data/`); CSS simples com variáveis (tokens em `src/index.css`); letras via `@fontsource-variable` (offline).

- Sem servidor, sem conta e sem sincronização. Telemóvel e computador têm dados separados; a passagem entre aparelhos será por exportar/importar um ficheiro de cópia de segurança (decisão de 22 dez 2026, a reavaliar mais tarde).
- Regras de cálculo ficam em TypeScript puro em `src/calc/` (`allowance`, `money`, `dates`), com testes que usam os exemplos numéricos abaixo. Valores monetários em **cêntimos inteiros**.
- Registar (`screens/Register`): o teclado, o impacto na folga e a ave são calculados em `calc/budget.ts` (`previewRegistration`, `birdFor`) e `calc/keypad.ts`. Texto em português em `src/text/pt.ts`; categorias em `data/categories.ts` (ids em inglês). Regra assumida: um movimento da categoria `salary` substitui o rendimento previsto do mês, as outras entradas somam. 
- Hoje (`screens/Today`): `todaySummary` e `calendarDays` em `calc/budget.ts`. O App lê os movimentos do mês com `useLiveQuery` (dexie-react-hooks), por isso os ecrãs atualizam sozinhos quando se guarda algo. Dias anteriores a `startDate` aparecem sem ave ("antes de começares"). O calendário tem setas ‹ › para ver meses anteriores (`baseFor` e `earliestMonth` vêm do App): só recua até ao mês mais antigo com registos (a data de início, o primeiro movimento, pagamento de conta ou depósito); nos meses passados a ave e a cor de cada dia usam o dinheiro desse mês (com o que transitou), e o cartão de cima continua a ser o de hoje. O link "O que significa cada ave" abre `screens/Birds` (legenda completa, por cima da casca; o menu lateral do computador ainda não tem o atalho).
- Movimentos (`screens/Movements`, `screens/EditTransaction`): lista por dia (`calc/groups.ts`) com separadores Tudo (abre por defeito: despesas, entradas, pagamentos de contas fixas e depósitos em objetivos misturados, do dia mais recente para o mais antigo; cada linha mostra o tipo por baixo do nome e a ave do tipo à direita), Dia a dia, Contas (pagamentos de contas fixas), Objetivos (depósitos, com `depositDate`; um mês ignorado não é movimento) e Entradas. O cabeçalho tem a andorinha (`birds/swallow.svg`, desenhada por nós, não vem do pacote de design). Editar abre uma folha com descrição (`note`), valor, categoria e dia; apagar mostra "Anular" durante 6 s (`restoreTransaction` repõe o mesmo id).
- Definições (`screens/Settings`, ícone de roda dentada no cabeçalho de Hoje; não tem mock): editar o rendimento, a cópia de segurança e "Apagar tudo" (`resetAllData` em `data/backup.ts` limpa todas as tabelas Dexie, `db.tables`, depois de uma confirmação; o App volta a mostrar o Começar). Ao acrescentar uma tabela, o reset apanha-a sozinho. A cópia é um JSON (`calc/backup.ts`: formato versão 1, `parseBackup` valida tudo e descarta campos desconhecidos) e `data/backup.ts` repõe numa só transação Dexie, substituindo todos os dados. Formato versão 7 (inclui `bills`, `payments`, `goals`, `deposits` com `kind` e `date`, `budgets` e `closings`); as versões 1 a 6 ainda são aceites. Quem alterar o esquema dos dados deve atualizar o formato da cópia (e a `version` se deixar de ser compatível).
- Contas fixas (`screens/FixedBills`, `BillForm`, `ConfirmPayment`; `calc/bills.ts`; tabelas Dexie `bills` e `payments`, esquema versão 2): cada conta é fixa ou variável, mensal/trimestral/anual com dia (e mês para as não mensais, assumido por mim: ver Por decidir). A reserva mensal = previsão ÷ meses do período; ao pagar, a diferença para a previsão entra no mês. Previsão de variáveis = média dos últimos 12 valores (faturas iniciais + pagamentos). O formulário de nova conta também está na 3.ª aba do botão +. "Já paguei" nas fixas é um toque; nas variáveis abre a confirmação do valor. Contas a chegar aparecem em Hoje.
- Objetivos (`screens/Goals`, `GoalForm`, `GoalDetail`, `GoalSheets`; `calc/goals.ts`; tabelas `goals` e `deposits`, esquema versão 3): dois tipos com ave própria (`GoalBirdId`, imagens em `goalBirdImages`, separado de `BirdId` porque o Registar percorre as aves do dia a dia). **Poupança** (gaio por defeito): quanto precisa, já tem, rentabilidade opcional, até 5 anos; o mensal calcula-se (`monthlyNeeded`) e fica guardado no objetivo; 10 aves = 10% cada. **Investimento** (águia por defeito): já tem investido, prestação mensal e rentabilidade, sem alvo (`target` = 0; o "já tem investido" é `saved` = `invested`, editável em Editar); a projeção até 10 anos (`projectInvestment`) só existe no detalhe, que se abre ao tocar no objetivo. Cada mês um objetivo tem no máximo um registo "regular" (`Deposit.date` = dia em que foi feito, registos antigos só têm o mês e contam como dia 1; `Deposit.kind` = `monthly`, ou `skip` = mês ignorado, com valor 0; registos antigos sem `kind` são `monthly`) e quantos `extra` se quiser. `goalsReserve` = mensal (0 se ignorado, ou se a poupança já foi atingida e não tem depósito) + extras do mês, por isso ignorar devolve o valor à folga e um extra tira-o. `data/goals.ts`: "Já guardei" / extra somam ao guardado, `undoEntry` desfaz exatamente o que o registo somou. Datas de chegada: depósitos ao fim de cada mês, o deste mês conta se ainda não foi tratado (feito ou ignorado).
- Orçamentos (`screens/Budgets`; `calc/budgets.ts`; tabela `budgets`, esquema versão 4): limite mensal por categoria de despesa. O gasto vem dos movimentos do mês com essa categoria; a barra tem um risco no dia de hoje e fica laranja quando o gasto vai mais depressa do que o mês (gasto/limite > dia/dias do mês), sempre acompanhada de texto. Escrever um nome igual a uma categoria de origem (ignora maiúsculas e acentos) liga a essa categoria; qualquer outro cria uma categoria própria (`custom-…`), que passa a aparecer no Registar e no Editar movimento (`expenseCategoriesFor`). Categorias de origem não se renomeiam; não há apagar. Os orçamentos não alteram a folga.
- Fim do mês (`screens/MonthEnd`; `calc/monthEnd.ts`; tabela `closings`, chave = mês `YYYY-MM`, esquema versão 5): na primeira abertura depois de um mês acabar, o App mostra o ecrã do mês mais antigo ainda por fechar (`pendingMonths`, a partir do mês de `startDate`) antes da casca; confirmar grava um `MonthClosing` e passa ao seguinte. Resultado = dinheiro do mês − gasto: acima de 1 € **Sobrou** (escolhe-se passar para o mês seguinte ou pôr num objetivo, e o objetivo recebe o valor em `closeMonth`), até 1 € para um lado ou outro **Contas certas** (o resto passa sozinho) e abaixo de −1 € **Passaste** (desconta no mês seguinte). O que passa chama-se `carry` e entra como `MonthBase.carriedOver` no mês seguinte (`carriedInto`). As aves por dia vêm de `calendarDays` com o último dia do mês, só dos dias desde `startDate`.
- Cor do dia (`dayTone` em `screens/Today`, só cores da paleta; o cartão de Hoje e os dias do calendário usam a mesma): Céu até ao limite do pardal, tom do botão secundário (`--button-secondary`) até à folga, e acima da folga vai de um pêssego até à Crista, que atinge ao passar por uma folga inteira.
- Simulação do tempo (`data/simulation.ts`, `calc/dates.ts#setTimeShift`; Definições > Simulação do tempo; **ligada por defeito, por agora**): move o "hoje" para a frente para ver como a app se comporta. Todo o código que usa `todayISO()` (App, Começar, data das entradas em objetivos) segue o dia simulado; o App mostra no topo uma barra com "Avançar um dia" e "Dia real" enquanto estiver ligada. Preferência do aparelho (chaves `timeSimulation` e `timeShiftDays` em `settings`, não vão na cópia de segurança); desligar volta ao dia real. Atenção: o que se grava durante a simulação é real (movimentos com a data simulada, fim do mês confirmado).
- Som: um só interruptor para todos os sons, em Definições > Som (chave `sound` em `settings`; instalações antigas aproveitam a `startupSound` até guardarem a nova; é preferência do aparelho, por isso não vai na cópia de segurança). Há seis sons: o canto da poupa ao abrir (`audio/startup-sound.ts`, XC659749 de Olivier Swift) e o martelar da cegonha-branca ao criar uma conta fixa (formulário de Contas fixas ou 3.ª aba do +; `audio/bill-sound.ts`, `public/sounds/stork.mp3`, XC1103877 de Petter Westberg, só 0,6 s) e, ao guardar um movimento no Registar, o da ave que o ecrã mostra (`audio/bird-sound.ts`, `birdSoundFile`): pardal (`sparrow.mp3`, XC1152146 de Philippe Grange, CC0), guarda-rios (`kingfisher.mp3`, XC903003 de Teet Sirotkin) pega-rabuda (`magpie.mp3`, XC1166972 de Johannes Worona) e galinha nas entradas (`hen.mp3`, XC978471 de Chi-Hsuan Shao); a poupa (0 €) não tem som. `audio/play.ts` toca um ficheiro de `public/sounds` se o interruptor estiver ligado. As gravações são CC BY-NC-SA 4.0 (a do pardal CC0), editadas, de uso só não comercial; os créditos ficam num ecrã à parte (`screens/Credits`, botão "Créditos dos sons" em Definições > Som) e em `public/sounds/CREDITS.md`.
- Atualizações da app instalada: o service worker faz `skipWaiting` e `clientsClaim` (`vite.config.ts`, `registerType: 'autoUpdate'`, `injectRegister: false`) e `src/main.tsx` regista-o com `registerSW` (do `virtual:pwa-register`): procura uma versão nova ao arrancar e sempre que a app volta ao primeiro plano (`visibilitychange`), descarrega-a em segundo plano e recarrega a página sozinha quando o novo service worker assume. Definições mostra no fim "Versão <commit>" (`__APP_VERSION__`, o hash curto do git definido em `vite.config.ts`) para ver o que o aparelho está a correr. O painel do navegador embutido não regista service workers, por isso isto só se testa num navegador normal.
- `src/App.tsx`: se ainda não há `Setup` mostra `screens/Start`; senão a casca com barra de separadores em baixo (telemóvel) e menu lateral (≥900 px). Um ficheiro por ecrã em `src/screens/`.
- `src/birds/`: SVGs das aves (`hoopoe`=poupa, `sparrow`=pardal, `kingfisher`=guarda-rios, `magpie`=pega-rabuda, `stork`=cegonha, `hen`=galinha, `owl`=mocho, `bee-eater`=abelharuco, `jay`=gaio, `eagle`=águia, `swallow`=andorinha: movimentos), `logo.svg` e `icon-dark.svg`; `public/icon.svg`: ícone da PWA; os PNG (`icon-192`, `icon-512`, `icon-maskable-512`, `apple-touch-icon`) são gerados a partir dele e estão no manifest.

## Conteúdo da pasta

- `Poupa contexto.md`: fonte de verdade (decisões, regras de cálculo, aves, identidade visual, ecrãs, perguntas em aberto). Ler antes de qualquer trabalho e mantê-lo atualizado quando as decisões mudarem.
- `Poupa pacote.zip`: ainda não extraído. Contém uma cópia do contexto, `aves/` (SVGs das 10 aves, `marca.svg` para fundo claro e `icone.svg` escuro), `mocks/` (um `*.dc.html` por ecrã, mais `canvas.json`) e `imagens/` (capturas dos ecrãs). Os mocks também existem como tela editável: https://claude.ai/artifact/C546Ro7YvJRRXUJeHYraY2
- Cada mock funciona sozinho em modo Play e não passa dados aos outros. Os valores são inventados.

## Regras de cálculo (comuns a vários ecrãs)

- **Dinheiro para o mês** = rendimento − contas fixas − objetivos (+ o que passou do mês anterior).
- **Folga de hoje** = (dinheiro para o mês − gastos dos dias anteriores) ÷ dias que faltam, contando hoje.
- **Ainda podes gastar hoje** = folga de hoje − gastos de hoje. Excessos ou sobras repartem-se pelos dias seguintes.
- Objetivos saem do dinheiro antes da folga, mas só contam como guardados após "Já guardei" nesse mês (com "Anular"). Investimento usa juros compostos com taxa mensal = (1 + taxa anual)^(1/12) − 1, sem impostos, comissões nem inflação, e diz sempre "se a previsão se confirmar".
- Contas fixas não mensais dividem-se pelos meses. Nas variáveis, a previsão é a média dos pagamentos anteriores ("cerca de"). Confirmar o valor pago ajusta a folga e entra na média.
- Fim do mês: sobrou (poupa, +), contas certas com margem de 1 € (guarda-rios, =), passaste (pega-rabuda, −). Gastos a mais descontam-se automaticamente no mês seguinte.
- Exemplo de verificação: 1.450 − 590 − 160 = 700 €; 700 ÷ 31 = 22,58 €. A 22 dez: (700 − 480) ÷ 10 = 22 €; menos 6,60 € de hoje = 15,40 €.

## Decisões de produto a respeitar

- Tudo inserido à mão: sem ligação ao banco nem importação de extratos. A app não move dinheiro.
- O registo começa sempre em 0 € (despesas e entradas) e não se guarda a zero. O dia escolhe-se numa lista com dias concretos e ano, com hoje por defeito. O botão + serve para despesa, entrada e conta fixa.
- Nos orçamentos só se inserem e editam categorias com limite (sem "Cobrir", sem apagar categoria).
- Ao escrever uma despesa a ave muda em tempo real, contando o que já se gastou no dia: 0 € poupa; até 25 % da folga do dia pardal (`sparrowLimit`, decidido a 22 dez 2026; antes eram 12 € fixos); até à folga guarda-rios; acima pega-rabuda. Entradas mostram a galinha.

## Identidade visual

- Letra: Bricolage Grotesque 700 (títulos e valores); Instrument Sans (resto).
- Cores: Crista #F0975A (destaque, botão +, acima do limite), Asa #241A17 (texto, botões principais), Penugem #FFF8F2 (fundo), Barra #FFFFFF (cartões), Céu #D9E8EC (painéis de informação, dias dentro da folga), Canela #9A4316 (links, seleção), apoio #3B7C8C / #35717F (vai bem, sobrou), #6B5A52 / #F3E4D9 / #F7B27F (texto secundário, botões secundários, dias acima da folga).
- Nunca usar só a cor: acompanhar sempre de ave, símbolo ou forma.
- Tema de aves (a versão inicial com azulejos foi abandonada). Significado de cada ave: tabela em `Poupa contexto.md` secção 4.

## Por decidir

Fim do mês: assumi que contas por pagar e objetivos não marcados no fim do mês não passam para o mês seguinte (o dinheiro reservado deles conta como não gasto no resultado), que o rendimento usado num mês fechado é o atual, e que o primeiro mês, mesmo começado a meio, compara com o dinheiro do mês inteiro (como a folga já faz).

Orçamentos: assumi que não há apagar categorias (já era decisão), que um orçamento é só informativo (não entra na folga) e que o "Restam X de Y" soma só as categorias com orçamento.

Objetivos (revistos a 22 dez 2026): assumi que o "Até quando" conta a partir do mês atual (este mês inclui-se), que o mensal fica fixo depois de criado (só muda ao editar), que uma poupança atingida deixa de reservar dinheiro, que o valor extra ("mensalidade ad hoc") sai do dinheiro do mês como a mensalidade, que o "guardado" só cresce com depósitos (a rentabilidade da poupança só entra no cálculo da data e do mensal, não no valor mostrado) e que o investimento já não tem "Atualizar valor" nem aves de progresso (não tem alvo); "Já tens investido" é o ponto de partida da projeção. Investimentos criados antes desta revisão mantêm o que tinham (o alvo é ignorado). Os "160 € a guardar" do Começar ainda não ligam aos objetivos.

Contas fixas: assumi que contas trimestrais/anuais têm um mês de referência (campo `month`), que o que não foi pago no fim do mês é tratado no passo Fim do mês, e que uma conta com dia já passado fica em "Por pagar".

Há propostas por confirmar com o Ricardo (app só para uma pessoa, sem conta, dados no aparelho e offline, cópia de segurança, sem sincronização, começar vazia), ecrãs por desenhar (editar/apagar conta fixa, definições, apagar objetivo, versão de computador completa) e perguntas em aberto (primeiro mês a meio, ordenado vs. rendimento previsto, onde alojar). Estão em `Poupa contexto.md` secções 7 a 9: não assumir respostas.
