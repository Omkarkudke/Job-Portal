import type { Lang } from './api';
import { WORDS } from './words';

// Salary days are stored in English, such as "5th of the month" or "Every Sat"
const DATE = /^(\d+)(?:st|nd|rd|th) of the month$/;
const DAY = /^Every (Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/;
const salaryDay = (lang: Lang, text: string) => {
  const date = DATE.exec(text);
  if (date) return lang === 'mr' ? `${date[1]} तारखेला` : `${date[1]} तारीख को`;
  const day = DAY.exec(text);
  if (day)
    return lang === 'mr' ? `दर ${translate('mr', day[1])}वारी` : `हर ${translate('hi', day[1])}वार`;
  return text;
};

/** English text is the key. Text we have no translation for, such as an owner's own words, stays as it is. */
export const translate = (
  lang: Lang,
  text: string,
  values?: Record<string, string | number>
): string => {
  const words =
    lang === 'en' ? undefined : (WORDS as Record<string, readonly [string, string]>)[text];
  const found = words ? words[lang === 'mr' ? 0 : 1] : lang === 'en' ? text : salaryDay(lang, text);
  return values ? found.replace(/\{(\w+)\}/g, (all, name) => String(values[name] ?? all)) : found;
};
