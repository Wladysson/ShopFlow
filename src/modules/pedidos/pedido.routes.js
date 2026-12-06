
/**
 * Rotas do módulo de pedidos.
 *
 * Responsabilidades:
 * - Definir os endpoints de gerenciamento de pedidos.
 * - Aplicar autenticação e autorização por papel.
 * - Validar parâmetros, consultas e corpos das requisições.
 *
 * Integrações:
 * - pedido.controller.js: execução das operações.
 * - middlewares/: autenticação, autorização e validações.
 *
 * Base: /api/v1/pedidos
 */

import { Router } from 'express';

import pedidoController from './pedido.controller.js';

import autenticar from '../../middlewares/autenticar.js';
import autorizarPapel from '../../middlewares/autorizar-papel.js';
import validarCorpo from '../../middlewares/validar-corpo.js';
import validarParametros from '../../middlewares/validar-parametros.js';
import validarConsulta from '../../middlewares/validar-consulta.js';

import {
    validarParametrosPedido,
    validarConsultaPedidos,
    validarCriacaoPedido,
    validarAtualizacaoStatusPedido,
} from './pedido.validation.js';

const router = Router();

// Todas as operações de pedidos exigem autenticação.
router.use(autenticar);

// Lista os pedidos do usuário autenticado.
// Administradores podem consultar todos os pedidos.
router.get(
    '/',
    validarConsulta(validarConsultaPedidos),
    pedidoController.listar,
);

// Consulta os detalhes de um pedido específico.
// O serviço deverá verificar a propriedade do pedido.
router.get(
    '/:id',
    validarParametros(validarParametrosPedido),
    pedidoController.obterPorId,
);

// Cria um pedido para o usuário autenticado.
router.post(
    '/',
    autorizarPapel('CUSTOMER'),
    validarCorpo(validarCriacaoPedido),
    pedidoController.criar,
);

// Atualiza o status de um pedido.
// Operação restrita aos administradores.
router.patch(
    '/:id/status',
    autorizarPapel('ADMIN'),
    validarParametros(validarParametrosPedido),
    validarCorpo(validarAtualizacaoStatusPedido),
    pedidoController.alterarStatus,
);

export default router;
