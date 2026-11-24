
/*
 * Controlador HTTP responsável pelo módulo de carrinho.
 *
 * Responsabilidades:
 * - Receber requisições relacionadas ao carrinho.
 * - Encaminhar os dados para o serviço.
 * - Identificar o proprietário pelo usuário autenticado.
 * - Definir os códigos HTTP das respostas.
 *
 * Integrações:
 * - carrinho.service.js: regras de negócio e persistência.
 * - carrinho.routes.js: registro das rotas HTTP.
 *
 * Segurança:
 * - Utiliza exclusivamente o ID do usuário autenticado.
 * - Não aceita o proprietário do carrinho pelo corpo da requisição.
 * - Não calcula preços ou subtotais no controlador.
 */

import carrinhoService from './carrinho.service.js';

const carrinhoController = {
    // Consulta o carrinho do usuário autenticado.
    async obter(req, res) {
        const carrinho = await carrinhoService.obter(req.usuario.id);

        return res.status(200).json({
            carrinho,
        });
    },

    // Adiciona um produto ao carrinho.
    async adicionarItem(req, res) {
        const carrinho = await carrinhoService.adicionarItem(
            req.usuario.id,
            req.body
        );

        return res.status(200).json({
            mensagem: 'Produto adicionado ao carrinho com sucesso.',
            carrinho,
        });
    },

    // Atualiza a quantidade de um item do carrinho.
    async atualizarQuantidade(req, res) {
        const carrinho = await carrinhoService.atualizarQuantidade(
            req.usuario.id,
            req.params.id,
            req.body.quantidade
        );

        return res.status(200).json({
            mensagem: 'Quantidade do item atualizada com sucesso.',
            carrinho,
        });
    },

    // Remove um item específico do carrinho.
    async removerItem(req, res) {
        const carrinho = await carrinhoService.removerItem(
            req.usuario.id,
            req.params.id
        );

        return res.status(200).json({
            mensagem: 'Item removido do carrinho com sucesso.',
            carrinho,
        });
    },

    // Remove todos os itens do carrinho.
    async limpar(req, res) {
        const carrinho = await carrinhoService.limpar(req.usuario.id);

        return res.status(200).json({
            mensagem: 'Carrinho esvaziado com sucesso.',
            carrinho,
        });
    },
};

export default carrinhoController;
