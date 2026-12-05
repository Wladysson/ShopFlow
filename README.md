# ShopFlow

**Sistema de comércio eletrônico desenvolvido com JavaScript, Node.js, Express e SQLite.**

O ShopFlow é uma aplicação web de comércio eletrônico desenvolvida como projeto acadêmico para a disciplina de desenvolvimento de aplicações web. O sistema permite que usuários naveguem pelo catálogo de produtos, gerenciem seus carrinhos e realizem pedidos, enquanto administradores podem gerenciar recursos da plataforma e acompanhar relatórios.

A aplicação utiliza uma arquitetura monolítica organizada por módulos, separando as responsabilidades de rotas, controladores, serviços, repositórios e validações.

## Sumário

- [Tecnologias utilizadas](#tecnologias-utilizadas)
- [Funcionalidades](#funcionalidades)
- [Arquitetura do projeto](#arquitetura-do-projeto)
- [Pré-requisitos](#pré-requisitos)
- [Instalação](#instalação)
- [Configuração do ambiente](#configuração-do-ambiente)
- [Configuração do banco de dados](#configuração-do-banco-de-dados)
- [Execução da aplicação](#execução-da-aplicação)
- [Estrutura do banco de dados](#estrutura-do-banco-de-dados)
- [API REST](#api-rest)
- [Segurança](#segurança)
- [Scripts disponíveis](#scripts-disponíveis)
- [Considerações finais](#considerações-finais)

## Tecnologias utilizadas

### Backend

- **Node.js:** ambiente de execução JavaScript.
- **Express 5:** framework para construção da API REST.
- **JavaScript:** linguagem utilizada no desenvolvimento da aplicação.
- **better-sqlite3:** integração com o banco de dados SQLite.

### Frontend

- **HTML5:** estrutura das páginas.
- **CSS3:** estilização e responsividade.
- **JavaScript:** interações e comunicação com a API por meio da Fetch API.

### Banco de dados

- **SQLite:** banco de dados relacional.
- **SQL:** criação de tabelas, consultas, relacionamentos e operações transacionais.

### Segurança e ferramentas

- **JWT:** autenticação baseada em tokens.
- **bcrypt:** criptografia de senhas.
- **Helmet:** configuração de cabeçalhos HTTP de segurança.
- **express-rate-limit:** limitação de requisições.
- **CORS:** controle de acesso entre origens.
- **dotenv:** gerenciamento de variáveis de ambiente.
- **ESLint:** análise estática do código.
- **Prettier:** padronização da formatação.

## Funcionalidades

### Área do usuário

- Cadastro de usuários.
- Autenticação e login.
- Gerenciamento de sessão por JWT.
- Consulta e navegação pelo catálogo de produtos.
- Consulta de categorias.
- Visualização dos detalhes dos produtos.
- Adição de produtos ao carrinho.
- Atualização de quantidades.
- Remoção de produtos do carrinho.
- Limpeza do carrinho.
- Cadastro de endereços.
- Finalização de compras.
- Criação e consulta de pedidos.
- Acompanhamento das informações dos pedidos.

### Área administrativa

- Consulta e gerenciamento de usuários.
- Gerenciamento de categorias e produtos.
- Controle de estoque e disponibilidade dos produtos.
- Consulta de pedidos.
- Acompanhamento de informações administrativas.
- Consulta de relatórios de vendas e produtos.
- Visualização de indicadores gerais da aplicação.

### Regras de negócio

- Não é permitido adicionar quantidades inválidas ao carrinho.
- A quantidade solicitada em um pedido não pode ultrapassar o estoque disponível.
- Os valores dos pedidos são calculados no backend.
- O preço utilizado na criação do pedido é obtido a partir dos dados persistidos dos produtos.
- A criação de pedidos utiliza transações para manter a consistência dos dados.
- A atualização do estoque é realizada de forma controlada.
- Os usuários só podem acessar recursos protegidos de acordo com suas permissões.
- As operações administrativas exigem autorização adequada.

## Arquitetura do projeto

O ShopFlow utiliza uma arquitetura monolítica modular. Embora os módulos estejam separados por responsabilidade, todos fazem parte da mesma aplicação Node.js.

A organização interna segue a separação entre:

| Camada | Responsabilidade |
|---|---|
| Routes | Definição dos endpoints e associação com os controladores. |
| Controllers | Recebimento e tratamento das requisições HTTP. |
| Services | Implementação das regras de negócio. |
| Repositories | Comunicação com o banco de dados. |
| Validations | Validação dos dados recebidos pela aplicação. |

### Organização dos módulos

Os principais módulos do backend são:

- **auth:** autenticação, login e gerenciamento de acesso.
- **usuarios:** cadastro, consulta e gerenciamento de usuários.
- **categorias:** gerenciamento das categorias de produtos.
- **produtos:** gerenciamento e consulta do catálogo.
- **carrinho:** operações relacionadas ao carrinho de compras.
- **enderecos:** cadastro e gerenciamento de endereços.
- **pedidos:** criação, consulta e gerenciamento de pedidos.
- **relatorios:** consultas administrativas e indicadores.

## Pré-requisitos

Antes de iniciar, instale:

- Node.js versão 22 ou superior.
- npm, incluído na instalação do Node.js.
- Git.

Verifique as versões instaladas:

```bash
node --version
npm --version
git --version
```

## Instalação

### 1. Clonar o repositório

```bash
git clone https://github.com/Wladysson/ShopFlow.git
```

Acesse a pasta:

```bash
cd ShopFlow
```

### 2. Instalar as dependências

```bash
npm install
```

O comando instala as dependências definidas no `package.json`.

### 3. Configurar as variáveis de ambiente

Crie o arquivo `.env` a partir do modelo disponibilizado:

```bash
cp .env.example .env
```

Gere uma chave segura para o JWT:

```bash
openssl rand -base64 64
```

Copie o resultado e configure a variável `JWT_SECRET` no arquivo `.env`.

## Configuração do ambiente

O arquivo `.env.example` apresenta as variáveis necessárias para executar a aplicação:

```env
NODE_ENV=development
PORT=3000

DATABASE_PATH=./data/shopflow.sqlite

JWT_SECRET=
JWT_EXPIRES_IN=1h

BCRYPT_SALT_ROUNDS=12

CORS_ORIGIN=http://localhost:3000
```

| Variável | Descrição |
|---|---|
| `NODE_ENV` | Ambiente de execução da aplicação. |
| `PORT` | Porta utilizada pelo servidor. |
| `DATABASE_PATH` | Caminho do arquivo do banco SQLite. |
| `JWT_SECRET` | Chave secreta utilizada na assinatura dos tokens JWT. |
| `JWT_EXPIRES_IN` | Tempo de validade dos tokens. |
| `BCRYPT_SALT_ROUNDS` | Número de iterações utilizado pelo bcrypt. |
| `CORS_ORIGIN` | Origem autorizada para requisições CORS. |

**Importante:** o arquivo `.env` contém configurações locais e informações sensíveis. Ele não deve ser enviado ao repositório. Utilize o `.env.example` para documentar as variáveis necessárias.

## Configuração do banco de dados

O ShopFlow utiliza SQLite, portanto não é necessário instalar ou configurar um servidor de banco de dados separado.

O projeto disponibiliza scripts para criação, inicialização e reinicialização do banco.

### 1. Criar o banco de dados

```bash
npm run db:create
```

Esse comando executa o script:

```text
scripts/criar-banco.js
```

O script prepara o banco de dados e aplica a estrutura definida no projeto.

### 2. Popular o banco de dados

```bash
npm run seed
```

Esse comando executa:

```text
scripts/seed.js
```

O processo utiliza os dados definidos em `src/database/seed.sql`.

Atualmente, a carga inicial disponibiliza:

- 5 categorias.
- 12 produtos.

O seed utiliza inserções idempotentes, evitando duplicações de registros quando executado novamente.

Não são criados usuários com senhas fixas. Para utilizar funcionalidades autenticadas, realize o cadastro pela aplicação.

### 3. Criar e popular o banco em um único comando

Também é possível executar as duas etapas anteriores utilizando:

```bash
npm run db:setup
```

Esse comando executa sequencialmente:

```bash
npm run db:create
npm run seed
```

### 4. Reinicializar o banco de dados

Para executar o procedimento de reinicialização disponibilizado pelo projeto:

```bash
npm run db:reset
```

**Atenção:** a reinicialização pode remover os dados existentes. Utilize esse comando somente quando desejar recomeçar o ambiente de desenvolvimento.

## Execução da aplicação

Após instalar as dependências, configurar o `.env` e preparar o banco de dados, inicie o servidor.

### Ambiente de desenvolvimento

```bash
npm run dev
```

### Ambiente de execução

```bash
npm start
```

Com a configuração padrão, o servidor utiliza a porta `3000`.

A API utiliza o prefixo:

```text
/api/v1
```

## Estrutura do banco de dados

O banco de dados possui nove tabelas principais:

| Tabela | Responsabilidade |
|---|---|
| `usuarios` | Armazenamento dos dados dos usuários. |
| `categorias` | Cadastro das categorias de produtos. |
| `produtos` | Cadastro, preços, estoque e situação dos produtos. |
| `enderecos` | Endereços associados aos usuários. |
| `carrinhos` | Carrinhos associados aos usuários. |
| `carrinho_itens` | Produtos e quantidades presentes nos carrinhos. |
| `pedidos` | Registro das compras realizadas. |
| `pedido_itens` | Produtos, quantidades e valores registrados nos pedidos. |
| `pedido_status_historico` | Histórico das alterações de status dos pedidos. |

### Relacionamentos

- Um usuário pode possuir vários endereços.
- Um usuário pode possuir um carrinho.
- Um carrinho pode conter vários produtos.
- Uma categoria pode possuir vários produtos.
- Um usuário pode realizar vários pedidos.
- Um pedido pode conter vários itens.
- Um pedido pode possuir vários registros de histórico de status.

O modelo utiliza chaves primárias, chaves estrangeiras, restrições de integridade e índices para manter a consistência dos dados.

Os valores monetários são armazenados em centavos, evitando problemas de precisão associados ao uso de números decimais em operações financeiras.

## API REST

As rotas da aplicação são organizadas sob o prefixo `/api/v1`.

| Recurso | Método | Endpoint | Responsabilidade |
|---|---|---|---|
| Autenticação | POST | `/api/v1/auth/register` | Cadastro de usuários. |
| Autenticação | POST | `/api/v1/auth/login` | Autenticação de usuários. |
| Autenticação | GET | `/api/v1/auth/me` | Consulta do usuário autenticado. |
| Autenticação | POST | `/api/v1/auth/logout` | Encerramento da sessão. |
| Usuários | GET | `/api/v1/usuarios` | Listagem de usuários. |
| Usuários | GET | `/api/v1/usuarios/:id` | Consulta de usuário por identificador. |
| Usuários | PATCH | `/api/v1/usuarios/:id` | Atualização de dados do usuário. |
| Usuários | PATCH | `/api/v1/usuarios/:id/status` | Alteração do status da conta. |
| Categorias | GET | `/api/v1/categorias` | Listagem de categorias. |
| Categorias | GET | `/api/v1/categorias/:id` | Consulta de categoria por identificador. |
| Categorias | POST | `/api/v1/categorias` | Cadastro de categorias. |
| Categorias | PATCH | `/api/v1/categorias/:id` | Atualização de categorias. |
| Categorias | PATCH | `/api/v1/categorias/:id/status` | Alteração do status da categoria. |
| Produtos | GET | `/api/v1/produtos` | Listagem de produtos. |
| Produtos | GET | `/api/v1/produtos/:id` | Consulta de produto por identificador. |
| Produtos | POST | `/api/v1/produtos` | Cadastro de produtos. |
| Produtos | PATCH | `/api/v1/produtos/:id` | Atualização de produtos. |
| Produtos | PATCH | `/api/v1/produtos/:id/status` | Alteração do status do produto. |
| Carrinho | GET | `/api/v1/carrinho` | Consulta do carrinho do usuário. |
| Carrinho | POST | `/api/v1/carrinho/itens` | Adição de produtos ao carrinho. |
| Carrinho | PATCH | `/api/v1/carrinho/itens/:id` | Atualização da quantidade de um item. |
| Carrinho | DELETE | `/api/v1/carrinho/itens/:id` | Remoção de um item do carrinho. |
| Carrinho | DELETE | `/api/v1/carrinho` | Limpeza do carrinho. |
| Endereços | GET | `/api/v1/enderecos` | Listagem de endereços do usuário. |
| Endereços | GET | `/api/v1/enderecos/:id` | Consulta de endereço por identificador. |
| Endereços | POST | `/api/v1/enderecos` | Cadastro de endereços. |
| Endereços | PATCH | `/api/v1/enderecos/:id` | Atualização de endereços. |
| Endereços | DELETE | `/api/v1/enderecos/:id` | Remoção de endereços. |
| Pedidos | GET | `/api/v1/pedidos` | Listagem de pedidos. |
| Pedidos | GET | `/api/v1/pedidos/:id` | Consulta de pedido por identificador. |
| Pedidos | POST | `/api/v1/pedidos` | Criação de pedidos. |
| Pedidos | PATCH | `/api/v1/pedidos/:id/status` | Atualização do status do pedido. |
| Relatórios | GET | `/api/v1/relatorios/resumo` | Consulta dos indicadores gerais. |
| Relatórios | GET | `/api/v1/relatorios/vendas` | Consulta do relatório de vendas. |
| Relatórios | GET | `/api/v1/relatorios/produtos` | Consulta do desempenho dos produtos. |

**Controle de acesso:**
- **Público:** não exige autenticação.
- **Autenticado:** exige token JWT válido.
- **CUSTOMER:** exige autenticação e papel de cliente.
- **ADMIN:** exige autenticação e papel de administrador.

Os parâmetros `:id` representam identificadores dinâmicos dos recursos. Os endpoints também podem receber parâmetros de consulta para filtros e paginação, conforme as validações de cada módulo.

### Exemplos de consultas

Listar produtos:

```http
GET /api/v1/produtos
```

Consultar categorias:

```http
GET /api/v1/categorias
```

Consultar um produto:

```http
GET /api/v1/produtos/:id
```

Consultar relatórios administrativos:

```http
GET /api/v1/relatorios/resumo
GET /api/v1/relatorios/vendas
GET /api/v1/relatorios/produtos
```

As rotas administrativas de relatórios exigem autenticação e autorização de administrador.

## Segurança

A aplicação implementa mecanismos de segurança em diferentes camadas:

- Autenticação baseada em JWT.
- Senhas armazenadas utilizando bcrypt.
- Autorização baseada em permissões e papéis de usuário.
- Proteção de rotas administrativas.
- Validação dos dados recebidos pela API.
- Consultas SQL parametrizadas.
- Controle de integridade por chaves estrangeiras.
- Transações nas operações críticas de pedidos e estoque.
- Cabeçalhos HTTP de segurança com Helmet.
- Controle de origem das requisições com CORS.
- Limitação de requisições com express-rate-limit.
- Configurações sensíveis mantidas em variáveis de ambiente.

## Scripts disponíveis

Os comandos definidos no `package.json` são:

| Comando | Descrição |
|---|---|
| `npm start` | Inicia o servidor. |
| `npm run dev` | Inicia o servidor em modo de desenvolvimento. |
| `npm run db:create` | Cria e prepara o banco de dados. |
| `npm run seed` | Executa a carga inicial de dados. |
| `npm run db:reset` | Executa a reinicialização do banco. |
| `npm run db:setup` | Executa a criação do banco e o seed. |
| `npm run lint` | Executa a análise estática do código. |
| `npm run format` | Formata os arquivos do projeto. |
| `npm run format:check` | Verifica a formatação dos arquivos. |

## Fluxo recomendado para executar o projeto

Para configurar o ambiente pela primeira vez:

```bash
# 1. Clonar o repositório
git clone https://github.com/Wladysson/ShopFlow.git

# 2. Acessar o projeto
cd ShopFlow

# 3. Instalar as dependências
npm install

# 4. Criar o arquivo de ambiente
cp .env.example .env

# 5. Configurar o JWT_SECRET no arquivo .env

# 6. Criar o banco e executar o seed
npm run db:setup

# 7. Iniciar o servidor
npm run dev
```

Após iniciar a aplicação, realize o cadastro de um usuário para acessar as funcionalidades que exigem autenticação.

## Considerações finais

O ShopFlow foi desenvolvido com foco na aplicação prática dos conceitos de desenvolvimento web, integração entre frontend e backend, persistência relacional, organização modular, segurança e implementação de regras de negócio.

O projeto demonstra a construção de uma aplicação de comércio eletrônico utilizando JavaScript em toda a aplicação, com separação de responsabilidades no backend e comunicação entre as camadas por meio de uma API REST.

---

**Desenvolvido por:** Wladysson Araujo Rodrigues

**Projeto acadêmico — Aplicações Web (AP2)**