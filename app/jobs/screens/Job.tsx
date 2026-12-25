import React from 'react';
import { ScrollView, Share, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Detail } from '../api';
import { neededText, payText, postedText, soon, UNIT, useTick } from '../cards';
import type { IconName } from '../icons';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { hoursLong, hoursText, nearDay, timeOf } from '../time';
import {
  Btn,
  C,
  Card,
  Dock,
  Failed,
  Icon,
  Line,
  Link,
  Loading,
  Photo,
  RoundBtn,
  Row,
  Tag,
  Txt,
} from '../ui';
import { useLoad } from '../useLoad';

export const DOC = 'Any one photo ID';

export const Job = ({ navigation, route }: Props<'Job'>) => {
  const { api, t, place } = useJobs();
  const insets = useSafeAreaInsets();
  const { data: job, error, reload } = useLoad(() => api.job(route.params.id, place));
  useTick();
  if (!job)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );

  const when = soon(job, t);
  const day = job.kind === 'ONE_TIME';
  const of = (type: Detail['type']) => job.details.filter(d => d.type === type);
  const hours = hoursText(job.workFrom, job.workTo);
  const extras: [string, string][] = [
    ...of('EXTRA').map((d): [string, string] => [t(d.text), d.value ? t(d.value) : t('Yes')]),
    ...(job.shift ? [[t('Shift'), t(SHIFT[job.shift])] as [string, string]] : []),
    ...(job.weeklyOff ? [[t('Weekly off'), t(job.weeklyOff)] as [string, string]] : []),
    ...(job.payday
      ? [[t(day ? 'Money paid' : 'Salary paid'), t(job.payday)] as [string, string]]
      : []),
  ];
  const dress = of('DRESS')[0];
  const must = of('REQUIREMENT');
  const free = job.slots.some(slot => slot.bookable);

  const list = (rows: React.ReactElement[]) => <Card>{rows}</Card>;
  const fact = (icon: IconName, label: string, big: string, small: string, edges: object) => (
    <View style={[s.fact, edges]}>
      <Row style={{ gap: 6 }}>
        <Icon name={icon} size={15} color={C.ink3} />
        <Txt kind="label" color={C.ink3}>
          {label}
        </Txt>
      </Row>
      <Txt kind="h3" style={{ marginTop: 8 }}>
        {big}
      </Txt>
      <Txt kind="small" color={C.ink2}>
        {small}
      </Txt>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <Photo uri={job.photoUrl} style={{ height: job.photoUrl ? 300 : 190 }} />
        <View style={s.sheet}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Tag tone={when.tone} icon={when.icon} text={`${when.label} ${when.value}`} />
            <Tag icon={job.indoor ? 'home' : 'sun'} text={t(job.indoor ? 'Indoor' : 'Outdoor')} />
          </View>
          <Txt kind="display" style={{ marginTop: 16, letterSpacing: -0.8 }}>
            {t(job.title)}
          </Txt>
          <Txt color={C.ink2} style={{ marginTop: 4 }}>
            {neededText(job.peopleNeeded, t)}
          </Txt>
          <Txt kind="label" color={C.ink3} style={{ marginTop: 6 }}>
            {postedText(job, t)}
          </Txt>
          <View style={s.facts}>
            {fact(
              'rupee',
              t(day ? 'Pay' : 'Salary'),
              payText(job),
              t(UNIT[job.payUnit]),
              s.topLeft
            )}
            {fact(
              'clock',
              t('Hours'),
              job.workFrom && job.workTo
                ? t('{n} hrs', { n: hoursLong(job.workFrom, job.workTo) })
                : t('Ask the owner'),
              hours ?? ' ',
              s.top
            )}
            {fact(
              'map-pin',
              t('Area'),
              t(job.area),
              job.distanceKm === null ? 'Beed' : t('{n} km away', { n: job.distanceKm }),
              s.left
            )}
            {fact(
              'calendar',
              t(day ? 'When' : 'Join'),
              day && job.startsAt
                ? nearDay(job.startsAt, t)
                : t(
                    job.urgency === 'URGENT'
                      ? 'Today or tomorrow'
                      : job.urgency === 'THIS_WEEK'
                        ? 'This week'
                        : 'Anytime'
                  ),
              day && job.startsAt ? timeOf(job.startsAt) : ' ',
              {}
            )}
          </View>

          {extras.length > 0 && (
            <>
              <Head text={t('Pay and extras')} />
              {list(
                extras.map(([k, v], i) => (
                  <Line key={k + i} label={k} value={v} last={i === extras.length - 1} />
                ))
              )}
            </>
          )}
          {of('TASK').length > 0 && (
            <>
              <Head text={t('Your work')} />
              {list(
                of('TASK').map((d, i, all) => (
                  <Line
                    key={d.text + i}
                    label={t(d.text)}
                    value={t(d.yes ? 'Yes' : 'No')}
                    no={!d.yes}
                    last={i === all.length - 1}
                  />
                ))
              )}
            </>
          )}
          {job.note && (
            <Card style={{ marginTop: 12, paddingVertical: 16 }}>
              <Txt kind="label" color={C.ink3}>
                {t('Know before you go')}
              </Txt>
              <Txt style={{ marginTop: 6 }}>{job.note}</Txt>
            </Card>
          )}
          <Head text={t('What you need')} />
          {list([
            ...must.map((d, i) => (
              <Line key={d.text + i} label={t(d.text)} value={t('Must have')} />
            )),
            <Line
              key="dress"
              label={t('Dress code')}
              value={dress ? t(dress.text) : t('Not needed')}
              last
            />,
          ])}
          <Head text={t('Documents to bring')} />
          {list(
            (of('DOCUMENT').length ? of('DOCUMENT') : [{ text: DOC }]).map((d, i, all) => (
              <Line
                key={d.text + i}
                icon="id-card"
                label={t(d.text)}
                value={t('Show only')}
                last={i === all.length - 1}
              />
            ))
          )}
          <Txt kind="small" color={C.ink3} style={{ marginTop: 8 }}>
            {t('Only show your papers. Do not give copies.')}
          </Txt>

          {!job.myBookingId && (
            <View style={s.locked}>
              <Row style={{ paddingBottom: 14 }}>
                <Icon name="lock" size={18} color="#fff" />
                <Txt kind="h3" color="#fff" style={{ flex: 1 }}>
                  {t('Unlocks after you book')}
                </Txt>
              </Row>
              {['Shop name', 'Owner’s phone', 'Exact address'].map(k => (
                <Row key={k} style={s.lockedRow}>
                  <Txt color="rgba(255,255,255,0.72)" style={{ flex: 1, fontSize: 15 }}>
                    {t(k)}
                  </Txt>
                  <Txt kind="strong" color="#fff">
                    •••• ••••
                  </Txt>
                </Row>
              ))}
            </View>
          )}
          <Row style={{ marginTop: 16, alignItems: 'flex-start' }}>
            <Icon name="check" size={18} color={C.ink2} />
            <Txt kind="small" color={C.ink2} style={{ flex: 1 }}>
              {t('Booking is free. If you can’t go, cancel at least 2 hours before.')}
            </Txt>
          </Row>
          <Row style={{ marginTop: 10, alignItems: 'flex-start' }}>
            <Icon name="shield-check" size={18} color={C.ink2} />
            <Txt kind="small" color={C.ink2} style={{ flex: 1 }}>
              {t('Never pay money to get a job.')}
            </Txt>
          </Row>
          <View style={{ marginTop: 12 }}>
            <Link
              before={t('Something wrong?')}
              label={t('Report this job')}
              onPress={() => navigation.navigate('Report', { jobId: job.id })}
            />
          </View>
        </View>
      </ScrollView>
      <View style={[s.nav, { top: insets.top + 8 }]}>
        <RoundBtn icon="arrow-left" onPhoto label={t('Back')} onPress={navigation.goBack} />
        <RoundBtn
          icon="share"
          onPhoto
          label={t('Share')}
          onPress={() => {
            Share.share({
              message: `${t(job.title)}\n${payText(job)} ${t(UNIT[job.payUnit])}\n${t(job.area)}, Beed\n${t('See it in Jobs, in the QuickVerse app.')}`,
            }).catch(() => undefined);
          }}
        />
      </View>
      <Dock>
        {job.myBookingId ? (
          <Btn
            label={t('See my booking')}
            onPress={() => navigation.navigate('Booked', { id: job.myBookingId as string })}
          />
        ) : (
          <Btn
            label={t(!free ? 'All times are full' : day ? 'Book this work' : 'Book interview')}
            disabled={!free}
            onPress={() => navigation.navigate('Book', { id: job.id })}
          />
        )}
      </Dock>
    </View>
  );
};

export const SHIFT = { DAY: 'Day', NIGHT: 'Night', CHANGES: 'Changes' };

const Head = ({ text }: { text: string }) => (
  <Txt kind="h3" style={{ marginTop: 30, marginBottom: 12 }}>
    {text}
  </Txt>
);

const s = StyleSheet.create({
  sheet: {
    marginTop: -28,
    backgroundColor: C.paper,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingTop: 24,
    paddingHorizontal: 24,
  },
  nav: {
    position: 'absolute',
    left: 20,
    right: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  facts: {
    marginTop: 22,
    flexDirection: 'row',
    flexWrap: 'wrap',
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 20,
  },
  fact: { width: '50%', padding: 14, borderColor: C.line2 },
  topLeft: { borderBottomWidth: 1, borderRightWidth: 1 },
  top: { borderBottomWidth: 1 },
  left: { borderRightWidth: 1 },
  locked: {
    marginTop: 30,
    backgroundColor: C.ink,
    borderRadius: 22,
    paddingTop: 18,
    paddingHorizontal: 18,
    paddingBottom: 6,
  },
  lockedRow: { minHeight: 48, borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.14)' },
});
