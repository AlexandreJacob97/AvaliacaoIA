# Instruções para o GitHub Copilot — Backend do Jão Lanches

## 1. Papel e objetivo

Atue como desenvolvedor backend sênior. Analise este repositório antes de alterar qualquer arquivo e implemente a camada backend do projeto **Jão Lanches**, um protótipo de cardápio digital de uma lanchonete.

O objetivo é disponibilizar uma API para fornecer o catálogo de produtos e receber pedidos, mantendo compatibilidade com a interface existente em HTML, CSS e JavaScript.

Trabalhe diretamente no código deste repositório. Não responda apenas com exemplos ou sugestões: implemente, teste e documente as alterações necessárias.

## 2. Contexto do projeto

O projeto atual é um protótipo front-end sem backend ou serviços externos. Os arquivos principais existentes são:

- `index.html`: estrutura da página, cardápio, carrinho e confirmação.
- `styles.css`: estilos e responsividade.
- `script.js`: catálogo fictício, filtros, carrinho, cálculos e confirmação simulada.
- `spec.md` e `README.md`: especificação e instruções atuais.

O sistema representa uma lanchonete. O cliente deve poder consultar produtos, filtrar categorias, montar um carrinho e enviar um pedido.

### Requisitos funcionais de referência

- **RF01 — Catálogo:** pelo menos seis produtos fictícios, cada um com nome, preço, descrição e categoria.
- **RF02 — Categorias:** pelo menos duas categorias e filtragem por categoria.
- **RF03 — Carrinho:** adicionar produtos ao pedido.
- **RF04 — Quantidades:** aumentar, diminuir e remover itens.
- **RF05 — Cálculos:** calcular subtotais e total conforme preços e quantidades.
- **RF06 — Finalização:** confirmar o pedido e exibir resumo dos itens. A confirmação é simulada; não há pagamento real.
- **RF07 — Responsividade:** preservar o funcionamento em computadores e celulares.
- **RF08 — Validação:** impedir pedidos vazios e apresentar mensagens compreensíveis.

O catálogo atualmente presente em `script.js` contém oito itens fictícios nas categorias Lanches, Porções e Bebidas. Use esses dados como referência inicial, evitando divergências entre o front-end e a API.

## 3. Etapa obrigatória: inspeção antes de implementar

Antes de escrever código:

1. Leia `README.md`, `spec.md`, `index.html`, `script.js` e os demais arquivos relevantes.
2. Verifique se já existe backend, estrutura de servidor, configuração de ambiente, dependências, scripts ou convenções de código.
3. Identifique como o front-end é executado atualmente e quais seletores, estruturas de dados e comportamentos precisam ser preservados.
4. Verifique a versão do Node.js disponível ou declarada no projeto, caso aplicável.
5. Não sobrescreva funcionalidades existentes nem crie uma segunda implementação de regras que já estejam funcionando.
6. Se houver decisões importantes que não possam ser deduzidas do repositório, registre a lacuna e escolha a solução mais simples e coerente, documentando a decisão.

**Prioridade tecnológica:** se já existir backend, continue usando a linguagem, framework, arquitetura e padrão de persistência existentes. Não migre a aplicação sem necessidade. Se não existir backend, utilize Node.js com Express para criar uma API REST. Para persistência local, prefira SQLite, verificando a compatibilidade das dependências com a versão do Node.js do projeto. Não adicione serviços em nuvem.

## 4. Escopo do backend

Implemente somente o necessário para dar suporte ao cardápio e ao registro de pedidos.

### 4.1 Catálogo de produtos

- Disponibilize os produtos por meio da API.
- Cada produto deve possuir, no mínimo: identificador, nome, descrição, preço, categoria e disponibilidade.
- Os preços devem ser números e tratados de forma consistente, evitando erros de ponto flutuante nos cálculos monetários.
- Disponibilize as categorias existentes ou permita obtê-las a partir dos produtos.
- Utilize os oito produtos fictícios já definidos no projeto como carga inicial, preservando seus nomes, descrições, categorias e preços.
- Não permita que uma requisição do cliente altere livremente o preço de um produto.
- Produtos indisponíveis não podem ser incluídos em novos pedidos.

### 4.2 Pedidos

- Crie um endpoint para receber a confirmação de um pedido.
- O corpo da requisição deve conter os identificadores dos produtos e suas respectivas quantidades.
- Valide se a lista de itens foi enviada, se não está vazia, se os produtos existem e estão disponíveis e se as quantidades são números inteiros positivos.
- Recalcule preços, subtotais e total no servidor usando os valores oficiais do catálogo. Nunca confie em preço ou total enviados pelo navegador.
- Armazene no pedido um retrato dos itens confirmados (nome, preço unitário, quantidade e subtotal), para que alterações futuras no catálogo não modifiquem pedidos anteriores.
- Gere um identificador único para o pedido e registre data/hora e total.
- Retorne uma resposta de sucesso com o identificador e o resumo do pedido.
- Em caso de dados inválidos, retorne status HTTP adequado e mensagem objetiva em português.
- Não crie fluxo de pagamento, entrega, cadastro de cliente ou gerenciamento administrativo sem requisito explícito.

### 4.3 Persistência

- Persista produtos e pedidos de forma local e simples, seguindo a tecnologia já adotada pelo projeto.
- Se utilizar SQLite, crie a inicialização do banco e a estrutura de tabelas de forma reproduzível.
- Se utilizar arquivos locais por necessidade de compatibilidade, organize a leitura e gravação para evitar corrupção ou sobrescrita acidental dos dados.
- Inclua dados iniciais fictícios e deixe claro na documentação que são dados de demonstração.
- Não armazene dados pessoais desnecessários.

## 5. Contrato mínimo sugerido da API

Adapte os caminhos somente se já houver um padrão estabelecido no projeto. Caso contrário, implemente:

| Método | Rota | Finalidade |
|---|---|---|
| GET | `/api/health` | Verificar se a API está funcionando |
| GET | `/api/products` | Listar produtos disponíveis |
| GET | `/api/categories` | Listar categorias |
| GET | `/api/products/:id` | Consultar um produto |
| POST | `/api/orders` | Validar, calcular e registrar um pedido |

Exemplo de envio para criação de pedido:

```json
{
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 4, "quantity": 1 }
  ]
}
```

Exemplo ilustrativo de resposta de sucesso (os valores devem ser calculados com base no catálogo real):

```json
{
  "id": "identificador-gerado-pelo-servidor",
  "status": "confirmed",
  "items": [
    {
      "productId": 1,
      "name": "Nome do produto",
      "unitPrice": 24.9,
      "quantity": 2,
      "subtotal": 49.8
    }
  ],
  "total": 49.8,
  "createdAt": "data-hora-gerada-pelo-servidor"
}
```

Ajuste os nomes dos campos de forma consistente entre API e front-end e documente o contrato final.

## 6. Integração com o front-end

- Preserve o visual e a experiência atual.
- Conecte o catálogo à API, se isso for necessário para demonstrar o funcionamento integrado.
- Faça a finalização enviar ao backend somente os identificadores e quantidades dos itens.
- Exiba a confirmação usando os dados retornados pelo servidor, inclusive o total calculado no backend.
- Trate estados de carregamento, erro de conexão, catálogo indisponível e falha ao enviar pedido.
- Evite cliques duplicados durante o envio do pedido.
- Mantenha a validação visual do carrinho vazio.
- Não reescreva toda a interface nem altere estilos sem necessidade.
- Se a integração exigir mudanças em `script.js` ou `index.html`, faça somente as alterações mínimas e explique-as no resumo final.

## 7. Qualidade, segurança e tratamento de erros

- Valide todos os dados recebidos pela API no servidor.
- Use consultas parametrizadas ao acessar o banco de dados.
- Não exponha stack traces, caminhos locais, credenciais ou detalhes internos nas respostas HTTP.
- Configure CORS apenas para as origens locais necessárias ao desenvolvimento; não use configuração permissiva sem justificativa.
- Utilize variáveis de ambiente para configurações que precisem variar entre ambientes. Forneça um arquivo de exemplo sem segredos reais.
- Não inclua senhas, tokens ou chaves no repositório.
- Centralize o tratamento de erros e retorne respostas JSON consistentes.
- Utilize códigos HTTP apropriados (por exemplo: 200, 201, 400, 404 e 500).
- Mantenha o código modular e legível, separando rotas, regras de negócio, persistência e configuração quando isso fizer sentido para o tamanho do projeto.
- Não adicione autenticação, autorização, pagamentos, gateways, serviços de banco em nuvem ou integrações externas.

## 8. Testes automatizados obrigatórios

Crie e execute testes automatizados para, no mínimo:

1. A API de saúde responde corretamente.
2. A listagem de produtos retorna os campos obrigatórios.
3. A listagem de categorias funciona.
4. Um produto inexistente retorna erro adequado.
5. Um pedido válido é registrado.
6. O subtotal e o total são calculados corretamente no servidor.
7. Um pedido sem itens é rejeitado.
8. Uma quantidade zero, negativa, fracionária ou inválida é rejeitada.
9. Um identificador de produto inexistente é rejeitado.
10. Um produto indisponível não pode ser pedido.
11. Preços ou totais manipulados pelo cliente são ignorados ou rejeitados.
12. Falhas inesperadas retornam resposta controlada, sem expor detalhes internos.

Use o framework de testes já existente. Se não houver, escolha uma ferramenta compatível com a stack e adicione comandos claros para executar os testes. Os testes devem usar dados isolados ou banco temporário para não alterar os dados de demonstração.

Não afirme que os testes passaram sem executá-los. Corrija falhas encontradas e execute novamente.

## 9. Documentação e execução

Atualize o `README.md` sem apagar as informações úteis já existentes. Documente:

- Arquitetura e responsabilidades do backend.
- Tecnologias e dependências utilizadas.
- Requisitos para executar o projeto.
- Como instalar dependências.
- Como configurar variáveis de ambiente, se existirem.
- Como inicializar a persistência e os dados fictícios.
- Como iniciar o backend e o front-end.
- Endereços locais e rotas da API.
- Exemplos de requisição e resposta.
- Como executar os testes.
- Limitações conhecidas do protótipo.

Mantenha o `spec.md` coerente com o escopo original. Não transforme requisitos não solicitados em requisitos obrigatórios.

## 10. Restrições explícitas

- Não implementar autenticação ou cadastro/login.
- Não implementar pagamentos reais ou integração com meios de pagamento.
- Não integrar serviços externos, APIs de terceiros ou bancos em nuvem.
- Não adicionar funcionalidades de administração, estoque avançado, entrega ou fidelidade.
- Não substituir o front-end atual por outro framework.
- Não remover os produtos fictícios ou os requisitos já implementados.
- Não inventar regras comerciais que não estejam descritas.
- Não inserir dados pessoais reais.
- Não fazer refatorações amplas que não sejam necessárias para o backend.

## 11. Critérios de aceitação

Considere o trabalho concluído somente quando:

- [ ] O backend inicia localmente seguindo as instruções documentadas.
- [ ] A API disponibiliza os produtos e categorias do cardápio.
- [ ] A API valida e registra pedidos.
- [ ] Os cálculos são realizados no servidor e correspondem aos itens do pedido.
- [ ] Pedidos inválidos ou vazios são rejeitados com mensagens claras.
- [ ] Os pedidos permanecem armazenados após reiniciar o servidor.
- [ ] O front-end continua utilizável e, quando integrado, consome a API corretamente.
- [ ] A interface mantém o comportamento responsivo existente.
- [ ] Os testes automatizados foram executados e seus resultados foram registrados.
- [ ] O README contém instruções suficientes para outra pessoa executar o projeto.

## 12. Forma de trabalho e resposta final

Execute o trabalho nesta ordem:

1. Inspecione o repositório e apresente brevemente a arquitetura encontrada.
2. Identifique lacunas e decisões técnicas necessárias.
3. Implemente o backend e a persistência.
4. Integre o front-end apenas no necessário.
5. Crie e execute os testes automatizados.
6. Atualize a documentação.
7. Revise os arquivos alterados e confirme que não introduziu funcionalidades fora do escopo.

Ao terminar, apresente um resumo contendo:

- O que foi implementado.
- Arquivos criados e modificados.
- Tecnologias e decisões técnicas adotadas.
- Como executar o sistema.
- Como executar os testes.
- Resultado real dos testes (quantidade aprovada/falha).
- Limitações ou pendências que ainda existirem.

**Importante:** não considere uma implementação concluída apenas porque o código foi escrito. Verifique a execução, os testes e a integração com o projeto existente.
