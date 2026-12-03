// Ponto de entrada: navegação entre as seções (por hash da URL) e carregamento sob demanda.
import * as localidades from './modules/localidades.js';
import * as feriados from './modules/feriados.js';
import * as cep from './modules/cep.js';
import * as cnpj from './modules/cnpj.js';
import * as bancos from './modules/bancos.js';

const SITE = 'Dados do Brasil';

const routes = {
  localidades: { title: 'Estados e municípios', module: localidades },
  feriados: { title: 'Feriados nacionais', module: feriados },
  cep: { title: 'Consulta de CEP', module: cep },
  cnpj: { title: 'Consulta de CNPJ', module: cnpj },
  bancos: { title: 'Bancos do Brasil', module: bancos },
};

const DEFAULT_ROUTE = 'localidades';
const started = new Set();
let firstNavigation = true;

const currentRoute = () => {
  const id = window.location.hash.slice(1);
  return id in routes ? id : DEFAULT_ROUTE;
};

const navigate = () => {
  const id = currentRoute();

  document.querySelectorAll('.panel').forEach((panel) => {
    panel.hidden = panel.id !== `painel-${id}`;
  });

  document.querySelectorAll('.main-nav a').forEach((link) => {
    const active = link.getAttribute('href') === `#${id}`;
    if (active) {
      link.setAttribute('aria-current', 'page');
      link.scrollIntoView({ inline: 'nearest', block: 'nearest' }); // deixa a aba ativa visível no celular
    } else link.removeAttribute('aria-current');
  });

  document.title = `${routes[id].title} | ${SITE}`;

  // Cada seção só chama a sua API na primeira visita.
  if (!started.has(id)) {
    started.add(id);
    routes[id].module.init();
  }

  // Depois da primeira carga, leva o foco para o título da seção (leitores de tela anunciam a mudança).
  if (!firstNavigation) {
    const heading = document.getElementById(`titulo-${id}`);
    heading?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
  }
  firstNavigation = false;
};

window.addEventListener('hashchange', navigate);
navigate();
