# AvaliacaoIA
Avaliação de IA do Renan


Situação-problema
Uma lanchonete deseja modernizar seu atendimento disponibilizando um cardápio digital interativo.

Atualmente, os clientes precisam consultar os produtos diretamente com os atendentes. A empresa deseja uma aplicação web que permita visualizar os produtos disponíveis, selecionar itens e montar um pedido.

Você foi contratado para desenvolver um protótipo funcional dessa solução utilizando ferramentas de inteligência artificial para acelerar o processo.

Requisitos obrigatórios
RF01. Catálogo de produtos

A aplicação deverá apresentar pelo menos seis produtos fictícios, contendo nome, preço, descrição e categoria.

RF02. Categorias

Os produtos deverão estar organizados em pelo menos duas categorias, com possibilidade de filtragem.

RF03. Carrinho de compras

O usuário deverá conseguir adicionar produtos ao carrinho.

RF04. Controle de quantidades

O usuário deverá conseguir aumentar ou diminuir a quantidade dos produtos selecionados e remover itens do carrinho.

RF05. Cálculo automático

A aplicação deverá calcular corretamente os subtotais e o valor total do pedido, considerando preços e quantidades.

RF06. Finalização simulada

O usuário deverá conseguir confirmar o pedido e visualizar uma mensagem de confirmação contendo o resumo dos itens selecionados. Não será necessário implementar pagamentos reais.

RF07. Interface responsiva

A aplicação deverá funcionar adequadamente em computadores e dispositivos móveis.

RF08. Validação

O sistema deverá impedir a confirmação de pedidos vazios e apresentar mensagens compreensíveis ao usuário.

Utilização de inteligência artificial
O aluno deverá utilizar ferramentas de IA em pelo menos três momentos do processo: planejamento, geração ou implementação e validação ou correção.

O código gerado deverá ser analisado e testado antes da entrega.

Entregas
.Aplicação funcional executando localmente ou disponibilizada por um link acessível.
.Repositório GitHub com o código-fonte do projeto.
.Arquivo README.md contendo uma descrição da solução, instruções de execução e ferramentas .utilizadas.
.Registro de pelo menos três prompts utilizados, com breve explicação de sua finalidade.
.Registro dos testes realizados e dos respectivos resultados.

## Jão Lanches — cardápio digital

Protótipo responsivo de cardápio digital, com o front-end e o backend organizados em pastas independentes. O front-end em HTML, CSS e JavaScript consome uma API REST feita com Node.js e Express. O catálogo e os pedidos são armazenados localmente em SQLite; os produtos iniciais são dados fictícios de demonstração.

### Arquitetura

- `backend/server.js`: inicializa o banco e inicia o servidor HTTP.
- `backend/src/app.js`: rotas REST, CORS local, validação e regras de criação dos pedidos.
- `backend/src/database.js`: esquema SQLite, inicialização dos produtos e persistência.
- `backend/src/catalog.js`: dados fictícios iniciais, com preços em centavos.
- `backend/test/api.test.js`: testes automatizados HTTP com um banco temporário isolado.
- `frontend/index.html`, `frontend/styles.css` e `frontend/script.js`: interface integrada à API.
- `frontend/images/`: fotos JPG locais para os oito itens e ilustrações SVG de fallback, usadas no catálogo, carrinho e confirmação.

Os preços são guardados como inteiros em centavos. A API calcula valores oficiais e salva um retrato dos itens no pedido, incluindo nome e preço unitário no momento da confirmação.

### Requisitos e execução

- Node.js 24 recomendado (mínimo declarado: 22.13, com suporte ao `node:sqlite` sem flag experimental).
- npm.

#### Executar tudo junto (recomendado)

```bash
cd backend
npm install
npm start
```

Abra `http://localhost:5500`. O Express do backend serve os arquivos de `frontend/` e a API na mesma origem, sem configuração adicional. O SQLite cria automaticamente `backend/data/jao-lanches.sqlite` e carrega os oito produtos fictícios na primeira inicialização. O módulo `node:sqlite` é experimental no Node.js 24.

#### Executar separadamente

1. Em um terminal, inicie o backend:

   ```bash
   cd backend
   npm install
   npm start
   ```

2. Em outro terminal, sirva a pasta do frontend na porta `5501`:

   ```bash
   cd frontend
   npx --yes http-server . -a 127.0.0.1 -p 5501 -c-1
   ```

3. Abra `http://127.0.0.1:5501`. Nessa porta, o front-end aponta automaticamente para a API em `5500`.

Se alterar a porta do backend ou servir o front-end em outra porta, informe a API pelo parâmetro `apiBaseUrl` (por exemplo, `?apiBaseUrl=http%3A%2F%2F127.0.0.1%3A5600`). A opção `-c-1` desativa o cache do servidor estático durante o desenvolvimento, evitando que o navegador mantenha uma versão antiga do JavaScript. A porta de origem do front-end separado deve continuar `5501`, permitida pela configuração CORS local. O CORS aceita apenas as origens `localhost:5501` e `127.0.0.1:5501` além das requisições same-origin.

Configuração opcional por variáveis de ambiente:

- `PORT`: porta HTTP (padrão `5500`).
- `DATABASE_PATH`: caminho do arquivo SQLite (padrão `backend/data/jao-lanches.sqlite`).

Por exemplo, no PowerShell:

```powershell
$env:PORT = "5600"
$env:DATABASE_PATH = ".\data\desenvolvimento.sqlite"
npm start
```

### API

Todas as respostas da API são JSON. Erros usam o formato `{"error":{"code":"...","message":"..."}}`.

| Método | Rota | Resultado |
|---|---|---|
| `GET` | `/api/health` | Estado da API |
| `GET` | `/api/products` | Produtos disponíveis, com `id`, `name`, `description`, `price`, `category` e `available` |
| `GET` | `/api/categories` | Categorias dos produtos disponíveis |
| `GET` | `/api/products/:id` | Detalhes de um produto disponível |
| `POST` | `/api/orders` | Valida, calcula e registra um pedido |

Exemplo de pedido:

```json
{
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 4, "quantity": 1 }
  ]
}
```

Envie somente identificadores e quantidades. O servidor rejeita pedidos vazios, quantidades inválidas, produtos inexistentes ou indisponíveis e valores monetários enviados pelo cliente. Uma confirmação responde com HTTP `201`, identificador, status, itens com preço unitário e subtotal, total calculado pelo servidor e data/hora ISO 8601.

### Testes

```bash
cd backend
npm test
```

Os testes exercitam a API por HTTP e usam um banco SQLite temporário, removido ao final; não alteram o banco de demonstração.

Última execução: 15 testes aprovados, 0 falhas (`npm test`). No teste manual pelo navegador, catálogo, filtro, quantidades, subtotal, restauração após recarga e confirmação integrada passaram; o pedido de demonstração foi salvo com total de R$ 49,80.

### Funcionalidades e limites

- Catálogo fictício de oito produtos em três categorias, com filtro.
- Fotos demonstrativas baixadas do Unsplash e armazenadas localmente; o site não carrega imagens de terceiros em tempo de execução. Os SVGs locais servem de fallback caso uma foto não esteja disponível. As fotos são referências visuais e podem não corresponder exatamente ao produto servido.
- Carrinho com ajuste de quantidades, remoção, subtotais em centavos e persistência local no navegador (`jaolanches-cart`, somente IDs e quantidades).
- Pedido confirmado pelo backend, com resumo retornado pela API.
- A confirmação deixa claro que é uma simulação; não há pagamento, envio, autenticação, cadastro ou integrações externas.
- O protótipo não oferece operações administrativas para alterar o catálogo.

### Créditos das fotografias

As fotografias abaixo estão disponíveis pela [licença do Unsplash](https://unsplash.com/license). Os arquivos são servidos localmente pela aplicação.

| Produto | Arquivo | Fonte |
| --- | --- | --- |
| Jão Especial | `x-jao-especial.jpg` | [Unsplash](https://images.unsplash.com/photo-1550547660-d9450f859349) |
| Cheddar Duplo | `cheddar-duplo.jpg` | [Unsplash](https://images.unsplash.com/photo-1568901346375-23c9450c58cd) |
| X-Salada | `x-salada.jpg` | [Unsplash](https://images.unsplash.com/photo-1571091718767-18b5b1457add) |
| Batata Crocante | `batata-crocante.jpg` | [Unsplash](https://images.unsplash.com/photo-1630384060421-cb20d0e0649d) |
| Onion Rings | `onion-rings.jpg` | [Unsplash](https://images.unsplash.com/photo-1639024471283-03518883512d) |
| Refrigerante | `refrigerante.jpg` | [Unsplash](https://images.unsplash.com/photo-1624552184280-9e9631bbeee9) |
| Suco Natural | `suco-natural.jpg` | [Unsplash](https://images.unsplash.com/photo-1600271886742-f049cd451bba) |
| Nuggets | `nuggets.jpg` | [Unsplash](https://images.unsplash.com/photo-1619881590738-a111d176d906) |
