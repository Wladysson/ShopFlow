/*
 *
 * Responsabilidades:
 * - Configurar o limite geral de requisições da API.
 * - Criar uma proteção específica para tentativas de autenticação.
 * - Definir janelas de tempo e quantidades máximas de requisições.
 * - Padronizar as respostas HTTP quando um limite for ultrapassado.
 * - Disponibilizar os limitadores para utilização nas rotas e na aplicação.
 *
 * Integrações:
 * - express-rate-limit: biblioteca de controle de frequência.
 * - app.js: registra o limitador geral na API.
 * - modules/auth/auth.routes.js: deverá registrar o limitador de login.
 *
 * Segurança:
 * - Reduz tentativas automatizadas de acesso.
 * - Dificulta ataques de força bruta contra autenticação.
 * - Utiliza o endereço IP como identificador padrão das requisições.
 * - Não utiliza dados enviados pelo cliente como identificador de limite.
 * - Mantém respostas padronizadas para requisições bloqueadas.
 *
 * Observação:
 * - Os limites são mantidos em memória pelo processo Node.js.
 * - Em uma futura execução com múltiplas instâncias, será necessário
 *   utilizar um armazenamento compartilhado compatível com a biblioteca.
 */

import { rateLimit } from 'express-rate-limit';

// Configurações comuns utilizadas pelos limitadores da aplicação.
const configuracaoPadrao = {
  // Informa ao navegador os limites e o tempo restante utilizando
  // o padrão atual de cabeçalhos de rate limiting.
  standardHeaders: 'draft-8',

  // Desabilita os cabeçalhos legados X-RateLimit-*.
  legacyHeaders: false,

  // Identifica as requisições pelo IP do cliente.
  // A biblioteca utiliza uma implementação compatível com IPv6.
  // O proxy confiável deve ser configurado corretamente no app.js.
  identifier: undefined,

  // Padroniza a resposta quando o limite de requisições é atingido.
  handler(req, res) {
    res.status(429).json({
      erro: {
        codigo: 'LIMITE_REQUISICOES_EXCEDIDO',
        mensagem: 'Muitas requisições foram realizadas. Tente novamente mais tarde.',
      },
    });
  },

  // Impede que falhas internas do armazenamento do limitador
  // sejam silenciosamente tratadas como ausência de proteção.
  passOnStoreError: false,
};

// Limitador geral aplicado às rotas da API.
const limiterGeral = rateLimit({
  ...configuracaoPadrao,

  // Define uma janela de quinze minutos para contabilização.
  windowMs: 15 * 60 * 1000,

  // Permite até 300 requisições por IP durante a janela.
  limit: 300,
});

// Limitador específico para as tentativas de autenticação.
const limiterLogin = rateLimit({
  ...configuracaoPadrao,

  // Define uma janela de quinze minutos para tentativas de login.
  windowMs: 15 * 60 * 1000,

  // Permite até cinco tentativas por IP durante a janela.
  limit: 5,

  // Identifica a proteção nos cabeçalhos de rate limiting.
  // A mensagem é genérica para não revelar informações da autenticação.
  handler(req, res) {
    res.status(429).json({
      erro: {
        codigo: 'LIMITE_LOGIN_EXCEDIDO',
        mensagem: 'Muitas tentativas de autenticação. Tente novamente mais tarde.',
      },
    });
  },
});

// Exporta o limitador geral para registro no app.js.
export {
  limiterGeral,
  limiterLogin,
};
