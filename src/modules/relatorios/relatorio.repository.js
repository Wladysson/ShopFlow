
/**
 *
 * Responsabilidades:
 * - Executar consultas SQL para os relatórios administrativos.
 * - Consolidar indicadores financeiros e operacionais.
 * - Consultar vendas com filtros de status e período.
 * - Consultar o desempenho dos produtos.
 * - Aplicar paginação diretamente nas consultas SQL.
 *
 * Integrações:
 * - database.js: conexão com o banco SQLite.
 * - relatorio.service.js: camada de negócio que consome os resultados.
 *
 * Segurança:
 * - Todas as consultas utilizam parâmetros preparados.
 * - Os filtros não são concatenados diretamente ao SQL.
 */

import database from '../../config/database.js';

// Status considerados válidos para os indicadores de vendas.
const STATUS_VENDAS_VALIDAS = Object.freeze([
    'PAID',
    'PROCESSING',
    'SHIPPED',
    'DELIVERED',
]);

// Quantidade máxima de unidades em estoque considerada baixa.
const LIMITE_ESTOQUE_BAIXO = 5;

// Consulta consolidada dos indicadores gerais do estabelecimento.
const SQL_RESUMO = `
    SELECT
        (
            SELECT COUNT(*)
            FROM pedidos
            WHERE status != 'CANCELLED'
        ) AS total_pedidos,

        (
            SELECT COUNT(*)
            FROM pedidos
            WHERE status = 'PENDING'
        ) AS pedidos_pendentes,

        (
            SELECT COUNT(*)
            FROM pedidos
            WHERE status = 'CANCELLED'
        ) AS pedidos_cancelados,

        (
            SELECT COUNT(*)
            FROM usuarios
            WHERE papel = 'CUSTOMER'
              AND ativo = 1
        ) AS total_clientes,

        (
            SELECT COUNT(*)
            FROM usuarios
        ) AS total_usuarios,

        (
            SELECT COUNT(*)
            FROM produtos
        ) AS total_produtos,

        (
            SELECT COUNT(*)
            FROM produtos
            WHERE estoque <= ?
              AND status = 'ACTIVE'
        ) AS produtos_estoque_baixo,

        (
            SELECT COALESCE(SUM(total_centavos), 0)
            FROM pedidos
            WHERE status IN (?, ?, ?, ?)
        ) AS receita_total_centavos,

        (
            SELECT COALESCE(SUM(pi.quantidade), 0)
            FROM pedido_itens pi
            INNER JOIN pedidos p
                ON p.id = pi.pedido_id
            WHERE p.status IN (?, ?, ?, ?)
        ) AS quantidade_itens_vendidos
`;

// Consulta base para listar vendas com a quantidade de itens de cada pedido.
const SQL_VENDAS_BASE = `
    SELECT
        p.id,
        p.cliente_nome,
        p.cliente_email,
        p.status,
        p.subtotal_centavos,
        p.frete_centavos,
        p.total_centavos,
        p.criado_em,
        p.atualizado_em,
        COALESCE(SUM(pi.quantidade), 0) AS quantidade_itens
    FROM pedidos p
    LEFT JOIN pedido_itens pi
        ON pi.pedido_id = p.id
`;

// Consulta base para filtrar vendas.
const SQL_VENDAS_FILTROS = `
    WHERE 1 = 1
`;

// Consulta base para o relatório de desempenho dos produtos.
const SQL_PRODUTOS_BASE = `
    SELECT
        pr.id,
        pr.nome,
        pr.categoria_id,
        c.nome AS categoria_nome,
        pr.preco_centavos,
        pr.estoque,
        pr.status,
        COALESCE(SUM(
            CASE
                WHEN p.status IN (?, ?, ?, ?)
                THEN pi.quantidade
                ELSE 0
            END
        ), 0) AS quantidade_vendida,
        COALESCE(SUM(
            CASE
                WHEN p.status IN (?, ?, ?, ?)
                THEN pi.subtotal_centavos
                ELSE 0
            END
        ), 0) AS receita_centavos
    FROM produtos pr
    INNER JOIN categorias c
        ON c.id = pr.categoria_id
    LEFT JOIN pedido_itens pi
        ON pi.produto_id = pr.id
    LEFT JOIN pedidos p
        ON p.id = pi.pedido_id
`;

// Executa a consulta consolidada do resumo administrativo.
function obterResumo() {
    const parametros = [
        LIMITE_ESTOQUE_BAIXO,
        ...STATUS_VENDAS_VALIDAS,
        ...STATUS_VENDAS_VALIDAS,
    ];

    return database.prepare(SQL_RESUMO).get(...parametros);
}

// Monta os filtros dinâmicos do relatório de vendas.
function construirFiltrosVendas(filtros = {}) {
    let sql = SQL_VENDAS_FILTROS;
    const parametros = [];

    // Aplica o filtro de status quando informado.
    if (filtros.status) {
        sql += ' AND p.status = ?';
        parametros.push(filtros.status);
    } else {
        // Por padrão, vendas canceladas não aparecem no relatório.
        sql += " AND p.status != 'CANCELLED'";
    }

    // Filtra a partir da data inicial, incluindo o dia informado.
    if (filtros.dataInicio) {
        sql += ' AND date(p.criado_em) >= date(?)';
        parametros.push(filtros.dataInicio);
    }

    // Filtra até a data final, incluindo o dia informado.
    if (filtros.dataFim) {
        sql += ' AND date(p.criado_em) <= date(?)';
        parametros.push(filtros.dataFim);
    }

    return {
        sql,
        parametros,
    };
}

// Lista as vendas com paginação e filtros aplicados.
function listarVendas({
    dataInicio,
    dataFim,
    status,
    limite,
    offset,
} = {}) {
    const filtros = construirFiltrosVendas({
        dataInicio,
        dataFim,
        status,
    });

    const sql = `
        ${SQL_VENDAS_BASE}
        ${filtros.sql}
        GROUP BY p.id
        ORDER BY p.criado_em DESC, p.id DESC
        LIMIT ?
        OFFSET ?
    `;

    return database
        .prepare(sql)
        .all(...filtros.parametros, limite, offset);
}

// Conta as vendas para os metadados da paginação.
function contarVendas({ dataInicio, dataFim, status } = {}) {
    const filtros = construirFiltrosVendas({
        dataInicio,
        dataFim,
        status,
    });

    const sql = `
        SELECT COUNT(*) AS total
        FROM pedidos p
        ${filtros.sql}
    `;

    return database.prepare(sql).get(...filtros.parametros).total;
}

// Monta os filtros dinâmicos do relatório de produtos.
function construirFiltrosProdutos(filtros = {}) {
    let sql = ' WHERE 1 = 1';
    const parametros = [];

    // Pesquisa por nome do produto ou categoria.
    if (filtros.busca) {
        sql += `
            AND (
                pr.nome LIKE ?
                OR c.nome LIKE ?
            )
        `;

        const termo = `%${filtros.busca}%`;

        parametros.push(termo, termo);
    }

    // Limita os resultados a uma categoria específica.
    if (filtros.categoriaId) {
        sql += ' AND pr.categoria_id = ?';
        parametros.push(filtros.categoriaId);
    }

    return {
        sql,
        parametros,
    };
}

// Lista os produtos com indicadores de vendas e paginação.
function listarProdutos({
    busca,
    categoriaId,
    limite,
    offset,
} = {}) {
    const filtros = construirFiltrosProdutos({
        busca,
        categoriaId,
    });

    const parametrosStatus = [
        ...STATUS_VENDAS_VALIDAS,
        ...STATUS_VENDAS_VALIDAS,
    ];

    const sql = `
        ${SQL_PRODUTOS_BASE}
        ${filtros.sql}
        GROUP BY pr.id
        ORDER BY quantidade_vendida DESC, pr.nome ASC
        LIMIT ?
        OFFSET ?
    `;

    return database
        .prepare(sql)
        .all(...parametrosStatus, ...filtros.parametros, limite, offset);
}

// Conta os produtos correspondentes aos filtros da consulta.
function contarProdutos({ busca, categoriaId } = {}) {
    const filtros = construirFiltrosProdutos({
        busca,
        categoriaId,
    });

    const sql = `
        SELECT COUNT(*) AS total
        FROM produtos pr
        INNER JOIN categorias c
            ON c.id = pr.categoria_id
        ${filtros.sql}
    `;

    return database.prepare(sql).get(...filtros.parametros).total;
}

// Exporta as operações de persistência utilizadas pelo serviço.
export {
    obterResumo,
    listarVendas,
    contarVendas,
    listarProdutos,
    contarProdutos,
};

export default {
    obterResumo,
    listarVendas,
    contarVendas,
    listarProdutos,
    contarProdutos,
};
