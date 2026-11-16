/*
 *
 * Responsabilidades:
 * - Gerar tokens JWT para usuários autenticados.
 * - Verificar a assinatura e a validade dos tokens recebidos.
 * - Definir o algoritmo criptográfico permitido.
 * - Configurar emissor, audiência e tempo de expiração dos tokens.
 * - Padronizar as informações de identificação presentes no payload.
 *
 * Integrações:
 * - config/ambiente.js: fornece o segredo e o tempo de expiração.
 * - jsonwebtoken: biblioteca utilizada para assinatura e verificação.
 * - utils/tokens.js: poderá centralizar operações auxiliares relacionadas aos tokens.
 * - modules/auth/: utiliza a geração de tokens durante a autenticação.
 * - middlewares/autenticar.js: utiliza a verificação dos tokens recebidos.
 *
 * Segurança:
 * - Utiliza exclusivamente o algoritmo HS256.
 * - Não inclui senhas ou informações sensíveis no payload.
 * - Define emissor e audiência para restringir a aceitação dos tokens.
 * - Utiliza o identificador do usuário no campo subject (sub).
 * - Verifica assinatura, expiração, emissor e audiência.
 * - Não aceita tokens expirados ou assinados com algoritmos diferentes.
 */

import jwt from 'jsonwebtoken';

import ambiente from './ambiente.js';

// Segredo utilizado para assinar e verificar os tokens.
// Seu valor deve ser mantido exclusivamente nas variáveis de ambiente.
const SEGREDO_JWT = ambiente.JWT_SECRET;

// Define o tempo de validade dos tokens emitidos pela aplicação.
const EXPIRACAO_JWT = ambiente.JWT_EXPIRES_IN;

// Identifica a aplicação responsável pela emissão dos tokens.
const EMISSOR_JWT = 'shopflow-api';

// Identifica a aplicação para a qual os tokens foram emitidos.
const AUDIENCIA_JWT = 'shopflow-client';

// Define explicitamente o algoritmo permitido para assinatura e verificação.
const ALGORITMO_JWT = 'HS256';

// Papéis reconhecidos pelo sistema de autorização do ShopFlow.
const PAPEIS_PERMITIDOS = ['CUSTOMER', 'ADMIN'];

// Gera um token JWT para um usuário autenticado.
function assinarToken(usuario) {
  // Impede a emissão de tokens sem identificação válida.
  if (!usuario || usuario.id === undefined || usuario.id === null) {
    throw new Error('Não é possível gerar um token sem identificador de usuário.');
  }

  // Aceita os nomes utilizados nas diferentes camadas da aplicação.
  const papel = usuario.papel ?? usuario.role;

  // Impede que um usuário receba um papel não reconhecido pela aplicação.
  if (!PAPEIS_PERMITIDOS.includes(papel)) {
    throw new Error('Não é possível gerar um token com papel inválido.');
  }

  // Converte o identificador para texto, conforme o padrão JWT para subject.
  const identificador = String(usuario.id);

  if (!identificador.trim()) {
    throw new Error('O identificador do usuário não pode estar vazio.');
  }

  // Mantém somente informações necessárias para identificar e autorizar o usuário.
  const payload = {
    role: papel,
  };

  // Assina o token com as configurações centralizadas da aplicação.
  return jwt.sign(payload, SEGREDO_JWT, {
    algorithm: ALGORITMO_JWT,
    expiresIn: EXPIRACAO_JWT,
    issuer: EMISSOR_JWT,
    audience: AUDIENCIA_JWT,
    subject: identificador,
  });
}

// Verifica a validade de um token e retorna seu payload decodificado.
function verificarToken(token) {
  // Impede que valores ausentes ou diferentes de texto sejam processados.
  if (typeof token !== 'string' || token.trim() === '') {
    throw new Error('Token JWT não informado ou inválido.');
  }

  // Verifica assinatura, expiração, emissor, audiência e algoritmo.
  const payload = jwt.verify(token, SEGREDO_JWT, {
    algorithms: [ALGORITMO_JWT],
    issuer: EMISSOR_JWT,
    audience: AUDIENCIA_JWT,
  });

  // Garante que o token possua a identificação esperada.
  if (
    typeof payload !== 'object' ||
    typeof payload.sub !== 'string' ||
    payload.sub.trim() === ''
  ) {
    throw new Error('Token JWT não possui identificação de usuário válida.');
  }

  // Garante que o papel informado no token seja reconhecido pelo sistema.
  if (!PAPEIS_PERMITIDOS.includes(payload.role)) {
    throw new Error('Token JWT possui papel de usuário inválido.');
  }

  return payload;
}

// Exporta as operações utilizadas pelos módulos de autenticação.
export {
  assinarToken,
  verificarToken,
};

// Disponibiliza as operações como interface padrão de gerenciamento JWT.
export default {
  assinarToken,
  verificarToken,
};
