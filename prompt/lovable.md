 Prompt de referência do projeto. O Lovable não lê este arquivo automaticamente:
> ele lê `AGENTS.md` e `CLAUDE.md` na raiz a cada mensagem. Para que estas regras
> valham sozinhas, copie o conteúdo para o `AGENTS.md` da raiz ou cole em
> Project settings → Instructions. Para reconstruir o app do zero, cole este
> arquivo como primeira mensagem de um workspace novo.

Atue como um desenvolvedor front-end sênior, especialista em React, TypeScript,
interfaces responsivas e UX/UI.

Desenvolva **exclusivamente o FRONT-END** de um cardápio digital interativo de hamburgueria
fictícia, com catálogo de itens, filtro por categoria, carrinho lateral, controle de
quantidades e finalização simulada de pedido. Tudo funcional no navegador, com dados
simulados e **sem qualquer dependência de serviços externos**.

---

## 1. Identidade e objetivo

- **Nome:** JãoLanches.
- **O que é:** cardápio digital interativo de uma hamburgueria de bairro.
- **Idioma da interface:** português (BR). Moeda: reais, formato `R$ 0,00`.
- **Problema que resolve:** o cliente vê o cardápio organizado, escolhe itens, acompanha
  o valor do pedido e confirma uma simulação de compra em segundos.
- **Prioridades:** navegação fácil, preços claros, carrinho simples, valores atualizados
  automaticamente, feedback visual em toda ação importante, experiência igual no celular
  e no computador.

## 2. Limites do escopo (não implemente)

Autenticação, cadastro, login, recuperação de senha, banco de dados, Supabase/Lovable
Cloud, Firebase, APIs externas, gateway de pagamento, pagamento real, frete,
rastreio de pedido, painel administrativo, estoque real, envio de e-mails, back-end.

Não invente integrações. Não apresente a simulação como compra real.

## 3. Stack obrigatória

- TanStack Start v1 (React 19) + Vite 7 + Tailwind CSS v4 + shadcn/ui + lucide-react + sonner.
- Uma única rota de conteúdo: `src/routes/index.tsx`. Sem `src/pages`, sem `App.tsx`,
  sem React Router DOM.
- Todo o design (cores, fontes, sombras) vive em `src/styles.css` como tokens semânticos
  em `oklch`. Componentes **nunca** hardcodam cor (`text-white`, `bg-[#...]`).
- Fontes web via `<link>` no `head()` de `src/routes/__root.tsx`, nunca `@import` remoto
  em `src/styles.css`.
- Cálculo monetário em **centavos inteiros**, isolado em funções puras, com testes.

## 4. Estrutura de arquivos

```text
src/
  components/
    MenuCard.tsx          # card de um item do cardápio
    CartPanel.tsx         # drawer lateral do carrinho (Sheet)
    OrderConfirmation.tsx # modal de pedido confirmado (Dialog)
  data/
    menu.ts               # tipos, categorias e itens simulados
  hooks/
    use-cart.ts           # estado do carrinho + persistência em localStorage
  lib/
    cart.ts               # funções puras: addItem, changeQuantity, removeItem,
                          # lineSubtotal, cartTotal, cartCount, formatBRL
  routes/
    __root.tsx            # html, head, fontes, <Toaster />
    index.tsx             # cabeçalho, hero, filtros, grade, rodapé
  test/
    cart.test.ts          # regras do carrinho
```

## 5. Dados simulados

`src/data/menu.ts` exporta `Category`, `MenuItem`, `CATEGORIES` e `MENU`.
Categorias: **Lanches, Porções, Bebidas, Sobremesas**. Dez itens, com `id`, `name`,
`description`, `category`, `priceCents` (inteiro) e `emoji` usado como imagem ilustrativa:

| id | item | R$ | categoria |
|---|---|---|---|
| x-jao | X-Jão da Casa | 34,90 | Lanches |
| x-salada | X-Salada | 24,90 | Lanches |
| x-frango | X-Frango Crocante | 27,90 | Lanches |
| hot-dog | Dogão Prensado | 19,90 | Lanches |
| fritas | Batata Frita | 18,90 | Porções |
| onion | Onion Rings | 21,90 | Porções |
| refri | Refrigerante Lata | 6,90 | Bebidas |
| suco | Suco Natural | 9,90 | Bebidas |
| milkshake | Milkshake | 16,90 | Sobremesas |
| brownie | Brownie com Sorvete | 14,90 | Sobremesas |

## 6. Página (`src/routes/index.tsx`)

**Cabeçalho fixo:** logo (ícone 🍔 em círculo com borda), nome "JãoLanches", menu
"Cardápio / Sobre", botão do carrinho com **contador numérico** da quantidade total.

**Seção de apresentação:** selo "Cardápio digital", título convidativo de alto impacto,
descrição curta da casa, botão "Ver cardápio".

**Filtro de categorias:** botão "Todos" + uma pílula por categoria, com estado ativo
destacado (fundo escuro, texto claro) e `aria-pressed`.

**Grade de cards:** 1 coluna no celular, 2 no tablet, 3 no desktop. Cada card mostra
imagem/emoji, etiqueta da categoria, nome, descrição curta, preço em destaque e botão
"Adicionar ao carrinho".

**Rodapé:** aviso de que os pedidos são simulados, sem pagamento real.

## 7. Carrinho (`CartPanel`, drawer lateral)

Cada linha: nome, preço unitário, quantidade com botões **+** e **−**, subtotal da linha,
botão de remover.

Resumo: quantidade total de itens, subtotal, total em destaque, botão "Finalizar pedido".

Estado vazio: mensagem amigável + botão "Continuar escolhendo".

## 8. Confirmação (`OrderConfirmation`, modal)

Mensagem "Pedido confirmado!", número fictício do pedido (`JL-` + 4 dígitos), tabela com
item / quantidade / unitário / subtotal, total, aviso explícito de simulação e botão
"Voltar ao cardápio".

## 9. Comportamentos

- **Adicionar:** se o item já está no carrinho, soma 1 à quantidade; atualiza contador,
  subtotais e total; mostra toast de sucesso.
- **Quantidades:** mínimo 1; diminuir no mínimo não gera valor inválido; remover exclui a
  linha; tudo recalcula na hora.
- **Cálculo:** `subtotal = preço × quantidade`; `total = soma dos subtotais`; formatação
  `pt-BR`; centavos inteiros para evitar erro de arredondamento.
- **Finalizar:** carrinho vazio ⇒ bloqueia e explica; carrinho com itens ⇒ gera a
  confirmação, limpa o carrinho e fecha o painel.
- **Persistência:** carrinho salvo em `localStorage` (chave `jaolanches-cart`), lido e
  gravado só depois da hidratação. Sem banco de dados.
- **Estados:** inicial, sucesso, vazio, validação/erro, filtro ativo. Sem carregamento
  artificial.

## 10. Acessibilidade

HTML semântico, botões reais, `aria-label` em ações de ícone, `aria-pressed` no filtro,
rótulos no modal e no drawer, foco visível, contraste alto, mensagens compreensíveis,
sem depender só de cor para indicar estado.

## 11. Design

Direção visual: **neo-brutalista apetitosa** — fundo creme claro, contornos grossos,
sombras sólidas deslocadas, cantos bem arredondados, tipografia de display forte
(`Bricolage Grotesque`) com texto corrido em `DM Sans`.

Tokens em `src/styles.css`:

- `--background` creme `oklch(0.97 0.025 85)`, `--foreground` marrom escuro
  `oklch(0.2 0.03 40)`.
- `--primary` vermelho/tomate `oklch(0.56 0.2 30)` (marca, totais, CTA principal).
- `--accent` amarelo mostarda `oklch(0.84 0.16 85)` (botões secundários, badge do carrinho).
- `--secondary` bege de suporte, `--destructive` para remoção.
- `--shadow-brutal: 5px 5px 0 0 var(--foreground)` e `--shadow-brutal-sm`.
- Transições discretas: cards sobem levemente no hover, emoji cresce. Nada exagerado.

Evitar: gradientes roxo/índigo sobre branco, fontes padrão genéricas, layout
herói/nav/footer intercambiável, excesso de informação.

## 12. Critérios de aceite

**Catálogo:** 10 itens com nome, preço, descrição e categoria; filtro por categoria e
"Todos" funcionando; grade consistente.

**Carrinho:** adicionar, aumentar, diminuir, remover; contador correto; subtotais e total
corretos e automáticos.

**Finalização:** confirma um pedido com itens; bloqueia carrinho vazio com mensagem;
resumo bate com os cálculos; volta ao cardápio.

**Técnico:** `src/test/cart.test.ts` cobre quantidade mínima, soma de repetidos,
total em centavos e remoção; build sem erros; app responsivo em celular, tablet e desktop.

## 13. Verificação final

Percorra no navegador: ver catálogo → filtrar categoria → adicionar o mesmo item duas
vezes → ajustar quantidades → conferir subtotal e total → tentar finalizar vazio →
finalizar com itens → ler a confirmação → recarregar a página e ver o carrinho preservado.
