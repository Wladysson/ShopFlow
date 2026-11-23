
/*
 * Repositório responsável pela persistência do módulo de produtos.
 *
 * Responsabilidades:
 * - Consultar produtos por identificador e slug.
 * - Listar produtos com filtros e paginação.
 * - Criar produtos.
 * - Atualizar dados cadastrais e estoque.
 * - Alterar o status de ativação.
 *
 * Integrações:
 * - config/database.js: conexão SQLite compartilhada.
 * - errors/erro-conflito.js: conflitos de unicidade.
 *
 * Segurança e integridade:
 * - Utiliza consultas SQL parametrizadas.
 * - Restringe campos dinâmicos de atualização.
 * - Mantém a associação entre produtos e categorias.
 * - Preserva os registros de produtos para manter o histórico de pedidos.
 */

import database from '../../config/database.js';
import ErroConflito from '../../errors/erro-conflito.js';

const CAMPOS_ATUALIZAVEIS = new Set([
    'categoria_id',
    'nome',
    'descricao',
    'slug',
    'preco_centavos',
    'estoque',
    'imagem_url',
]);

// Consulta os dados do produto e sua categoria.
const SQL_PRODUTO = `
    SELECT
        p.id,
        p.categoria_id,
        p.nome,
        p.descricao,
        p.slug,
        p.preco_centavos,
        p.estoque,
        p.imagem_url,
        p.status,
        p.criado_em,
        p.atualizado_em,
        c.nome AS categoria_nome,
        c.slug AS categoria_slug
    FROM produtos p
    INNER JOIN categorias c
        ON c.id = p.categoria_id
`;

// Busca um produto pelo identificador.
function buscarPorId(id) {
    return database
        .prepare(`
            ${SQL_PRODUTO}
            WHERE p.id = ?
            LIMIT 1
        `)
        .get(id);
}

// Busca um produto pelo slug.
function buscarPorSlug(slug) {
    return database
        .prepare(`
            ${SQL_PRODUTO}
            WHERE p.slug = ? COLLATE NOCASE
            LIMIT 1
        `)
        .get(slug);
}

// Monta os filtros da listagem com parâmetros preparados.
function construirFiltros({ busca, categoriaId, status } = {}) {
    const condicoes = [];
    const parametros = [];

    if (busca) {
        condicoes.push('(p.nome LIKE ? OR p.descricao LIKE ?)');
        const termo = `%${busca}%`;

        parametros.push(termo, termo);
    }

    if (categoriaId !== undefined) {
        condicoes.push('p.categoria_id = ?');
        parametros.push(categoriaId);
    }

    if (status) {
        condicoes.push('p.status = ?');
        parametros.push(status);
    }

    return {
        sql: condicoes.length > 0
            ? `WHERE ${condicoes.join(' AND ')}`
            : '',
        parametros,
    };
}

// Lista produtos e retorna o total correspondente aos filtros.
function listar({ busca, categoriaId, status, limite, offset } = {}) {
    const filtros = construirFiltros({
        busca,
        categoriaId,
        status,
    });

    const total = database
        .prepare(`
            SELECT COUNT(*) AS total
            FROM produtos p
            ${filtros.sql}
        `)
        .get(...filtros.parametros).total;

    const produtos = database
        .prepare(`
            ${SQL_PRODUTO}
            ${filtros.sql}
            ORDER BY p.criado_em DESC, p.id DESC
            LIMIT ? OFFSET ?
        `)
        .all(...filtros.parametros, limite, offset);

    return {
        produtos,
        total,
    };
}

// Cria um produto associado a uma categoria.
function criar(dados) {
    try {
        const resultado = database
            .prepare(`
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
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `)
            .run(
                dados.categoria_id,
                dados.nome,
                dados.descricao,
                dados.slug,
                dados.preco_centavos,
                dados.estoque,
                dados.imagem_url,
                dados.status
            );

        return buscarPorId(Number(resultado.lastInsertRowid));
    } catch (erro) {
        if (
            erro.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
            erro.message?.includes('produtos.slug')
        ) {
            throw new ErroConflito(
                'Já existe um produto cadastrado com este slug.'
            );
        }

        throw erro;
    }
}

// Atualiza somente os campos permitidos.
function atualizar(id, dados) {
    const campos = Object.keys(dados);

    if (
        campos.length === 0 ||
        campos.some((campo) => !CAMPOS_ATUALIZAVEIS.has(campo))
    ) {
        throw new TypeError('Os campos informados para atualização são inválidos.');
    }

    const atribuicoes = campos.map((campo) => `${campo} = ?`);
    const valores = campos.map((campo) => dados[campo]);

    atribuicoes.push("atualizado_em = datetime('now')");

    try {
        const resultado = database
            .prepare(`
                UPDATE produtos
                SET ${atribuicoes.join(', ')}
                WHERE id = ?
            `)
            .run(...valores, id);

        if (resultado.changes === 0) {
            return null;
        }

        return buscarPorId(id);
    } catch (erro) {
        if (
            erro.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
            erro.message?.includes('produtos.slug')
        ) {
            throw new ErroConflito(
                'Já existe um produto cadastrado com este slug.'
            );
        }

        throw erro;
    }
}

// Altera o status sem excluir o produto.
function alterarStatus(id, status) {
    const resultado = database
        .prepare(`
            UPDATE produtos
            SET
                status = ?,
                atualizado_em = datetime('now')
            WHERE id = ?
        `)
        .run(status, id);

    if (resultado.changes === 0) {
        return null;
    }

    return buscarPorId(id);
}

export default {
    buscarPorId,
    buscarPorSlug,
    listar,
    criar,
    atualizar,
    alterarStatus,
};
