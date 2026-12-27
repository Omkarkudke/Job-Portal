import { createApi, JobsError } from '../api';
import { pushTarget } from '../push';
import {
  convertPay,
  Draft,
  EMPTY,
  missing,
  moveTime,
  pickJob,
  setOneDay,
  slotsOf,
  StepName,
  toSave,
} from '../draft';
import { findHere, JOBS } from '../joblist';
import { flip } from '../screens/Details';
import { translate } from '../text';
import { clockText, dayOf, hoursLong, hoursText, momentOf, timeOf, weekday } from '../time';
import { WORDS } from '../words';

const NOON = Date.parse('2026-12-28T06:30:00.000Z'); // Monday 12:00 in India
const draft: Draft = {
  ...EMPTY,
  title: ' Painter ',
  people: 2,
  payMin: '14000',
  business: 'Shop',
  second: '919876543210',
  address: 'Lane 1',
  area: 'Mondha',
  point: { lat: 18.99, lng: 75.76 },
};

describe('India time', () => {
  it('does not depend on the time zone of the phone', () => {
    const at = momentOf(dayOf('2026-12-27T20:00:00Z'), 11); // already Monday in India
    expect(at).toBe('2026-12-28T05:30:00.000Z');
    expect(timeOf(at)).toBe('11:00 AM');
    expect(weekday(dayOf(at))).toBe('Mon');
  });
  it('writes hours, also across midnight', () => {
    expect(clockText('00:30:00')).toBe('12:30 AM');
    expect(hoursText('10:00:00', '19:30:00')).toBe('10 AM – 7:30 PM');
    expect(hoursLong('22:00:00', '06:30:00')).toBe(8.5);
  });
});

describe('Posting a job', () => {
  it('sends what the backend expects', () => {
    const slots = [{ startsAt: '2026-12-28T05:30:00.000Z', capacity: 1 }];
    expect(toSave(draft, slots, 'ref')).toMatchObject({
      clientRef: 'ref',
      title: 'Painter',
      payMin: 14000,
      payMax: 14000,
      payday: '5th of the month',
      shift: 'DAY',
      weeklyOff: 'Mon',
      secondPhone: '919876543210',
      note: null,
      startsAt: null,
      details: [{ type: 'DOCUMENT', text: 'Any one photo ID', must: true }],
      slots,
    });
  });
  it('makes one meeting time an hour for two weeks, not on the weekly off', () => {
    const slots = slotsOf(draft, NOON);
    expect(slots[0]).toEqual({ startsAt: '2026-12-29T05:30:00.000Z', capacity: 2 }); // Tuesday 11 AM
    expect(slots).toHaveLength(12 * 6);
    // Today still counts when the time is 3 hours away or more
    expect(slotsOf({ ...draft, weeklyOff: null }, NOON)[0].startsAt).toBe(
      '2026-12-28T10:30:00.000Z'
    );
    // Never more than the backend takes in one go
    expect(
      slotsOf({ ...draft, weeklyOff: null, meetFrom: 10, meetTo: 18 }, NOON - 11 * 3600_000).length
    ).toBeLessThanOrEqual(120);
  });
  it('fills in a known job and leaves the pay of an unknown job empty', () => {
    expect(pickJob(draft, 'Driver')).toMatchObject({
      payMin: '16000',
      payMax: '20000',
      indoor: false,
    });
    expect(pickJob(draft, 'Driver').details).toHaveLength(2);
    expect(pickJob(draft, 'Electrician').kind).toBe('SKILLED');
    expect(pickJob(draft, 'Band master')).toMatchObject({
      payMin: '',
      payMax: '',
      kind: 'REGULAR',
    });
  });
  it('switches to one day and back', () => {
    const once = setOneDay(pickJob(draft, 'Electrician'), true);
    expect(once).toMatchObject({ kind: 'ONE_TIME', payUnit: 'DAY', payMin: '500' });
    const body = toSave(once, []);
    expect(body).toMatchObject({ weeklyOff: null, shift: null, payday: 'Same day' });
    expect(body.startsAt).toBe(momentOf(once.day, 10));
    expect(body.slots).toBeUndefined();
    expect(setOneDay(once, false)).toMatchObject({ kind: 'SKILLED', payUnit: 'MONTH' });
    expect(convertPay('', 'MONTH', 'DAY')).toBe('');
  });
  it('says what is missing', () => {
    const steps: StepName[] = ['job', 'pay', 'time', 'shop', 'meet', 'check'];
    expect(steps.map(step => missing(step, draft))).toEqual(steps.map(() => null));
    expect(missing('job', { ...draft, title: ' ' })).toBeTruthy();
    expect(missing('pay', { ...draft, payMin: '' })).toBeTruthy();
    expect(missing('pay', { ...draft, payMax: '100' })).toBeTruthy();
    expect(missing('time', { ...draft, to: draft.from })).toBeTruthy();
    expect(missing('time', { ...draft, kind: 'ONE_TIME', day: 0 })).toBeTruthy();
    expect(missing('shop', { ...draft, point: null })).toBeTruthy();
    expect(missing('meet', { ...draft, meetDays: [] })).toBeTruthy();
  });
  it('moves the clock by half an hour, also past midnight', () => {
    expect(moveTime('10:00:00', -1)).toBe('09:30:00');
    expect(moveTime('23:30:00', 1)).toBe('00:00:00');
    expect(moveTime('00:00:00', -1)).toBe('23:30:00');
  });
  it('ticks and unticks a line', () => {
    const on = flip([], 'TASK', 'Cook food');
    expect(on).toEqual([{ type: 'TASK', text: 'Cook food', yes: true, must: false }]);
    expect(flip(on, 'TASK', 'Cook food')).toEqual([]);
  });
});

describe('Job list', () => {
  it('has no job twice and every text in Marathi and Hindi', () => {
    expect(new Set(JOBS.map(x => x.title)).size).toBe(JOBS.length);
    const texts = JOBS.flatMap(x => [x.title, ...x.tasks, ...(x.must ?? [])]);
    expect(texts.filter(x => !(x in WORDS))).toEqual([]);
    JOBS.forEach(x => expect(x.pay[0]).toBeLessThan(x.pay[1]));
  });
  it('finds a job without the internet, in English and Marathi', () => {
    const mr = (text: string) => translate('mr', text);
    expect(findHere('dri', x => x)).toEqual(['Driver', 'Truck driver']);
    expect(findHere('सुता', mr)).toEqual(['Carpenter']);
    expect(findHere(' ', mr)).toEqual([]);
  });
});

describe('Languages', () => {
  it('keeps every {value} in both translations', () => {
    const names = (text: string) => (text.match(/\{\w+\}/g) ?? []).sort();
    Object.entries(WORDS).forEach(([english, both]) => {
      both.forEach(text => expect([english, names(text)]).toEqual([english, names(english)]));
    });
  });
  it('fills in values and leaves unknown text alone', () => {
    expect(translate('en', '{n} km', { n: 2 })).toBe('2 km');
    expect(translate('mr', '{n} km', { n: 2 })).toBe('2 किमी');
    expect(translate('hi', 'My own words')).toBe('My own words');
    expect(translate('mr', '5th of the month')).toBe('5 तारखेला');
    expect(translate('hi', 'Every Sat')).toBe('हर शनिवार');
    expect(translate('en', 'Every Sat')).toBe('Every Sat');
  });
});

describe('Notifications', () => {
  it('opens the right page', () => {
    expect(pushTarget({ type: 'JOB_BOOKED', jobId: 'j' })).toEqual({
      screen: 'People',
      params: { id: 'j' },
    });
    expect(pushTarget({ type: 'JOB_REMINDER', bookingId: 'b' })).toEqual({
      screen: 'Booked',
      params: { id: 'b' },
    });
    expect(pushTarget({ type: 'EVENT_BOOKING', bookingId: 'b' })).toBeNull();
    expect(pushTarget({ orderId: '1' })).toBeNull();
  });
});

describe('Talking to the backend', () => {
  const answer = (status: number, body: unknown) => {
    globalThis.fetch = jest.fn(async () => ({
      ok: status < 400,
      status,
      text: async () => (typeof body === 'string' ? body : JSON.stringify(body)),
    })) as unknown as typeof fetch;
  };
  const ended = jest.fn();
  const api = createApi('https://jobs.test/quickVerse/jobs/v1', () => 'key', ended);
  beforeEach(() => ended.mockClear());

  it('sends the login and completes photo addresses', async () => {
    answer(200, { id: '1', photoUrl: '/quickVerse/x.jpg' });
    expect((await api.myJob('1')).photoUrl).toBe('https://jobs.test/quickVerse/x.jpg');
    expect(jest.mocked(fetch).mock.calls[0][1]?.headers).toMatchObject({ SessionKey: 'key' });
  });
  it('logs out only when the login itself has ended', async () => {
    answer(503, { code: '2001', message: 'x' });
    await expect(api.me()).rejects.toBeInstanceOf(JobsError);
    answer(401, 'proxy page');
    await expect(api.me()).rejects.toBeInstanceOf(JobsError);
    expect(ended).not.toHaveBeenCalled();
    answer(401, { code: '1047', message: 'x' });
    await expect(api.me()).rejects.toMatchObject({ code: '1047' });
    expect(ended).toHaveBeenCalledTimes(1);
  });
});
