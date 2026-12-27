import React, { useState } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import type { Booking, Contact } from '../api';
import { BandCard, box, payText, SmallJob, UNIT } from '../cards';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { dateText, dayOf, nearDay, timeOf, today, whenText } from '../time';
import {
  AppBar,
  Btn,
  C,
  Card,
  Failed,
  Icon,
  Line,
  Link,
  Loading,
  Page,
  Problem,
  Row,
  Txt,
} from '../ui';
import { useLoad } from '../useLoad';
import { DOC } from '../draft';

export const phoneText = (phone: string) => phone.replace(/^91(\d{5})(\d{5})$/, '$1 $2');
export const callPhone = (phone: string) => Linking.openURL(`tel:+${phone}`).catch(() => undefined);
const directions = (c: Contact) =>
  Linking.openURL(`https://www.google.com/maps/dir/?api=1&destination=${c.lat},${c.lng}`).catch(
    () => undefined
  );

const coming = (b: Booking) => b.status === 'BOOKED' && new Date(b.startsAt).getTime() > Date.now();

export const Booked = ({ navigation, route }: Props<'Booked'>) => {
  const { api, t } = useJobs();
  const { data, error, reload } = useLoad(async () => {
    const booking = await api.booking(route.params.id);
    return { booking, job: await api.job(booking.job.id, null).catch(() => null) };
  });
  if (!data)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );
  const { booking, job } = data;
  const day = booking.job.kind === 'ONE_TIME';
  const c = booking.contact;
  const docs = job?.details.filter(d => d.type === 'DOCUMENT').map(d => t(d.text)) ?? [];
  const wear = job?.details.find(d => d.type === 'DRESS');
  const number = (label: string, phone: string, plain?: boolean) => (
    <Row style={s.phone}>
      <View style={{ flex: 1 }}>
        <Txt kind="label" color={C.ink3}>
          {label}
        </Txt>
        <Txt kind="h3">{phoneText(phone)}</Txt>
      </View>
      <Btn small plain={plain} icon="phone" label={t('Call')} onPress={() => callPhone(phone)} />
    </Row>
  );
  return (
    <Page
      bar={
        <AppBar
          close={route.params.fresh}
          onBack={navigation.goBack}
          right={
            <Txt kind="label" color={C.ink3}>
              {booking.reference}
            </Txt>
          }
        />
      }
    >
      <Row style={{ gap: 14 }}>
        <View style={s.ok}>
          <Icon name={coming(booking) ? 'check' : 'calendar'} size={26} color={C.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt kind="title">
            {coming(booking) ? t(day ? 'Work booked' : 'Interview booked') : t(booking.job.title)}
          </Txt>
          <Txt kind="strong" color={C.ink2}>
            {whenText(booking.startsAt, t)}
          </Txt>
        </View>
      </Row>
      <Txt color={C.ink2} style={{ marginTop: 14, marginBottom: 18 }}>
        {coming(booking) ? t('We’ll remind you 2 hours before.') : statusText(booking, t)}
      </Txt>
      {c && (
        <Card style={{ paddingVertical: 18 }}>
          <Txt kind="h3" style={{ marginBottom: 12 }}>
            {c.businessName}
          </Txt>
          {c.phone && number(t('Phone'), c.phone)}
          {c.secondPhone && number(t('Second number'), c.secondPhone, true)}
          <View style={s.address}>
            <Txt kind="label" color={C.ink3}>
              {t('Address')}
            </Txt>
            <Txt kind="strong">{c.address}</Txt>
          </View>
          <Btn
            plain
            icon="navigation"
            label={t('Get directions')}
            onPress={() => directions(c)}
            style={{ marginTop: 14 }}
          />
        </Card>
      )}
      <Card style={{ marginTop: 12 }}>
        <Line
          icon="id-card"
          label={t('Bring')}
          value={(docs.length ? docs : [t(DOC)]).join(' · ')}
          last={!wear}
        />
        {wear && <Line icon="shirt" label={t('Wear')} value={t(wear.text)} last />}
      </Card>
      {coming(booking) && (
        <View style={{ marginTop: 10 }}>
          <Link
            before={t('Can’t go?')}
            label={t(day ? 'Cancel this work' : 'Change time or cancel')}
            onPress={() => navigation.navigate('Change', { id: booking.id })}
          />
        </View>
      )}
      <Link
        before={t('Something wrong?')}
        label={t('Report this job')}
        onPress={() => navigation.navigate('Report', { jobId: booking.job.id })}
      />
    </Page>
  );
};

const statusText = (b: Booking, t: ReturnType<typeof useJobs>['t']) =>
  t(
    {
      BOOKED: 'Did you get the job?',
      ATTENDED: 'You went. Did you get the job?',
      CANCELLED: 'You cancelled',
      CANCELLED_BY_EMPLOYER: 'The owner cancelled this. Don’t go there',
      NO_SHOW: b.disputed ? 'You said you did go' : 'The owner says you didn’t come',
      HIRED: 'You got this job',
      NOT_HIRED: 'You didn’t get this job',
    }[b.status]
  );

export const Bookings = ({ navigation }: Props<'Bookings'>) => {
  const { api, t, me, problem } = useJobs();
  const { data, error, reload, setData } = useLoad(api.bookings);
  const [failed, setFailed] = useState<string | null>(null);
  if (!data)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );

  const next = data.filter(coming).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const done = data.filter(b => !coming(b));
  const run = async (work: Promise<Booking>) => {
    try {
      const changed = await work;
      setFailed(null);
      setData(data.map(b => (b.id === changed.id ? changed : b)));
    } catch (e) {
      setFailed(problem(e));
    }
  };

  return (
    <Page flush bar={<AppBar title={t('My bookings')} onBack={navigation.goBack} />}>
      <View style={{ paddingHorizontal: 16 }}>
        <Problem text={failed ?? error} />
        {me?.bookingPausedUntil && new Date(me.bookingPausedUntil).getTime() > Date.now() && (
          <Problem
            text={t('You missed 2 bookings. You can book again on {day}.', {
              day: dateText(me.bookingPausedUntil, t),
            })}
          />
        )}
        {next.length > 0 && (
          <Txt kind="strong" style={box.section}>
            {t('Next')}
          </Txt>
        )}
        {next.map(b => {
          const near = dayOf(b.startsAt) - today() <= 1;
          return (
            <BandCard
              key={b.id}
              tone={near ? C.orange : undefined}
              icon="clock"
              band={`${nearDay(b.startsAt, t)} · ${timeOf(b.startsAt)}`}
              right={t(b.job.kind === 'ONE_TIME' ? 'Work' : 'Interview')}
              job={b.job}
              sub={b.contact?.businessName ?? t(b.job.area)}
              big={payText(b.job)}
              small={t(UNIT[b.job.payUnit])}
              onPress={() => navigation.navigate('Booked', { id: b.id })}
            >
              {b.contact && (
                <Row style={s.actions}>
                  {b.contact.phone && (
                    <Btn
                      small
                      icon="phone"
                      label={t('Call')}
                      style={{ flex: 1 }}
                      onPress={() => callPhone(b.contact?.phone as string)}
                    />
                  )}
                  <Btn
                    small
                    plain
                    icon="navigation"
                    label={t('Get directions')}
                    style={{ flex: 1.3 }}
                    onPress={() => directions(b.contact as Contact)}
                  />
                </Row>
              )}
              <View style={s.under}>
                <Link
                  label={t(
                    b.job.kind === 'ONE_TIME' ? 'Cancel this work' : 'Change time or cancel'
                  )}
                  onPress={() => navigation.navigate('Change', { id: b.id })}
                />
              </View>
            </BandCard>
          );
        })}
        {done.length > 0 && (
          <Txt kind="strong" style={box.section}>
            {t('Done')}
          </Txt>
        )}
        {done.map(b => (
          <View key={b.id} style={box.small}>
            <SmallJob job={b.job} text={dateText(b.startsAt, t)} />
            <Txt kind="strong" style={{ fontSize: 15, marginTop: 12 }}>
              {statusText(b, t)}
            </Txt>
            {(b.status === 'BOOKED' || b.status === 'ATTENDED') && (
              <Row style={{ marginTop: 10 }}>
                <Btn
                  small
                  plain
                  label={t('Yes')}
                  style={{ flex: 1 }}
                  onPress={() => run(api.outcome(b.id, true))}
                />
                <Btn
                  small
                  plain
                  label={t('No')}
                  style={{ flex: 1 }}
                  onPress={() => run(api.outcome(b.id, false))}
                />
              </Row>
            )}
            {b.status === 'NO_SHOW' && !b.disputed && (
              <Btn
                small
                plain
                label={t('I did go')}
                style={{ marginTop: 10 }}
                onPress={() => run(api.dispute(b.id))}
              />
            )}
          </View>
        ))}
        {data.length === 0 && (
          <View style={{ padding: 8, paddingBottom: 20 }}>
            <Txt kind="title">{t('No bookings yet')}</Txt>
            <Txt color={C.ink2} style={{ marginTop: 6 }}>
              {t('Book a job and you’ll see the time, phone number and address here.')}
            </Txt>
          </View>
        )}
        <Btn
          plain
          label={t('See more jobs')}
          onPress={() => navigation.popTo('FindWork')}
          style={{ marginTop: 4 }}
        />
      </View>
    </Page>
  );
};

const s = StyleSheet.create({
  ok: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: C.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  phone: { borderTopWidth: 1, borderColor: C.line2, paddingVertical: 12 },
  address: { borderTopWidth: 1, borderColor: C.line2, paddingTop: 14 },
  actions: { gap: 8, paddingHorizontal: 14, paddingBottom: 14 },
  under: { borderTopWidth: 1, borderColor: C.line2, marginHorizontal: 16 },
});
