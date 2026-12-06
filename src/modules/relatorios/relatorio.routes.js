
/**
 *
 * Responsabilidades:
 * - Definir os endpoints de consulta dos relatórios administrativos.
 * - Exigir autenticação para acessar os recursos.
 * - Restringir o acesso aos usuários com papel ADMIN.
 * - Validar os parâmetros de consulta antes de encaminhar as requisições.
 *
 * Integrações:
 * - relatorio.controller.js: processamento das requisições.
 * - autenticar.js: validação do token JWT.
 * - autorizar-papel.js: controle de acesso por papel.
 * - validar-consulta.js: validação dos parâmetros de consulta.
 */

import { Router } from 'express';

import relatorioController from './relatorio.controller.js';

import autenticar from '../../middlewares/autenticar.js';
import autorizarPapel from '../../middlewares/autorizar-papel.js';
import validarConsulta from '../../middlewares/validar-consulta.js';

import {
    validarConsultaVendas,
    validarConsultaProdutos,
} from './relatorio.validation.js';

// Cria o roteador responsável pelos endpoints de relatórios.
const router = Router();

// Todas as rotas exigem autenticação e autorização administrativa.
router.use(autenticar);
router.use(autorizarPapel('ADMIN'));

// Retorna os indicadores gerais do estabelecimento.
router.get('/resumo', relatorioController.obterResumo);

// Retorna o relatório de vendas com filtros e paginação.
router.get(
    '/vendas',
    validarConsulta(validarConsultaVendas),
    relatorioController.obterVendas
);

// Retorna o relatório de produtos e seus indicadores de desempenho.
router.get(
    '/produtos',
    validarConsulta(validarConsultaProdutos),
    relatorioController.obterProdutos
);

export default router;
