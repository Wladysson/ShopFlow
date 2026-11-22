
/*
 * Repositório responsável pela persistência do módulo de usuários.
 *
 * Responsabilidades:
 * - Consultar usuários por identificador e e-mail.
 * - Listar usuários com filtros e paginação.
 * - Atualizar dados cadastrais.
 * - Alterar o status de uma conta.
 *
 * Integrações:
 * - config/database.js: conexão SQLite compartilhada.
 * - errors/erro-conflito.js: conflitos de unicidade.
 *
 * Segurança:
 * - Todas as consultas utilizam parâmetros preparados.
 * - Os campos dinâmicos de atualização são limitados a uma lista permitida.
 * - A consulta pública não retorna o hash da senha.
 */

import database from '../../config/database.js';
import ErroConflito from '../../errors/erro-conflito.js';

const CAMPOS_ATUALIZAVEIS = new Set(['nome', 'email']);

// Consulta os campos necessários para operações administrativas.
const SQL_USUARIO = `
    SELECT
        id,
        nome,
        email,
        papel,
        ativo,
        criado_em,
        atualizado_em
    FROM usuarios
`;

// Busca um usuário pelo identificador.
function buscarPorId(id) {
    return database
        .prepare(`${SQL_USUARIO} WHERE id = ? LIMIT 1`)
        .get(id);
}

// Busca um usuário pelo e-mail, incluindo o hash para autenticação e verificação de duplicidade.
function buscarPorEmail(email) {
    return database
        .prepare(`
            SELECT
                id,
                nome,
                email,
                senha_hash,
                papel,
                ativo,
                criado_em,
                atualizado_em
            FROM usuarios
            WHERE email = ?
            LIMIT 1
        `)
        .get(email);
}

// Monta os filtros SQL com parâmetros preparados.
function construirFiltros(filtros = {}) {
    const condicoes = [];
    const parametros = [];

    if (filtros.busca) {
        condicoes.push('(nome LIKE ? OR email LIKE ?)');
        const termo = `%${filtros.busca}%`;

        parametros.push(termo, termo);
    }

    if (filtros.papel) {
        condicoes.push('papel = ?');
        parametros.push(filtros.papel);
    }

    if (filtros.ativo !== undefined) {
        condicoes.push('ativo = ?');
        parametros.push(filtros.ativo ? 1 : 0);
    }

    return {
        sql: condicoes.length > 0 ? `WHERE ${condicoes.join(' AND ')}` : '',
        parametros,
    };
}

// Lista usuários e retorna a quantidade total correspondente aos filtros.
function listar({ busca, papel, ativo, limite, offset } = {}) {
    const filtros = construirFiltros({ busca, papel, ativo });

    const total = database
        .prepare(`
            SELECT COUNT(*) AS total
            FROM usuarios
            ${filtros.sql}
        `)
        .get(...filtros.parametros).total;

    const usuarios = database
        .prepare(`
            ${SQL_USUARIO}
            ${filtros.sql}
            ORDER BY criado_em DESC, id DESC
            LIMIT ? OFFSET ?
        `)
        .all(...filtros.parametros, limite, offset);

    return {
        usuarios,
        total,
    };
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
                UPDATE usuarios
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
            erro.message?.includes('usuarios.email')
        ) {
            throw new ErroConflito('Já existe um usuário cadastrado com este e-mail.');
        }

        throw erro;
    }
}

// Atualiza o status de ativação da conta.
function alterarStatus(id, ativo) {
    const resultado = database
        .prepare(`
            UPDATE usuarios
            SET
                ativo = ?,
                atualizado_em = datetime('now')
            WHERE id = ?
        `)
        .run(ativo ? 1 : 0, id);

    if (resultado.changes === 0) {
        return null;
    }

    return buscarPorId(id);
}

export default {
    buscarPorId,
    buscarPorEmail,
    listar,
    atualizar,
    alterarStatus,
};
