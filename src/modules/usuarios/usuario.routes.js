
/*
 *
 * Responsabilidades:
 * - Disponibilizar endpoints de consulta e gerenciamento de usuários.
 * - Aplicar autenticação JWT nas operações protegidas.
 * - Restringir operações administrativas ao papel ADMIN.
 * - Validar parâmetros, consultas e corpos das requisições.
 *
 * Integrações:
 * - usuario.controller.js: executa as operações dos usuários.
 * - usuario.validation.js: valida os dados recebidos.
 * - middlewares/autenticar.js: verifica a autenticação JWT.
 * - middlewares/autorizar-papel.js: controla o acesso por papel.
 * - middlewares/validar-corpo.js: valida os corpos das requisições.
 * - middlewares/validar-parametros.js: valida parâmetros da URL.
 * - middlewares/validar-consulta.js: valida parâmetros de consulta.
 *
 * Segurança:
 * - Todas as rotas exigem autenticação.
 * - A listagem e a alteração de status são exclusivas de ADMIN.
 * - A consulta e a atualização individual exigem verificação
 *   de propriedade na camada de serviço.
 */

import { Router } from 'express';

import usuarioController from './usuario.controller.js';

import {
    validarConsultaUsuarios,
    validarParametrosUsuario,
    validarAtualizacaoUsuario,
    validarStatusUsuario,
} from './usuario.validation.js';

import autenticar from '../../middlewares/autenticar.js';
import autorizarPapel from '../../middlewares/autorizar-papel.js';
import validarCorpo from '../../middlewares/validar-corpo.js';
import validarParametros from '../../middlewares/validar-parametros.js';
import validarConsulta from '../../middlewares/validar-consulta.js';

// Cria o roteador responsável pelo gerenciamento de usuários.
const router = Router();

// Lista os usuários cadastrados.
// Somente administradores podem consultar a listagem completa.
router.get(
    '/',
    autenticar,
    autorizarPapel('ADMIN'),
    validarConsulta(validarConsultaUsuarios),
    usuarioController.listar,
);

// Altera o status de uma conta.
// A operação é restrita aos administradores.
router.patch(
    '/:id/status',
    autenticar,
    autorizarPapel('ADMIN'),
    validarParametros(validarParametrosUsuario),
    validarCorpo(validarStatusUsuario),
    usuarioController.alterarStatus,
);

// Consulta um usuário específico.
// A camada de serviço deve verificar se o solicitante
// é administrador ou está consultando a própria conta.
router.get(
    '/:id',
    autenticar,
    validarParametros(validarParametrosUsuario),
    usuarioController.obterPorId,
);

// Atualiza os dados de um usuário.
// A camada de serviço deve aplicar a mesma verificação
// de propriedade e impedir alterações indevidas de papel.
router.patch(
    '/:id',
    autenticar,
    validarParametros(validarParametrosUsuario),
    validarCorpo(validarAtualizacaoUsuario),
    usuarioController.atualizar,
);

export default router;
