// Feriados nacionais (BrasilAPI): lista do ano, filtro por mês e resumo de dias úteis.
import { getFeriados } from '../api.js';
import { $, el, showLoading, showError, showEmpty, clearState, setFieldError } from '../ui.js';
import { parseISODate, pluralize } from '../utils.js';

const ANO_MIN = 1900;
const ANO_MAX = 2199;
const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'long' });
const monthShort = new Intl.DateTimeFormat('pt-BR', { month: 'short' });

const state = { ano: null, feriados: [], controller: null };
let ui = {};

const isWeekend = (date) => date.getDay() === 0 || date.getDay() === 6;

const startOfToday = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
};

const daysUntil = (date) => Math.round((date - startOfToday()) / 86_400_000);

const relativeLabel = (days) => (days === 0 ? 'Hoje' : days === 1 ? 'Amanhã' : `Em ${days} dias`);

const load = async (ano) => {
  state.controller?.abort();
  const controller = new AbortController();
  state.controller = controller;

  state.ano = ano;
  ui.ano.value = ano;
  ui.resultado.replaceChildren();
  showLoading(ui.status, `Buscando os feriados de ${ano}…`);

  try {
    const data = await getFeriados(ano, { signal: controller.signal });
    if (controller !== state.controller) return;

    state.feriados = data
      .map((feriado) => ({ ...feriado, data: parseISODate(feriado.date) }))
      .sort((a, b) => a.data - b.data);
    clearState(ui.status);
    render();
  } catch (error) {
    if (error.name === 'AbortError' || controller !== state.controller) return;
    state.feriados = [];
    showError(ui.status, error, { title: `Não foi possível buscar os feriados de ${ano}`, onRetry: () => load(ano) });
  }
};

const render = () => {
  const mes = ui.mes.value === '' ? null : Number(ui.mes.value);
  const lista = mes === null ? state.feriados : state.feriados.filter((f) => f.data.getMonth() === mes);

  if (state.feriados.length === 0) {
    showEmpty(ui.resultado, `Nenhum feriado nacional em ${state.ano}`, 'A API não devolveu datas para esse ano.');
    return;
  }

  const uteis = state.feriados.filter((f) => !isWeekend(f.data)).length;
  const resumo = el('p', { class: 'summary' },
    `Em ${state.ano}, a BrasilAPI lista ${pluralize(state.feriados.length, 'feriado nacional', 'feriados nacionais')}. `,
    `${uteis} ${uteis === 1 ? 'cai' : 'caem'} de segunda a sexta.`);

  if (lista.length === 0) {
    ui.resultado.replaceChildren(resumo);
    ui.resultado.append(el('div', { class: 'state state--empty' },
      el('p', { class: 'state__title' }, `Nenhum feriado nacional em ${MESES[mes]}`),
      el('p', {}, 'Escolha outro mês ou volte para “Todos os meses”.')));
    return;
  }

  // O próximo feriado só faz sentido quando o ano exibido é o ano atual.
  const proximo = state.ano === new Date().getFullYear()
    ? state.feriados.find((f) => daysUntil(f.data) >= 0)
    : null;

  const itens = lista.map((feriado) => {
    const fimDeSemana = isWeekend(feriado.data);
    const ehProximo = feriado === proximo;
    return el('li', { class: `holiday${ehProximo ? ' holiday--next' : ''}` },
      el('time', { class: 'holiday__date', datetime: feriado.date },
        el('span', { class: 'holiday__day' }, String(feriado.data.getDate())),
        el('span', { class: 'holiday__month' }, monthShort.format(feriado.data).replace('.', ''))),
      el('div', { class: 'holiday__body' },
        el('p', { class: 'holiday__name' }, feriado.name),
        el('p', { class: 'holiday__weekday' }, weekday.format(feriado.data)),
        ehProximo ? el('span', { class: 'chip chip--accent' }, `Próximo feriado: ${relativeLabel(daysUntil(feriado.data)).toLowerCase()}`) : null,
        fimDeSemana ? el('span', { class: 'chip' }, 'Cai no fim de semana') : null));
  });

  ui.resultado.replaceChildren(resumo, el('ul', { class: 'holidays' }, ...itens));
};

const submitYear = () => {
  const ano = Number(ui.ano.value);
  if (!Number.isInteger(ano) || ano < ANO_MIN || ano > ANO_MAX) {
    setFieldError(ui.ano, ui.erro, `Digite um ano entre ${ANO_MIN} e ${ANO_MAX}.`);
    ui.ano.focus();
    return;
  }
  setFieldError(ui.ano, ui.erro);
  load(ano);
};

export const init = () => {
  ui = {
    form: $('#feriados-form'),
    ano: $('#feriados-ano'),
    erro: $('#feriados-erro'),
    mes: $('#feriados-mes'),
    status: $('#feriados-status'),
    resultado: $('#feriados-resultado'),
  };

  ui.mes.replaceChildren(
    el('option', { value: '' }, 'Todos os meses'),
    ...MESES.map((nome, i) => el('option', { value: String(i) }, nome.charAt(0).toUpperCase() + nome.slice(1))),
  );

  ui.form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitYear();
  });

  ui.form.querySelectorAll('[data-passo]').forEach((button) => {
    button.addEventListener('click', () => {
      const atual = Number(ui.ano.value) || new Date().getFullYear();
      const novo = Math.min(ANO_MAX, Math.max(ANO_MIN, atual + Number(button.dataset.passo)));
      ui.ano.value = novo;
      submitYear();
    });
  });

  ui.mes.addEventListener('change', () => {
    if (state.feriados.length) render();
  });

  load(new Date().getFullYear());
};
