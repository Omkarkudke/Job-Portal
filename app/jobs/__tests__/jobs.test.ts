import { createApi, JobsError } from '../api';
import { pushTarget } from '../push';
import { missing, toSave } from '../screens/PostJob';
import { translate } from '../text';
import { clockText, dayOf, hoursLong, hoursText, momentOf, timeOf, weekday } from '../time';
import { WORDS } from '../words';

const draft = {
  title: ' Painter ',
  kind: 'REGULAR' as const,
  photoKey: null,
  photoUrl: null,
  indoor: true,
  urgency: 'THIS_WEEK' as const,
  people: 2,
  payMin: '14000',
  payMax: '',
  payUnit: 'MONTH' as const,
  payday: null,
  shift: 'DAY' as const,
  from: '10:00:00',
  to: '19:00:00',
  weeklyOff: 'Mon',
  startsAt: null,
  extras: [],
  tasks: [
    { text: 'Paint', yes: true },
    { text: 'Clean', yes: false },
    { text: 'Not answered', yes: null },
  ],
  must: ['Speaks Marathi'],
  docs: ['Any one photo ID'],
  dress: '',
  note: ' ',
  business: 'Shop',
  second: '9876543210',
  address: 'Lane 1',
  area: 'Mondha',
  point: { lat: 18.99, lng: 75.76 },
};
const slots = [{ startsAt: '2026-12-28T05:30:00.000Z', capacity: 1 }];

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
    const body = toSave(draft, slots, 'ref');
    expect(body).toMatchObject({
      title: 'Painter',
      payMin: 14000,
      payMax: 14000,
      secondPhone: '919876543210',
      note: null,
      startsAt: null,
      slots,
    });
    expect(body.details).toEqual([
      { type: 'TASK', text: 'Paint', yes: true, must: false },
      { type: 'TASK', text: 'Clean', yes: false, must: false },
      { type: 'REQUIREMENT', text: 'Speaks Marathi', must: true },
      { type: 'DOCUMENT', text: 'Any one photo ID', must: true },
    ]);
  });
  it('leaves out interview times and weekly off for one-time work', () => {
    const body = toSave({ ...draft, kind: 'ONE_TIME', startsAt: slots[0].startsAt }, slots);
    expect(body).toMatchObject({ startsAt: slots[0].startsAt, weeklyOff: null, shift: null });
    expect(body.slots).toBeUndefined();
  });
  it('says what is missing', () => {
    expect(missing(1, { ...draft, title: ' ' }, null)).toBeTruthy();
    expect(missing(2, { ...draft, payMax: '100' }, null)).toBeTruthy();
    expect(missing(4, draft, [])).toBeTruthy();
    expect(missing(4, { ...draft, second: '12345' }, slots)).toBeTruthy();
    expect(missing(4, { ...draft, point: null }, slots)).toBeTruthy();
    expect([1, 2, 3, 4].map(step => missing(step, draft, slots))).toEqual([null, null, null, null]);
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
