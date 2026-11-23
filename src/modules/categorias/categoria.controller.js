
/*
 * Controlador HTTP responsável pelo módulo de categorias.
 *
 * Responsabilidades:
 * - Receber requisições relacionadas às categorias.
 * - Encaminhar os dados para o serviço.
 * - Definir os códigos HTTP das respostas.
 * - Padronizar os dados retornados pela API.
 *
 * Integrações:
 * - categoria.service.js: regras de negócio e persistência.
 * - categoria.routes.js: registro das rotas HTTP.
 *
 * Segurança:
 * - Não implementa regras de negócio diretamente.
 * - Utiliza os dados previamente validados pelos middlewares.
 */

import categoriaService from './categoria.service.js';

const categoriaController = {
    // Lista categorias com os filtros e a paginação informados.
    async listar(req, res) {
        const resultado = await categoriaService.listar(res.locals.consulta);

        return res.status(200).json(resultado);
    },

    // Consulta uma categoria específica.
    async obterPorId(req, res) {
        const categoria = await categoriaService.obterPorId(req.params.id);

        return res.status(200).json({
            categoria,
        });
    },

    // Cria uma nova categoria.
    async criar(req, res) {
        const categoria = await categoriaService.criar(req.body);

        return res.status(201).json({
            mensagem: 'Categoria criada com sucesso.',
            categoria,
        });
    },

    // Atualiza os dados cadastrais de uma categoria.
    async atualizar(req, res) {
        const categoria = await categoriaService.atualizar(
            req.params.id,
            req.body
        );

        return res.status(200).json({
            mensagem: 'Categoria atualizada com sucesso.',
            categoria,
        });
    },

    // Ativa ou desativa uma categoria.
    async alterarStatus(req, res) {
        const categoria = await categoriaService.alterarStatus(
            req.params.id,
            req.body.ativo
        );

        return res.status(200).json({
            mensagem: 'Status da categoria atualizado com sucesso.',
            categoria,
        });
    },
};

export default categoriaController;
