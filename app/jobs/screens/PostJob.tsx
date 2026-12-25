import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { Detail, Kind, MyJob, NewSlot, PayUnit, SaveJob, Shift, Slot, Urgency } from '../api';
import { UNIT } from '../cards';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { TEMPLATES } from '../templates';
import {
  clockText,
  dayNumber,
  dayOf,
  hoursLong,
  momentOf,
  T,
  timeOf,
  today,
  weekday,
  whenText,
} from '../time';
import {
  AppBar,
  Btn,
  C,
  Card,
  Choice,
  Failed,
  Field,
  Icon,
  Input,
  Loading,
  Page,
  Photo,
  Pick,
  Picks,
  Problem,
  Row,
  Seg,
  Sheet,
  Stepper,
  Txt,
} from '../ui';
import { useLoad } from '../useLoad';
import { DOC, SHIFT } from './Job';
import { phoneText } from './Bookings';

const PAYDAYS = ['1st–5th of month', 'Every week', 'Same day'];
const EXTRAS = [
  'Bonus on sales',
  'Tea and snacks',
  'Meals',
  'Room to stay',
  'Petrol',
  'Uniform',
  'Tools',
  'Overtime pay',
  'PF and ESI',
];
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const DOCS = [DOC, 'Driving licence', 'Certificates', 'Resume', 'Passport photo'];
const HOUR = 3600_000;

const KINDS: [Kind, string, string][] = [
  ['REGULAR', 'Regular job', 'A steady job. Easy to start, little or no training.'],
  ['ONE_TIME', 'One time job', 'A few hours, one day or one event. Paid the same day.'],
  ['SKILLED', 'Skilled job', 'They need training or experience.'],
];
const URGENCY: [Urgency, string, string, 'zap' | 'calendar' | 'briefcase'][] = [
  ['URGENT', 'Urgent', 'Join today or tomorrow. The red label turns off after 24 hours.', 'zap'],
  ['THIS_WEEK', 'This week', 'Join within 7 days', 'calendar'],
  ['NO_HURRY', 'No hurry', 'Take time to find the right person', 'briefcase'],
];

type Task = { text: string; yes: boolean | null };
type Draft = {
  title: string;
  kind: Kind;
  photoKey: string | null;
  photoUrl: string | null;
  indoor: boolean;
  urgency: Urgency;
  people: number;
  payMin: string;
  payMax: string;
  payUnit: PayUnit;
  payday: string | null;
  shift: Shift;
  from: string | null;
  to: string | null;
  weeklyOff: string | null;
  startsAt: string | null;
  extras: Detail[];
  tasks: Task[];
  must: string[];
  docs: string[];
  dress: string;
  note: string;
  business: string;
  second: string;
  address: string;
  area: string;
  point: { lat: number; lng: number } | null;
};

const EMPTY: Draft = {
  title: '',
  kind: 'REGULAR',
  photoKey: null,
  photoUrl: null,
  indoor: true,
  urgency: 'THIS_WEEK',
  people: 1,
  payMin: '',
  payMax: '',
  payUnit: 'MONTH',
  payday: null,
  shift: 'DAY',
  from: '10:00:00',
  to: '19:00:00',
  weeklyOff: null,
  startsAt: null,
  extras: [],
  tasks: [],
  must: [],
  docs: [DOC],
  dress: '',
  note: '',
  business: '',
  second: '',
  address: '',
  area: '',
  point: null,
};

const fromJob = (j: MyJob): Draft => {
  const texts = (type: Detail['type']) => j.details.filter(d => d.type === type);
  return {
    title: j.title,
    kind: j.kind,
    photoKey: j.photoKey,
    photoUrl: j.photoUrl,
    indoor: j.indoor,
    urgency: j.urgency,
    people: j.peopleNeeded,
    payMin: String(j.payMin),
    payMax: j.payMax === j.payMin ? '' : String(j.payMax),
    payUnit: j.payUnit,
    payday: j.payday,
    shift: j.shift ?? 'DAY',
    from: j.workFrom,
    to: j.workTo,
    weeklyOff: j.weeklyOff,
    startsAt: j.startsAt,
    extras: texts('EXTRA'),
    tasks: texts('TASK').map(d => ({ text: d.text, yes: !!d.yes })),
    must: texts('REQUIREMENT').map(d => d.text),
    docs: texts('DOCUMENT').map(d => d.text),
    dress: texts('DRESS')[0]?.text ?? '',
    note: j.note ?? '',
    business: j.businessName,
    second: j.secondPhone?.slice(2) ?? '',
    address: j.address,
    area: j.area,
    point: { lat: j.lat, lng: j.lng },
  };
};

export const toSave = (d: Draft, slots: NewSlot[] | undefined, clientRef?: string): SaveJob => {
  const once = d.kind === 'ONE_TIME';
  const min = Number(d.payMin);
  const line = (type: Detail['type'], text: string): Detail => ({
    type,
    text,
    must: type !== 'DRESS',
  });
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
    shift: once ? null : d.shift,
    workFrom: d.from,
    workTo: d.to,
    weeklyOff: once ? null : d.weeklyOff,
    startsAt: once ? d.startsAt : null,
    details: [
      ...d.extras,
      ...d.tasks
        .filter(x => x.yes !== null)
        .map((x): Detail => ({ type: 'TASK', text: x.text, yes: x.yes, must: false })),
      ...d.must.map(x => line('REQUIREMENT', x)),
      ...d.docs.map(x => line('DOCUMENT', x)),
      ...(d.dress.trim() ? [line('DRESS', d.dress.trim())] : []),
    ],
    note: d.note.trim() || null,
    businessName: d.business.trim(),
    secondPhone: d.second ? `91${d.second}` : null,
    address: d.address.trim(),
    area: d.area.trim(),
    lat: d.point?.lat ?? 0,
    lng: d.point?.lng ?? 0,
    slots: once ? undefined : slots,
  };
};

/** What still has to be filled in on this step, or null when it is fine. */
export const missing = (step: number, d: Draft, slots: NewSlot[] | null): string | null => {
  if (step === 1) return d.title.trim() ? null : 'Choose the job, or type its name';
  if (step === 2) {
    if (!Number(d.payMin)) return 'Type the pay';
    if (d.payMax && Number(d.payMax) < Number(d.payMin)) return 'The second amount must be bigger';
    if (d.kind === 'ONE_TIME' && !d.startsAt) return 'Choose when the work starts';
    return null;
  }
  if (step === 4) {
    if (slots && !slots.length) return 'Pick at least one day and one time';
    if (slots && slots.length > 30) return 'Too many times. Pick 30 or fewer';
    if (!d.business.trim()) return 'Type your business name';
    if (d.second && !/^[6-9]\d{9}$/.test(d.second)) return 'Check the second number';
    if (!d.area.trim()) return 'Type the area';
    if (!d.address.trim()) return 'Type the exact address';
    if (!d.point) return 'Mark the place on the map';
  }
  return null;
};

const digits = (text: string, max: number) => text.replace(/\D/g, '').slice(0, max);
const toggle = (list: string[], x: string) =>
  list.includes(x) ? list.filter(y => y !== x) : [...list, x];

/** A row of days. Only whole Indian days, so nobody gets a time in another time zone. */
const Days = ({
  from,
  count,
  picked,
  onPick,
}: {
  from: number;
  count: number;
  picked: number[];
  onPick: (day: number) => void;
}) => {
  const { t } = useJobs();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{ gap: 6 }}
    >
      {Array.from({ length: count }, (_, i) => from + i).map(d => {
        const on = picked.includes(d);
        return (
          <Pressable
            key={d}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            onPress={() => onPick(d)}
            style={[s.day, on && s.on]}
          >
            <Txt kind="label" color={on ? '#ddd' : C.ink3}>
              {t(weekday(d))}
            </Txt>
            <Txt kind="h3" color={on ? '#fff' : C.ink}>
              {dayNumber(d)}
            </Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
};

/** Interview times. Gives back every day × time that is still possible and not already there. */
export const Times = ({
  existing,
  onChange,
}: {
  existing: Slot[];
  onChange: (slots: NewSlot[]) => void;
}) => {
  const { t } = useJobs();
  const [days, setDays] = useState<number[]>([]);
  const [hours, setHours] = useState<number[]>([]);
  const [each, setEach] = useState(1);
  const has = new Set(existing.map(x => new Date(x.startsAt).getTime()));
  const update = (d: number[], h: number[], n: number) => {
    setDays(d);
    setHours(h);
    setEach(n);
    onChange(
      d.flatMap(day =>
        h
          .map(hour => momentOf(day, hour))
          .filter(
            at =>
              new Date(at).getTime() > Date.now() + 3 * HOUR + 60_000 &&
              !has.has(new Date(at).getTime())
          )
          .map(startsAt => ({ startsAt, capacity: n }))
      )
    );
  };
  const flip = (list: number[], x: number) =>
    list.includes(x) ? list.filter(y => y !== x) : [...list, x].sort((a, b) => a - b);
  // Too late for a first interview today once 5 PM is less than 3 hours away
  const first =
    new Date(momentOf(today(), 17)).getTime() > Date.now() + 3 * HOUR + 60_000
      ? today()
      : today() + 1;
  return (
    <>
      <Field label={t('Days')} hint={t('{n} picked', { n: days.length })}>
        <Days
          from={first}
          count={10}
          picked={days}
          onPick={d => update(flip(days, d), hours, each)}
        />
      </Field>
      <Field
        label={t('Times')}
        hint={t('{n} picked', { n: hours.length })}
        help={t('A time must be at least 3 hours from now.')}
      >
        <View style={s.times}>
          {[10, 11, 12, 13, 14, 15, 16, 17].map(h => {
            const on = hours.includes(h);
            return (
              <Pressable
                key={h}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => update(days, flip(hours, h), each)}
                style={[s.time, on && s.on]}
              >
                <Txt kind="strong" color={on ? '#fff' : C.ink} style={{ fontSize: 15 }}>
                  {clockText(`${h}:0`).replace(':00', '')}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </Field>
      <View style={{ height: 14 }} />
      <Stepper
        title={t('People per time')}
        text={t('1 keeps interviews short')}
        value={each}
        max={20}
        onChange={n => update(days, hours, n)}
      />
    </>
  );
};

const HALF_HOURS = Array.from(
  { length: 48 },
  (_, i) => `${String(Math.floor(i / 2)).padStart(2, '0')}:${i % 2 ? '30' : '00'}:00`
);

const Hour = ({ value, onChange }: { value: string | null; onChange: (time: string) => void }) => {
  const { t } = useJobs();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Btn
        plain
        small
        icon="clock"
        label={value ? clockText(value) : t('Choose')}
        onPress={() => setOpen(true)}
        style={{ flex: 1, minHeight: 52 }}
      />
      <Sheet open={open} onClose={() => setOpen(false)}>
        <Txt kind="h2" style={{ marginBottom: 14 }}>
          {t('Choose a time')}
        </Txt>
        <ScrollView>
          <View style={s.times}>
            {[...HALF_HOURS.slice(10), ...HALF_HOURS.slice(0, 10)].map(x => (
              <Pressable
                key={x}
                accessibilityRole="button"
                onPress={() => {
                  onChange(x);
                  setOpen(false);
                }}
                style={[s.time, x === value && s.on]}
              >
                <Txt kind="label" color={x === value ? '#fff' : C.ink}>
                  {clockText(x)}
                </Txt>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </Sheet>
    </>
  );
};

const Start = ({ value, onChange }: { value: string | null; onChange: (at: string) => void }) => {
  const { t } = useJobs();
  const [day, setDay] = useState(value ? dayOf(value) : today() + 1);
  const [hour, setHour] = useState<string | null>(null);
  const set = (d: number, h: string | null) => {
    setDay(d);
    setHour(h);
    const [a, b] = (h ?? '').split(':').map(Number);
    if (h) onChange(momentOf(d, a + b / 60));
  };
  const current = hour ?? (value ? to24(timeOf(value)) : null);
  return (
    <Field
      label={t('When does the work start?')}
      help={value ? whenText(value, t) : t('It must be at least 3 hours from now.')}
    >
      <Days from={today()} count={30} picked={[day]} onPick={d => set(d, current)} />
      <Row style={{ marginTop: 10 }}>
        <Hour value={current} onChange={h => set(day, h)} />
      </Row>
    </Field>
  );
};

const to24 = (text: string) => {
  const [, h, m, half] = /^(\d+):(\d+) (AM|PM)$/.exec(text) as RegExpExecArray;
  return `${String((Number(h) % 12) + (half === 'PM' ? 12 : 0)).padStart(2, '0')}:${m}:00`;
};

/** Ready choices plus whatever the owner types. */
const Options = ({
  all,
  on,
  onChange,
  add,
}: {
  all: string[];
  on: string[];
  onChange: (next: string[]) => void;
  add: string;
}) => {
  const { t } = useJobs();
  const [typing, setTyping] = useState<string | null>(null);
  const save = () => {
    const text = (typing ?? '').trim();
    if (text && !on.includes(text)) onChange([...on, text]);
    setTyping(null);
  };
  return (
    <>
      <Picks>
        {[...new Set([...all, ...on])].map(x => (
          <Pick key={x} label={t(x)} on={on.includes(x)} onPress={() => onChange(toggle(on, x))} />
        ))}
        <Pick icon="plus" label={add} onPress={() => setTyping('')} />
      </Picks>
      {typing !== null && <AddText value={typing} onChange={setTyping} onSave={save} />}
    </>
  );
};

const AddText = ({
  value,
  onChange,
  onSave,
}: {
  value: string;
  onChange: (text: string) => void;
  onSave: () => void;
}) => {
  const { t } = useJobs();
  return (
    <Row style={{ marginTop: 10 }}>
      <Input
        autoFocus
        value={value}
        onChangeText={onChange}
        onSubmitEditing={onSave}
        maxLength={80}
        style={{ flex: 1 }}
      />
      <Btn label={t('Add')} onPress={onSave} />
    </Row>
  );
};

export const PostJob = ({ navigation, route }: Props<'PostJob'>) => {
  const { api } = useJobs();
  const id = route.params?.id;
  const [job, setJob] = useState<MyJob | null>(null);
  const { error, reload } = useLoad(async () => {
    if (id && !job) setJob(await api.myJob(id));
  });
  if (id && !job)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );
  return <Form job={job} navigation={navigation} />;
};

const Form = ({
  job,
  navigation,
}: {
  job: MyJob | null;
  navigation: Props<'PostJob'>['navigation'];
}) => {
  const { api, host, t, me, problem } = useJobs();
  const [d, setDraft] = useState<Draft>(() => (job ? fromJob(job) : EMPTY));
  const [step, setStep] = useState(1);
  const [other, setOther] = useState(() => !!job && !TEMPLATES.some(x => x.title === job.title));
  const [newTask, setNewTask] = useState<string | null>(null);
  const [slots, setSlots] = useState<NewSlot[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [clientRef] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const set = (change: Partial<Draft>) => {
    setDraft(old => ({ ...old, ...change }));
    setError(null);
  };
  const template = TEMPLATES.find(x => x.title === d.title);
  const once = d.kind === 'ONE_TIME';
  const booked = !!job && job.booked > 0;

  const setKind = (kind: Kind) =>
    set({
      kind,
      ...(kind === 'ONE_TIME'
        ? { payUnit: 'DAY' as const, payday: 'Same day' }
        : { payUnit: 'MONTH' as const, payday: null }),
    });
  const choose = (title: string) => {
    const x = TEMPLATES.find(y => y.title === title);
    if (!x) return;
    setOther(false);
    set({
      title,
      ...(job ? {} : { indoor: x.indoor }),
      tasks: x.tasks.map(text => ({ text, yes: null })),
      must: [],
      docs: x.docs.length ? x.docs : [DOC],
    });
    if (!job && x.kind !== d.kind) setKind(x.kind);
  };
  const back = () => {
    setError(null);
    if (step > 1) setStep(step - 1);
    else navigation.goBack();
  };
  const run = async (work: () => Promise<unknown>) => {
    try {
      setError(null);
      await work();
    } catch (e) {
      setError(problem(e));
    }
  };
  const next = async () => {
    const wrong = missing(step, d, once || job ? null : slots);
    if (wrong) return setError(t(wrong));
    if (step < 4) return setStep(step + 1);
    await run(async () => {
      if (job) {
        await api.edit(job.id, toSave(d, undefined));
        navigation.goBack();
      } else {
        const posted = await api.post(toSave(d, slots, clientRef));
        navigation.reset({
          index: 1,
          routes: [{ name: 'MyJobs' }, { name: 'Posted', params: { id: posted.id } }],
        });
      }
    });
  };
  const addPhoto = () =>
    run(async () => {
      const file = await host.pickPhoto();
      if (file) set(await api.photo(file));
    });
  const here = async () => {
    try {
      set({ point: await host.getLocation() });
    } catch {
      setError(t('We couldn’t find your location. Turn on location and try again'));
    }
  };

  const steps: Record<number, () => React.ReactNode> = {
    1: () => (
      <>
        <Txt kind="title">{t('What job is this?')}</Txt>
        <View style={{ height: 14 }} />
        <Picks>
          {TEMPLATES.map(x => (
            <Pick
              key={x.title}
              label={t(x.title)}
              on={!other && d.title === x.title}
              onPress={() => choose(x.title)}
            />
          ))}
          <Pick
            icon="plus"
            label={t('Other job')}
            on={other}
            onPress={() => {
              setOther(true);
              set({ title: '', tasks: [], must: [], docs: [DOC] });
            }}
          />
        </Picks>
        {other && (
          <Input
            value={d.title}
            onChangeText={title => set({ title })}
            maxLength={60}
            placeholder={t('Name of the job')}
            accessibilityLabel={t('Name of the job')}
            style={{ marginTop: 10 }}
          />
        )}
        {!job && (
          <Field label={t('What kind of job is it?')}>
            <View style={{ gap: 8 }}>
              {KINDS.map(([kind, title, text]) => (
                <Choice
                  key={kind}
                  title={t(title)}
                  text={t(text)}
                  on={d.kind === kind}
                  onPress={() => setKind(kind)}
                />
              ))}
            </View>
          </Field>
        )}
        <Field
          label={t('Photo of the work')}
          hint={t('Optional')}
          help={t('Use a real photo of your place or the work, not a poster.')}
        >
          {d.photoUrl && <Photo uri={d.photoUrl} style={s.photo} />}
          <Btn
            plain
            icon="camera"
            label={t(d.photoUrl ? 'Change photo' : 'Add a photo')}
            onPress={addPhoto}
          />
        </Field>
        <Field label={t('Where is the work?')}>
          <Seg
            options={[
              ['in', t('Indoor')],
              ['out', t('Outdoor')],
            ]}
            value={d.indoor ? 'in' : 'out'}
            onChange={x => set({ indoor: x === 'in' })}
          />
        </Field>
        <Field label={t('How soon do you need them?')}>
          <View style={{ gap: 8 }}>
            {URGENCY.map(([u, title, text, icon]) => (
              <Choice
                key={u}
                icon={<Icon name={icon} color={u === 'URGENT' ? C.red : C.ink} />}
                title={t(title)}
                text={t(text)}
                on={d.urgency === u}
                onPress={() => set({ urgency: u })}
              />
            ))}
          </View>
        </Field>
        <View style={{ height: 20 }} />
        <Stepper
          title={t('How many people?')}
          text={t('You can change this later')}
          value={d.people}
          max={50}
          onChange={people => set({ people })}
        />
      </>
    ),
    2: () => (
      <>
        <Txt kind="title">{t('Pay and timing')}</Txt>
        {booked && <Locked t={t} />}
        <Field label={t(once ? 'Pay' : 'Salary')} hint={t('Second amount is optional')}>
          <Row style={{ marginBottom: 10 }}>
            <Input
              before="₹"
              keyboardType="number-pad"
              editable={!booked}
              accessibilityLabel={t('Pay')}
              value={d.payMin}
              onChangeText={x => set({ payMin: digits(x, 7) })}
              style={{ flex: 1 }}
            />
            <Txt color={C.ink3}>{t('to')}</Txt>
            <Input
              before="₹"
              keyboardType="number-pad"
              editable={!booked}
              accessibilityLabel={t('Second amount is optional')}
              value={d.payMax}
              onChangeText={x => set({ payMax: digits(x, 7) })}
              style={{ flex: 1 }}
            />
          </Row>
          <Picks>
            {(Object.keys(UNIT) as PayUnit[]).map(u => (
              <Pick
                key={u}
                label={t(UNIT[u])}
                on={d.payUnit === u}
                onPress={() => !booked && set({ payUnit: u })}
              />
            ))}
          </Picks>
        </Field>
        <Field label={t(once ? 'Money is paid' : 'Salary is paid')}>
          <Picks>
            {PAYDAYS.map(x => (
              <Pick
                key={x}
                label={t(x)}
                on={d.payday === x}
                onPress={() => set({ payday: d.payday === x ? null : x })}
              />
            ))}
          </Picks>
        </Field>
        {once && !booked && (
          <Start
            value={d.startsAt}
            onChange={startsAt => set({ startsAt, from: to24(timeOf(startsAt)) })}
          />
        )}
        {!once && (
          <Field label={t('Shift')}>
            <Seg
              options={(Object.keys(SHIFT) as Shift[]).map((x): [Shift, string] => [
                x,
                t(SHIFT[x]),
              ])}
              value={d.shift}
              onChange={shift => set({ shift })}
            />
          </Field>
        )}
        {!booked && (
          <Field
            label={t(once ? 'When does the work end?' : 'Working hours')}
            hint={d.from && d.to ? t('{n} hrs', { n: hoursLong(d.from, d.to) }) : undefined}
          >
            <Row>
              {!once && (
                <>
                  <Hour value={d.from} onChange={from => set({ from })} />
                  <Txt color={C.ink3}>{t('to')}</Txt>
                </>
              )}
              <Hour value={d.to} onChange={to => set({ to })} />
            </Row>
          </Field>
        )}
        {!once && (
          <Field label={t('Weekly off')} hint={t('Optional')}>
            <Picks>
              {WEEK.map(x => (
                <Pick
                  key={x}
                  label={t(x)}
                  on={d.weeklyOff === x}
                  onPress={() => set({ weeklyOff: d.weeklyOff === x ? null : x })}
                />
              ))}
            </Picks>
          </Field>
        )}
        <Field label={t('What else do you give?')} hint={t('Optional')}>
          <Options
            all={EXTRAS}
            on={d.extras.map(x => x.text)}
            add={t('Other')}
            onChange={list =>
              set({
                extras: list.map(
                  text =>
                    d.extras.find(x => x.text === text) ?? { type: 'EXTRA', text, must: false }
                ),
              })
            }
          />
        </Field>
      </>
    ),
    3: () => (
      <>
        <Txt kind="title">{t('Tell them about the work')}</Txt>
        <Field label={t('What will they do?')} help={t('Answer yes or no. People see both.')}>
          <Card>
            {d.tasks.map((task, i) => (
              <Row key={task.text} style={s.task}>
                <Txt style={{ flex: 1 }}>{t(task.text)}</Txt>
                <View style={s.yesNo}>
                  {[true, false].map(yes => (
                    <Pressable
                      key={String(yes)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: task.yes === yes }}
                      accessibilityLabel={`${t(task.text)}: ${t(yes ? 'Yes' : 'No')}`}
                      onPress={() =>
                        set({
                          tasks: d.tasks.map((x, n) =>
                            n === i ? { ...x, yes: x.yes === yes ? null : yes } : x
                          ),
                        })
                      }
                      style={[s.yn, task.yes === yes && s.on]}
                    >
                      <Txt
                        kind="strong"
                        color={task.yes === yes ? '#fff' : C.ink2}
                        style={{ fontSize: 14 }}
                      >
                        {t(yes ? 'Yes' : 'No')}
                      </Txt>
                    </Pressable>
                  ))}
                </View>
              </Row>
            ))}
            <Pressable accessibilityRole="button" onPress={() => setNewTask('')} style={s.add}>
              <Icon name="plus" size={18} />
              <Txt kind="strong">{t('Add other work')}</Txt>
            </Pressable>
          </Card>
          {newTask !== null && (
            <AddText
              value={newTask}
              onChange={setNewTask}
              onSave={() => {
                const text = newTask.trim();
                if (text && !d.tasks.some(x => x.text === text))
                  set({ tasks: [...d.tasks, { text, yes: true }] });
                setNewTask(null);
              }}
            />
          )}
        </Field>
        <Field label={t('What must they have?')} hint={t('Optional')}>
          <Options
            all={
              template?.must ?? ['Speaks Marathi', 'Speaks Hindi', '1 year experience', '10th pass']
            }
            on={d.must}
            add={t('Other')}
            onChange={must => set({ must })}
          />
        </Field>
        <Field
          label={t('Documents to bring')}
          help={t('Only look at the papers. Do not keep copies.')}
        >
          <Options all={DOCS} on={d.docs} add={t('Other')} onChange={docs => set({ docs })} />
        </Field>
        <Field label={t('Dress code')} hint={t('Optional')}>
          <Input
            value={d.dress}
            onChangeText={dress => set({ dress })}
            maxLength={80}
            accessibilityLabel={t('Dress code')}
            placeholder={t(template?.dress ?? 'White shirt or kurta')}
          />
        </Field>
        <Field
          label={t('Anything they should know?')}
          hint={t('Optional')}
          help={t('Do not write a phone number here.')}
        >
          <Input
            multiline
            value={d.note}
            onChangeText={note => set({ note })}
            maxLength={500}
            accessibilityLabel={t('Anything they should know?')}
          />
        </Field>
      </>
    ),
    4: () => (
      <>
        <Txt kind="title">
          {t(once || job ? 'Where should they come?' : 'When can you meet them?')}
        </Txt>
        {!once && !job && (
          <>
            <Txt color={C.ink2} style={{ marginTop: 6 }}>
              {t('People pick one of your times.')}
            </Txt>
            <Times existing={[]} onChange={setSlots} />
          </>
        )}
        {booked && <Locked t={t} />}
        <Field label={t('Area')} hint={t('Everyone sees this')}>
          <Input
            value={d.area}
            onChangeText={area => set({ area })}
            maxLength={60}
            accessibilityLabel={t('Area')}
            placeholder={t('Subhash Road')}
          />
        </Field>
        <Card style={s.private}>
          <Row style={{ alignItems: 'flex-start' }}>
            <Icon name="lock" />
            <View style={{ flex: 1 }}>
              <Txt kind="strong">{t('Shown only after someone books')}</Txt>
              <Txt kind="small" color={C.ink2}>
                {t('Other people never see these')}
              </Txt>
            </View>
          </Row>
          <Field label={t('Business name')}>
            <Input
              value={d.business}
              editable={!booked}
              onChangeText={business => set({ business })}
              maxLength={120}
              accessibilityLabel={t('Business name')}
            />
          </Field>
          <Field label={t('Your phone')} hint={t('From QuickVerse')}>
            <Input
              value={me ? phoneText(me.phone) : ''}
              editable={false}
              accessibilityLabel={t('Your phone')}
            />
          </Field>
          <Field label={t('Second number')} hint={t('Optional')}>
            <Input
              keyboardType="phone-pad"
              value={d.second}
              onChangeText={x => set({ second: digits(x, 10) })}
              accessibilityLabel={t('Second number')}
            />
          </Field>
          <Field label={t('Exact address')}>
            <Input
              multiline
              editable={!booked}
              value={d.address}
              onChangeText={address => set({ address })}
              maxLength={300}
              accessibilityLabel={t('Exact address')}
            />
          </Field>
          {!booked && (
            <Field
              label={t('Place on the map')}
              help={t('This is for directions. Use it while you are at the shop.')}
            >
              {d.point && (
                <Row style={{ marginBottom: 10 }}>
                  <Icon name="check" size={18} color={C.accent} />
                  <Txt kind="strong" color={C.accent}>
                    {t('Place is marked')}
                  </Txt>
                </Row>
              )}
              <Btn plain icon="navigation" label={t('Use where I am now')} onPress={here} />
              {host.home && (
                <Btn
                  plain
                  icon="home"
                  style={{ marginTop: 8 }}
                  label={t('Use my QuickVerse address')}
                  onPress={() =>
                    host.home &&
                    set({
                      point: { lat: host.home.lat, lng: host.home.lng },
                      address: d.address || host.home.address || '',
                      area: d.area || host.home.label,
                    })
                  }
                />
              )}
            </Field>
          )}
        </Card>
      </>
    ),
  };

  return (
    <Page
      key={step}
      bar={
        <>
          <AppBar
            close={step === 1}
            title={t(job ? 'Change this job' : 'Post a job')}
            onBack={back}
            right={
              <Txt kind="label" color={C.ink3}>
                {t('Step {n} of 4', { n: step })}
              </Txt>
            }
          />
          <View style={s.progress}>
            {[1, 2, 3, 4].map(n => (
              <View key={n} style={[s.bar, n <= step && { backgroundColor: C.ink }]} />
            ))}
          </View>
        </>
      }
      dock={
        <>
          <Problem text={error} />
          <Btn label={t(step < 4 ? 'Next' : job ? 'Save' : 'Post job')} onPress={next} />
          {step === 4 && !job && (
            <Txt kind="label" color={C.ink3} style={{ textAlign: 'center', marginTop: 8 }}>
              {t('Free. You can close the job anytime.')}
            </Txt>
          )}
        </>
      }
    >
      {steps[step]()}
    </Page>
  );
};

const Locked = ({ t }: { t: T }) => (
  <Problem text={t('People have booked, so pay, hours and address can’t change now.')} />
);

const s = StyleSheet.create({
  day: {
    width: 50,
    minHeight: 62,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: C.ink, borderColor: C.ink },
  times: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  time: {
    width: '23%',
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photo: { height: 190, borderRadius: 18, marginBottom: 10 },
  task: { minHeight: 60, borderBottomWidth: 1, borderColor: C.line2, paddingVertical: 8 },
  yesNo: { flexDirection: 'row', gap: 3, padding: 3, borderRadius: 11, backgroundColor: C.fill },
  yn: {
    minWidth: 56,
    minHeight: 38,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  add: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 56 },
  private: { marginTop: 26, paddingVertical: 18, borderRadius: 22 },
  progress: { flexDirection: 'row', gap: 6, paddingHorizontal: 24, paddingBottom: 20 },
  bar: { flex: 1, height: 4, borderRadius: 2, backgroundColor: C.fill },
});
