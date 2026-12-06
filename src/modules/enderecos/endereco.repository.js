
/**
 * Repositório do módulo de endereços.
 *
 * Responsabilidades:
 * - Consultar endereços por identificador e usuário.
 * - Listar endereços de um usuário.
 * - Inserir novos endereços.
 * - Atualizar endereços existentes.
 * - Remover endereços pertencentes ao usuário.
 *
 * Integração:
 * - config/database.js: conexão SQLite compartilhada.
 *
 * Todas as operações que envolvem um endereço específico
 * consideram também o identificador do usuário proprietário.
 */

import database from '../../config/database.js';

// Recupera um endereço pertencente ao usuário informado.
function buscarPorId(enderecoId, usuarioId) {
    return database.prepare(`
        SELECT
            id,
            usuario_id,
            cep,
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            estado,
            criado_em,
            atualizado_em
        FROM enderecos
        WHERE id = ?
          AND usuario_id = ?
        LIMIT 1
    `).get(enderecoId, usuarioId);
}

// Lista todos os endereços de um usuário.
function listarPorUsuario(usuarioId) {
    return database.prepare(`
        SELECT
            id,
            usuario_id,
            cep,
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            estado,
            criado_em,
            atualizado_em
        FROM enderecos
        WHERE usuario_id = ?
        ORDER BY criado_em DESC, id DESC
    `).all(usuarioId);
}

// Insere um novo endereço e recupera seu registro.
function criar(dados) {
    const resultado = database.prepare(`
        INSERT INTO enderecos (
            usuario_id,
            cep,
            logradouro,
            numero,
            complemento,
            bairro,
            cidade,
            estado
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
        dados.usuarioId,
        dados.cep,
        dados.logradouro,
        dados.numero,
        dados.complemento,
        dados.bairro,
        dados.cidade,
        dados.estado,
    );

    return buscarPorId(
        Number(resultado.lastInsertRowid),
        dados.usuarioId,
    );
}

// Atualiza somente os campos permitidos de um endereço.
function atualizar(enderecoId, usuarioId, dados) {
    const resultado = database.prepare(`
        UPDATE enderecos
        SET
            cep = ?,
            logradouro = ?,
            numero = ?,
            complemento = ?,
            bairro = ?,
            cidade = ?,
            estado = ?,
            atualizado_em = CURRENT_TIMESTAMP
        WHERE id = ?
          AND usuario_id = ?
    `).run(
        dados.cep,
        dados.logradouro,
        dados.numero,
        dados.complemento ?? null,
        dados.bairro,
        dados.cidade,
        dados.estado,
        enderecoId,
        usuarioId,
    );

    if (resultado.changes === 0) {
        return undefined;
    }

    return buscarPorId(enderecoId, usuarioId);
}

// Remove somente o endereço pertencente ao usuário informado.
function remover(enderecoId, usuarioId) {
    const resultado = database.prepare(`
        DELETE FROM enderecos
        WHERE id = ?
          AND usuario_id = ?
    `).run(enderecoId, usuarioId);

    return resultado.changes;
}

export {
    buscarPorId,
    listarPorUsuario,
    criar,
    atualizar,
    remover,
};

export default {
    buscarPorId,
    listarPorUsuario,
    criar,
    atualizar,
    remover,
};
