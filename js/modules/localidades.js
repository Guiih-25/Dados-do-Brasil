// Estados e municípios (API de Localidades do IBGE).
// Fluxo: carrega os estados -> usuário escolhe um (mapa ou select) -> carrega os municípios dele.
import { getEstados, getMunicipios } from '../api.js';
import { $, el, ficha, showLoading, showError, showEmpty, clearState, prefersReducedMotion } from '../ui.js';
import { debounce, normalize, pluralize, formatNumber } from '../utils.js';

const PAGE_SIZE = 48;

// Posição [linha, coluna] de cada estado no mapa em grade (uma forma aproximada do país).
const TILE_POSITIONS = {
  RR: [1, 3], AP: [1, 4],
  AM: [2, 3], PA: [2, 4], MA: [2, 5], CE: [2, 6], RN: [2, 7],
  AC: [3, 1], RO: [3, 2], MT: [3, 3], TO: [3, 4], PI: [3, 5], PE: [3, 6], PB: [3, 7],
  MS: [4, 3], GO: [4, 4], DF: [4, 5], BA: [4, 6], AL: [4, 7],
  SP: [5, 3], MG: [5, 4], ES: [5, 5], SE: [5, 7],
  PR: [6, 3], RJ: [6, 4],
  SC: [7, 3],
  RS: [8, 3],
};

const state = {
  estados: [],
  estado: null,
  municipios: [],
  municipio: null,
  filtro: '',
  visiveis: PAGE_SIZE,
  controller: null,
};

let ui = {};

// ---------- Estados ----------
const loadEstados = async () => {
  showLoading(ui.statusEstados, 'Carregando os estados…');
  try {
    state.estados = await getEstados();
    clearState(ui.statusEstados);
    renderEstadoOptions();
    renderMapa();
  } catch (error) {
    showError(ui.statusEstados, error, { title: 'Não foi possível carregar os estados', onRetry: loadEstados });
  }
};

const renderEstadoOptions = () => {
  const options = state.estados.map((estado) =>
    el('option', { value: estado.sigla }, `${estado.nome} (${estado.sigla})`));
  ui.selectEstado.replaceChildren(el('option', { value: '' }, 'Selecione um estado'), ...options);
  ui.selectEstado.disabled = false;
};

const renderMapa = () => {
  const tiles = state.estados
    .filter((estado) => TILE_POSITIONS[estado.sigla])
    .map((estado, index) => {
      const [row, col] = TILE_POSITIONS[estado.sigla];
      return el('button', {
        type: 'button',
        class: 'tile',
        'aria-pressed': 'false',
        // O nome acessível começa com o texto visível (a sigla), como pede a WCAG 2.5.3.
        'aria-label': `${estado.sigla}, ${estado.nome}, região ${estado.regiao.nome}`,
        dataset: { uf: estado.sigla, regiao: estado.regiao.sigla },
        style: { 'grid-row': row, 'grid-column': col, '--i': index },
        onclick: () => selectEstado(estado.sigla),
      }, estado.sigla);
    });
  ui.mapa.replaceChildren(...tiles);
};

const syncEstadoControls = (uf) => {
  ui.selectEstado.value = uf;
  ui.mapa.querySelectorAll('.tile').forEach((tile) => {
    tile.setAttribute('aria-pressed', String(tile.dataset.uf === uf));
  });
};

// Convite exibido enquanto nenhum estado foi escolhido.
const renderDica = () => {
  showEmpty(ui.estadoFicha, 'Nenhum estado escolhido', 'Clique em um estado no mapa ou use a lista ao lado para ver os dados dele e os municípios.');
};

const selectEstado = async (uf) => {
  state.controller?.abort();
  syncEstadoControls(uf);
  resetMunicipios();
  if (!uf) {
    renderDica();
    return;
  }

  const estado = state.estados.find((item) => item.sigla === uf);
  state.estado = estado;

  const controller = new AbortController();
  state.controller = controller;
  showLoading(ui.statusMunicipios, `Carregando os municípios de ${estado.nome}…`);

  try {
    const municipios = await getMunicipios(estado.id, { signal: controller.signal });
    if (controller !== state.controller) return; // o usuário já escolheu outro estado

    state.municipios = municipios;
    clearState(ui.statusMunicipios);
    renderEstadoFicha();
    renderMunicipioOptions();
    ui.bloco.hidden = false;
    renderLista();
    // No celular a ficha fica abaixo do mapa: traz para a tela só se estiver fora dela.
    ui.estadoFicha.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  } catch (error) {
    if (error.name === 'AbortError' || controller !== state.controller) return;
    showError(ui.statusMunicipios, error, {
      title: `Não foi possível carregar os municípios de ${estado.nome}`,
      onRetry: () => selectEstado(uf),
    });
  }
};

const renderEstadoFicha = () => {
  const { estado, municipios } = state;
  ui.estadoFicha.replaceChildren(ficha({
    title: estado.nome,
    accent: estado.regiao.sigla,
    badge: el('span', { class: 'chip', dataset: { regiao: estado.regiao.sigla } }, `Região ${estado.regiao.nome}`),
    rows: [
      ['Sigla', estado.sigla],
      ['Código IBGE', String(estado.id)],
      ['Municípios', formatNumber(municipios.length)],
    ],
  }));
};

// ---------- Municípios ----------
const resetMunicipios = () => {
  state.municipios = [];
  state.municipio = null;
  state.filtro = '';
  state.visiveis = PAGE_SIZE;
  state.estado = null;
  ui.filtro.value = '';
  ui.bloco.hidden = true;
  ui.maisBtn.hidden = true;
  ui.lista.replaceChildren();
  ui.contagem.textContent = '';
  ui.estadoFicha.replaceChildren();
  ui.municipioFicha.replaceChildren();
  clearState(ui.statusMunicipios);
  ui.selectMunicipio.replaceChildren(el('option', { value: '' }, 'Escolha um estado primeiro'));
  ui.selectMunicipio.disabled = true;
};

const renderMunicipioOptions = () => {
  const options = state.municipios.map((municipio) => el('option', { value: municipio.id }, municipio.nome));
  ui.selectMunicipio.replaceChildren(el('option', { value: '' }, 'Selecione um município'), ...options);
  ui.selectMunicipio.disabled = false;
};

const filtrados = () => {
  const termo = normalize(state.filtro);
  return termo ? state.municipios.filter((m) => normalize(m.nome).includes(termo)) : state.municipios;
};

const renderLista = () => {
  const todos = filtrados();
  const visiveis = todos.slice(0, state.visiveis);
  const restantes = todos.length - visiveis.length;

  if (todos.length === 0) {
    showEmpty(ui.lista, 'Nenhum município encontrado', `Nada começa ou contém “${state.filtro.trim()}”. Confira a grafia ou apague o filtro.`);
    ui.contagem.textContent = '';
    ui.maisBtn.hidden = true;
    return;
  }

  const items = visiveis.map((municipio) =>
    el('li', {},
      el('button', {
        type: 'button',
        class: 'muni',
        'aria-pressed': String(state.municipio?.id === municipio.id),
        dataset: { id: municipio.id },
        onclick: () => selectMunicipio(municipio.id),
      }, municipio.nome)));
  ui.lista.replaceChildren(el('ul', { class: 'muni-list' }, ...items));

  const total = pluralize(todos.length, 'município', 'municípios');
  ui.contagem.textContent = restantes > 0
    ? `Mostrando ${formatNumber(visiveis.length)} de ${total}.`
    : state.filtro.trim() ? `${total} encontrado${todos.length === 1 ? '' : 's'}.` : `${total} no estado.`;

  ui.maisBtn.hidden = restantes === 0;
  ui.maisBtn.textContent = `Mostrar mais ${Math.min(PAGE_SIZE, restantes)}`;
};

const selectMunicipio = (id) => {
  const municipio = state.municipios.find((item) => String(item.id) === String(id));
  state.municipio = municipio ?? null;

  ui.selectMunicipio.value = municipio ? municipio.id : '';
  ui.lista.querySelectorAll('.muni').forEach((button) => {
    button.setAttribute('aria-pressed', String(municipio && button.dataset.id === String(municipio.id)));
  });

  if (!municipio) {
    ui.municipioFicha.replaceChildren();
    return;
  }
  renderMunicipioFicha(municipio);
  ui.municipioFicha.scrollIntoView({ block: 'nearest', behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
};

const renderMunicipioFicha = (municipio) => {
  const micro = municipio.microrregiao;
  const imediata = municipio['regiao-imediata'];
  const { estado } = state;

  ui.municipioFicha.replaceChildren(ficha({
    title: municipio.nome,
    accent: estado.regiao.sigla,
    subtitle: `${estado.nome}, região ${estado.regiao.nome}`,
    rows: [
      ['Código IBGE', String(municipio.id)],
      ['Microrregião', micro?.nome],
      ['Mesorregião', micro?.mesorregiao?.nome],
      ['Região imediata', imediata?.nome],
      ['Região intermediária', imediata?.['regiao-intermediaria']?.nome],
    ],
  }));
};

// ---------- Inicialização ----------
export const init = () => {
  ui = {
    mapa: $('#mapa-estados'),
    statusEstados: $('#estados-status'),
    statusMunicipios: $('#municipios-status'),
    selectEstado: $('#select-estado'),
    selectMunicipio: $('#select-municipio'),
    estadoFicha: $('#estado-ficha'),
    municipioFicha: $('#municipio-ficha'),
    bloco: $('#municipios-bloco'),
    filtro: $('#municipio-filtro'),
    contagem: $('#municipios-contagem'),
    lista: $('#municipios-lista'),
    maisBtn: $('#municipios-mais'),
  };

  $('#form-localidades').addEventListener('submit', (event) => event.preventDefault());
  ui.selectEstado.addEventListener('change', () => selectEstado(ui.selectEstado.value));
  ui.selectMunicipio.addEventListener('change', () => selectMunicipio(ui.selectMunicipio.value));

  ui.filtro.addEventListener('input', debounce(() => {
    state.filtro = ui.filtro.value;
    state.visiveis = PAGE_SIZE;
    renderLista();
  }, 200));

  ui.maisBtn.addEventListener('click', () => {
    state.visiveis += PAGE_SIZE;
    renderLista();
  });

  renderDica();
  loadEstados();
};
