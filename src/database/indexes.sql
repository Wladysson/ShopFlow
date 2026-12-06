-- Responsabilidades:
-- - Criar índices para otimizar consultas frequentes.
-- - Melhorar a velocidade de filtros e ordenações.
-- - Otimizar os relacionamentos utilizados pelos repositórios.
-- - Reduzir o custo de consultas administrativas e relatórios.
--
-- Integrações:
-- - database/schema.sql: define as tabelas e colunas indexadas.
-- - modules/auth/: consultas de identificação de usuários.
-- - modules/usuarios/: listagem e gerenciamento de usuários.
-- - modules/categorias/: consultas e filtros de categorias.
-- - modules/produtos/: catálogo, filtros e pesquisas.
-- - modules/carrinho/: recuperação dos itens do carrinho.
-- - modules/pedidos/: histórico, detalhes e gerenciamento de pedidos.
-- - modules/relatorios/: consultas agregadas e administrativas.
--
-- Convenções:
-- - Todos os índices utilizam CREATE INDEX IF NOT EXISTS.
-- - Índices únicos são utilizados somente quando a regra de negócio
--   exige unicidade.
-- - A criação pressupõe que schema.sql já tenha sido executado.
-- ============================================================


-- ============================================================
-- 1. USUÁRIOS
-- Otimiza autenticação e consultas administrativas.
-- ============================================================

-- A coluna email já possui restrição UNIQUE COLLATE NOCASE
-- no schema.sql, portanto o SQLite cria automaticamente um índice.
-- Não é necessário criar outro índice para o mesmo campo.

-- Otimiza consultas de usuários por papel e situação da conta.
CREATE INDEX IF NOT EXISTS idx_usuarios_papel_ativo
ON usuarios (papel, ativo);


-- ============================================================
-- 2. CATEGORIAS
-- Otimiza consultas de categorias disponíveis no catálogo.
-- ============================================================

-- O campo slug já possui restrição UNIQUE COLLATE NOCASE
-- no schema.sql e, por isso, já possui índice automático.

-- Facilita a listagem de categorias por situação e nome.
CREATE INDEX IF NOT EXISTS idx_categorias_status_nome
ON categorias (status, nome);


-- ============================================================
-- 3. PRODUTOS
-- Otimiza catálogo, filtros e consultas administrativas.
-- ============================================================

-- O campo slug já possui restrição UNIQUE COLLATE NOCASE
-- no schema.sql e não precisa de índice adicional.

-- Otimiza a consulta de produtos pertencentes a uma categoria.
CREATE INDEX IF NOT EXISTS idx_produtos_categoria_status
ON produtos (categoria_id, status);

-- Otimiza a listagem pública de produtos ativos.
CREATE INDEX IF NOT EXISTS idx_produtos_status_nome
ON produtos (status, nome);

-- Facilita consultas administrativas por situação e data de cadastro.
CREATE INDEX IF NOT EXISTS idx_produtos_status_criado
ON produtos (status, criado_em DESC);


-- ============================================================
-- 4. ENDEREÇOS
-- Otimiza a recuperação dos endereços de cada usuário.
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_enderecos_usuario
ON enderecos (usuario_id);


-- ============================================================
-- 5. CARRINHOS
-- Otimiza a consulta dos carrinhos ativos dos usuários.
-- ============================================================

-- usuario_id já possui restrição UNIQUE no schema.sql,
-- portanto o SQLite cria automaticamente um índice para ele.

CREATE INDEX IF NOT EXISTS idx_carrinhos_status_atualizado
ON carrinhos (status, atualizado_em DESC);


-- ============================================================
-- 6. ITENS DO CARRINHO
-- Otimiza a recuperação dos itens de cada carrinho.
-- ============================================================

-- A combinação carrinho_id e produto_id já possui restrição UNIQUE.
-- Essa restrição cria um índice automático para a combinação.

-- Facilita consultas que procuram carrinhos contendo determinado produto.
CREATE INDEX IF NOT EXISTS idx_carrinho_itens_produto
ON carrinho_itens (produto_id);


-- ============================================================
-- 7. PEDIDOS
-- Otimiza histórico de compras e gerenciamento administrativo.
-- ============================================================

-- Recupera rapidamente os pedidos de um usuário.
CREATE INDEX IF NOT EXISTS idx_pedidos_usuario_criado
ON pedidos (usuario_id, criado_em DESC);

-- Facilita filtros administrativos por situação e data.
CREATE INDEX IF NOT EXISTS idx_pedidos_status_criado
ON pedidos (status, criado_em DESC);

-- Otimiza consultas administrativas por data de criação.
CREATE INDEX IF NOT EXISTS idx_pedidos_criado
ON pedidos (criado_em DESC);


-- ============================================================
-- 8. ITENS DOS PEDIDOS
-- Otimiza a recuperação dos produtos de cada pedido.
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_pedido_itens_pedido
ON pedido_itens (pedido_id);

-- Facilita consultas e relatórios de produtos vendidos.
CREATE INDEX IF NOT EXISTS idx_pedido_itens_produto
ON pedido_itens (produto_id);


-- ============================================================
-- 9. HISTÓRICO DE STATUS DOS PEDIDOS
-- Otimiza a consulta da sequência de alterações de cada pedido.
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_pedido_historico_pedido_data
ON pedido_status_historico (pedido_id, criado_em DESC);

-- Facilita auditorias por usuário responsável pelas alterações.
CREATE INDEX IF NOT EXISTS idx_pedido_historico_usuario
ON pedido_status_historico (alterado_por);