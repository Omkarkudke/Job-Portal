/** All times are shown in India time, whatever the phone is set to. */

const IST = 5.5 * 3600_000;
const DAY = 86_400_000;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export type T = (text: string, values?: Record<string, string | number>) => string;

const india = (at: string | number) => new Date(new Date(at).getTime() + IST);

/** Days since 1970 in India. Two times on the same Indian date give the same number. */
export const dayOf = (at: string | number) => Math.floor((new Date(at).getTime() + IST) / DAY);

export const today = () => dayOf(Date.now());

/** The moment of `hour` o'clock (may be 9.5 for 9:30) on an Indian day. */
export const momentOf = (day: number, hour: number) =>
  new Date(day * DAY - IST + hour * 3600_000).toISOString();

export const weekday = (day: number) => DAYS[(day + 4) % 7];
export const dayNumber = (day: number) => new Date(day * DAY).getUTCDate();

export const clock = (hours: number, minutes: number) =>
  `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`;

export const timeOf = (at: string) => {
  const d = india(at);
  return clock(d.getUTCHours(), d.getUTCMinutes());
};

/** "10:00:00" from the server becomes "10:00 AM" */
export const clockText = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return clock(h, m);
};

export const hoursText = (from: string | null, to: string | null) =>
  from && to ? `${clockText(from)} – ${clockText(to)}`.replace(/:00/g, '') : null;

export const hoursLong = (from: string, to: string) => {
  const [a, b] = [from, to].map(x => Number(x.split(':')[0]) * 60 + Number(x.split(':')[1]));
  return Math.round(((b - a + 1440) % 1440) / 30) / 2;
};

export const dateText = (at: string, t: T) => {
  const d = india(at);
  return `${t(DAYS[d.getUTCDay()])}, ${d.getUTCDate()} ${t(MONTHS[d.getUTCMonth()])}`;
};

export const nearDay = (at: string, t: T) => {
  const away = dayOf(at) - today();
  return away === 0 ? t('Today') : away === 1 ? t('Tomorrow') : dateText(at, t);
};

export const whenText = (at: string, t: T) => `${nearDay(at, t)} · ${timeOf(at)}`;

export const agoText = (at: string, t: T) => {
  const hours = Math.floor((Date.now() - new Date(at).getTime()) / 3600_000);
  if (hours < 1) return t('Posted just now');
  if (hours < 24) return t('Posted {n}h ago', { n: hours });
  return t('Posted {n}d ago', { n: Math.floor(hours / 24) });
};

export const leftText = (until: string, t: T) => {
  const minutes = Math.max(0, Math.floor((new Date(until).getTime() - Date.now()) / 60_000));
  return t('{h}h {m}m', { h: Math.floor(minutes / 60), m: minutes % 60 });
};
