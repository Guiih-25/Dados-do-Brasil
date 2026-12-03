// Bancos do Brasil (BrasilAPI): tabela com busca por nome, código ou ISPB.
import { getBancos } from '../api.js';
import { $, el, showLoading, showError, showEmpty, clearState } from '../ui.js';
import { debounce, normalize, pluralize, formatNumber } from '../utils.js';

const PAGE_SIZE = 40;
const collator = new Intl.Collator('pt-BR');

const state = { bancos: [], filtro: '', visiveis: PAGE_SIZE };
let ui = {};

const load = async () => {
  showLoading(ui.status, 'Carregando a lista de bancos…');
  try {
    const data = await getBancos();
    state.bancos = data
      .map((banco) => ({
        codigo: banco.code,
        nome: banco.fullName || banco.name || 'Sem nome',
        ispb: banco.ispb,
        busca: normalize(`${banco.fullName ?? ''} ${banco.name ?? ''} ${banco.code ?? ''} ${banco.ispb ?? ''}`),
      }))
      .sort((a, b) => collator.compare(a.nome, b.nome));
    clearState(ui.status);
    render();
  } catch (error) {
    showError(ui.status, error, { title: 'Não foi possível carregar os bancos', onRetry: load });
  }
};

const render = () => {
  const termo = normalize(state.filtro);
  const todos = termo ? state.bancos.filter((banco) => banco.busca.includes(termo)) : state.bancos;
  const visiveis = todos.slice(0, state.visiveis);
  const restantes = todos.length - visiveis.length;

  if (todos.length === 0) {
    showEmpty(ui.resultado, 'Nenhum banco encontrado', `Nada combina com “${state.filtro.trim()}”. Tente o nome completo, só o código ou o ISPB.`);
    ui.contagem.textContent = '';
    ui.maisBtn.hidden = true;
    return;
  }

  const linhas = visiveis.map((banco) =>
    el('tr', {},
      el('td', { class: 'num' }, banco.codigo ?? '—'),
      el('th', { scope: 'row' }, banco.nome),
      el('td', { class: 'num' }, banco.ispb ?? '—')));

  ui.resultado.replaceChildren(
    el('div', { class: 'table-wrap' },
      el('table', { class: 'table' },
        el('caption', { class: 'sr-only' }, 'Bancos e instituições de pagamento do Brasil, em ordem alfabética'),
        el('thead', {}, el('tr', {},
          el('th', { scope: 'col' }, 'Código'),
          el('th', { scope: 'col' }, 'Instituição'),
          el('th', { scope: 'col' }, 'ISPB'))),
        el('tbody', {}, ...linhas))));

  const total = pluralize(todos.length, 'instituição', 'instituições');
  ui.contagem.textContent = restantes > 0
    ? `Mostrando ${formatNumber(visiveis.length)} de ${total}.`
    : termo ? `${total} encontrada${todos.length === 1 ? '' : 's'}.` : `${total} na lista.`;

  ui.maisBtn.hidden = restantes === 0;
  ui.maisBtn.textContent = `Mostrar mais ${Math.min(PAGE_SIZE, restantes)}`;
};

export const init = () => {
  ui = {
    form: $('#bancos-form'),
    filtro: $('#bancos-filtro'),
    status: $('#bancos-status'),
    contagem: $('#bancos-contagem'),
    resultado: $('#bancos-resultado'),
    maisBtn: $('#bancos-mais'),
  };

  ui.form.addEventListener('submit', (event) => event.preventDefault());

  ui.filtro.addEventListener('input', debounce(() => {
    state.filtro = ui.filtro.value;
    state.visiveis = PAGE_SIZE;
    if (state.bancos.length) render();
  }, 200));

  ui.maisBtn.addEventListener('click', () => {
    state.visiveis += PAGE_SIZE;
    render();
  });

  load();
};
