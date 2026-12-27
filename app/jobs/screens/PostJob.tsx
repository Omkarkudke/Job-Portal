import React, { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import type { MyJob, PayUnit, Urgency } from '../api';
import { payText, Preview } from '../cards';
import {
  convertPay,
  Draft,
  EMPTY,
  fromJob,
  meetDays,
  missing,
  moveTime,
  payStep,
  pickJob,
  setOneDay,
  shopOf,
  slotsOf,
  StepName,
  toSave,
  WEEK,
} from '../draft';
import type { IconName } from '../icons';
import { findHere, FIRST, JOBS, MORE, readyJob } from '../joblist';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import {
  Boxes,
  Hint,
  Open,
  Pair,
  PlusMinus,
  SmallWindow,
  Step,
  StepTitle,
  TextBtn,
  Tile,
  Tiles,
} from '../steps';
import { clock, clockText, hoursLong, hoursText, nearDay, T, today } from '../time';
import {
  Btn,
  C,
  Choice,
  Failed,
  Field,
  font,
  Icon,
  Input,
  Link,
  Loading,
  Problem,
  Stepper,
  TextInput,
  Txt,
} from '../ui';
import { useLoad } from '../useLoad';
import { Days, HourSheet } from './Times';

const digits = (text: string, max: number) => text.replace(/\D/g, '').slice(0, max);
const hour = (h: number) => clock(h, 0).replace(':00', '');

const DAY_NAMES: Record<string, string> = {
  Mon: 'Monday',
  Tue: 'Tuesday',
  Wed: 'Wednesday',
  Thu: 'Thursday',
  Fri: 'Friday',
  Sat: 'Saturday',
  Sun: 'Sunday',
};
const START: [Urgency, string, string, IconName][] = [
  ['URGENT', 'Today or tomorrow', 'We mark the job as urgent for 24 hours.', 'zap'],
  ['THIS_WEEK', 'This week', 'Join within 7 days', 'calendar'],
  ['NO_HURRY', 'No hurry', 'Take time to find the right person', 'briefcase'],
];
const startText = (u: Urgency) => START.find(x => x[0] === u)?.[1] ?? '';

const PAY_FOR: Record<PayUnit, string> = {
  MONTH: 'For one month',
  WEEK: 'For one week',
  DAY: 'For one day',
  PIECE: 'For one piece',
  JOB: 'For the whole job',
};

const ordinal = (n: number) =>
  n +
  (n % 10 === 1 && n !== 11
    ? 'st'
    : n % 10 === 2 && n !== 12
      ? 'nd'
      : n % 10 === 3 && n !== 13
        ? 'rd'
        : 'th');
const onDate = (n: number) => `${ordinal(n)} of the month`;
const LAST = 'Last day of the month';

const offText = (off: string | null, t: T) =>
  !off || off === 'No day off'
    ? t('No day off')
    : off === 'Day changes'
      ? t('Weekly off, day changes')
      : t('{day} off', { day: t(DAY_NAMES[off] ?? off) });

const daysText = (d: Draft, t: T) => {
  const days = meetDays(d);
  if (days.length === 7) return t('Every day');
  const closed = WEEK.filter(x => !days.includes(x));
  return closed.length === 1
    ? t('Every day except {day}', { day: t(DAY_NAMES[closed[0]]) })
    : days.map(x => t(x)).join(', ');
};

/** The lines on the preview card, the same when checking and at the end. */
export const jobLines = (d: Draft, t: T, meet: boolean): [IconName, string][] => {
  const hours = (hoursText(d.from, d.to) ?? '').replace(' – ', ` ${t('to')} `);
  const extras = d.details.filter(x => x.type === 'EXTRA').map(x => t(x.text));
  return [
    d.kind === 'ONE_TIME'
      ? ['clock', `${nearDay(toSave(d).startsAt as string, t)}, ${hours}`]
      : ['clock', `${hours}, ${offText(d.weeklyOff, t)}`],
    ['map-pin', `${t(d.area.trim())}, ${t('Beed')}`],
    ...(meet && d.kind !== 'ONE_TIME'
      ? ([
          [
            'calendar-check',
            `${t('Meet')}: ${daysText(d, t)}, ${hour(d.meetFrom)} ${t('to')} ${hour(d.meetTo)}`,
          ],
        ] as [IconName, string][])
      : []),
    ...(extras.length ? ([['gift', extras.join(', ')]] as [IconName, string][]) : []),
  ];
};

export const PostJob = ({ navigation, route }: Props<'PostJob'>) => {
  const { api } = useJobs();
  const id = route.params?.id;
  // A changed job needs its own answers. A new job only borrows the shop from the last one.
  const [start, setStart] = useState<{ job: MyJob | null; draft: Draft } | null>(null);
  const { error, reload } = useLoad(async () => {
    if (id) {
      const job = await api.myJob(id);
      setStart({ job, draft: fromJob(job) });
    } else if (!start) {
      const last = await api.myJobs().then(
        list => list[0],
        () => undefined
      );
      setStart({ job: null, draft: last ? { ...EMPTY, ...shopOf(last) } : EMPTY });
    }
  });
  if (!start)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );
  return <Form key={start.job?.id} job={start.job} start={start.draft} navigation={navigation} />;
};

const Form = ({
  job,
  start,
  navigation,
}: {
  job: MyJob | null;
  start: Draft;
  navigation: Props<'PostJob'>['navigation'];
}) => {
  const { api, t, problem } = useJobs();
  const [d, setDraft] = useState(start);
  // A new job goes through every question. Changing a job starts at the end and opens one question at a time.
  const [step, setStep] = useState<StepName>(job ? 'check' : 'job');
  const [before, setBefore] = useState(start);
  const [error, setError] = useState<string | null>(null);
  const [clientRef] = useState(() => `${Date.now()}-${Math.random().toString(36).slice(2)}`);
  const knownShop = !!start.point && !job;
  const once = d.kind === 'ONE_TIME';
  const locked = !!job && job.booked > 0;

  const steps: StepName[] = once
    ? ['job', 'pay', 'time', 'shop', 'check']
    : ['job', 'pay', 'time', 'shop', 'meet', 'check'];
  const at = steps.indexOf(step);
  const set = (change: Partial<Draft>) => {
    setDraft(old => ({ ...old, ...change }));
    setError(null);
  };
  const go = (to: StepName) => {
    setError(null);
    setStep(to);
  };
  const open = (to: StepName) => {
    setBefore(d);
    go(to);
  };
  const back = () => {
    if (job && step !== 'check') {
      // Leaves the question without keeping the new answer
      setDraft(before);
      return go('check');
    }
    if (job || at === 0) return navigation.goBack();
    go(steps[at - 1]);
  };
  const next = () => {
    const wrong = missing(step, d);
    if (wrong) return setError(t(wrong));
    go(job ? 'check' : steps[at + 1]);
  };
  const choose = (title: string) => {
    if (job) {
      set({ title, indoor: readyJob(title) ? !readyJob(title)?.outdoor : d.indoor });
      return go('check');
    }
    if (title !== d.title) setDraft(pickJob(d, title));
    go('pay');
  };
  const post = async () => {
    // Times may have passed while the page was open
    const wrong = steps.find(x => missing(x, d));
    if (wrong && !locked) {
      go(wrong);
      return setError(t(missing(wrong, d) as string));
    }
    try {
      setError(null);
      if (job) {
        await api.edit(job.id, toSave(d));
        return navigation.goBack();
      }
      const posted = await api.post(toSave(d, slotsOf(d), clientRef));
      navigation.reset({
        index: 1,
        routes: [{ name: 'MyJobs' }, { name: 'Posted', params: { id: posted.id } }],
      });
    } catch (e) {
      setError(problem(e));
    }
  };

  /** Saves first, so nothing changed here is lost. */
  const details = async () => {
    if (!job) return;
    try {
      await api.edit(job.id, toSave(d));
      navigation.replace('Details', { id: job.id });
    } catch (e) {
      setError(problem(e));
    }
  };

  if (step === 'job')
    return (
      <ChooseJob
        progress={job ? 1 : 1 / steps.length}
        title={d.title}
        close={!job}
        onBack={back}
        onPick={choose}
      />
    );

  const body = {
    pay: () => <Pay d={d} set={set} change={setDraft} canSwitch={!job} />,
    time: () => <Timings d={d} set={set} />,
    shop: () => <Shop d={d} set={set} known={knownShop} fail={setError} />,
    meet: () => <Meet d={d} set={set} />,
    check: () => (
      <Check d={d} set={set} job={job} locked={locked} onOpen={open} onDetails={details} />
    ),
  }[step];

  return (
    <Step
      key={step}
      progress={job ? 1 : (at + 1) / steps.length}
      close={!!job && step === 'check'}
      onBack={back}
      buttons={
        <>
          <Problem text={error} />
          {step === 'check' ? (
            <Btn label={t(job ? 'Save' : 'Post job')} onPress={post} />
          ) : (
            <Btn label={t(job ? 'OK' : 'Next')} onPress={next} />
          )}
        </>
      }
    >
      {body()}
    </Step>
  );
};

// ---------- 1. Who do you need? ----------

const ChooseJob = ({
  progress,
  title,
  close,
  onBack,
  onPick,
}: {
  progress: number;
  title: string;
  close: boolean;
  onBack: () => void;
  onPick: (title: string) => void;
}) => {
  const { api, t } = useJobs();
  const picked = JOBS.findIndex(x => x.title === title);
  const [count, setCount] = useState(() => {
    let n = FIRST;
    while (picked >= n) n += MORE;
    return n;
  });
  const [text, setText] = useState('');
  const [found, setFound] = useState<{ query: string; names: string[] } | null>(null);
  const query = text.trim();

  useEffect(() => {
    if (!query) return;
    let old = false;
    const timer = setTimeout(() => {
      api.jobNames(query).then(
        names => !old && setFound({ query, names }),
        // No internet: our own short list still answers, and the owner can post what they typed
        () => undefined
      );
    }, 250);
    return () => {
      old = true;
      clearTimeout(timer);
    };
  }, [api, query]);

  const here = findHere(query, t);
  const names = [...new Set([...here, ...(found?.query === query ? found.names : [])])].slice(0, 8);
  const same = names.some(x => [x, t(x)].some(y => y.toLowerCase() === query.toLowerCase()));
  const enough = (query.match(/\p{L}/gu) ?? []).length >= 2;
  const own = query.charAt(0).toUpperCase() + query.slice(1);
  const waiting = !names.length && found?.query !== query;

  return (
    <Step
      progress={progress}
      close={close && !query}
      onBack={query ? () => setText('') : onBack}
      head={
        <>
          {!query && <StepTitle title={t('Who do you need?')} />}
          <View key="search" style={s.search}>
            <Icon name="search" size={20} color={C.ink2} />
            <TextInput
              value={text}
              onChangeText={setText}
              maxLength={60}
              maxFontSizeMultiplier={1.3}
              placeholder={t('Search any job')}
              placeholderTextColor={C.ink3}
              accessibilityLabel={t('Search any job')}
              returnKeyType="search"
              style={[s.searchText, Platform.OS === 'web' && ({ outlineStyle: 'none' } as object)]}
            />
            {!!text && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t('Clear')}
                hitSlop={12}
                onPress={() => setText('')}
              >
                <Icon name="x" size={20} color={C.ink2} />
              </Pressable>
            )}
          </View>
        </>
      }
    >
      {query ? (
        <>
          {names.length > 0 && (
            <View style={{ marginTop: 4 }}>
              {names.map(name => (
                <Open key={name} strong label={t(name)} onPress={() => onPick(name)} />
              ))}
            </View>
          )}
          {!names.length && !waiting && (
            <View style={{ marginTop: 32 }}>
              <StepTitle
                title={t('We could not find this job')}
                text={t('No problem. You can still post it.')}
              />
            </View>
          )}
          {!same && enough && !waiting && (
            <Btn
              plain={names.length > 0}
              icon="plus"
              label={t('Post “{job}”', { job: own })}
              onPress={() => onPick(own)}
              style={{ marginTop: 12 }}
            />
          )}
          {waiting && (
            <TextBtn
              label={t('Post “{job}”', { job: own })}
              onPress={() => enough && onPick(own)}
            />
          )}
        </>
      ) : (
        <>
          <Tiles>
            {JOBS.slice(0, count).map(x => (
              <Tile
                key={x.title}
                icon={x.icon}
                label={t(x.title)}
                on={x.title === title}
                onPress={() => onPick(x.title)}
              />
            ))}
          </Tiles>
          {count < JOBS.length ? (
            <Btn
              plain
              icon="chevron-down"
              label={t('More jobs')}
              onPress={() => setCount(count + MORE)}
              style={{ marginTop: 16 }}
            />
          ) : (
            <Txt color={C.ink2} style={{ textAlign: 'center', marginTop: 16 }}>
              {t('Not here? Type the job in the search on top.')}
            </Txt>
          )}
        </>
      )}
    </Step>
  );
};

type PartProps = { d: Draft; set: (change: Partial<Draft>) => void };

// ---------- 2. Pay ----------

const money = (text: string) => text.replace(/\B(?=(\d{2})*(\d{3})$)/g, ',');

const PayCard = ({
  label,
  value,
  onChange,
  onStep,
}: {
  label: string;
  value: string;
  onChange: (text: string) => void;
  onStep: (direction: -1 | 1) => void;
}) => (
  <PlusMinus label={label} onStep={onStep}>
    <View style={s.pay}>
      <Txt kind="h2" color={value ? C.ink : C.ink3}>
        ₹
      </Txt>
      <TextInput
        value={money(value)}
        onChangeText={x => onChange(digits(x, 7).replace(/^0+/, ''))}
        keyboardType="number-pad"
        selectTextOnFocus
        maxFontSizeMultiplier={1.2}
        accessibilityLabel={label}
        placeholder="0"
        placeholderTextColor={C.ink3}
        style={[
          s.payText,
          { width: Math.max(1, money(value).length) * 12 + 6 },
          Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
        ]}
      />
    </View>
  </PlusMinus>
);

const Pay = ({
  d,
  set,
  change,
  canSwitch,
}: PartProps & { change: (d: Draft) => void; canSwitch: boolean }) => {
  const { t } = useJobs();
  const [open, setOpen] = useState(false);
  const once = d.kind === 'ONE_TIME';
  const step = payStep(d.payUnit);
  const min = Number(d.payMin);
  const max = Number(d.payMax);
  const move = (value: number, by: number) =>
    Math.min(9_999_999, Math.max(step, value + by * step));
  return (
    <>
      <StepTitle title={t('How much will you pay?')} text={t(PAY_FOR[d.payUnit])} />
      <Pair>
        <PayCard
          label={t('At least')}
          value={d.payMin}
          onChange={payMin => set({ payMin })}
          onStep={by => {
            const value = move(min, by);
            set({
              payMin: String(value),
              ...(max && max < value ? { payMax: String(value) } : {}),
            });
          }}
        />
        <PayCard
          label={t('Up to')}
          value={d.payMax}
          onChange={payMax => set({ payMax })}
          onStep={by => set({ payMax: String(Math.max(min, max ? move(max, by) : min + step)) })}
        />
      </Pair>
      {!once && (
        <Open
          label={t('Salary day')}
          value={d.payday ? t(d.payday) : t('Choose')}
          onPress={() => setOpen(true)}
        />
      )}
      <Hint
        text={t(
          once ? 'Pay them the same day, after the work.' : 'Fix the exact pay when you meet.'
        )}
      />
      {canSwitch && (
        <Link
          label={t(once ? 'I need someone for longer' : 'I need someone for one day only')}
          onPress={() => change(setOneDay(d, !once))}
        />
      )}
      <SalaryDay open={open} d={d} set={set} onClose={() => setOpen(false)} />
    </>
  );
};

const DATES = [1, 5, 7, 10, 15];

const SalaryDay = ({
  open,
  d,
  set,
  onClose,
}: PartProps & { open: boolean; onClose: () => void }) => {
  const { t } = useJobs();
  const [all, setAll] = useState(false);
  const how = d.payUnit === 'WEEK' ? 'WEEK' : d.payUnit === 'DAY' ? 'DAY' : 'MONTH';
  const pick = (unit: PayUnit, payday: string) =>
    set({
      payUnit: unit,
      payday,
      payMin: convertPay(d.payMin, d.payUnit, unit),
      payMax: convertPay(d.payMax, d.payUnit, unit),
    });
  const other = d.payday && /^\d/.test(d.payday) && !DATES.some(n => onDate(n) === d.payday);
  return (
    <SmallWindow open={open} title={t('When do you pay?')} onClose={onClose}>
      <Boxes
        width="30%"
        picked={[how]}
        options={[
          ['MONTH', t('Monthly')],
          ['WEEK', t('Weekly')],
          ['DAY', t('Daily')],
        ]}
        onPick={x =>
          x === 'MONTH'
            ? pick('MONTH', EMPTY.payday as string)
            : x === 'WEEK'
              ? pick('WEEK', 'Every Sat')
              : pick('DAY', 'Same day')
        }
      />
      {how === 'MONTH' && (
        <>
          <Txt kind="small" color={C.ink2} style={s.ask}>
            {t('Which date?')}
          </Txt>
          {all || other ? (
            <Boxes
              width="12%"
              picked={d.payday ? [d.payday] : []}
              options={Array.from({ length: 28 }, (_, i) => [onDate(i + 1), String(i + 1)])}
              onPick={x => pick('MONTH', x)}
            />
          ) : (
            <>
              <Boxes
                width="30%"
                picked={d.payday ? [d.payday] : []}
                options={[
                  ...DATES.map((n): [string, string] => [onDate(n), t('Date {n}', { n })]),
                  [LAST, t('Last day')],
                ]}
                onPick={x => pick('MONTH', x)}
              />
              <TextBtn label={t('Pick another date')} onPress={() => setAll(true)} />
            </>
          )}
        </>
      )}
      {how === 'WEEK' && (
        <>
          <Txt kind="small" color={C.ink2} style={s.ask}>
            {t('Which day?')}
          </Txt>
          <Boxes
            width="22%"
            picked={d.payday ? [d.payday.replace('Every ', '')] : []}
            options={WEEK.map(x => [x, t(x)])}
            onPick={x => pick('WEEK', `Every ${x}`)}
          />
          <Hint text={t('Now check the pay for one week.')} />
        </>
      )}
      {how === 'DAY' && (
        <Hint text={t('Pay the same day, after work. Now check the pay for one day.')} />
      )}
      <Btn label={t('OK')} onPress={onClose} style={{ marginTop: 16 }} />
    </SmallWindow>
  );
};

// ---------- 3. Timings ----------

const Timings = ({ d, set }: PartProps) => {
  const { t } = useJobs();
  const [open, setOpen] = useState<'from' | 'to' | 'off' | null>(null);
  const once = d.kind === 'ONE_TIME';
  const card = (which: 'from' | 'to', label: string) => (
    <PlusMinus label={label} onStep={by => set({ [which]: moveTime(d[which], by) })}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${clockText(d[which])}`}
        onPress={() => setOpen(which)}
      >
        <Txt kind="h2" style={s.big}>
          {clockText(d[which]).replace(':00', '')}
        </Txt>
      </Pressable>
    </PlusMinus>
  );
  return (
    <>
      <StepTitle title={t(once ? 'When is the work?' : 'What are the timings?')} />
      {once && (
        <View style={{ marginBottom: 14 }}>
          <Days from={today()} count={30} picked={[d.day]} onPick={day => set({ day })} />
        </View>
      )}
      <Pair>
        {card('from', t('Starts'))}
        {card('to', t('Ends'))}
      </Pair>
      {!once && (
        <Open
          label={t('Weekly off')}
          value={d.weeklyOff ? t(DAY_NAMES[d.weeklyOff] ?? d.weeklyOff) : t('No day off')}
          onPress={() => setOpen('off')}
        />
      )}
      <Hint
        icon="clock"
        text={t(once ? 'This is {n} hours of work.' : 'This is {n} hours a day.', {
          n: hoursLong(d.from, d.to),
        })}
      />
      <HourSheet
        open={open === 'from' || open === 'to'}
        value={open === 'to' ? d.to : d.from}
        onPick={x => set(open === 'to' ? { to: x } : { from: x })}
        onClose={() => setOpen(null)}
      />
      <SmallWindow
        open={open === 'off'}
        title={t('Which day is off?')}
        onClose={() => setOpen(null)}
      >
        <Boxes
          width="22%"
          picked={[d.weeklyOff ?? 'No day off']}
          options={[
            ...WEEK.map((x): [string, string] => [x, t(x)]),
            ['Day changes', t('Day changes')],
            ['No day off', t('No day off')],
          ]}
          onPick={weeklyOff => set({ weeklyOff })}
        />
        <Btn label={t('OK')} onPress={() => setOpen(null)} style={{ marginTop: 16 }} />
      </SmallWindow>
    </>
  );
};

// ---------- 4. Shop ----------

const Shop = ({
  d,
  set,
  known,
  fail,
}: PartProps & { known: boolean; fail: (text: string) => void }) => {
  const { host, t } = useJobs();
  const [busy, setBusy] = useState(false);
  const mounted = useRef(true);
  useEffect(
    () => () => {
      mounted.current = false;
    },
    []
  );
  const here = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const point = await host.getLocation();
      if (mounted.current) set({ point });
    } catch {
      if (mounted.current)
        fail(t('We couldn’t find your location. Turn on location and try again'));
    }
    if (mounted.current) setBusy(false);
  };
  const home = host.home;
  return (
    <>
      <StepTitle title={t('Where is your shop?')} />
      <Field label={t('Shop name')} hint={t('Only after they book')}>
        <Input
          value={d.business}
          onChangeText={business => set({ business })}
          maxLength={120}
          accessibilityLabel={t('Shop name')}
        />
      </Field>
      <Field label={t('Area or road')} hint={t('Everyone sees this')}>
        <Input
          value={d.area}
          onChangeText={area => set({ area })}
          maxLength={60}
          accessibilityLabel={t('Area or road')}
          placeholder={t('Subhash Road')}
        />
      </Field>
      <Field label={t('Exact address')} hint={t('Only after they book')}>
        <Input
          value={d.address}
          onChangeText={address => set({ address })}
          maxLength={300}
          accessibilityLabel={t('Exact address')}
        />
      </Field>
      <TextBtn
        icon={d.point ? 'check' : 'map-pin'}
        label={t(
          busy
            ? 'Finding your place…'
            : d.point
              ? 'Place is marked. Tap to mark again'
              : 'Use where I am now'
        )}
        onPress={here}
      />
      {home && !d.point && (
        <TextBtn
          icon="home"
          label={t('Use my QuickVerse address')}
          onPress={() =>
            set({
              point: { lat: home.lat, lng: home.lng },
              address: d.address || home.address || '',
              area: d.area || home.label,
            })
          }
        />
      )}
      <Hint text={t(known ? 'We filled this from your last job.' : 'We ask this only once.')} />
    </>
  );
};

// ---------- 5. Meet ----------

const Meet = ({ d, set }: PartProps) => {
  const { t } = useJobs();
  const [open, setOpen] = useState(false);
  const days = meetDays(d);
  return (
    <>
      <StepTitle title={t('When can people come to meet you?')} />
      <Pair>
        <PlusMinus
          label={t('From')}
          onStep={by => {
            const from = Math.min(17, Math.max(10, d.meetFrom + by));
            set({ meetFrom: from, meetTo: Math.max(from + 1, d.meetTo) });
          }}
        >
          <Txt kind="h2" style={s.big}>
            {hour(d.meetFrom)}
          </Txt>
        </PlusMinus>
        <PlusMinus
          label={t('Until')}
          onStep={by => {
            const to = Math.min(18, Math.max(11, d.meetTo + by));
            set({ meetTo: to, meetFrom: Math.min(to - 1, d.meetFrom) });
          }}
        >
          <Txt kind="h2" style={s.big}>
            {hour(d.meetTo)}
          </Txt>
        </PlusMinus>
      </Pair>
      <Open label={t('Days')} value={daysText(d, t)} onPress={() => setOpen(true)} />
      <Hint text={t('They pick a time and come to you.')} />
      <SmallWindow open={open} title={t('Which days?')} onClose={() => setOpen(false)}>
        <Boxes
          width="22%"
          picked={days}
          options={WEEK.map(x => [x, t(x)])}
          onPick={x =>
            set({ meetDays: WEEK.filter(y => (y === x ? !days.includes(y) : days.includes(y))) })
          }
        />
        <Btn label={t('OK')} onPress={() => setOpen(false)} style={{ marginTop: 16 }} />
      </SmallWindow>
    </>
  );
};

// ---------- 6. Check and post ----------

const Check = ({
  d,
  set,
  job,
  locked,
  onOpen,
  onDetails,
}: PartProps & {
  job: MyJob | null;
  locked: boolean;
  onOpen: (step: StepName) => void;
  onDetails: () => void;
}) => {
  const { t } = useJobs();
  const [open, setOpen] = useState<'people' | 'start' | null>(null);
  const pay = { payMin: Number(d.payMin), payMax: Number(d.payMax) || Number(d.payMin) };
  const once = d.kind === 'ONE_TIME';
  return (
    <>
      <StepTitle
        title={t(job ? 'What do you want to change?' : 'All good?')}
        text={job ? undefined : t('This is what people will see.')}
      />
      <Preview job={{ ...d, ...pay }} photoUrl={job?.photoUrl} lines={jobLines(d, t, !job)} />
      {locked && (
        <Problem text={t('People have booked, so pay, hours and address can’t change now.')} />
      )}
      {job && (
        <>
          <Open label={t('Job name')} value={t(d.title)} onPress={() => onOpen('job')} />
          <Open
            label={t('Pay')}
            value={payText(pay)}
            disabled={locked}
            onPress={() => onOpen('pay')}
          />
          <Open
            label={t('Timings')}
            value={hoursText(d.from, d.to) ?? ''}
            disabled={locked}
            onPress={() => onOpen('time')}
          />
          <Open
            label={t('Place')}
            value={t(d.area)}
            disabled={locked}
            onPress={() => onOpen('shop')}
          />
        </>
      )}
      {job && <Open label={t('Photo, work and extras')} onPress={onDetails} />}
      <Open
        label={t('How many people?')}
        value={String(d.people)}
        onPress={() => setOpen('people')}
      />
      {!once && (
        <Open
          label={t('Start when?')}
          value={t(startText(d.urgency))}
          onPress={() => setOpen('start')}
        />
      )}
      {!job && (
        <Hint
          icon="lock"
          text={t('Your shop name, phone and address are shown only after they book.')}
        />
      )}
      <SmallWindow
        open={open === 'people'}
        title={t('How many people?')}
        onClose={() => setOpen(null)}
      >
        <Stepper
          title={t('People')}
          value={d.people}
          max={50}
          onChange={people => set({ people })}
        />
        <Btn label={t('OK')} onPress={() => setOpen(null)} style={{ marginTop: 16 }} />
      </SmallWindow>
      <SmallWindow
        open={open === 'start'}
        title={t('When should they start?')}
        onClose={() => setOpen(null)}
      >
        <View style={{ gap: 8 }}>
          {START.map(([u, title, text, icon]) => (
            <Choice
              key={u}
              icon={<Icon name={icon} color={u === 'URGENT' ? C.red : C.ink} />}
              title={t(title)}
              text={t(text)}
              on={d.urgency === u}
              onPress={() => {
                set({ urgency: u });
                setOpen(null);
              }}
            />
          ))}
        </View>
      </SmallWindow>
    </>
  );
};

const s = StyleSheet.create({
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 56,
    marginBottom: 16,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.edge,
    backgroundColor: C.card,
  },
  searchText: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 14,
    fontSize: 17,
    color: C.ink,
    ...font(400),
  },
  pay: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', minHeight: 40 },
  payText: { padding: 0, fontSize: 24, color: C.ink, textAlign: 'center', ...font(600) },
  big: { fontSize: 24, lineHeight: 34, textAlign: 'center' },
  ask: { marginTop: 18, marginBottom: 8 },
});
