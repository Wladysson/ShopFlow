
/*
 * Rotas HTTP do módulo de categorias.
 *
 * Responsabilidades:
 * - Disponibilizar a consulta pública de categorias.
 * - Proteger operações administrativas.
 * - Encaminhar requisições para o controlador.
 * - Aplicar validações de parâmetros, consultas e corpo.
 *
 * Integrações:
 * - categoria.controller.js: tratamento das requisições.
 * - middlewares/: autenticação, autorização e validação.
 *
 * Segurança:
 * - Consultas públicas não exigem autenticação.
 * - Operações de escrita exigem autenticação e papel ADMIN.
 */

import { Router } from 'express';

import categoriaController from './categoria.controller.js';

import autenticar from '../../middlewares/autenticar.js';
import autorizarPapel from '../../middlewares/autorizar-papel.js';
import validarCorpo from '../../middlewares/validar-corpo.js';
import validarParametros from '../../middlewares/validar-parametros.js';
import validarConsulta from '../../middlewares/validar-consulta.js';

import {
    validarConsultaCategorias,
    validarParametrosCategoria,
    validarCriacaoCategoria,
    validarAtualizacaoCategoria,
    validarStatusCategoria,
} from './categoria.validation.js';

const router = Router();

// Consulta pública de categorias.
router.get(
    '/',
    validarConsulta(validarConsultaCategorias),
    categoriaController.listar
);

// Consulta pública de uma categoria pelo identificador.
router.get(
    '/:id',
    validarParametros(validarParametrosCategoria),
    categoriaController.obterPorId
);

// Criação de categoria restrita a administradores.
router.post(
    '/',
    autenticar,
    autorizarPapel('ADMIN'),
    validarCorpo(validarCriacaoCategoria),
    categoriaController.criar
);

// Atualização de categoria restrita a administradores.
router.patch(
    '/:id',
    autenticar,
    autorizarPapel('ADMIN'),
    validarParametros(validarParametrosCategoria),
    validarCorpo(validarAtualizacaoCategoria),
    categoriaController.atualizar
);

// Alteração de status restrita a administradores.
router.patch(
    '/:id/status',
    autenticar,
    autorizarPapel('ADMIN'),
    validarParametros(validarParametrosCategoria),
    validarCorpo(validarStatusCategoria),
    categoriaController.alterarStatus
);

export default router;
