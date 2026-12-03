// Funções pequenas e sem dependência de DOM, fáceis de testar.

export const debounce = (fn, wait = 250) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
};

/** Minúsculas e sem acentos, para comparar textos em buscas. */
export const normalize = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

export const onlyDigits = (value) => String(value ?? '').replace(/\D/g, '');
export const onlyAlphanumeric = (value) => String(value ?? '').replace(/[^0-9a-z]/gi, '').toUpperCase();

// ---- Máscaras ----
export const formatCep = (value) => {
  const digits = onlyDigits(value).slice(0, 8);
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits;
};

export const formatCnpj = (value) => {
  const chars = onlyAlphanumeric(value).slice(0, 14);
  const [a, b, c, d, e] = [chars.slice(0, 2), chars.slice(2, 5), chars.slice(5, 8), chars.slice(8, 12), chars.slice(12)];
  let out = a;
  if (b) out += `.${b}`;
  if (c) out += `.${c}`;
  if (d) out += `/${d}`;
  if (e) out += `-${e}`;
  return out;
};

/** "6134939002" vira "(61) 3493-9002". Se o formato for inesperado, devolve o texto original. */
export const formatPhone = (value) => {
  const digits = onlyDigits(value);
  if (digits.length === 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
  if (digits.length === 11) return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  return String(value ?? '').trim();
};

/**
 * Valida os dígitos verificadores do CNPJ.
 * Aceita o formato numérico e o alfanumérico (letras valem código ASCII - 48).
 */
export const isValidCnpj = (value) => {
  const cnpj = onlyAlphanumeric(value);
  if (!/^[0-9A-Z]{12}[0-9]{2}$/.test(cnpj)) return false;
  if (/^(.)\1+$/.test(cnpj)) return false;

  const digitFor = (base) => {
    const weights = base.length === 12
      ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
      : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const sum = [...base].reduce((total, char, i) => total + (char.charCodeAt(0) - 48) * weights[i], 0);
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };

  const first = digitFor(cnpj.slice(0, 12));
  const second = digitFor(`${cnpj.slice(0, 12)}${first}`);
  return cnpj.slice(12) === `${first}${second}`;
};

// ---- Formatação ----
const brl = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const number = new Intl.NumberFormat('pt-BR');
const longDate = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });

export const formatCurrency = (value) => (Number.isFinite(Number(value)) ? brl.format(Number(value)) : '');
export const formatNumber = (value) => number.format(value);

/** "2026-01-01" vira uma data local (new Date("2026-01-01") usaria UTC e podia voltar um dia). */
export const parseISODate = (iso) => {
  const [year, month, day] = String(iso).split('-').map(Number);
  return new Date(year, month - 1, day);
};

export const formatLongDate = (date) => longDate.format(date);

export const pluralize = (count, singular, plural) =>
  `${formatNumber(count)} ${count === 1 ? singular : plural}`;

const LOWERCASE_WORDS = new Set(['de', 'da', 'do', 'das', 'dos', 'e']);

/** "AVENIDA PAULISTA" vira "Avenida Paulista". Usado em endereços que vêm em caixa alta. */
export const titleCase = (text) =>
  String(text ?? '')
    .toLowerCase()
    .split(' ')
    .map((word, i) => (i > 0 && LOWERCASE_WORDS.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)))
    .join(' ');
