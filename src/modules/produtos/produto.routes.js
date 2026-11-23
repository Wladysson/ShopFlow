
/*
 * Rotas HTTP do módulo de produtos.
 *
 * Responsabilidades:
 * - Disponibilizar consultas públicas de produtos.
 * - Proteger operações administrativas de gerenciamento.
 * - Encaminhar requisições para o controlador.
 * - Aplicar validações de parâmetros, consultas e corpo.
 *
 * Integrações:
 * - produto.controller.js: tratamento das requisições.
 * - middlewares/: autenticação, autorização e validação.
 *
 * Segurança:
 * - Consultas de produtos não exigem autenticação.
 * - Operações de escrita exigem autenticação e papel ADMIN.
 */

import { Router } from 'express';

import produtoController from './produto.controller.js';

import autenticar from '../../middlewares/autenticar.js';
import autorizarPapel from '../../middlewares/autorizar-papel.js';
import validarCorpo from '../../middlewares/validar-corpo.js';
import validarParametros from '../../middlewares/validar-parametros.js';
import validarConsulta from '../../middlewares/validar-consulta.js';

import {
    validarConsultaProdutos,
    validarParametrosProduto,
    validarCriacaoProduto,
    validarAtualizacaoProduto,
    validarStatusProduto,
} from './produto.validation.js';

const router = Router();

// Lista produtos ativos com filtros e paginação.
router.get(
    '/',
    validarConsulta(validarConsultaProdutos),
    produtoController.listar
);

// Consulta os detalhes de um produto ativo.
router.get(
    '/:id',
    validarParametros(validarParametrosProduto),
    produtoController.obterPorId
);

// Cria um produto.
router.post(
    '/',
    autenticar,
    autorizarPapel('ADMIN'),
    validarCorpo(validarCriacaoProduto),
    produtoController.criar
);

// Atualiza os dados cadastrais de um produto.
router.patch(
    '/:id',
    autenticar,
    autorizarPapel('ADMIN'),
    validarParametros(validarParametrosProduto),
    validarCorpo(validarAtualizacaoProduto),
    produtoController.atualizar
);

// Ativa ou desativa um produto.
router.patch(
    '/:id/status',
    autenticar,
    autorizarPapel('ADMIN'),
    validarParametros(validarParametrosProduto),
    validarCorpo(validarStatusProduto),
    produtoController.alterarStatus
);

export default router;
