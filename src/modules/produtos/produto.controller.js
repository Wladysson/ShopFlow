
/*
 * Controlador HTTP responsável pelo módulo de produtos.
 *
 * Responsabilidades:
 * - Receber requisições relacionadas aos produtos.
 * - Encaminhar os dados para o serviço.
 * - Definir os códigos HTTP das respostas.
 * - Padronizar os dados retornados pela API.
 *
 * Integrações:
 * - produto.service.js: regras de negócio e persistência.
 * - produto.routes.js: registro das rotas HTTP.
 *
 * Segurança:
 * - Utiliza os dados previamente validados pelos middlewares.
 * - Não acessa diretamente o banco de dados.
 * - Não implementa regras de autorização neste arquivo.
 */

import produtoService from './produto.service.js';

const produtoController = {
    // Lista produtos conforme os filtros e a paginação informados.
    async listar(req, res) {
        const resultado = await produtoService.listar(res.locals.consulta);

        return res.status(200).json(resultado);
    },

    // Consulta os detalhes de um produto.
    async obterPorId(req, res) {
        const produto = await produtoService.obterPorId(req.params.id);

        return res.status(200).json({
            produto,
        });
    },

    // Cria um novo produto.
    async criar(req, res) {
        const produto = await produtoService.criar(req.body);

        return res.status(201).json({
            mensagem: 'Produto criado com sucesso.',
            produto,
        });
    },

    // Atualiza os dados cadastrais de um produto.
    async atualizar(req, res) {
        const produto = await produtoService.atualizar(
            req.params.id,
            req.body
        );

        return res.status(200).json({
            mensagem: 'Produto atualizado com sucesso.',
            produto,
        });
    },

    // Ativa ou desativa um produto.
    async alterarStatus(req, res) {
        const produto = await produtoService.alterarStatus(
            req.params.id,
            req.body.ativo
        );

        return res.status(200).json({
            mensagem: 'Status do produto atualizado com sucesso.',
            produto,
        });
    },
};

export default produtoController;
