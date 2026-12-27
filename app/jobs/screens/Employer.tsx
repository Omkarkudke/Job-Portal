import React, { useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { JobsError, MyJob, NewSlot, Person } from '../api';
import { BandCard, box, neededText, postedText, SmallJob, soon, useTick } from '../cards';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { agoText, dayNumber, dayOf, nearDay, T, timeOf, today, weekday, whenText } from '../time';
import {
  AppBar,
  Ask,
  Btn,
  C,
  Card,
  Choice,
  Failed,
  Icon,
  Link,
  Loading,
  Page,
  Problem,
  RoundBtn,
  Row,
  Sheet,
  Tag,
  Txt,
} from '../ui';
import { Hint, Step, StepTitle } from '../steps';
import { useLoad } from '../useLoad';
import { callPhone, phoneText } from './Bookings';
import { Times } from './Times';

const NEEDS_NEW_TIMES = '2109';

const wage = (text: string | null, t: T) => {
  const m = /₹(\d+) a (day|month)$/.exec(text ?? '');
  return (
    m &&
    t(
      m[2] === 'day'
        ? 'This is below the minimum wage of ₹{n} a day'
        : 'This is below the minimum wage of ₹{n} a month',
      { n: m[1] }
    )
  );
};

export const MyJobs = ({ navigation }: Props<'MyJobs'>) => {
  const { api, host, t, problem } = useJobs();
  const { data, error, reload, setData } = useLoad(api.myJobs);
  const [menu, setMenu] = useState<MyJob | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useTick();
  if (!data)
    return error ? <Failed text={error} onRetry={reload} onBack={host.exit} /> : <Loading />;

  const run = async (job: MyJob, work: () => Promise<MyJob>) => {
    try {
      const changed = await work();
      setFailed(null);
      setData(data.map(j => (j.id === changed.id ? changed : j)));
    } catch (e) {
      if (e instanceof JobsError && e.code === NEEDS_NEW_TIMES) {
        if (job.kind === 'ONE_TIME') navigation.navigate('PostJob', { id: job.id });
        else navigation.navigate('AddTimes', { id: job.id });
      } else setFailed(problem(e));
    }
  };
  const go = (work: () => void) => {
    setMenu(null);
    work();
  };
  const live = data.filter(j => j.status === 'LIVE');
  const waiting = data.filter(j => j.status === 'HIDDEN' || j.status === 'HELD');
  const closed = data.filter(j => j.status === 'CLOSED' || j.status === 'REMOVED');
  const heading = (text: string) => (
    <Txt kind="strong" style={box.section}>
      {t(text)}
    </Txt>
  );

  return (
    <Page
      flush
      bar={
        <AppBar
          title={t('My jobs')}
          onBack={host.exit}
          right={
            <RoundBtn
              icon="users"
              label={t('Your Jobs profile')}
              onPress={() => navigation.navigate('Profile')}
            />
          }
        />
      }
      dock={
        <Btn icon="plus" label={t('Post a job')} onPress={() => navigation.navigate('PostJob')} />
      }
    >
      <View style={{ paddingHorizontal: 16 }}>
        <Problem text={failed ?? error} />
        {data.length === 0 && (
          <View style={{ padding: 8, paddingTop: 40 }}>
            <Txt kind="title">{t('Post your first job')}</Txt>
            <Txt color={C.ink2} style={{ marginTop: 6 }}>
              {t('It is free and goes live at once. People book a time to meet you.')}
            </Txt>
          </View>
        )}
        {live.map(job => {
          const when = soon(job, t);
          const next = job.slots[0];
          return (
            <BandCard
              key={job.id}
              tone={when.tone || undefined}
              icon={when.icon}
              band={`${when.label} ${when.value}`}
              right={neededText(job.peopleNeeded, t)}
              job={job}
              sub={agoText(job.postedAt, t)}
              big={String(job.booked)}
              small={t(
                job.kind === 'ONE_TIME'
                  ? job.booked === 1
                    ? 'person booked this work'
                    : 'people booked this work'
                  : job.booked === 1
                    ? 'person booked an interview'
                    : 'people booked an interview'
              )}
              onPress={() => navigation.navigate('People', { id: job.id })}
            >
              <View style={s.foot}>
                {next ? (
                  <Row style={{ gap: 6 }}>
                    <Icon name="clock" size={16} color={C.ink2} />
                    <Txt
                      kind="small"
                      style={{ flex: 1 }}
                    >{`${t('Next time')} · ${whenText(next.startsAt, t)}`}</Txt>
                  </Row>
                ) : (
                  <Txt kind="small" color={C.red}>
                    {t('No interview times left. People can’t see this job.')}
                  </Txt>
                )}
                {wage(job.wageWarning, t) && (
                  <Txt kind="small" color={C.orange}>
                    {wage(job.wageWarning, t)}
                  </Txt>
                )}
              </View>
              {job.askStillOpen && (
                <View style={s.ask}>
                  <Txt kind="strong">{t('Is this job still open?')}</Txt>
                  <Txt kind="small" color={C.ink2}>
                    {t('If you don’t answer in 24 hours, we hide it.')}
                  </Txt>
                  <Row style={{ marginTop: 10, gap: 8 }}>
                    <Btn
                      small
                      label={t('Still open')}
                      style={{ flex: 1 }}
                      onPress={() => run(job, () => api.stillOpen(job.id))}
                    />
                    <Btn
                      small
                      plain
                      label={t('Close job')}
                      style={{ flex: 1 }}
                      onPress={() => navigation.navigate('Close', { id: job.id })}
                    />
                  </Row>
                </View>
              )}
              <Row style={s.actions}>
                {next || job.kind === 'ONE_TIME' ? (
                  <Btn
                    small
                    label={t('See who is coming')}
                    style={{ flex: 1 }}
                    onPress={() => navigation.navigate('People', { id: job.id })}
                  />
                ) : (
                  <Btn
                    small
                    label={t('Add interview times')}
                    style={{ flex: 1 }}
                    onPress={() => navigation.navigate('AddTimes', { id: job.id })}
                  />
                )}
                <Btn small plain label={t('More')} onPress={() => setMenu(job)} />
              </Row>
            </BandCard>
          );
        })}
        {waiting.length > 0 && heading('Hidden')}
        {waiting.map(job => (
          <View key={job.id} style={box.small}>
            <SmallJob
              job={job}
              text={t(
                job.status === 'HELD'
                  ? 'We are checking this job because of reports'
                  : 'People can’t see this job'
              )}
            />
            <Row style={{ marginTop: 12, gap: 8 }}>
              {job.status === 'HIDDEN' && (
                <Btn
                  small
                  plain
                  label={t('Show again')}
                  style={{ flex: 1 }}
                  onPress={() => run(job, () => api.show(job.id))}
                />
              )}
              <Btn small plain label={t('More')} style={{ flex: 1 }} onPress={() => setMenu(job)} />
            </Row>
          </View>
        ))}
        {closed.length > 0 && heading('Closed')}
        {closed.map(job => (
          <View key={job.id} style={box.small}>
            <SmallJob
              job={job}
              text={t(job.status === 'REMOVED' ? 'Removed by QuickVerse' : 'Closed')}
            />
          </View>
        ))}
      </View>
      <Sheet open={!!menu} onClose={() => setMenu(null)}>
        {menu && (
          <View style={{ gap: 8 }}>
            <Txt kind="h2" style={{ marginBottom: 8 }}>
              {t(menu.title)}
            </Txt>
            <Btn
              plain
              label={t('See who is coming')}
              onPress={() => go(() => navigation.navigate('People', { id: menu.id }))}
            />
            {menu.status !== 'HELD' && (
              <>
                <Btn
                  plain
                  label={t('Change this job')}
                  onPress={() => go(() => navigation.navigate('PostJob', { id: menu.id }))}
                />
                {menu.kind !== 'ONE_TIME' && (
                  <Btn
                    plain
                    label={t('Add interview times')}
                    onPress={() => go(() => navigation.navigate('AddTimes', { id: menu.id }))}
                  />
                )}
              </>
            )}
            {menu.status === 'LIVE' && (
              <Btn
                plain
                label={t('Hide for now')}
                onPress={() => go(() => run(menu, () => api.hide(menu.id)))}
              />
            )}
            <Btn
              danger
              label={t('Close job')}
              onPress={() => go(() => navigation.navigate('Close', { id: menu.id }))}
            />
          </View>
        )}
      </Sheet>
    </Page>
  );
};

/** The job is live. Now they can add more, or stop here. */
export const Posted = ({ navigation, route }: Props<'Posted'>) => {
  const { api, t } = useJobs();
  const { data: job, error, reload } = useLoad(() => api.myJob(route.params.id));
  if (!job)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );
  return (
    <Step
      buttons={
        <>
          <Btn
            label={t('Add a photo')}
            onPress={() => navigation.replace('Details', { id: job.id })}
          />
          <Btn plain label={t('Not now')} onPress={navigation.goBack} />
        </>
      }
    >
      <View style={s.live}>
        <Icon name="check" size={44} color="#fff" />
      </View>
      <StepTitle title={t('Your job is live')} text={t('People in Beed can see it now.')} />
      <Hint text={t('Add a photo so people trust it more. It takes a few seconds.')} />
      <Problem text={wage(job.wageWarning, t)} />
    </Step>
  );
};

export const AddTimes = ({ navigation, route }: Props<'AddTimes'>) => {
  const { api, t, problem } = useJobs();
  const { data: job, error, reload } = useLoad(() => api.myJob(route.params.id));
  const [slots, setSlots] = useState<NewSlot[]>([]);
  const [failed, setFailed] = useState<string | null>(null);
  if (!job)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );
  const save = async () => {
    if (!slots.length || slots.length > 30) {
      return setFailed(
        t(slots.length ? 'Too many times. Pick 30 or fewer' : 'Pick at least one day and one time')
      );
    }
    try {
      await api.addSlots(job.id, slots);
      if (job.status === 'HIDDEN') await api.show(job.id);
      navigation.goBack();
    } catch (e) {
      setFailed(problem(e));
    }
  };
  return (
    <Page
      bar={<AppBar title={t('Add interview times')} onBack={navigation.goBack} />}
      dock={
        <>
          <Problem text={failed} />
          <Btn
            label={t(job.status === 'HIDDEN' ? 'Save and show the job' : 'Save')}
            onPress={save}
          />
        </>
      }
    >
      <SmallJob job={job} text={postedText(job, t)} />
      <Times existing={job.slots} onChange={setSlots} />
    </Page>
  );
};

const personText = (p: Person, t: T) =>
  t(
    {
      BOOKED: 'Did they come?',
      ATTENDED: 'Came',
      NO_SHOW: p.disputed ? 'You said they didn’t come. They say they did' : 'Didn’t come',
      CANCELLED: p.lateCancel ? 'Cancelled late' : 'Cancelled',
      CANCELLED_BY_EMPLOYER: 'You cancelled this',
      HIRED: 'Hired',
      NOT_HIRED: 'Came',
    }[p.status]
  );

const initials = (name: string | null) =>
  (name ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(x => x[0].toUpperCase())
    .join('') || '–';

const Face = ({ name }: { name: string | null }) => (
  <View style={s.face}>
    <Txt kind="strong" style={{ fontSize: 14 }}>
      {initials(name)}
    </Txt>
  </View>
);

export const People = ({ navigation, route }: Props<'People'>) => {
  const { api, t, problem } = useJobs();
  const { data, error, reload } = useLoad(async () => {
    const [job, people] = await Promise.all([
      api.myJob(route.params.id),
      api.people(route.params.id),
    ]);
    return { job, people };
  });
  const [day, setDay] = useState<number | null>(null);
  const [cancelling, setCancelling] = useState<Person | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useTick();
  if (!data)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );
  const { job, people } = data;
  const open = job.status !== 'CLOSED' && job.status !== 'REMOVED';
  const days = [...new Set(people.map(p => dayOf(p.startsAt)))].sort((a, b) => a - b);
  const shown = day ?? days.find(d => d >= today()) ?? days[days.length - 1];
  const list = people
    .filter(p => dayOf(p.startsAt) === shown)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const nextId = list.find(
    p => p.status === 'BOOKED' && new Date(p.startsAt).getTime() > Date.now()
  )?.id;

  const run = async (work: () => Promise<unknown>) => {
    try {
      await work();
      setFailed(null);
    } catch (e) {
      setFailed(problem(e));
    }
    setCancelling(null);
    await reload();
  };

  return (
    <Page
      bar={
        <AppBar
          title={t(job.title)}
          onBack={navigation.goBack}
          right={
            <Txt kind="label" color={C.ink3}>
              {t('{n} booked', { n: job.booked })}
            </Txt>
          }
        />
      }
    >
      {days.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingBottom: 16 }}
        >
          {days.map(d => {
            const n = people.filter(
              p => dayOf(p.startsAt) === d && !p.status.startsWith('CANCELLED')
            ).length;
            const on = d === shown;
            return (
              <Pressable
                key={d}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                onPress={() => setDay(d)}
                style={[s.dayTab, on && s.on]}
              >
                <Txt kind="strong" color={on ? '#fff' : C.ink} style={{ fontSize: 14 }}>
                  {`${d === today() ? t('Today') : `${t(weekday(d))} ${dayNumber(d)}`} · ${n}`}
                </Txt>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
      <Problem text={failed} />
      {list.map(p => {
        const past = new Date(p.startsAt).getTime() <= Date.now();
        const next = p.id === nextId;
        const booked = p.status === 'BOOKED';
        const [clock, half] = timeOf(p.startsAt).split(' ');
        return (
          <Row key={p.id} style={{ alignItems: 'flex-start', gap: 12 }}>
            <View style={{ width: 50, paddingTop: 15 }}>
              <Txt kind="strong">{clock}</Txt>
              <Txt kind="label" color={C.ink3}>
                {half}
              </Txt>
            </View>
            <Card style={[s.person, next && { borderColor: C.ink, borderWidth: 2 }]}>
              {next && (
                <View style={{ flexDirection: 'row', marginBottom: 10 }}>
                  <Tag
                    tone={C.orange}
                    icon="clock"
                    text={`${t('Next')} · ${nearDay(p.startsAt, t)}`}
                  />
                </View>
              )}
              <Row>
                <Face name={p.name} />
                <View style={{ flex: 1 }}>
                  <Txt kind="strong">{p.name ?? t('Name not shown')}</Txt>
                  {!(booked && !past) && (
                    <Txt kind="small" color={C.ink2}>
                      {personText(p, t)}
                    </Txt>
                  )}
                </View>
              </Row>
              {booked && past && (
                <Row style={{ marginTop: 12, gap: 8 }}>
                  <Btn
                    small
                    plain
                    label={t('Came')}
                    style={{ flex: 1 }}
                    onPress={() => run(() => api.attendance(p.id, true))}
                  />
                  <Btn
                    small
                    plain
                    label={t('Didn’t come')}
                    style={{ flex: 1 }}
                    onPress={() => run(() => api.attendance(p.id, false))}
                  />
                </Row>
              )}
              {p.phone && (
                <>
                  <Txt kind="h3" style={{ marginTop: 10 }}>
                    {phoneText(p.phone)}
                  </Txt>
                  <Row style={{ marginTop: 8, gap: 8 }}>
                    <Btn
                      small
                      plain={!next}
                      icon="phone"
                      label={t('Call')}
                      style={{ flex: 1 }}
                      onPress={() => callPhone(p.phone as string)}
                    />
                    <Btn
                      small
                      plain
                      icon="message"
                      label={t('Message')}
                      style={{ flex: 1 }}
                      onPress={() => {
                        Linking.openURL(`sms:+${p.phone}`).catch(() => undefined);
                      }}
                    />
                  </Row>
                </>
              )}
              <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
                {booked && !past ? (
                  <Link label={t('Cancel this')} onPress={() => setCancelling(p)} />
                ) : (
                  <View />
                )}
                <Link
                  label={t('Report')}
                  onPress={() => navigation.navigate('Report', { bookingId: p.id })}
                />
              </Row>
            </Card>
          </Row>
        );
      })}
      {people.length === 0 && (
        <View style={{ paddingTop: 30 }}>
          <Txt kind="title">{t('No one has booked yet')}</Txt>
          <Txt color={C.ink2} style={{ marginTop: 6 }}>
            {t('We’ll tell you when someone books.')}
          </Txt>
        </View>
      )}
      {open && (
        <Link
          before={t('Found your person?')}
          label={t('Close this job')}
          onPress={() => navigation.navigate('Close', { id: job.id })}
        />
      )}
      <Ask
        open={!!cancelling}
        danger
        title={t('Cancel this booking?')}
        text={t('We’ll tell them not to come.')}
        yes={t('Cancel booking')}
        onYes={() => run(() => api.cancelPerson((cancelling as Person).id))}
        onClose={() => setCancelling(null)}
      />
    </Page>
  );
};

export const Close = ({ navigation, route }: Props<'Close'>) => {
  const { api, t, problem } = useJobs();
  const { data: people, error, reload } = useLoad(() => api.people(route.params.id));
  const [hired, setHired] = useState<string[]>([]);
  const [none, setNone] = useState<'other' | 'none' | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  if (!people)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );
  const could = people.filter(p => p.status === 'BOOKED' || p.status === 'ATTENDED');
  const close = async () => {
    try {
      await api.close(route.params.id, hired);
      navigation.popTo('MyJobs');
    } catch (e) {
      setFailed(problem(e));
    }
  };
  const without = (x: 'other' | 'none') => {
    setHired([]);
    setNone(x);
  };
  return (
    <Page
      bar={<AppBar title={t('Close this job')} onBack={navigation.goBack} />}
      dock={
        <>
          <Problem text={failed} />
          <Btn label={t('Close job')} disabled={!hired.length && !none} onPress={close} />
        </>
      }
    >
      <Txt kind="title" style={{ marginTop: 8 }}>
        {t('Who did you hire?')}
      </Txt>
      <Txt color={C.ink2} style={{ marginTop: 6, marginBottom: 16 }}>
        {t('Pick everyone who starts work with you.')}
      </Txt>
      <View style={{ gap: 8 }}>
        {could.map(p => (
          <Choice
            key={p.id}
            many
            icon={<Face name={p.name} />}
            title={p.name ?? t('Name not shown')}
            text={whenText(p.startsAt, t)}
            on={hired.includes(p.id)}
            onPress={() => {
              setNone(null);
              setHired(hired.includes(p.id) ? hired.filter(x => x !== p.id) : [...hired, p.id]);
            }}
          />
        ))}
        <Choice
          many
          title={t('Someone else')}
          text={t('Not from this app')}
          on={none === 'other'}
          onPress={() => without('other')}
        />
        <Choice
          many
          title={t('No one yet')}
          text={t('Close it anyway')}
          on={none === 'none'}
          onPress={() => without('none')}
        />
      </View>
      <Txt kind="small" color={C.ink3} style={{ marginTop: 12 }}>
        {t('People still waiting for an interview get a message that the job is filled.')}
      </Txt>
    </Page>
  );
};

const s = StyleSheet.create({
  live: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.accent,
    marginBottom: 24,
  },
  foot: {
    marginHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderColor: C.line2,
    gap: 4,
  },
  actions: { gap: 8, paddingHorizontal: 14, paddingBottom: 14 },
  ask: {
    marginHorizontal: 14,
    marginBottom: 12,
    padding: 14,
    borderRadius: 16,
    backgroundColor: C.paper,
  },
  face: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: C.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  person: { flex: 1, padding: 14, paddingHorizontal: 14, marginBottom: 12 },
  dayTab: {
    minHeight: 40,
    paddingHorizontal: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card,
    justifyContent: 'center',
  },
  on: { backgroundColor: C.ink, borderColor: C.ink },
});
