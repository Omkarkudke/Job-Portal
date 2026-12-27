import React, { ReactNode, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { JobCard, PayUnit } from './api';
import { useJobs } from './JobsContext';
import { agoText, hoursText, leftText, nearDay, T, timeOf } from './time';
import { C, font, Icon, Photo, Row, Txt } from './ui';
import type { IconName } from './icons';

const money = (n: number) => {
  const text = String(n);
  const last = text.slice(-3);
  const rest = text.slice(0, -3).replace(/\B(?=(\d{2})+$)/g, ',');
  return rest ? `${rest},${last}` : last;
};

export const payText = (job: { payMin: number; payMax: number }) =>
  `₹${money(job.payMin)}${job.payMax > job.payMin ? `–${money(job.payMax)}` : ''}`;

export const UNIT: Record<PayUnit, string> = {
  MONTH: 'per month',
  WEEK: 'per week',
  DAY: 'per day',
  PIECE: 'per piece',
  JOB: 'for the whole job',
};

export const neededText = (n: number, t: T) =>
  n === 1 ? t('1 person needed') : t('{n} people needed', { n });

/** How soon they need someone: colour, a short label, and what follows it. */
export const soon = (job: JobCard, t: T) => {
  if (job.urgency === 'URGENT' && job.urgentUntil) {
    return {
      tone: C.red,
      icon: 'zap' as IconName,
      label: t(job.kind === 'ONE_TIME' ? 'Urgent, starts in' : 'Urgent, time left'),
      value: leftText(job.urgentUntil, t),
      left: Math.max(
        0,
        Math.min(1, (new Date(job.urgentUntil).getTime() - Date.now()) / 86_400_000)
      ),
    };
  }
  if (job.kind === 'ONE_TIME' && job.startsAt) {
    const day = nearDay(job.startsAt, t);
    const close = day === t('Today') || day === t('Tomorrow');
    return {
      tone: close ? C.orange : '',
      icon: 'clock' as IconName,
      label: t('Work starts'),
      value: day,
    };
  }
  return {
    tone: '',
    icon: 'calendar' as IconName,
    label: t('Join'),
    value: t(job.urgency === 'NO_HURRY' ? 'Anytime' : 'This week'),
  };
};

/** Redraws twice a minute so the time left stays right. */
export const useTick = () => {
  const [, set] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => set(n => n + 1), 30_000);
    return () => clearInterval(timer);
  }, []);
};

export const HomeCard = ({ job, onPress }: { job: JobCard; onPress?: () => void }) => {
  const { t } = useJobs();
  const when = soon(job, t);
  const fact = (icon: IconName, text: string) => (
    <Row style={{ gap: 7, alignItems: 'flex-start' }}>
      <View style={{ paddingTop: 3 }}>
        <Icon name={icon} size={16} color={C.ink2} />
      </View>
      <Txt kind="small" style={[{ flex: 1, lineHeight: 22 }, font(500)]}>
        {text}
      </Txt>
    </Row>
  );
  const hours = job.startsAt ? timeOf(job.startsAt) : hoursText(job.workFrom, job.workTo);
  const white = when.tone ? '#fff' : C.ink;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} disabled={!onPress} style={s.home}>
      <View style={s.homeText}>
        <Txt kind="h2">{t(job.title)}</Txt>
        <Txt kind="small" color={C.ink2}>
          {neededText(job.peopleNeeded, t)}
        </Txt>
        <View style={{ paddingTop: 9, paddingBottom: 10, flexGrow: 1 }}>
          <Txt kind="pay" style={{ letterSpacing: -0.6 }}>
            {payText(job)}
          </Txt>
          <Txt kind="small" color={C.ink2}>
            {t(UNIT[job.payUnit])}
          </Txt>
        </View>
        {hours && fact('clock', hours)}
        {fact(job.indoor ? 'home' : 'sun', t(job.indoor ? 'Indoor' : 'Outdoor'))}
        {fact(
          'map-pin',
          t(job.area) + (job.distanceKm === null ? '' : ` · ${t('{n} km', { n: job.distanceKm })}`)
        )}
      </View>
      <View style={s.homePhoto}>
        <Photo uri={job.photoUrl} style={{ flex: 1, minHeight: 110 }} />
        <View style={[s.when, when.tone ? { backgroundColor: when.tone } : null]}>
          <Txt kind="label" color={white}>
            {when.label}
          </Txt>
          <Txt kind="h3" color={white} style={font(700)}>
            {when.value}
          </Txt>
          {when.left !== undefined && (
            <View style={s.run}>
              <View style={[s.runLeft, { width: `${Math.round(when.left * 100)}%` }]} />
            </View>
          )}
        </View>
      </View>
    </Pressable>
  );
};

/** A coloured band on top, then the text and a tall photo. Used for bookings and the owner's jobs. */
export const BandCard = ({
  tone,
  icon,
  band,
  right,
  job,
  sub,
  big,
  small,
  onPress,
  children,
}: {
  tone?: string;
  icon: IconName;
  band: string;
  right?: string;
  job: JobCard;
  sub: string;
  big: string;
  small: string;
  onPress?: () => void;
  children?: ReactNode;
}) => {
  const { t } = useJobs();
  const white = tone ? '#fff' : C.ink;
  return (
    <View style={s.band}>
      <View style={[s.bandTop, tone ? { backgroundColor: tone } : null]}>
        <Icon name={icon} size={17} color={white} />
        <Txt kind="strong" color={white} style={{ flex: 1, fontSize: 15 }}>
          {band}
        </Txt>
        {right && (
          <Txt kind="label" color={white}>
            {right}
          </Txt>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        disabled={!onPress}
        onPress={onPress}
        style={s.bandMain}
      >
        <View style={{ flex: 1 }}>
          <Txt kind="h2">{t(job.title)}</Txt>
          <Txt kind="small" color={C.ink2}>
            {sub}
          </Txt>
          <View style={{ flexGrow: 1, justifyContent: 'flex-end', paddingTop: 10 }}>
            <Txt kind="pay">{big}</Txt>
            <Txt kind="small" color={C.ink2}>
              {small}
            </Txt>
          </View>
        </View>
        <Photo uri={job.photoUrl} style={s.bandPhoto} />
      </Pressable>
      {children}
    </View>
  );
};

export const SmallJob = ({
  job,
  text,
  right,
}: {
  job: JobCard;
  text: string;
  right?: ReactNode;
}) => {
  const { t } = useJobs();
  return (
    <Row style={{ gap: 14 }}>
      <Photo uri={job.photoUrl} style={s.thumb} />
      <View style={{ flex: 1 }}>
        <Txt kind="strong" style={{ fontSize: 17 }}>
          {t(job.title)}
        </Txt>
        <Txt kind="small" color={C.ink2}>
          {text}
        </Txt>
      </View>
      {right}
    </Row>
  );
};

export const Mini = ({ job }: { job: JobCard }) => {
  const { t } = useJobs();
  return (
    <View style={s.mini}>
      <SmallJob job={job} text={`${payText(job)} · ${t(job.area)}`} />
    </View>
  );
};

export const postedText = (job: JobCard & { booked: number }, t: T) =>
  `${agoText(job.postedAt, t)} · ${t('{n} booked', { n: job.booked })}`;

export const box = StyleSheet.create({
  small: {
    backgroundColor: C.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
    padding: 14,
    marginBottom: 12,
  },
  section: { fontSize: 16, marginTop: 12, marginBottom: 8, paddingHorizontal: 4 },
});

const s = StyleSheet.create({
  preview: {
    backgroundColor: C.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  home: {
    flexDirection: 'row',
    gap: 12,
    padding: 8,
    marginBottom: 12,
    backgroundColor: C.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
  },
  homeText: { flex: 1, paddingTop: 6, paddingBottom: 4, paddingLeft: 8 },
  homePhoto: { width: 122, minHeight: 190, borderRadius: 16, overflow: 'hidden' },
  when: { paddingHorizontal: 10, paddingTop: 7, paddingBottom: 9, backgroundColor: C.fill },
  run: {
    height: 4,
    marginTop: 5,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.32)',
    overflow: 'hidden',
  },
  runLeft: { height: 4, borderRadius: 2, backgroundColor: '#fff' },
  band: {
    marginBottom: 12,
    backgroundColor: C.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: C.line,
    overflow: 'hidden',
  },
  bandTop: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: C.fill,
  },
  bandMain: { flexDirection: 'row', gap: 12, padding: 14 },
  bandPhoto: { width: 112, minHeight: 140, borderRadius: 16 },
  thumb: { width: 56, height: 56, borderRadius: 12 },
  mini: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 18,
    padding: 8,
    marginTop: 4,
  },
});

/** What people will see, for the owner to check. The shop name and address stay hidden until someone books. */
export const Preview = ({
  job,
  photoUrl,
  lines,
}: {
  job: { title: string; payMin: number; payMax: number; payUnit: PayUnit; payday: string | null };
  photoUrl?: string | null;
  lines: [IconName, string][];
}) => {
  const { t } = useJobs();
  return (
    <View style={s.preview}>
      {photoUrl && <Photo uri={photoUrl} style={{ height: 160 }} />}
      <View style={{ padding: 18, gap: 4 }}>
        <Txt kind="h2">{t(job.title)}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', gap: 6 }}>
          <Txt kind="pay" style={{ fontSize: 24, letterSpacing: -0.5 }}>
            {payText(job)}
          </Txt>
          <Txt kind="small" color={C.ink2}>
            {t(UNIT[job.payUnit])}
          </Txt>
        </View>
        {job.payday && (
          <Txt kind="small" color={C.ink2} style={{ marginBottom: 6 }}>
            {`${t(job.payday === 'Same day' ? 'Money paid' : 'Salary paid')}: ${t(job.payday)}`}
          </Txt>
        )}
        {lines.map(([icon, text]) => (
          <Row key={icon + text} style={{ alignItems: 'flex-start', paddingVertical: 3 }}>
            <View style={{ paddingTop: 2 }}>
              <Icon name={icon} size={18} color={C.ink2} />
            </View>
            <Txt kind="small" style={[{ flex: 1, fontSize: 15, lineHeight: 22 }, font(500)]}>
              {text}
            </Txt>
          </Row>
        ))}
      </View>
    </View>
  );
};
