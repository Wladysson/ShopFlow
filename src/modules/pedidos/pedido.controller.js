
/**
 * Controlador do módulo de pedidos.
 *
 * Responsabilidades:
 * - Receber as requisições HTTP relacionadas aos pedidos.
 * - Encaminhar os dados para a camada de serviço.
 * - Definir os códigos HTTP e os formatos das respostas.
 *
 * Integração:
 * - pedido.service.js: execução das regras de negócio.
 *
 * O controlador não executa consultas SQL nem implementa
 * regras de negócio diretamente.
 */

import pedidoService from './pedido.service.js';

const pedidoController = {
    // Lista os pedidos conforme o usuário autenticado e os filtros recebidos.
    async listar(req, res) {
        const resultado = await pedidoService.listar(
            res.locals.consulta,
            req.usuario,
        );

        return res.status(200).json(resultado);
    },

    // Recupera os detalhes de um pedido específico.
    async obterPorId(req, res) {
        const pedido = await pedidoService.obterPorId(
            req.params.id,
            req.usuario,
        );

        return res.status(200).json({
            pedido,
        });
    },

    // Cria um pedido para o usuário autenticado.
    async criar(req, res) {
        const pedido = await pedidoService.criar(
            req.usuario.id,
            req.body,
        );

        return res.status(201).json({
            mensagem: 'Pedido criado com sucesso.',
            pedido,
        });
    },

    // Atualiza o status de um pedido por meio de uma operação administrativa.
    async alterarStatus(req, res) {
        const pedido = await pedidoService.alterarStatus(
            req.params.id,
            req.body.status,
            req.usuario,
        );

        return res.status(200).json({
            mensagem: 'Status do pedido atualizado com sucesso.',
            pedido,
        });
    },
};

export default pedidoController;
