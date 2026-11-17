-- Objetivo:
-- Inserir categorias e produtos iniciais para disponibilizar um catálogo
-- funcional durante o desenvolvimento e os testes da aplicação.
--
-- Responsabilidades:
-- - Cadastrar categorias iniciais da loja.
-- - Cadastrar produtos vinculados às respectivas categorias.
-- - Preservar a integridade referencial entre categorias e produtos.
-- - Permitir a execução repetida sem duplicar registros.
--
-- Segurança e integridade:
-- - Não são cadastrados usuários com senhas fixas.
-- - Os preços são armazenados em centavos, conforme o schema do banco.
-- - Os produtos são cadastrados com estoque e status explícitos.
-- - Os registros existentes não são sobrescritos durante a execução.
--
-- Dependências:
-- - src/database/schema.sql
-- - src/database/indexes.sql
-- =============================================================================


-- =============================================================================
-- 1. CATEGORIAS INICIAIS
-- =============================================================================

-- Cada categoria possui um slug único, utilizado para identificação
-- e consultas sem depender diretamente do nome apresentado ao usuário.

INSERT INTO categorias (
    nome,
    descricao,
    slug,
    status
)
VALUES
    (
        'Eletrônicos',
        'Dispositivos eletrônicos, acessórios e equipamentos tecnológicos.',
        'eletronicos',
        'ACTIVE'
    ),
    (
        'Informática',
        'Computadores, periféricos e acessórios para informática.',
        'informatica',
        'ACTIVE'
    ),
    (
        'Casa e Decoração',
        'Produtos para organização, conforto e decoração de ambientes.',
        'casa-decoracao',
        'ACTIVE'
    ),
    (
        'Moda',
        'Roupas e acessórios para diferentes ocasiões.',
        'moda',
        'ACTIVE'
    ),
    (
        'Esportes',
        'Artigos e acessórios para atividades físicas e esportivas.',
        'esportes',
        'ACTIVE'
    )
ON CONFLICT(slug) DO NOTHING;


-- =============================================================================
-- 2. PRODUTOS INICIAIS
-- =============================================================================

-- Os produtos são associados às categorias por meio do slug.
-- Isso evita depender de IDs fixos e mantém a carga compatível com
-- diferentes instalações do banco de dados.

INSERT INTO produtos (
    categoria_id,
    nome,
    descricao,
    slug,
    preco_centavos,
    estoque,
    imagem_url,
    status
)
SELECT
    categorias.id,
    dados.nome,
    dados.descricao,
    dados.slug,
    dados.preco_centavos,
    dados.estoque,
    dados.imagem_url,
    dados.status
FROM (
    -- -------------------------------------------------------------------------
    -- Eletrônicos
    -- -------------------------------------------------------------------------

    SELECT
        'eletronicos' AS categoria_slug,
        'Fone de Ouvido Bluetooth' AS nome,
        'Fone de ouvido sem fio com conexão Bluetooth e estojo de carregamento.' AS descricao,
        'fone-de-ouvido-bluetooth' AS slug,
        15990 AS preco_centavos,
        25 AS estoque,
        NULL AS imagem_url,
        'ACTIVE' AS status

    UNION ALL

    SELECT
        'eletronicos',
        'Smartwatch Esportivo',
        'Relógio inteligente com monitoramento de atividades e notificações.',
        'smartwatch-esportivo',
        24990,
        18,
        NULL,
        'ACTIVE'

    UNION ALL

    SELECT
        'eletronicos',
        'Caixa de Som Bluetooth',
        'Caixa de som portátil com conexão Bluetooth.',
        'caixa-de-som-bluetooth',
        18990,
        20,
        NULL,
        'ACTIVE'

    -- -------------------------------------------------------------------------
    -- Informática
    -- -------------------------------------------------------------------------

    UNION ALL

    SELECT
        'informatica',
        'Mouse Sem Fio',
        'Mouse óptico sem fio para uso doméstico e profissional.',
        'mouse-sem-fio',
        7990,
        40,
        NULL,
        'ACTIVE'

    UNION ALL

    SELECT
        'informatica',
        'Teclado Mecânico',
        'Teclado mecânico com conexão USB e estrutura resistente.',
        'teclado-mecanico',
        21990,
        15,
        NULL,
        'ACTIVE'

    UNION ALL

    SELECT
        'informatica',
        'Suporte para Notebook',
        'Suporte ergonômico para notebooks com estrutura ajustável.',
        'suporte-para-notebook',
        8990,
        30,
        NULL,
        'ACTIVE'

    -- -------------------------------------------------------------------------
    -- Casa e Decoração
    -- -------------------------------------------------------------------------

    UNION ALL

    SELECT
        'casa-decoracao',
        'Luminária de Mesa',
        'Luminária de mesa para ambientes de estudo e trabalho.',
        'luminaria-de-mesa',
        11990,
        22,
        NULL,
        'ACTIVE'

    UNION ALL

    SELECT
        'casa-decoracao',
        'Organizador Multiuso',
        'Organizador multiuso para facilitar a organização de ambientes.',
        'organizador-multiuso',
        4990,
        35,
        NULL,
        'ACTIVE'

    -- -------------------------------------------------------------------------
    -- Moda
    -- -------------------------------------------------------------------------

    UNION ALL

    SELECT
        'moda',
        'Mochila Casual',
        'Mochila para uso cotidiano com compartimentos internos.',
        'mochila-casual',
        13990,
        20,
        NULL,
        'ACTIVE'

    UNION ALL

    SELECT
        'moda',
        'Camiseta Básica',
        'Camiseta de uso casual com modelagem básica.',
        'camiseta-basica',
        5990,
        50,
        NULL,
        'ACTIVE'

    -- -------------------------------------------------------------------------
    -- Esportes
    -- -------------------------------------------------------------------------

    UNION ALL

    SELECT
        'esportes',
        'Garrafa Esportiva',
        'Garrafa reutilizável para hidratação durante atividades físicas.',
        'garrafa-esportiva',
        3990,
        45,
        NULL,
        'ACTIVE'

    UNION ALL

    SELECT
        'esportes',
        'Colchonete para Exercícios',
        'Colchonete para alongamentos e exercícios físicos.',
        'colchonete-para-exercicios',
        8990,
        16,
        NULL,
        'ACTIVE'

) AS dados
INNER JOIN categorias
    ON categorias.slug = dados.categoria_slug
WHERE 1 = 1
ON CONFLICT(slug) DO NOTHING;


-- =============================================================================
-- 3. VERIFICAÇÃO DA CARGA INICIAL
-- =============================================================================

-- Estas consultas permitem verificar os registros cadastrados após a carga.
-- Não alteram os dados do banco.

SELECT
    id,
    nome,
    slug,
    status
FROM categorias
ORDER BY nome;


SELECT
    produtos.id,
    produtos.nome,
    categorias.nome AS categoria,
    produtos.preco_centavos,
    produtos.estoque,
    produtos.status
FROM produtos
INNER JOIN categorias
    ON categorias.id = produtos.categoria_id
ORDER BY categorias.nome, produtos.nome;
