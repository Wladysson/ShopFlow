
/*
 * Rotas HTTP do módulo de carrinho.
 *
 * Responsabilidades:
 * - Consultar o carrinho do usuário autenticado.
 * - Adicionar produtos ao carrinho.
 * - Atualizar quantidades de itens.
 * - Remover itens do carrinho.
 * - Esvaziar o carrinho.
 *
 * Integrações:
 * - carrinho.controller.js: tratamento das requisições.
 * - middlewares/: autenticação e validação.
 *
 * Segurança:
 * - Todas as operações exigem autenticação.
 * - O identificador do usuário é obtido pelo token JWT.
 * - O cliente não informa o identificador do proprietário do carrinho.
 */

import { Router } from 'express';

import carrinhoController from './carrinho.controller.js';

import autenticar from '../../middlewares/autenticar.js';
import validarCorpo from '../../middlewares/validar-corpo.js';
import validarParametros from '../../middlewares/validar-parametros.js';

import {
    validarParametrosItemCarrinho,
    validarAdicionarItem,
    validarAtualizarQuantidade,
} from './carrinho.validation.js';

const router = Router();

// Todas as operações do carrinho exigem usuário autenticado.
router.use(autenticar);

// Consulta os itens e o resumo do carrinho do usuário.
router.get(
    '/',
    carrinhoController.obter
);

// Adiciona um produto ao carrinho.
router.post(
    '/itens',
    validarCorpo(validarAdicionarItem),
    carrinhoController.adicionarItem
);

// Atualiza a quantidade de um item.
router.patch(
    '/itens/:id',
    validarParametros(validarParametrosItemCarrinho),
    validarCorpo(validarAtualizarQuantidade),
    carrinhoController.atualizarQuantidade
);

// Remove um item específico.
router.delete(
    '/itens/:id',
    validarParametros(validarParametrosItemCarrinho),
    carrinhoController.removerItem
);

// Remove todos os itens do carrinho.
router.delete(
    '/',
    carrinhoController.limpar
);

export default router;
