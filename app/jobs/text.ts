import type { Lang } from './api';
import { WORDS } from './words';

/** English text is the key. Text we have no translation for, such as an owner's own words, stays as it is. */
export const translate = (lang: Lang, text: string, values?: Record<string, string | number>) => {
  const words =
    lang === 'en' ? undefined : (WORDS as Record<string, readonly [string, string]>)[text];
  const found = words ? words[lang === 'mr' ? 0 : 1] : text;
  return values ? found.replace(/\{(\w+)\}/g, (all, name) => String(values[name] ?? all)) : found;
};
