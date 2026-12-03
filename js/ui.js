// Ajudantes de interface: criação de elementos e estados de carregamento, erro e vazio.
import { ApiError, isRetryable } from './api.js';

export const $ = (selector, root = document) => root.querySelector(selector);

/**
 * Cria um elemento. Textos entram como nós de texto, nunca como HTML,
 * então nenhum dado vindo da API consegue injetar marcação na página.
 */
export const el = (tag, attrs = {}, ...children) => {
  const node = document.createElement(tag);

  for (const [key, value] of Object.entries(attrs)) {
    if (value == null || value === false) continue;

    if (key === 'class') node.className = value;
    else if (key === 'dataset') Object.assign(node.dataset, value);
    else if (key === 'style' && typeof value === 'object') {
      for (const [prop, val] of Object.entries(value)) node.style.setProperty(prop, val);
    } else if (key.startsWith('on') && typeof value === 'function') {
      node.addEventListener(key.slice(2).toLowerCase(), value);
    } else node.setAttribute(key, value === true ? '' : value);
  }

  node.append(...children.flat().filter((child) => child != null && child !== false));
  return node;
};

// ---- Estados da interface ----
export const showLoading = (container, message = 'Carregando…') => {
  container.replaceChildren(
    el('div', { class: 'state state--loading', role: 'status' },
      el('span', { class: 'spinner', 'aria-hidden': 'true' }),
      el('p', {}, message)),
  );
};

export const showError = (container, error, { title = 'Não foi possível concluir a consulta', onRetry } = {}) => {
  const message = error instanceof ApiError ? error.message : 'Algo deu errado por aqui. Tente de novo.';
  const children = [el('p', { class: 'state__title' }, title), el('p', {}, message)];

  if (onRetry && isRetryable(error)) {
    children.push(el('button', { class: 'btn btn--ghost', type: 'button', onclick: onRetry }, 'Tentar de novo'));
  }
  container.replaceChildren(el('div', { class: 'state state--error', role: 'alert' }, ...children));
};

export const showEmpty = (container, title, hint) => {
  container.replaceChildren(
    el('div', { class: 'state state--empty' },
      el('p', { class: 'state__title' }, title),
      hint ? el('p', {}, hint) : null),
  );
};

export const clearState = (container) => container.replaceChildren();

/** Erro de validação ligado a um campo (acessível: aria-invalid + texto lido pelo leitor de tela). */
export const setFieldError = (input, errorElement, message = '') => {
  errorElement.textContent = message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
};

// ---- Ficha: bloco com título e pares rótulo/valor (<dl>) ----
export const ficha = ({ title, subtitle, badge, accent, rows, footer }) => {
  const items = rows
    .filter(([, value]) => value !== null && value !== undefined && value !== '')
    .map(([label, value]) => el('div', { class: 'ficha__row' }, el('dt', {}, label), el('dd', {}, value)));

  return el('article', { class: 'ficha', dataset: accent ? { regiao: accent } : {} },
    el('header', { class: 'ficha__head' },
      el('h3', {}, title),
      badge ?? null,
      subtitle ? el('p', {}, subtitle) : null),
    el('dl', { class: 'ficha__list' }, ...items),
    footer ?? null);
};

export const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
