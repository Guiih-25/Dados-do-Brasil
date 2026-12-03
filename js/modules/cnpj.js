// Consulta de CNPJ (BrasilAPI). Valida os dígitos verificadores antes de chamar a API.
import { getCnpj } from '../api.js';
import { $, el, ficha, showLoading, showError, clearState, setFieldError } from '../ui.js';
import { formatCep, formatCnpj, formatCurrency, formatPhone, isValidCnpj, onlyAlphanumeric, parseISODate, formatLongDate, titleCase } from '../utils.js';

const EXEMPLO = '00000000000191'; // Banco do Brasil S.A.

let ui = {};
let controller = null;

const address = (data) => {
  const rua = [data.descricao_tipo_de_logradouro, data.logradouro].filter(Boolean).join(' ');
  const numero = data.numero === 'S/N' ? 'sem número' : data.numero;
  const linha1 = [rua && titleCase(rua), numero].filter(Boolean).join(', ');
  const linha2 = [data.complemento && titleCase(data.complemento), data.bairro && titleCase(data.bairro)].filter(Boolean).join(', ');
  const linha3 = [data.municipio && titleCase(data.municipio), data.uf].filter(Boolean).join(' - ');
  return [linha1, linha2, linha3, data.cep ? `CEP ${formatCep(data.cep)}` : ''].filter(Boolean).join('\n');
};

const situacaoChip = (data) => {
  if (!data.descricao_situacao_cadastral) return null;
  const ativa = String(data.descricao_situacao_cadastral).toUpperCase() === 'ATIVA';
  return el('span', { class: `chip ${ativa ? 'chip--ok' : 'chip--warn'}` }, `Situação: ${titleCase(data.descricao_situacao_cadastral)}`);
};

const renderResultado = (data) => {
  const abertura = data.data_inicio_atividade ? formatLongDate(parseISODate(data.data_inicio_atividade)) : '';
  const tipo = data.descricao_identificador_matriz_filial ? titleCase(data.descricao_identificador_matriz_filial) : '';
  const telefone = data.ddd_telefone_1 ? formatPhone(data.ddd_telefone_1) : '';

  ui.resultado.replaceChildren(ficha({
    title: data.nome_fantasia || data.razao_social || `CNPJ ${formatCnpj(data.cnpj)}`,
    subtitle: data.nome_fantasia ? data.razao_social : '',
    badge: situacaoChip(data),
    rows: [
      ['CNPJ', formatCnpj(data.cnpj)],
      ['Tipo', tipo],
      ['Abertura', abertura],
      ['Atividade principal', data.cnae_fiscal_descricao],
      ['Natureza jurídica', data.natureza_juridica],
      ['Porte', data.descricao_porte ? titleCase(data.descricao_porte) : ''],
      ['Capital social', data.capital_social ? formatCurrency(data.capital_social) : ''],
      ['Endereço', el('span', { class: 'multiline' }, address(data))],
      ['Telefone', telefone],
    ],
  }));
};

const load = async (cnpj) => {
  controller?.abort();
  const current = new AbortController();
  controller = current;

  ui.resultado.replaceChildren();
  showLoading(ui.status, `Consultando o CNPJ ${formatCnpj(cnpj)}…`);

  try {
    const data = await getCnpj(cnpj, { signal: current.signal });
    if (current !== controller) return;
    clearState(ui.status);
    renderResultado(data);
  } catch (error) {
    if (error.name === 'AbortError' || current !== controller) return;
    showError(ui.status, error, { title: `Consulta do CNPJ ${formatCnpj(cnpj)} sem resultado`, onRetry: () => load(cnpj) });
  }
};

const submit = () => {
  const cnpj = onlyAlphanumeric(ui.input.value);

  if (cnpj.length !== 14) {
    setFieldError(ui.input, ui.erro, 'O CNPJ precisa ter 14 caracteres. Exemplo: 00.000.000/0001-91.');
    ui.input.focus();
    return;
  }
  if (!isValidCnpj(cnpj)) {
    setFieldError(ui.input, ui.erro, 'Esse CNPJ não é válido: os dois últimos dígitos não conferem. Revise o número.');
    ui.input.focus();
    return;
  }
  setFieldError(ui.input, ui.erro);
  load(cnpj);
};

export const init = () => {
  ui = {
    form: $('#cnpj-form'),
    input: $('#cnpj-input'),
    erro: $('#cnpj-erro'),
    status: $('#cnpj-status'),
    resultado: $('#cnpj-resultado'),
  };

  ui.input.addEventListener('input', () => {
    ui.input.value = formatCnpj(ui.input.value);
    if (ui.input.getAttribute('aria-invalid')) setFieldError(ui.input, ui.erro);
  });

  ui.form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });

  $('#cnpj-exemplo').addEventListener('click', () => {
    ui.input.value = formatCnpj(EXEMPLO);
    submit();
  });
};
