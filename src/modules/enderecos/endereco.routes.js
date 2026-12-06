
/**
 * Rotas do módulo de endereços.
 *
 * Responsabilidades:
 * - Definir os endpoints de gerenciamento de endereços.
 * - Exigir autenticação para todas as operações.
 * - Validar parâmetros e corpos das requisições.
 *
 * Integrações:
 * - endereco.controller.js: execução das operações.
 * - middlewares/: autenticação e validações.
 *
 * Base: /api/v1/enderecos
 */

import { Router } from 'express';

import enderecoController from './endereco.controller.js';

import autenticar from '../../middlewares/autenticar.js';
import validarCorpo from '../../middlewares/validar-corpo.js';
import validarParametros from '../../middlewares/validar-parametros.js';

import {
    validarParametrosEndereco,
    validarCriacaoEndereco,
    validarAtualizacaoEndereco,
} from './endereco.validation.js';

const router = Router();

// Todas as operações exigem autenticação.
router.use(autenticar);

// Lista os endereços do usuário autenticado.
router.get(
    '/',
    enderecoController.listar,
);

// Consulta um endereço específico do usuário.
router.get(
    '/:id',
    validarParametros(validarParametrosEndereco),
    enderecoController.obterPorId,
);

// Cadastra um novo endereço para o usuário autenticado.
router.post(
    '/',
    validarCorpo(validarCriacaoEndereco),
    enderecoController.criar,
);

// Atualiza os dados de um endereço existente.
router.patch(
    '/:id',
    validarParametros(validarParametrosEndereco),
    validarCorpo(validarAtualizacaoEndereco),
    enderecoController.atualizar,
);

// Remove um endereço cadastrado.
router.delete(
    '/:id',
    validarParametros(validarParametrosEndereco),
    enderecoController.remover,
);

export default router;
