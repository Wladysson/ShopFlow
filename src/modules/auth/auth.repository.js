
/*
 *
 * Responsabilidades:
 * - Consultar usuários pelo endereço de e-mail.
 * - Consultar usuários pelo identificador.
 * - Persistir novos usuários no banco SQLite.
 * - Tratar conflitos de unicidade durante o cadastro.
 *
 * Integrações:
 * - config/database.js: fornece a conexão centralizada com SQLite.
 * - errors/erro-conflito.js: representa conflitos de cadastro.
 * - auth.service.js: consome as operações de persistência.
 *
 * Segurança:
 * - As consultas utilizam parâmetros preparados.
 * - O hash da senha é recuperado somente para uso interno
 *   durante a autenticação.
 * - Este repositório não retorna senhas em texto puro.
 * - As respostas públicas são construídas pela camada de serviço.
 */

import database from '../../config/database.js';

import ErroConflito from '../../errors/erro-conflito.js';

// Consulta os campos necessários para autenticação e identificação.
const SQL_BUSCAR_POR_EMAIL = `
    SELECT
        id,
        nome,
        email,
        senha_hash,
        papel,
        ativo
    FROM usuarios
    WHERE email = ?
    LIMIT 1
`;

const SQL_BUSCAR_POR_ID = `
    SELECT
        id,
        nome,
        email,
        senha_hash,
        papel,
        ativo
    FROM usuarios
    WHERE id = ?
    LIMIT 1
`;

const SQL_CRIAR_USUARIO = `
    INSERT INTO usuarios (
        nome,
        email,
        senha_hash,
        papel
    )
    VALUES (
        @nome,
        @email,
        @senha_hash,
        @papel
    )
`;

/**
 * Localiza um usuário pelo endereço de e-mail.
 *
 * @param {string} email - Endereço de e-mail normalizado.
 * @returns {object | undefined} Registro encontrado ou undefined.
 */
function buscarPorEmail(email) {
    return database
        .prepare(SQL_BUSCAR_POR_EMAIL)
        .get(email);
}

/**
 * Localiza um usuário pelo identificador.
 *
 * @param {number | string} id - Identificador do usuário.
 * @returns {object | undefined} Registro encontrado ou undefined.
 */
function buscarPorId(id) {
    return database
        .prepare(SQL_BUSCAR_POR_ID)
        .get(id);
}

/**
 * Persiste um novo usuário no banco de dados.
 *
 * @param {{
 *   nome: string,
 *   email: string,
 *   senha_hash: string,
 *   papel: string
 * }} dados - Dados necessários para criação do usuário.
 * @returns {object} Registro do usuário criado.
 * @throws {ErroConflito} Quando o e-mail já está cadastrado.
 */
function criar(dados) {
    try {
        // Executa a inserção utilizando parâmetros nomeados.
        const resultado = database
            .prepare(SQL_CRIAR_USUARIO)
            .run({
                nome: dados.nome,
                email: dados.email,
                senha_hash: dados.senha_hash,
                papel: dados.papel,
            });

        // Recupera o registro criado para manter o contrato do serviço.
        const usuarioCriado = buscarPorId(resultado.lastInsertRowid);

        if (!usuarioCriado) {
            throw new Error('Não foi possível recuperar o usuário cadastrado.');
        }

        return usuarioCriado;
    } catch (erro) {
        // A restrição UNIQUE de usuarios.email protege contra cadastros
        // duplicados mesmo quando duas requisições ocorrem simultaneamente.
        const conflitoEmail =
            erro.code === 'SQLITE_CONSTRAINT_UNIQUE' &&
            erro.message.includes('usuarios.email');

        if (conflitoEmail) {
            throw new ErroConflito(
                'O endereço de e-mail já está cadastrado.',
            );
        }

        throw erro;
    }
}

// Exporta as operações utilizadas pelo serviço de autenticação.
export default {
    buscarPorEmail,
    buscarPorId,
    criar,
};
