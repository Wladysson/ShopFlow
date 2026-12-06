
/**
 * Controlador do módulo de endereços.
 *
 * Responsabilidades:
 * - Receber as requisições HTTP relacionadas aos endereços.
 * - Encaminhar os dados para a camada de serviço.
 * - Obter o identificador do usuário pelo contexto de autenticação.
 * - Padronizar os códigos HTTP e as respostas.
 *
 * Integração:
 * - endereco.service.js: execução das regras de negócio.
 *
 * O controlador não executa consultas SQL nem implementa
 * regras de negócio diretamente.
 */

import enderecoService from './endereco.service.js';

const enderecoController = {
    // Lista os endereços pertencentes ao usuário autenticado.
    async listar(req, res) {
        const enderecos = await enderecoService.listar(
            req.usuario.id,
        );

        return res.status(200).json({
            enderecos,
        });
    },

    // Consulta um endereço específico do usuário autenticado.
    async obterPorId(req, res) {
        const endereco = await enderecoService.obterPorId(
            req.params.id,
            req.usuario.id,
        );

        return res.status(200).json({
            endereco,
        });
    },

    // Cadastra um endereço para o usuário autenticado.
    async criar(req, res) {
        const endereco = await enderecoService.criar(
            req.usuario.id,
            req.body,
        );

        return res.status(201).json({
            mensagem: 'Endereço cadastrado com sucesso.',
            endereco,
        });
    },

    // Atualiza um endereço pertencente ao usuário autenticado.
    async atualizar(req, res) {
        const endereco = await enderecoService.atualizar(
            req.params.id,
            req.body,
            req.usuario.id,
        );

        return res.status(200).json({
            mensagem: 'Endereço atualizado com sucesso.',
            endereco,
        });
    },

    // Remove um endereço pertencente ao usuário autenticado.
    async remover(req, res) {
        await enderecoService.remover(
            req.params.id,
            req.usuario.id,
        );

        return res.status(200).json({
            mensagem: 'Endereço removido com sucesso.',
        });
    },
};

export default enderecoController;
