
/*
 * Controlador de autenticação do ShopFlow.
 *
 * Responsabilidades:
 * - Receber requisições relacionadas à autenticação.
 * - Encaminhar operações para a camada de serviço.
 * - Definir os códigos HTTP das respostas.
 * - Padronizar os dados retornados pela API.
 *
 * Integrações:
 * - auth.service.js: executa as regras de negócio da autenticação.
 * - middlewares/autenticar.js: disponibiliza os dados do usuário autenticado.
 *
 * Segurança:
 * - Não manipula diretamente senhas ou hashes.
 * - Não executa operações criptográficas.
 * - Não expõe informações internas do usuário.
 * - Não registra tokens ou credenciais nos logs.
 *
 * Observação:
 * - O Express 5 encaminha automaticamente rejeições de Promises
 *   dos controladores assíncronos para o middleware de erros.
 */

import authService from './auth.service.js';

/**
 * Registra um novo usuário na aplicação.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @returns {Promise<void>}
 */
async function registrar(req, res) {
    // Os dados já foram validados pelo middleware da rota.
    const usuario = await authService.registrar(req.body);

    // O serviço retorna somente os dados públicos do usuário.
    res.status(201).json({
        mensagem: 'Usuário cadastrado com sucesso.',
        usuario,
    });
}

/**
 * Autentica um usuário e retorna seu token de acesso.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @returns {Promise<void>}
 */
async function login(req, res) {
    // O serviço valida as credenciais e gera o token JWT.
    const resultado = await authService.login(req.body);

    // Mantém o contrato esperado pelo frontend.
    res.status(200).json({
        token: resultado.token,
        usuario: resultado.usuario,
    });
}

/**
 * Consulta os dados do usuário associado ao token JWT.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @returns {Promise<void>}
 */
async function me(req, res) {
    // O middleware de autenticação disponibiliza o identificador.
    const usuario = await authService.obterUsuario(req.usuario.id);

    res.status(200).json({
        usuario,
    });
}

/**
 * Responde à solicitação de encerramento da sessão.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @returns {Promise<void>}
 */
async function logout(req, res) {
    // A autenticação JWT é stateless: o servidor não mantém
    // uma sessão que possa ser encerrada diretamente.
    // O frontend deve remover o token e os dados locais do usuário.
    res.status(200).json({
        mensagem: 'Sessão encerrada com sucesso.',
    });
}

// Exporta os métodos utilizados pelo roteador de autenticação.
export default {
    registrar,
    login,
    me,
    logout,
};
