// Consulta de CEP (BrasilAPI, versão 2).
import { getCep } from '../api.js';
import { $, el, ficha, showLoading, showError, clearState, setFieldError } from '../ui.js';
import { formatCep, onlyDigits, titleCase } from '../utils.js';

const EXEMPLO = '01310100';

let ui = {};
let controller = null;

const mapLink = (location) => {
  const lat = Number.parseFloat(location?.coordinates?.latitude);
  const lon = Number.parseFloat(location?.coordinates?.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;

  return el('p', { class: 'ficha__footer' },
    el('a', {
      href: `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`,
      target: '_blank',
      rel: 'noopener noreferrer',
    }, 'Abrir o local no mapa', el('span', { class: 'sr-only' }, ' (abre em nova aba)')));
};

const renderResultado = (data) => {
  ui.resultado.replaceChildren(ficha({
    title: `CEP ${formatCep(data.cep)}`,
    subtitle: `${titleCase(data.city)}, ${data.state}`,
    rows: [
      ['Rua', data.street ? titleCase(data.street) : ''],
      ['Bairro', data.neighborhood ? titleCase(data.neighborhood) : ''],
      ['Cidade', data.city ? titleCase(data.city) : ''],
      ['Estado', data.state],
    ],
    footer: mapLink(data.location),
  }));
};

const load = async (cep) => {
  controller?.abort();
  const current = new AbortController();
  controller = current;

  ui.resultado.replaceChildren();
  showLoading(ui.status, `Consultando o CEP ${formatCep(cep)}…`);

  try {
    const data = await getCep(cep, { signal: current.signal });
    if (current !== controller) return;
    clearState(ui.status);
    renderResultado(data);
  } catch (error) {
    if (error.name === 'AbortError' || current !== controller) return;
    showError(ui.status, error, { title: `Consulta do CEP ${formatCep(cep)} sem resultado`, onRetry: () => load(cep) });
  }
};

const submit = () => {
  const cep = onlyDigits(ui.input.value);
  if (cep.length !== 8) {
    setFieldError(ui.input, ui.erro, 'O CEP precisa ter 8 números. Exemplo: 01310-100.');
    ui.input.focus();
    return;
  }
  setFieldError(ui.input, ui.erro);
  load(cep);
};

export const init = () => {
  ui = {
    form: $('#cep-form'),
    input: $('#cep-input'),
    erro: $('#cep-erro'),
    status: $('#cep-status'),
    resultado: $('#cep-resultado'),
  };

  ui.input.addEventListener('input', () => {
    ui.input.value = formatCep(ui.input.value);
    if (ui.input.getAttribute('aria-invalid')) setFieldError(ui.input, ui.erro);
  });

  ui.form.addEventListener('submit', (event) => {
    event.preventDefault();
    submit();
  });

  $('#cep-exemplo').addEventListener('click', () => {
    ui.input.value = formatCep(EXEMPLO);
    submit();
  });
};
