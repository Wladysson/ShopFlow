
/*
 * Utilitários para gerenciamento de tokens de autenticação.
 *
 * Responsabilidades:
 * - Gerar tokens JWT para usuários autenticados.
 * - Validar tokens recebidos nas requisições.
 * - Centralizar o acesso às operações de token da aplicação.
 *
 * Integrações:
 * - config/jwt.js: implementa assinatura e verificação dos tokens.
 *
 * Segurança:
 * - Utiliza exclusivamente a configuração centralizada de JWT.
 * - Não armazena tokens ou segredos neste módulo.
 * - Não expõe informações internas em caso de falha de validação.
 */

import {
    assinarToken,
    verificarToken,
} from '../config/jwt.js';

/**
 * Gera um token JWT para o usuário autenticado.
 *
 * @param {{ id: string | number, papel: string }} usuario - Dados do usuário.
 * @returns {string} Token JWT assinado.
 */
export function gerarToken(usuario) {
    return assinarToken(usuario);
}

/**
 * Verifica a assinatura, a validade e as informações de um token JWT.
 *
 * @param {string} token - Token JWT recebido.
 * @returns {object} Payload validado do token.
 */
export function validarToken(token) {
    return verificarToken(token);
}

// Exportação padrão para utilização agrupada.
export default {
    gerarToken,
    validarToken,
};
