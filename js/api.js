// Camada de acesso às APIs públicas.
// Toda requisição passa por `request`, que cuida de cache, tempo limite e mensagens de erro.

const IBGE = 'https://servicodados.ibge.gov.br/api/v1/localidades';
const BRASIL_API = 'https://brasilapi.com.br/api';
const TIMEOUT_MS = 12000;

/** Erro com mensagem pronta para mostrar ao usuário. */
export class ApiError extends Error {
  constructor(message, kind, status = null) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind; // 'notFound' | 'badRequest' | 'rateLimit' | 'server' | 'network' | 'timeout'
    this.status = status;
  }
}

/** Erros que fazem sentido tentar de novo. */
export const isRetryable = (error) =>
  error instanceof ApiError && ['network', 'timeout', 'server', 'rateLimit'].includes(error.kind);

const cache = new Map();

const errorFromStatus = (status, notFoundMessage) => {
  if (status === 404) {
    return new ApiError(notFoundMessage ?? 'Nada foi encontrado para essa consulta.', 'notFound', status);
  }
  if (status === 400) {
    return new ApiError('A API não aceitou os dados enviados. Confira o que foi digitado.', 'badRequest', status);
  }
  if (status === 429) {
    return new ApiError('Foram feitas consultas demais em pouco tempo. Aguarde um minuto e tente de novo.', 'rateLimit', status);
  }
  return new ApiError('O serviço de dados está instável agora. Tente de novo em instantes.', 'server', status);
};

const request = async (url, { signal, notFound } = {}) => {
  if (cache.has(url)) return cache.get(url);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', () => controller.abort(), { once: true });

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) throw errorFromStatus(response.status, notFound);

    const data = await response.json();
    cache.set(url, data);
    return data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error.name === 'AbortError') {
      // Cancelada por quem chamou: deixa passar para ser ignorada.
      if (signal?.aborted) throw error;
      throw new ApiError('A consulta demorou mais do que o esperado. Tente de novo.', 'timeout');
    }
    // fetch só rejeita por falha de rede (offline, DNS, CORS) ou JSON inválido.
    throw new ApiError('Não foi possível falar com o serviço. Confira sua conexão com a internet e tente de novo.', 'network');
  } finally {
    clearTimeout(timer);
  }
};

// ---- IBGE: localidades ----
export const getEstados = (options) => request(`${IBGE}/estados?orderBy=nome`, options);

export const getMunicipios = (estadoId, options) =>
  request(`${IBGE}/estados/${encodeURIComponent(estadoId)}/municipios?orderBy=nome`, options);

// ---- BrasilAPI ----
export const getFeriados = (ano, options) =>
  request(`${BRASIL_API}/feriados/v1/${encodeURIComponent(ano)}`, {
    ...options,
    notFound: 'A API não tem feriados para esse ano. Tente um ano entre 1900 e 2199.',
  });

export const getCep = (cep, options) =>
  request(`${BRASIL_API}/cep/v2/${encodeURIComponent(cep)}`, {
    ...options,
    notFound: 'Não encontramos esse CEP. Confira os números e tente de novo.',
  });

export const getCnpj = (cnpj, options) =>
  request(`${BRASIL_API}/cnpj/v1/${encodeURIComponent(cnpj)}`, {
    ...options,
    notFound: 'Não encontramos esse CNPJ na base da Receita Federal. Confira os caracteres e tente de novo.',
  });

export const getBancos = (options) => request(`${BRASIL_API}/banks/v1`, options);
