--
-- Responsabilidades:
-- - Definir as tabelas utilizadas pelos módulos da aplicação.
-- - Estabelecer relacionamentos e integridade referencial.
-- - Aplicar restrições para proteger a consistência dos dados.
-- - Preservar informações históricas das compras realizadas.
--
-- Organização:
-- - usuarios: contas e permissões de acesso.
-- - categorias: classificação dos produtos.
-- - produtos: catálogo e controle de estoque.
-- - enderecos: endereços cadastrados pelos clientes.
-- - carrinhos: carrinhos de compras dos usuários.
-- - carrinho_itens: produtos adicionados aos carrinhos.
-- - pedidos: compras realizadas pelos clientes.
-- - pedido_itens: produtos e preços históricos das compras.
-- - pedido_status_historico: histórico de alterações dos pedidos.
--
-- Convenções:
-- - Identificadores utilizam INTEGER PRIMARY KEY AUTOINCREMENT.
-- - Datas são armazenadas em UTC no formato ISO do SQLite.
-- - Valores monetários são armazenados em centavos (INTEGER).
-- - Campos booleanos utilizam INTEGER com valores 0 ou 1.
-- - Exclusões lógicas são utilizadas em categorias e produtos.
-- ============================================================


-- ============================================================
-- 1. USUÁRIOS
-- Armazena as contas de clientes e administradores.
-- ============================================================

CREATE TABLE IF NOT EXISTS usuarios (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    nome TEXT NOT NULL
        CHECK (length(trim(nome)) BETWEEN 2 AND 120),

    email TEXT NOT NULL COLLATE NOCASE UNIQUE
        CHECK (length(trim(email)) BETWEEN 5 AND 254),

    -- Armazena exclusivamente o hash da senha, nunca a senha original.
    senha_hash TEXT NOT NULL
        CHECK (length(senha_hash) > 0),

    -- O papel CUSTOMER é atribuído pelo backend no cadastro público.
    papel TEXT NOT NULL DEFAULT 'CUSTOMER'
        CHECK (papel IN ('CUSTOMER', 'ADMIN')),

    -- Permite bloquear uma conta sem excluir seu histórico.
    ativo INTEGER NOT NULL DEFAULT 1
        CHECK (ativo IN (0, 1)),

    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ============================================================
-- 2. CATEGORIAS
-- Armazena as categorias utilizadas na classificação dos produtos.
-- ============================================================

CREATE TABLE IF NOT EXISTS categorias (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    nome TEXT NOT NULL
        CHECK (length(trim(nome)) BETWEEN 2 AND 100),

    descricao TEXT,

    -- Identificador textual utilizado em URLs e consultas.
    slug TEXT NOT NULL COLLATE NOCASE UNIQUE
        CHECK (length(trim(slug)) BETWEEN 2 AND 120),

    -- Categorias inativas deixam de aparecer no catálogo público.
    status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'INACTIVE')),

    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);


-- ============================================================
-- 3. PRODUTOS
-- Armazena o catálogo e as informações de estoque.
-- ============================================================

CREATE TABLE IF NOT EXISTS produtos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    categoria_id INTEGER NOT NULL,

    nome TEXT NOT NULL
        CHECK (length(trim(nome)) BETWEEN 2 AND 150),

    descricao TEXT,

    slug TEXT NOT NULL COLLATE NOCASE UNIQUE
        CHECK (length(trim(slug)) BETWEEN 2 AND 180),

    -- Preço em centavos. Exemplo: R$ 49,90 = 4990.
    preco_centavos INTEGER NOT NULL
        CHECK (preco_centavos > 0),

    -- Quantidade disponível para venda.
    estoque INTEGER NOT NULL DEFAULT 0
        CHECK (estoque >= 0),

    imagem_url TEXT,

    status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'INACTIVE')),

    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Impede a exclusão física de uma categoria que possua produtos.
    FOREIGN KEY (categoria_id)
        REFERENCES categorias(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);


-- ============================================================
-- 4. ENDEREÇOS
-- Armazena os endereços cadastrados pelos clientes.
-- ============================================================

CREATE TABLE IF NOT EXISTS enderecos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    usuario_id INTEGER NOT NULL,

    cep TEXT NOT NULL
        CHECK (length(trim(cep)) BETWEEN 8 AND 10),

    logradouro TEXT NOT NULL
        CHECK (length(trim(logradouro)) BETWEEN 2 AND 180),

    numero TEXT NOT NULL
        CHECK (length(trim(numero)) BETWEEN 1 AND 20),

    complemento TEXT,

    bairro TEXT NOT NULL
        CHECK (length(trim(bairro)) BETWEEN 2 AND 100),

    cidade TEXT NOT NULL
        CHECK (length(trim(cidade)) BETWEEN 2 AND 100),

    estado TEXT NOT NULL
        CHECK (
            length(trim(estado)) = 2
            AND estado = upper(estado)
        ),

    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Cada endereço pertence a um usuário.
    FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);


-- ============================================================
-- 5. CARRINHOS
-- Mantém os carrinhos associados aos usuários autenticados.
-- ============================================================

CREATE TABLE IF NOT EXISTS carrinhos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    usuario_id INTEGER NOT NULL UNIQUE,

    status TEXT NOT NULL DEFAULT 'ACTIVE'
        CHECK (status IN ('ACTIVE', 'CONVERTED', 'ABANDONED')),

    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);


-- ============================================================
-- 6. ITENS DO CARRINHO
-- Relaciona os produtos adicionados a cada carrinho.
-- ============================================================

CREATE TABLE IF NOT EXISTS carrinho_itens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    carrinho_id INTEGER NOT NULL,

    produto_id INTEGER NOT NULL,

    quantidade INTEGER NOT NULL DEFAULT 1
        CHECK (quantidade > 0),

    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    -- Impede a inclusão duplicada do mesmo produto no carrinho.
    UNIQUE (carrinho_id, produto_id),

    FOREIGN KEY (carrinho_id)
        REFERENCES carrinhos(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    -- Produtos não podem ser removidos fisicamente enquanto
    -- estiverem presentes em carrinhos.
    FOREIGN KEY (produto_id)
        REFERENCES produtos(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);


-- ============================================================
-- 7. PEDIDOS
-- Registra as compras realizadas pelos clientes.
-- ============================================================

CREATE TABLE IF NOT EXISTS pedidos (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    usuario_id INTEGER NOT NULL,

    endereco_id INTEGER,

    status TEXT NOT NULL DEFAULT 'PENDING'
        CHECK (
            status IN (
                'PENDING',
                'PAID',
                'PROCESSING',
                'SHIPPED',
                'DELIVERED',
                'CANCELLED'
            )
        ),

    -- Valores financeiros armazenados em centavos.
    subtotal_centavos INTEGER NOT NULL
        CHECK (subtotal_centavos >= 0),

    frete_centavos INTEGER NOT NULL DEFAULT 0
        CHECK (frete_centavos >= 0),

    total_centavos INTEGER NOT NULL
        CHECK (
            total_centavos >= 0
            AND total_centavos = subtotal_centavos + frete_centavos
        ),

    -- Snapshot dos dados do cliente no momento da compra.
    cliente_nome TEXT NOT NULL,

    cliente_email TEXT NOT NULL,

    -- Snapshot do endereço de entrega.
    -- Os dados permanecem disponíveis mesmo que o endereço original
    -- seja posteriormente removido ou alterado.
    endereco_cep TEXT NOT NULL,

    endereco_logradouro TEXT NOT NULL,

    endereco_numero TEXT NOT NULL,

    endereco_complemento TEXT,

    endereco_bairro TEXT NOT NULL,

    endereco_cidade TEXT NOT NULL,

    endereco_estado TEXT NOT NULL,

    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    atualizado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (usuario_id)
        REFERENCES usuarios(id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    -- Preserva o pedido caso o endereço cadastrado seja excluído.
    FOREIGN KEY (endereco_id)
        REFERENCES enderecos(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL
);


-- ============================================================
-- 8. ITENS DOS PEDIDOS
-- Preserva os produtos, quantidades e preços de cada compra.
-- ============================================================

CREATE TABLE IF NOT EXISTS pedido_itens (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    pedido_id INTEGER NOT NULL,

    produto_id INTEGER,

    -- Nome preservado no momento da compra.
    produto_nome TEXT NOT NULL,

    -- Preço unitário histórico em centavos.
    preco_unitario_centavos INTEGER NOT NULL
        CHECK (preco_unitario_centavos > 0),

    quantidade INTEGER NOT NULL
        CHECK (quantidade > 0),

    -- Subtotal histórico do item em centavos.
    subtotal_centavos INTEGER NOT NULL
        CHECK (
            subtotal_centavos > 0
            AND subtotal_centavos = preco_unitario_centavos * quantidade
        ),

    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (pedido_id)
        REFERENCES pedidos(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    -- Mantém os dados históricos mesmo se o produto for removido.
    FOREIGN KEY (produto_id)
        REFERENCES produtos(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL
);


-- ============================================================
-- 9. HISTÓRICO DE STATUS DOS PEDIDOS
-- Registra as alterações de situação realizadas nos pedidos.
-- ============================================================

CREATE TABLE IF NOT EXISTS pedido_status_historico (
    id INTEGER PRIMARY KEY AUTOINCREMENT,

    pedido_id INTEGER NOT NULL,

    status_anterior TEXT,

    status_novo TEXT NOT NULL
        CHECK (
            status_novo IN (
                'PENDING',
                'PAID',
                'PROCESSING',
                'SHIPPED',
                'DELIVERED',
                'CANCELLED'
            )
        ),

    observacao TEXT,

    -- Administrador ou usuário responsável pela alteração.
    alterado_por INTEGER,

    criado_em TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (pedido_id)
        REFERENCES pedidos(id)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    FOREIGN KEY (alterado_por)
        REFERENCES usuarios(id)
        ON UPDATE CASCADE
        ON DELETE SET NULL
);
