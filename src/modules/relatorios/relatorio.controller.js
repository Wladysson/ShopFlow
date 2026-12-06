
/**
 *
 * Responsabilidades:
 * - Receber as requisições HTTP relacionadas aos relatórios.
 * - Encaminhar os filtros validados ao serviço de relatórios.
 * - Padronizar as respostas HTTP.
 *
 * Integrações:
 * - relatorio.service.js: execução das consultas e regras dos relatórios.
 * - relatorio.routes.js: disponibilização dos endpoints.
 */

import relatorioService from './relatorio.service.js';

// Centraliza os controladores dos relatórios administrativos.
const relatorioController = {
    /**
     * Retorna os indicadores gerais do estabelecimento.
     *
     * GET /api/v1/relatorios/resumo
     */
    async obterResumo(req, res) {
        // Consulta os indicadores consolidados do estabelecimento.
        const resumo = await relatorioService.obterResumo();

        return res.status(200).json({
            resumo,
        });
    },

    /**
     * Retorna o relatório de vendas.
     *
     * GET /api/v1/relatorios/vendas
     */
    async obterVendas(req, res) {
        // Utiliza somente os parâmetros previamente validados.
        const resultado = await relatorioService.obterVendas(
            res.locals.consulta
        );

        return res.status(200).json(resultado);
    },

    /**
     * Retorna o relatório de desempenho dos produtos.
     *
     * GET /api/v1/relatorios/produtos
     */
    async obterProdutos(req, res) {
        // Encaminha os filtros validados para a camada de negócio.
        const resultado = await relatorioService.obterProdutos(
            res.locals.consulta
        );

        return res.status(200).json(resultado);
    },
};

export default relatorioController;
