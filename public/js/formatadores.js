/*
 * Arquivo: formatadores.js
 * Camada: apresentação (frontend)
 * Objetivo: padronizar a formatação de valores, datas e informações exibidas na interface.
 */

const FORMATADOR_MOEDA = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
});

const FORMATADOR_DATA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
});

const FORMATADOR_DATA_HORA = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

/**
 * Formata um valor numérico como moeda brasileira.
 *
 * @param {number} valor - Valor monetário a ser formatado.
 * @returns {string} Valor formatado em reais.
 * @throws {Error} Quando o valor não é um número finito.
 */
export function formatarMoeda(valor) {
  if (!Number.isFinite(valor)) {
    throw new Error('O valor monetário informado é inválido.');
  }

  return FORMATADOR_MOEDA.format(valor);
}

/**
 * Formata uma data no padrão brasileiro.
 *
 * @param {string|Date} data - Data que será formatada.
 * @returns {string} Data no formato DD/MM/AAAA.
 * @throws {Error} Quando a data é inválida.
 */
export function formatarData(data) {
  const dataConvertida = data instanceof Date ? data : new Date(data);

  if (Number.isNaN(dataConvertida.getTime())) {
    throw new Error('A data informada é inválida.');
  }

  return FORMATADOR_DATA.format(dataConvertida);
}

/**
 * Formata uma data com horário no padrão brasileiro.
 *
 * @param {string|Date} data - Data e horário que serão formatados.
 * @returns {string} Data e horário formatados.
 * @throws {Error} Quando a data é inválida.
 */
export function formatarDataHora(data) {
  const dataConvertida = data instanceof Date ? data : new Date(data);

  if (Number.isNaN(dataConvertida.getTime())) {
    throw new Error('A data informada é inválida.');
  }

  return FORMATADOR_DATA_HORA.format(dataConvertida);
}

/**
 * Formata um número utilizando separadores brasileiros.
 *
 * @param {number} valor - Número a ser formatado.
 * @returns {string} Número formatado.
 * @throws {Error} Quando o valor não é um número finito.
 */
export function formatarNumero(valor) {
  if (!Number.isFinite(valor)) {
    throw new Error('O número informado é inválido.');
  }

  return new Intl.NumberFormat('pt-BR').format(valor);
}

/**
 * Formata uma quantidade de itens com texto no singular ou plural.
 *
 * @param {number} quantidade - Quantidade de itens.
 * @param {string} singular - Texto utilizado para uma unidade.
 * @param {string} [plural=`${singular}s`] - Texto utilizado para múltiplas unidades.
 * @returns {string} Quantidade acompanhada da descrição.
 * @throws {Error} Quando a quantidade é inválida.
 */
export function formatarQuantidade(quantidade, singular, plural = `${singular}s`) {
  if (!Number.isInteger(quantidade) || quantidade < 0) {
    throw new Error('A quantidade informada é inválida.');
  }

  const descricao = quantidade === 1 ? singular : plural;

  return `${formatarNumero(quantidade)} ${descricao}`;
}

/**
 * Converte um texto para apresentação com a primeira letra maiúscula.
 *
 * @param {string} texto - Texto que será formatado.
 * @returns {string} Texto com a primeira letra em maiúscula.
 */
export function capitalizar(texto) {
  if (typeof texto !== 'string' || texto.length === 0) {
    return '';
  }

  return texto.charAt(0).toLocaleUpperCase('pt-BR') + texto.slice(1);
}

/**
 * Formata um status técnico para uma descrição legível.
 *
 * @param {string} status - Status recebido da API.
 * @returns {string} Descrição amigável do status.
 */
export function formatarStatus(status) {
  const statusMapeados = {
    PENDING: 'Pendente',
    PAID: 'Pago',
    PROCESSING: 'Em processamento',
    SHIPPED: 'Enviado',
    DELIVERED: 'Entregue',
    CANCELLED: 'Cancelado',
    ACTIVE: 'Ativo',
    INACTIVE: 'Inativo',
    ADMIN: 'Administrador',
    CUSTOMER: 'Cliente',
  };

  if (typeof status !== 'string') {
    return 'Não informado';
  }

  return statusMapeados[status] ?? capitalizar(status.toLocaleLowerCase('pt-BR'));
}
