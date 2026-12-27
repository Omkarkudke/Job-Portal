import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { CancelReason, Slot } from '../api';
import { Mini, payText, UNIT } from '../cards';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { dateText, dayNumber, dayOf, today, timeOf, weekday, whenText } from '../time';
import {
  Agree,
  AppBar,
  Btn,
  C,
  Card,
  Failed,
  Line,
  Loading,
  Page,
  Pick,
  Picks,
  Problem,
  Row,
  Txt,
} from '../ui';
import { useLoad } from '../useLoad';
import { DOC } from '../draft';

/** Pick a day, then a time. */
const Slots = ({
  slots,
  value,
  onChange,
}: {
  slots: Slot[];
  value: string | null;
  onChange: (id: string | null) => void;
}) => {
  const { t } = useJobs();
  const days = [...new Set(slots.map(x => dayOf(x.startsAt)))];
  const openDays = days.filter(d => slots.some(x => dayOf(x.startsAt) === d && x.bookable));
  const picked = slots.find(x => x.id === value);
  const [day, setDay] = useState<number | null>(picked ? dayOf(picked.startsAt) : null);
  const shown = day !== null && openDays.includes(day) ? day : (openDays[0] ?? days[0]);
  return (
    <>
      <Txt kind="h3" style={s.head}>
        {t('Pick a day')}
      </Txt>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10 }}
      >
        {days.map(d => {
          const open = openDays.includes(d);
          const on = d === shown && open;
          const free = slots
            .filter(x => dayOf(x.startsAt) === d && x.bookable)
            .reduce((n, x) => n + x.free, 0);
          const away = d - today();
          return (
            <Pressable
              key={d}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: !open }}
              disabled={!open}
              onPress={() => {
                setDay(d);
                onChange(null);
              }}
              style={[s.day, on && s.on, !open && s.off]}
            >
              <Txt kind="label" color={on ? '#ddd' : C.ink2}>
                {t(weekday(d))}
              </Txt>
              <Txt kind="h2" color={on ? '#fff' : open ? C.ink : C.ink3}>
                {dayNumber(d)}
              </Txt>
              <Txt kind="label" color={on ? '#ddd' : C.ink3}>
                {!open
                  ? t(slots.some(x => dayOf(x.startsAt) === d && x.free > 0) ? 'Later' : 'Full')
                  : away === 0
                    ? t('Today')
                    : away === 1
                      ? t('Tomorrow')
                      : t('{n} free', { n: free })}
              </Txt>
            </Pressable>
          );
        })}
      </ScrollView>
      <Txt kind="h3" style={s.head}>
        {t('Pick a time')}
      </Txt>
      <View style={s.slots}>
        {slots
          .filter(x => dayOf(x.startsAt) === shown)
          .map(x => {
            const on = x.id === value;
            return (
              <Pressable
                key={x.id}
                accessibilityRole="button"
                accessibilityState={{ selected: on, disabled: !x.bookable }}
                disabled={!x.bookable}
                onPress={() => onChange(x.id)}
                style={[s.slot, on && s.on, !x.bookable && s.off]}
              >
                <Txt
                  kind="label"
                  color={on ? '#fff' : x.bookable ? C.ink : C.ink3}
                  style={[{ fontSize: 15 }, !x.bookable && { textDecorationLine: 'line-through' }]}
                >
                  {timeOf(x.startsAt)}
                </Txt>
              </Pressable>
            );
          })}
      </View>
    </>
  );
};

export const Book = ({ navigation, route }: Props<'Book'>) => {
  const { api, t, place, problem } = useJobs();
  const { data: job, error, reload } = useLoad(() => api.job(route.params.id, place));
  const [slotId, setSlotId] = useState<string | null>(null);
  const [onTime, setOnTime] = useState(false);
  const [have, setHave] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  if (!job)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );

  const day = job.kind === 'ONE_TIME';
  const slot = day
    ? job.slots.find(x => x.bookable)
    : job.slots.find(x => x.id === slotId && x.bookable);
  const needs = job.details
    .filter(d => ['DOCUMENT', 'DRESS', 'REQUIREMENT'].includes(d.type))
    .map(d => t(d.text));

  const book = async () => {
    if (!slot) return;
    setFailed(null);
    try {
      const booking = await api.book(job.id, slot.id);
      navigation.reset({
        index: 1,
        routes: [{ name: 'FindWork' }, { name: 'Booked', params: { id: booking.id, fresh: true } }],
      });
    } catch (e) {
      setFailed(problem(e));
      setSlotId(null);
      reload(); // the time may have just filled up
    }
  };

  return (
    <Page
      bar={
        <AppBar title={t(day ? 'Book this work' : 'Book interview')} onBack={navigation.goBack} />
      }
      dock={
        <>
          <Problem text={failed} />
          <Row style={{ paddingBottom: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt kind="strong">
                {slot ? whenText(slot.startsAt, t) : t('Pick a day and a time')}
              </Txt>
              <Txt kind="label" color={C.ink3}>
                {t(job.area)}
              </Txt>
            </View>
            <Txt kind="h2">{t('Free')}</Txt>
          </Row>
          <Btn
            label={t(day ? 'Book this work' : 'Book interview')}
            disabled={!slot || !onTime || !have}
            onPress={book}
          />
          <Txt kind="label" color={C.ink3} style={{ textAlign: 'center', marginTop: 8 }}>
            {t('Miss 2 without cancelling and you can’t book for 7 days.')}
          </Txt>
        </>
      }
    >
      <Mini job={job} />
      {day ? (
        <Card style={{ marginTop: 20 }}>
          {job.startsAt && (
            <Line icon="calendar" label={t('When')} value={whenText(job.startsAt, t)} />
          )}
          <Line
            icon="rupee"
            label={t('You get')}
            value={`${payText(job)} ${t(UNIT[job.payUnit])}`}
            last
          />
        </Card>
      ) : (
        <Slots slots={job.slots} value={slotId} onChange={setSlotId} />
      )}
      <View style={{ height: 12 }} />
      <Agree
        on={onTime}
        onPress={() => setOnTime(!onTime)}
        text={t('I will reach on time. If my plans change, I’ll cancel at least 2 hours before.')}
      />
      <Agree
        on={have}
        onPress={() => setHave(!have)}
        text={t('I have what they ask for')}
        bold={(needs.length ? needs : [t(DOC)]).join(' · ')}
      />
    </Page>
  );
};

const REASONS: [CancelReason, string][] = [
  ['GOT_ANOTHER_JOB', 'Got another job'],
  ['TOO_FAR', 'Too far'],
  ['NOT_WELL', 'Not well'],
  ['OTHER', 'Other reason'],
];

export const Change = ({ navigation, route }: Props<'Change'>) => {
  const { api, t, problem } = useJobs();
  const { data, error, reload } = useLoad(async () => {
    const booking = await api.booking(route.params.id);
    return { booking, job: await api.job(booking.job.id, null).catch(() => null) };
  });
  const [slotId, setSlotId] = useState<string | null>(null);
  const [reason, setReason] = useState<CancelReason | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  if (!data)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );
  const { booking, job } = data;
  const day = booking.job.kind === 'ONE_TIME';
  const canMove = !day && !!job?.slots.some(x => x.bookable);
  const slot = job?.slots.find(x => x.id === slotId && x.bookable);

  const run = async (work: () => Promise<unknown>, done: () => void) => {
    setFailed(null);
    try {
      await work();
      done();
    } catch (e) {
      setFailed(problem(e));
      setSlotId(null);
      reload();
    }
  };

  return (
    <Page
      bar={
        <AppBar
          title={t(day ? 'Cancel this work' : 'Change time or cancel')}
          onBack={navigation.goBack}
        />
      }
      dock={
        <>
          <Problem text={failed} />
          {slot ? (
            <Btn
              label={`${t('Save new time')} · ${whenText(slot.startsAt, t)}`}
              onPress={() => run(() => api.changeSlot(booking.id, slot.id), navigation.goBack)}
            />
          ) : (
            <Btn label={t('Keep my booking')} onPress={navigation.goBack} />
          )}
        </>
      }
    >
      <Mini job={booking.job} />
      <Txt kind="strong" color={C.ink2} style={{ marginTop: 14 }}>
        {`${t('Your time')}: ${dateText(booking.startsAt, t)}, ${timeOf(booking.startsAt)}`}
      </Txt>
      {canMove && job && <Slots slots={job.slots} value={slotId} onChange={setSlotId} />}
      <Txt kind="h3" style={s.head}>
        {t('Can’t go at all?')}
      </Txt>
      <Picks>
        {REASONS.map(([code, text]) => (
          <Pick key={code} label={t(text)} on={reason === code} onPress={() => setReason(code)} />
        ))}
      </Picks>
      <Btn
        danger
        disabled={!reason}
        style={{ marginTop: 16 }}
        label={t('Cancel booking')}
        onPress={() =>
          run(
            () => api.cancel(booking.id, reason ?? 'OTHER'),
            () =>
              navigation.reset({ index: 1, routes: [{ name: 'FindWork' }, { name: 'Bookings' }] })
          )
        }
      />
      <Txt kind="small" color={C.ink3} style={{ marginTop: 8 }}>
        {t('The owner is told straight away. This is not counted against you.')}
      </Txt>
    </Page>
  );
};

const s = StyleSheet.create({
  head: { marginTop: 26, marginBottom: 12 },
  day: {
    minWidth: 78,
    minHeight: 88,
    paddingHorizontal: 8,
    borderRadius: 16,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  on: { backgroundColor: C.ink, borderColor: C.ink },
  off: { backgroundColor: 'transparent', borderStyle: 'dashed', borderColor: C.edge },
  slots: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  slot: {
    width: '31%',
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
