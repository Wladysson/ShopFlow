
/**
 *
 * Objetivo:
 * Disponibilizar a proteção específica contra excesso de tentativas
 * de autenticação nas rotas de login.
 *
 * Responsabilidades:
 * - Reutilizar o limitador configurado em config/rate-limit.js.
 * - Aplicar a proteção nas rotas de autenticação.
 * - Evitar a criação de instâncias duplicadas do limitador.
 *
 * Integrações:
 * - Configuração config/rate-limit.js.
 * - Rotas do módulo auth.
 * - Endpoint de login da API.
 *
 * Segurança:
 * - Reduz a possibilidade de tentativas automatizadas de autenticação.
 * - Utiliza a política centralizada de limite por endereço IP.
 * - Não altera as credenciais ou os dados de autenticação.
 *
 * Configuração atual:
 * - Limite: 5 requisições.
 * - Janela: 15 minutos.
 * - Identificação: endereço IP da requisição.
 * =============================================================================
 */

// =============================================================================
// IMPORTAÇÕES
// =============================================================================

// Reutiliza o limitador específico de login já configurado pela aplicação.
import { limiterLogin } from '../config/rate-limit.js';

// =============================================================================
// EXPORTAÇÃO DO MIDDLEWARE
// =============================================================================

// Disponibiliza o limitador para utilização nas rotas de autenticação.
export default limiterLogin;
