
/*
 *
 * Responsabilidades:
 * - Receber requisições de gerenciamento de usuários.
 * - Encaminhar operações para a camada de serviço.
 * - Disponibilizar os dados do usuário autenticado na operação.
 * - Definir os códigos HTTP e padronizar as respostas.
 *
 * Integrações:
 * - usuario.service.js: implementa as regras de negócio dos usuários.
 * - middlewares/autenticar.js: disponibiliza o identificador e o papel
 *   do usuário autenticado em req.usuario.
 * - middlewares/validar-consulta.js: disponibiliza os filtros validados
 *   em res.locals.consulta.
 *
 * Segurança:
 * - Não manipula senhas ou hashes diretamente.
 * - Não permite que o cliente determine o papel de uma conta.
 * - Encaminha a identidade do solicitante para a camada de serviço,
 *   que deve verificar as permissões sobre o recurso solicitado.
 */

import usuarioService from './usuario.service.js';

/**
 * Lista os usuários cadastrados.
 *
 * A rota exige o papel ADMIN.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @returns {Promise<void>}
 */
async function listar(req, res) {
    // Os parâmetros de consulta já foram validados pelo middleware.
    const consulta = res.locals.consulta;

    const resultado = await usuarioService.listar(consulta);

    res.status(200).json(resultado);
}

/**
 * Consulta os dados de um usuário pelo identificador.
 *
 * O serviço deve permitir a consulta quando o solicitante
 * for administrador ou estiver consultando a própria conta.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @returns {Promise<void>}
 */
async function obterPorId(req, res) {
    const { id } = req.params;

    // Encaminha a identidade do solicitante para verificar a propriedade.
    const solicitante = req.usuario;

    const usuario = await usuarioService.obterPorId(id, solicitante);

    res.status(200).json({
        usuario,
    });
}

/**
 * Atualiza os dados permitidos de um usuário.
 *
 * O serviço deve verificar se o solicitante pode alterar a conta.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @returns {Promise<void>}
 */
async function atualizar(req, res) {
    const { id } = req.params;

    const solicitante = req.usuario;

    // O corpo já foi validado e contém somente os campos permitidos.
    const usuario = await usuarioService.atualizar(
        id,
        req.body,
        solicitante,
    );

    res.status(200).json({
        mensagem: 'Usuário atualizado com sucesso.',
        usuario,
    });
}

/**
 * Altera o estado de ativação de uma conta.
 *
 * A rota permite essa operação exclusivamente a administradores.
 *
 * @param {import('express').Request} req - Requisição HTTP.
 * @param {import('express').Response} res - Resposta HTTP.
 * @returns {Promise<void>}
 */
async function alterarStatus(req, res) {
    const { id } = req.params;

    const solicitante = req.usuario;

    // O serviço recebe o estado validado e aplica as regras de negócio.
    const usuario = await usuarioService.alterarStatus(
        id,
        req.body.ativo,
        solicitante,
    );

    res.status(200).json({
        mensagem: 'Status do usuário atualizado com sucesso.',
        usuario,
    });
}

// Exporta os métodos utilizados pelo roteador de usuários.
export default {
    listar,
    obterPorId,
    atualizar,
    alterarStatus,
};
