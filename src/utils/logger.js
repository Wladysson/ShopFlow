
/*
 * Logger centralizado da aplicação.
 *
 * Responsabilidades:
 * - Padronizar os registros de eventos.
 * - Disponibilizar níveis de log informativo, aviso e erro.
 * - Identificar a origem dos registros.
 * - Incluir data e hora em cada evento.
 *
 * Integrações:
 * - Servidor HTTP.
 * - Controladores e serviços.
 * - Repositórios e middlewares.
 * - Configuração do ambiente da aplicação.
 *
 * Segurança:
 * - Não registrar senhas, tokens ou credenciais.
 * - Não registrar corpos completos de requisições.
 * - Não expor informações sensíveis nos registros.
 *
 * Observação:
 * - Utiliza os recursos nativos do Node.js.
 * - Os registros são direcionados para stdout e stderr.
 */

import { NODE_ENV } from '../config/ambiente.js';

// Define os níveis de registro disponíveis.
const NIVEIS_LOG = Object.freeze({
    INFO: 'INFO',
    WARN: 'WARN',
    ERROR: 'ERROR',
});

// Define se registros informativos e de aviso devem ser exibidos.
const AMBIENTE_PRODUCAO = NODE_ENV === 'production';

/**
 * Normaliza os metadados recebidos para evitar valores incompatíveis.
 *
 * @param {unknown} contexto - Informações adicionais do evento.
 * @returns {object | undefined} Contexto normalizado.
 */
function normalizarContexto(contexto) {
    if (contexto === undefined || contexto === null) {
        return undefined;
    }

    if (
        typeof contexto !== 'object' ||
        Array.isArray(contexto) ||
        contexto instanceof Error
    ) {
        return {
            detalhe: String(contexto),
        };
    }

    // Evita alterações no objeto original fornecido pelo chamador.
    return { ...contexto };
}

/**
 * Registra um evento no console com estrutura padronizada.
 *
 * @param {'INFO' | 'WARN' | 'ERROR'} nivel - Nível do registro.
 * @param {string} mensagem - Descrição do evento.
 * @param {string} origem - Componente responsável pelo evento.
 * @param {object} contexto - Metadados adicionais.
 */
function registrar(nivel, mensagem, origem, contexto) {
    if (typeof mensagem !== 'string' || mensagem.trim().length === 0) {
        throw new TypeError('A mensagem do log deve ser uma string não vazia.');
    }

    if (typeof origem !== 'string' || origem.trim().length === 0) {
        throw new TypeError('A origem do log deve ser uma string não vazia.');
    }

    // Evita logs informativos e avisos excessivos em produção.
    if (AMBIENTE_PRODUCAO && nivel !== NIVEIS_LOG.ERROR) {
        return;
    }

    const registro = {
        data: new Date().toISOString(),
        nivel,
        origem,
        mensagem,
        ...(normalizarContexto(contexto)
            ? { contexto: normalizarContexto(contexto) }
            : {}),
    };

    const conteudo = JSON.stringify(registro);

    // Erros são direcionados para stderr; os demais níveis para stdout.
    if (nivel === NIVEIS_LOG.ERROR) {
        console.error(conteudo);
        return;
    }

    if (nivel === NIVEIS_LOG.WARN) {
        console.warn(conteudo);
        return;
    }

    console.info(conteudo);
}

/**
 * Registra uma informação da aplicação.
 *
 * @param {string} mensagem - Descrição do evento.
 * @param {string} origem - Componente responsável pelo evento.
 * @param {object} contexto - Metadados adicionais.
 */
export function info(mensagem, origem = 'Aplicacao', contexto) {
    registrar(NIVEIS_LOG.INFO, mensagem, origem, contexto);
}

/**
 * Registra um aviso da aplicação.
 *
 * @param {string} mensagem - Descrição do evento.
 * @param {string} origem - Componente responsável pelo evento.
 * @param {object} contexto - Metadados adicionais.
 */
export function warn(mensagem, origem = 'Aplicacao', contexto) {
    registrar(NIVEIS_LOG.WARN, mensagem, origem, contexto);
}

/**
 * Registra um erro da aplicação.
 *
 * @param {string} mensagem - Descrição do evento.
 * @param {string} origem - Componente responsável pelo evento.
 * @param {object} contexto - Metadados adicionais.
 */
export function error(mensagem, origem = 'Aplicacao', contexto) {
    registrar(NIVEIS_LOG.ERROR, mensagem, origem, contexto);
}

// Exportação padrão para utilização agrupada.
export default {
    info,
    warn,
    error,
};
