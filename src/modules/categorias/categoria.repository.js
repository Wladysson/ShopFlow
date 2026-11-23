
/*
 * Repositório responsável pela persistência do módulo de categorias.
 *
 * Responsabilidades:
 * - Consultar categorias por identificador, nome e slug.
 * - Listar categorias com filtros e paginação.
 * - Criar novas categorias.
 * - Atualizar dados cadastrais.
 * - Alterar o status de ativação.
 *
 * Integrações:
 * - config/database.js: conexão SQLite compartilhada.
 * - errors/erro-conflito.js: conflitos de unicidade.
 *
 * Segurança e integridade:
 * - Utiliza consultas SQL parametrizadas.
 * - Restringe os campos dinâmicos de atualização.
 * - Preserva categorias vinculadas a produtos.
 */

import database from '../../config/database.js';
import ErroConflito from '../../errors/erro-conflito.js';

const CAMPOS_ATUALIZAVEIS = new Set([
    'nome',
    'descricao',
    'slug',
]);

// Consulta os campos utilizados pela API.
const SQL_CATEGORIA = `
    SELECT
        id,
        nome,
        descricao,
        slug,
        status,
        criado_em,
        atualizado_em
    FROM categorias
`;

// Busca uma categoria pelo identificador.
function buscarPorId(id) {
    return database
        .prepare(`${SQL_CATEGORIA} WHERE id = ? LIMIT 1`)
        .get(id);
}

// Busca uma categoria pelo nome, sem diferenciar maiúsculas e minúsculas.
function buscarPorNome(nome) {
    return database
        .prepare(`
            ${SQL_CATEGORIA}
            WHERE nome = ? COLLATE NOCASE
            LIMIT 1
        `)
        .get(nome);
}

// Busca uma categoria pelo slug.
function buscarPorSlug(slug) {
    return database
        .prepare(`
            ${SQL_CATEGORIA}
            WHERE slug = ? COLLATE NOCASE
            LIMIT 1
        `)
        .get(slug);
}

// Monta os filtros da consulta utilizando parâmetros preparados.
function construirFiltros({ busca, status } = {}) {
    const condicoes = [];
    const parametros = [];

    if (busca) {
        condicoes.push('(nome LIKE ? OR descricao LIKE ?)');
        const termo = `%${busca}%`;

        parametros.push(termo, termo);
    }

    if (status) {
        condicoes.push('status = ?');
        parametros.push(status);
    }

    return {
        sql: condicoes.length > 0
            ? `WHERE ${condicoes.join(' AND ')}`
            : '',
        parametros,
    };
}

// Lista categorias e retorna o total correspondente aos filtros.
function listar({ busca, status, limite, offset } = {}) {
    const filtros = construirFiltros({ busca, status });

    const total = database
        .prepare(`
            SELECT COUNT(*) AS total
            FROM categorias
            ${filtros.sql}
        `)
        .get(...filtros.parametros).total;

    const categorias = database
        .prepare(`
            ${SQL_CATEGORIA}
            ${filtros.sql}
            ORDER BY nome COLLATE NOCASE ASC, id ASC
            LIMIT ? OFFSET ?
        `)
        .all(...filtros.parametros, limite, offset);

    return {
        categorias,
        total,
    };
}

// Cria uma categoria com os dados fornecidos pelo serviço.
function criar(dados) {
    try {
        const resultado = database
            .prepare(`
                INSERT INTO categorias (
                    nome,
                    descricao,
                    slug,
                    status
                )
                VALUES (?, ?, ?, ?)
            `)
            .run(
                dados.nome,
                dados.descricao,
                dados.slug,
                dados.status
            );

        return buscarPorId(Number(resultado.lastInsertRowid));
    } catch (erro) {
        if (
            erro.code === 'SQLITE_CONSTRAINT_UNIQUE' ||
            erro.message?.includes('categorias.nome') ||
            erro.message?.includes('categorias.slug')
        ) {
            throw new ErroConflito(
                'Já existe uma categoria cadastrada com estes dados.'
            );
        }

        throw erro;
    }
}

// Atualiza somente os campos cadastrais permitidos.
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
                UPDATE categorias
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
            erro.message?.includes('categorias.nome') ||
            erro.message?.includes('categorias.slug')
        ) {
            throw new ErroConflito(
                'Já existe uma categoria cadastrada com estes dados.'
            );
        }

        throw erro;
    }
}

// Altera o status sem remover a categoria do banco.
function alterarStatus(id, status) {
    const resultado = database
        .prepare(`
            UPDATE categorias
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
    buscarPorNome,
    buscarPorSlug,
    listar,
    criar,
    atualizar,
    alterarStatus,
};
