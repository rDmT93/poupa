# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Estado do projeto

Poupa é uma PWA de orçamento pessoal que responde a "Quanto posso gastar hoje?" (esse valor chama-se **folga**). Estado a 22 dez 2026: **projeto base criado, ainda sem funcionalidades** (só a casca de navegação e o módulo de cálculo da folga). O Ricardo autorizou a construção em 22 dez 2026. Cada ecrã novo deve seguir os mocks.

Língua da app e da conversa: português de Portugal.

## Comandos

```powershell
npm run dev        # servidor de desenvolvimento
npm run build      # tsc -b + vite build (gera também o service worker)
npm run lint       # oxlint
npm test           # vitest run
npx vitest run src/calculo/folga.test.ts -t "22 de dezembro"   # um só teste
```

## Stack e arquitetura

Vite + React + TypeScript; PWA com vite-plugin-pwa (config e manifest em `vite.config.ts`); dados locais no aparelho com Dexie/IndexedDB (instalado, ainda não usado); CSS simples com variáveis (tokens em `src/index.css`); letras via `@fontsource-variable` (offline).

- Sem servidor, sem conta e sem sincronização. Telemóvel e computador têm dados separados; a passagem entre aparelhos será por exportar/importar um ficheiro de cópia de segurança (decisão de 22 dez 2026, a reavaliar mais tarde).
- Regras de cálculo ficam em TypeScript puro em `src/calculo/`, com testes que usam os exemplos numéricos abaixo. Valores monetários em **cêntimos inteiros**.
- `src/App.tsx`: casca com barra de separadores em baixo (telemóvel) e menu lateral (≥900 px).
- `src/aves/`: SVGs das aves e da marca; `public/icone.svg`: ícone da PWA (falta PNG 192/512 e apple-touch-icon).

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
- Ao escrever uma despesa a ave muda em tempo real, contando o que já se gastou no dia: 0 € poupa; até 12 € pardal; até à folga guarda-rios; acima pega-rabuda. Entradas mostram a galinha.

## Identidade visual

- Letra: Bricolage Grotesque 700 (títulos e valores); Instrument Sans (resto).
- Cores: Crista #F0975A (destaque, botão +, acima do limite), Asa #241A17 (texto, botões principais), Penugem #FFF8F2 (fundo), Barra #FFFFFF (cartões), Céu #D9E8EC (painéis de informação, dias dentro da folga), Canela #9A4316 (links, seleção), apoio #3B7C8C / #35717F (vai bem, sobrou), #6B5A52 / #F3E4D9 / #F7B27F (texto secundário, botões secundários, dias acima da folga).
- Nunca usar só a cor: acompanhar sempre de ave, símbolo ou forma.
- Tema de aves (a versão inicial com azulejos foi abandonada). Significado de cada ave: tabela em `Poupa contexto.md` secção 4.

## Por decidir

Há propostas por confirmar com o Ricardo (app só para uma pessoa, sem conta, dados no aparelho e offline, cópia de segurança, sem sincronização, começar vazia), ecrãs por desenhar (editar/apagar conta fixa, definições, apagar objetivo, versão de computador completa) e perguntas em aberto (primeiro mês a meio, ordenado vs. rendimento previsto, limite do pardal, onde alojar). Estão em `Poupa contexto.md` secções 7 a 9: não assumir respostas.
