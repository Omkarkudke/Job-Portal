import type { Detail, Kind, MyJob, NewSlot, PayUnit, SaveJob, Shift, Urgency } from './api';
import { readyJob } from './joblist';
import { momentOf, today } from './time';

/** The answers of one job while the owner fills them in. */
export type Draft = {
  title: string;
  kind: Kind;
  photoKey: string | null;
  indoor: boolean;
  urgency: Urgency;
  people: number;
  payMin: string;
  payMax: string;
  payUnit: PayUnit;
  payday: string | null;
  shift: Shift;
  from: string;
  to: string;
  weeklyOff: string | null;
  /** One-time work: the day it happens. */
  day: number;
  /** Meeting people: hours of the day, and the days. null means every day the shop is open. */
  meetFrom: number;
  meetTo: number;
  meetDays: string[] | null;
  details: Detail[];
  note: string;
  business: string;
  second: string | null;
  address: string;
  area: string;
  point: { lat: number; lng: number } | null;
};

export type StepName = 'job' | 'pay' | 'time' | 'shop' | 'meet' | 'check';

export const DOC = 'Any one photo ID';
export const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOUR = 3600_000;
const DAYS_AHEAD = 14;

const PAPERS: Detail[] = [{ type: 'DOCUMENT', text: DOC, must: true }];

export const EMPTY: Draft = {
  title: '',
  kind: 'REGULAR',
  photoKey: null,
  indoor: true,
  urgency: 'THIS_WEEK',
  people: 1,
  payMin: '',
  payMax: '',
  payUnit: 'MONTH',
  payday: '5th of the month',
  shift: 'DAY',
  from: '10:00:00',
  to: '19:00:00',
  weeklyOff: 'Mon',
  day: 0,
  meetFrom: 11,
  meetTo: 17,
  meetDays: null,
  details: PAPERS,
  note: '',
  business: '',
  second: null,
  address: '',
  area: '',
  point: null,
};

export const fromJob = (j: MyJob): Draft => ({
  ...EMPTY,
  title: j.title,
  kind: j.kind,
  photoKey: j.photoKey,
  indoor: j.indoor,
  urgency: j.urgency,
  people: j.peopleNeeded,
  payMin: String(j.payMin),
  payMax: j.payMax === j.payMin ? '' : String(j.payMax),
  payUnit: j.payUnit,
  payday: j.payday,
  shift: j.shift ?? 'DAY',
  from: j.workFrom ?? EMPTY.from,
  to: j.workTo ?? EMPTY.to,
  weeklyOff: j.weeklyOff,
  day: j.startsAt ? Math.floor((new Date(j.startsAt).getTime() + 5.5 * HOUR) / (24 * HOUR)) : 0,
  details: j.details,
  note: j.note ?? '',
  ...shopOf(j),
});

/** The shop part of an old job, so the owner types it only once. */
export const shopOf = (j: MyJob) => ({
  business: j.businessName,
  second: j.secondPhone,
  address: j.address,
  area: j.area,
  point: { lat: j.lat, lng: j.lng },
});

// How many days' pay is in one salary
const DAYS_IN: Partial<Record<PayUnit, number>> = { MONTH: 26, WEEK: 6, DAY: 1 };

/** Plus and minus change the pay by this much. */
export const payStep = (unit: PayUnit) => (unit === 'MONTH' ? 500 : unit === 'WEEK' ? 100 : 50);

/** ₹14,000 a month becomes about ₹550 a day. */
export const convertPay = (pay: string, from: PayUnit, to: PayUnit) => {
  const a = DAYS_IN[from];
  const b = DAYS_IN[to];
  if (!Number(pay) || !a || !b || a === b) return pay;
  const step = payStep(to);
  return String(Math.max(step, Math.round((Number(pay) / a) * (b / step)) * step));
};

/** The owner picked a job: fill in what we know. An unknown job keeps an empty pay. */
export const pickJob = (d: Draft, title: string): Draft => {
  const job = readyJob(title);
  const papers: Detail[] = job?.licence
    ? [...PAPERS, { type: 'DOCUMENT', text: 'Driving licence', must: true }]
    : PAPERS;
  const unit = d.kind === 'ONE_TIME' ? 'DAY' : 'MONTH';
  return {
    ...d,
    title,
    kind: d.kind === 'ONE_TIME' ? 'ONE_TIME' : (job?.kind ?? 'REGULAR'),
    indoor: !job?.outdoor,
    payMin: job ? convertPay(String(job.pay[0]), 'MONTH', unit) : '',
    payMax: job ? convertPay(String(job.pay[1]), 'MONTH', unit) : '',
    payUnit: unit,
    payday: unit === 'DAY' ? 'Same day' : EMPTY.payday,
    details: papers,
  };
};

/** Work for one day only, or back to a normal job. */
export const setOneDay = (d: Draft, once: boolean): Draft => {
  const unit = once ? 'DAY' : 'MONTH';
  return {
    ...d,
    kind: once ? 'ONE_TIME' : (readyJob(d.title)?.kind ?? 'REGULAR'),
    payMin: convertPay(d.payMin, d.payUnit, unit),
    payMax: convertPay(d.payMax, d.payUnit, unit),
    payUnit: unit,
    payday: once ? 'Same day' : EMPTY.payday,
    day: once ? today() + 1 : 0,
  };
};

const hourOf = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return h + m / 60;
};

/** Half an hour earlier or later, around the clock. */
export const moveTime = (time: string, direction: -1 | 1) => {
  const half = (hourOf(time) * 2 + direction + 48) % 48;
  return `${String(Math.floor(half / 2)).padStart(2, '0')}:${half % 2 ? '30' : '00'}:00`;
};

export const startOf = (d: Draft) => momentOf(d.day, hourOf(d.from));

/** Every open day except the weekly off. */
export const meetDays = (d: Draft) => d.meetDays ?? WEEK.filter(x => x !== d.weeklyOff);

/** One meeting time for each hour, for the next two weeks. The server takes bookings 3 hours ahead or more. */
export const slotsOf = (d: Draft, now = Date.now()): NewSlot[] => {
  const days = meetDays(d);
  const first = Math.floor((now + 5.5 * HOUR) / (24 * HOUR));
  const slots: NewSlot[] = [];
  for (let day = first; day <= first + DAYS_AHEAD; day++) {
    if (!days.includes(WEEK[(day + 3) % 7])) continue;
    for (let hour = d.meetFrom; hour < d.meetTo; hour++) {
      const startsAt = momentOf(day, hour);
      if (new Date(startsAt).getTime() > now + 3 * HOUR + 5 * 60_000)
        slots.push({ startsAt, capacity: Math.min(20, d.people) });
    }
  }
  return slots;
};

export const toSave = (d: Draft, slots?: NewSlot[], clientRef?: string): SaveJob => {
  const once = d.kind === 'ONE_TIME';
  const min = Number(d.payMin);
  const start = hourOf(d.from);
  return {
    clientRef,
    kind: d.kind,
    category: d.title.trim().slice(0, 60),
    title: d.title.trim(),
    photoKey: d.photoKey,
    indoor: d.indoor,
    urgency: d.urgency,
    peopleNeeded: d.people,
    payMin: min,
    payMax: d.payMax ? Number(d.payMax) : min,
    payUnit: d.payUnit,
    payday: d.payday,
    shift: once
      ? null
      : d.shift === 'CHANGES'
        ? 'CHANGES'
        : start >= 18 || start < 4
          ? 'NIGHT'
          : 'DAY',
    workFrom: d.from,
    workTo: d.to,
    weeklyOff: once ? null : d.weeklyOff,
    startsAt: once ? startOf(d) : null,
    details: d.details,
    note: d.note.trim() || null,
    businessName: d.business.trim(),
    secondPhone: d.second,
    address: d.address.trim(),
    area: d.area.trim(),
    lat: d.point?.lat ?? 0,
    lng: d.point?.lng ?? 0,
    slots: once ? undefined : slots,
  };
};

/** What still has to be filled in on this step, or null when it is fine. */
export const missing = (step: StepName, d: Draft): string | null => {
  switch (step) {
    case 'job':
      return d.title.trim() ? null : 'Choose the job, or type its name';
    case 'pay':
      if (!Number(d.payMin)) return 'Type the pay';
      return d.payMax && Number(d.payMax) < Number(d.payMin)
        ? 'The second amount must be bigger'
        : null;
    case 'time':
      if (d.from === d.to) return 'Start and end can’t be the same';
      return d.kind === 'ONE_TIME' && new Date(startOf(d)).getTime() < Date.now() + 3 * HOUR
        ? 'It must be at least 3 hours from now.'
        : null;
    case 'shop':
      if (!d.business.trim()) return 'Type your shop name';
      if (!d.area.trim()) return 'Type the area';
      if (!d.address.trim()) return 'Type the exact address';
      return d.point ? null : 'Tap “Use where I am now” to mark the place';
    case 'meet':
      return slotsOf(d).length ? null : 'Pick at least one day';
    case 'check':
      return null;
  }
};
