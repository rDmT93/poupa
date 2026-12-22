# Poupa: contexto do projeto

Estado a 22 de dezembro de 2026: **fase de design**. A app ainda não começou a ser construída.

**Regra de trabalho: só construir a app quando o Ricardo o disser de forma explícita.** Até lá, só design.

- Mocks (tela editável): https://claude.ai/artifact/C546Ro7YvJRRXUJeHYraY2
- Língua da app e da conversa: português de Portugal.

## 1. A ideia

PWA de orçamento pessoal que responde a uma pergunta: **"Quanto posso gastar hoje?"**. Esse valor chama-se **folga**. O tema visual são aves, e a poupa dá o nome à app por ser ave e verbo.

## 2. Decisões tomadas

- Nome: Poupa. Não é preciso verificar se o nome já existe.
- Tudo é inserido à mão. Não há ligação ao banco nem importação de extratos.
- A app não move dinheiro. As transferências são feitas pela pessoa no banco.
- O registo começa sempre em 0 €, tanto nas despesas como nas entradas. Não se guarda a zero.
- O dia é escolhido numa lista com dias concretos e ano ("Hoje, 22 dez 2026"), com hoje por defeito.
- O botão + serve para despesa, entrada e conta fixa.
- Nos orçamentos só se inserem e editam categorias com limite. Não há botão "Cobrir" nem apagar categoria.
- Gastos a mais no mês descontam-se automaticamente no mês seguinte.
- "Contas certas" tem margem de 1 €, para mais ou para menos.

## 3. Regras de cálculo

**Dinheiro para o mês** = rendimento − contas fixas − objetivos (+ o que passou do mês anterior).

**Folga de hoje** = (dinheiro para o mês − gastos dos dias anteriores) ÷ dias que faltam, contando hoje.

**Ainda podes gastar hoje** = folga de hoje − gastos de hoje. O que se gasta a mais ou a menos reparte-se pelos dias seguintes.

Exemplo dos mocks: 1.450 − 590 − 160 = 700 €; 700 ÷ 31 = 22,58 €. A 22 de dezembro: 480 € gastos antes, 220 € ÷ 10 dias = 22 €; menos 6,60 € de hoje = 15,40 €.

**Contas fixas**
- Valor sempre igual ou variável. Mensais, trimestrais ou anuais, com dia do mês. As não mensais dividem-se pelos meses.
- Nas variáveis, a previsão é a média dos pagamentos anteriores e aparece como "cerca de". Ao criar, podem indicar-se até três faturas. Sugestão feita e não contestada: média dos últimos 12 meses.
- "Já paguei" numa conta de valor igual é um só toque. Numa variável abre um painel para confirmar o valor pago. A diferença ajusta a folga dos dias que faltam e o valor entra na média seguinte.

**Objetivos**
- Dois tipos (revisto pelo Ricardo a 22 dez 2026): poupança e investimento.
- Poupança (ave por defeito: gaio): nome; quanto precisa; já tem poupado; rentabilidade anual prevista (%), opcional (0 ou mais, por exemplo numa conta poupança); até quando (até 5 anos). A app calcula o valor mensal. Tem as 10 aves que ganham cor (cada ave vale 10% do objetivo).
- Investimento (ave por defeito: águia): nome; já tem investido; prestação mensal; rentabilidade anual prevista (%). Não tem valor-alvo nem prazo. A rentabilidade só serve para, no detalhe do objetivo (que se abre ao tocar no objetivo na lista), mexer numa barra até 10 anos e ver quanto se pode vir a ter. Juros compostos, com taxa mensal = (1 + taxa anual)^(1/12) − 1. Sem impostos, comissões nem inflação. Dizer sempre "se a previsão se confirmar".
- Os dois tipos: a mensalidade sai do dinheiro antes da folga e só conta como guardada depois de tocar em "Já guardei" nesse mês, com "Anular". É possível "ignorar a mensalidade do mês" (o valor volta para a folga) e adicionar uma mensalidade ad hoc (valor extra, que também sai do dinheiro do mês).
- Já não há "Atualizar valor" no investimento (decisão por dedução: a nova descrição não o inclui).

**Orçamentos por categoria**
- Barra de gasto com um risco no dia de hoje. Laranja quando o gasto vai mais depressa do que o mês; azul-esverdeado quando vai bem.
- Categorias de exemplo: Compras, Restaurantes, Supermercado, Lazer, Transportes, Casa, Saúde.

**Fim do mês** (aparece na primeira abertura do mês novo)

| Situação | Cor | Ave | Símbolo | O que acontece |
|---|---|---|---|---|
| Sobrou | azul-esverdeado | poupa | + | escolhe passar para o mês seguinte ou pôr num objetivo |
| Contas certas (até 1 €) | azul-céu | guarda-rios | = | o resto passa sozinho para o mês seguinte |
| Passaste | laranja | pega-rabuda | − | desconta no mês seguinte |

Mostra também quantos dias teve cada ave ("4 dias sem gastos").

## 4. As aves

| Ave | Significado | Porquê |
|---|---|---|
| Poupa | dia sem gastos | é ave e é verbo |
| Pardal | gastos pequenos | modesto, vive de migalhas |
| Guarda-rios | dentro da folga | espera e apanha só o que precisa |
| Pega-rabuda | acima da folga | não resiste ao que brilha |
| Cegonha | contas fixas | volta todos os anos ao mesmo ninho |
| Galinha | dinheiro a entrar | a dos ovos de ouro |
| Mocho | orçamentos | vê tudo, mesmo de noite |
| Abelharuco | poupar para um plano (viagem) | chega de África com o bom tempo |
| Gaio | fundo de emergência | enterra bolotas para o inverno |
| Águia | investimento | vê longe e sobe com as correntes |
| Andorinha | movimentos | vai e vem, sempre em movimento (acrescentada a 22 dez 2026, desenhada na app) |

- Calendário nos mocks: 0 € poupa; até 12 € pardal; até à folga guarda-rios; acima pega-rabuda. (Revisto a 22 dez 2026 pelo Ricardo: o limite do pardal é 25 % da folga do dia, não 12 € fixos (a legenda mostra "(25 %)").)
- Ao registar uma despesa, a ave muda enquanto se escreve, a contar com o que já se gastou nesse dia. Com 0 € escrito aparece a poupa. Nas entradas aparece a galinha.
- A legenda completa está no ecrã "As aves", com atalho por baixo do calendário em Hoje e no menu do computador.

## 5. Identidade visual

- Logo: cabeça de poupa com a crista em leque. Versão para fundo claro (marca.svg) e ícone escuro (icone.svg).
- Letra: Bricolage Grotesque 700 nos títulos e valores; Instrument Sans no resto.

| Nome | Cor | Uso |
|---|---|---|
| Crista | #F0975A | destaque, botão +, acima do limite |
| Asa | #241A17 | texto e botões principais |
| Barra | #FFFFFF | cartões |
| Penugem | #FFF8F2 | fundo |
| Céu | #D9E8EC | painéis de informação, dias dentro da folga |
| Canela | #9A4316 | links e seleção |
| Apoio | #3B7C8C e #35717F | barras que vão bem, mês em que sobrou |
| Apoio | #6B5A52, #F3E4D9, #F7B27F | texto secundário, botões secundários, dias acima da folga |

- Além da cor, usar sempre outra pista: ave, símbolo ou forma.
- Contexto: a app começou com azulejos, que foram trocados por aves.

## 6. Ecrãs desenhados (23)

- **Começar:** Começar; lista de contas fixas
- **Dia a dia:** Hoje; botão + (registar); Movimentos; Editar movimento; As aves (legenda)
- **Contas fixas:** lista; Confirmar valor pago; Nova conta fixa; botão + (conta fixa)
- **Orçamentos:** Orçamentos; Editar categoria
- **Objetivos:** lista; Novo objetivo; Novo investimento; Editar objetivo; Atualizar valor
- **Fim do mês:** Sobrou; Contas certas; Passaste
- **Outros:** Hoje no computador; Marca e aves

Os valores são todos inventados. Cada ecrã funciona sozinho em modo Play e não passa dados aos outros.

## 7. Falta desenhar

- Editar ou apagar uma conta fixa
- Definições: rendimento, valor a guardar, cópia de segurança
- Apagar um objetivo
- Resto da versão de computador, e escolha do dia no registo rápido

## 8. Propostas ainda não confirmadas pelo Ricardo

- App só para uma pessoa, sem conta nem palavra-passe
- Dados guardados no aparelho, a funcionar sem internet
- Cópia de segurança que se guarda e repõe
- Telemóvel e computador sem sincronização
- Começar vazia, sem os valores de exemplo

## 9. Perguntas a resolver antes de construir

- Como se calcula o primeiro mês se a app começar a ser usada a meio?
- O ordenado registado como entrada substitui o rendimento previsto, para não contar duas vezes?
- As contas trimestrais e anuais precisam também do mês do próximo pagamento.
- O que acontece a contas não pagas e a objetivos não marcados quando o mês acaba?
- ~~O limite do pardal fica em 12 € fixos ou passa a ser uma parte da folga?~~ Decidido a 22 dez 2026: 25 % da folga do dia.
- Os "160 € a guardar" do ecrã Começar são um total que se divide pelos objetivos. O que fazer com a parte sem objetivo?
- Onde fica alojada a app para se poder instalar no telemóvel?
