
/*
 * Rotas de autenticação do ShopFlow.
 *
 * Responsabilidades:
 * - Disponibilizar os endpoints de cadastro e autenticação.
 * - Encaminhar as requisições para os controladores de autenticação.
 * - Aplicar validações nos dados recebidos.
 * - Proteger endpoints que exigem autenticação.
 * - Limitar tentativas consecutivas de login.
 *
 * Integrações:
 * - auth.controller.js: executa as operações de autenticação.
 * - auth.validation.js: valida os dados das requisições.
 * - middlewares/autenticar.js: verifica a autenticação JWT.
 * - middlewares/validar-corpo.js: aplica validação ao corpo da requisição.
 * - middlewares/rate-limit-login.js: limita tentativas de login.
 *
 * Segurança:
 * - Cadastro e login são endpoints públicos.
 * - A consulta do usuário autenticado exige token JWT válido.
 * - O encerramento da sessão exige autenticação.
 * - As tentativas de login possuem limitação de frequência.
 */

import { Router } from 'express';

import authController from './auth.controller.js';

import {
    validarCadastro,
    validarLogin,
} from './auth.validation.js';

import autenticar from '../../middlewares/autenticar.js';
import validarCorpo from '../../middlewares/validar-corpo.js';
import limitarTentativasLogin from '../../middlewares/rate-limit-login.js';

// Cria o roteador responsável pelos endpoints de autenticação.
const router = Router();

// Cadastro de novos usuários.
// O papel CUSTOMER deve ser atribuído exclusivamente pelo backend.
router.post(
    '/register',
    validarCorpo(validarCadastro),
    authController.registrar,
);

// Login com limitação de tentativas e validação dos dados recebidos.
router.post(
    '/login',
    limitarTentativasLogin,
    validarCorpo(validarLogin),
    authController.login,
);

// Consulta os dados do usuário associado ao token JWT.
router.get(
    '/me',
    autenticar,
    authController.me,
);

// Encerramento da sessão autenticada.
// Como a autenticação utiliza JWT stateless, a remoção do token
// também deve ser realizada pelo cliente.
router.post(
    '/logout',
    autenticar,
    authController.logout,
);

export default router;
