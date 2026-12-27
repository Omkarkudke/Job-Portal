import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { NewSlot, Slot } from '../api';
import { useJobs } from '../JobsContext';
import { clockText, dayNumber, momentOf, today, weekday } from '../time';
import { C, Field, Sheet, Stepper, Txt } from '../ui';

const HOUR = 3600_000;

/** A row of days. Only whole Indian days, so nobody gets a time in another time zone. */
export const Days = ({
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

/** A window with every half hour, from 5 AM. */
export const HourSheet = ({
  open,
  value,
  onPick,
  onClose,
}: {
  open: boolean;
  value: string | null;
  onPick: (time: string) => void;
  onClose: () => void;
}) => {
  const { t } = useJobs();
  return (
    <Sheet open={open} onClose={onClose}>
      <Txt kind="h2" style={{ marginBottom: 14 }}>
        {t('Choose a time')}
      </Txt>
      <ScrollView>
        <View style={s.times}>
          {[...HALF_HOURS.slice(10), ...HALF_HOURS.slice(0, 10)].map(x => (
            <Pressable
              key={x}
              accessibilityRole="button"
              accessibilityState={{ selected: x === value }}
              onPress={() => {
                onPick(x);
                onClose();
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
  );
};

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
});
