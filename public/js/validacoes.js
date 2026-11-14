
/**
 * Validações reutilizáveis dos formulários do ShopFlow.
 * Camada: frontend / utilitários.
 */

/**
 * Verifica se um valor foi informado.
 * @param {string} valor
 * @returns {boolean}
 */
export function validarCampoObrigatorio(valor) {
  return typeof valor === 'string' && valor.trim().length > 0
}

/**
 * Verifica se o endereço de e-mail possui formato válido.
 * @param {string} email
 * @returns {boolean}
 */
export function validarEmail(email) {
  if (typeof email !== 'string') {
    return false
  }

  const valor = email.trim()

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)
}

/**
 * Verifica se a senha possui pelo menos oito caracteres.
 * @param {string} senha
 * @returns {boolean}
 */
export function validarSenha(senha) {
  return typeof senha === 'string' && senha.length >= 8
}

/**
 * Verifica se a confirmação corresponde à senha informada.
 * @param {string} senha
 * @param {string} confirmacao
 * @returns {boolean}
 */
export function validarConfirmacaoSenha(senha, confirmacao) {
  return (
    typeof senha === 'string' &&
    typeof confirmacao === 'string' &&
    senha === confirmacao
  )
}

/**
 * Verifica se uma quantidade é um número inteiro positivo.
 * @param {number|string} quantidade
 * @returns {boolean}
 */
export function validarQuantidade(quantidade) {
  const valor = Number(quantidade)

  return Number.isInteger(valor) && valor > 0
}

/**
 * Verifica se um preço é um número válido não negativo.
 * @param {number|string} preco
 * @returns {boolean}
 */
export function validarPreco(preco) {
  if (preco === '' || preco === null || preco === undefined) {
    return false
  }

  const valor = Number(preco)

  return Number.isFinite(valor) && valor >= 0
}

/**
 * Verifica se um CEP possui oito dígitos.
 * @param {string} cep
 * @returns {boolean}
 */
export function validarCEP(cep) {
  if (typeof cep !== 'string') {
    return false
  }

  return /^\d{5}-?\d{3}$/.test(cep.trim())
}

/**
 * Verifica se uma sigla corresponde a um estado brasileiro.
 * @param {string} estado
 * @returns {boolean}
 */
export function validarEstado(estado) {
  if (typeof estado !== 'string') {
    return false
  }

  const estados = [
    'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO',
    'MA', 'MT', 'MS', 'MG', 'PA', 'PB', 'PR', 'PE', 'PI',
    'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
  ]

  return estados.includes(estado.trim().toUpperCase())
}

/**
 * Verifica se um valor representa um identificador inteiro positivo.
 * @param {number|string} id
 * @returns {boolean}
 */
export function validarIdentificador(id) {
  const valor = Number(id)

  return Number.isSafeInteger(valor) && valor > 0
}

/**
 * Verifica se um formulário possui campos obrigatórios preenchidos.
 * @param {HTMLFormElement} formulario
 * @returns {boolean}
 */
export function validarFormulario(formulario) {
  if (!(formulario instanceof HTMLFormElement)) {
    return false
  }

  return formulario.checkValidity()
}
