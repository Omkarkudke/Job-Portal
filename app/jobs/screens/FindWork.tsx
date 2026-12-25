import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import React, { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StatusBar,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Counts, JobCard, Kind } from '../api';
import { HomeCard, useTick } from '../cards';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { Btn, C, Failed, font, Icon, Pick, RoundBtn, Txt } from '../ui';

export const TABS: { kind: Kind; name: string; info: string; tone: string; count: keyof Counts }[] =
  [
    {
      kind: 'REGULAR',
      name: 'Regular job',
      info: 'Easy to start. No special skill needed.',
      tone: C.accent,
      count: 'regular',
    },
    {
      kind: 'ONE_TIME',
      name: 'One time job',
      info: 'A few hours or one event. Paid the same day.',
      tone: C.blue,
      count: 'oneTime',
    },
    {
      kind: 'SKILLED',
      name: 'Skilled job',
      info: 'You need training or experience.',
      tone: C.ink,
      count: 'skilled',
    },
  ];

export const FindWork = ({ navigation }: Props<'FindWork'>) => {
  const { api, host, t, place, problem } = useJobs();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState(0);
  const [indoor, setIndoor] = useState<boolean | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null);
  const [jobs, setJobs] = useState<JobCard[] | null>(null);
  const [page, setPage] = useState(0);
  const [last, setLast] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const turn = useRef(0);
  const focused = useIsFocused();
  useTick();
  const { kind, info, tone } = TABS[tab];

  const load = useCallback(
    async (next: number) => {
      const mine = ++turn.current;
      setBusy(true);
      try {
        const [result, n] = await Promise.all([
          api.jobs(kind, indoor, place, next),
          next ? null : api.counts(),
        ]);
        if (mine !== turn.current) return;
        if (n) setCounts(n);
        // A job posted meanwhile can push one onto the next page, so skip repeats
        setJobs(old => {
          const before = next && old ? old : [];
          const seen = new Set(before.map(j => j.id));
          return [...before, ...result.content.filter(j => !seen.has(j.id))];
        });
        setPage(next);
        setLast(result.last);
        setError(null);
      } catch (e) {
        if (mine === turn.current) setError(problem(e));
      } finally {
        if (mine === turn.current) setBusy(false);
      }
    },
    [api, kind, indoor, place, problem]
  );
  useFocusEffect(
    useCallback(() => {
      load(0);
    }, [load])
  );

  return (
    <View style={{ flex: 1, backgroundColor: C.paper }}>
      {focused && <StatusBar barStyle="light-content" />}
      <View style={{ backgroundColor: tone, paddingTop: insets.top }}>
        <View style={s.head}>
          <RoundBtn icon="arrow-left" light label={t('Back to QuickVerse')} onPress={host.exit} />
          <View style={{ flex: 1 }}>
            <View style={s.brand}>
              <Txt color="#fff" style={s.jobs}>
                Jobs
              </Txt>
              <Txt kind="label" color="rgba(255,255,255,0.86)" style={{ fontSize: 12 }} lines={1}>
                Powered by QuickVerse
              </Txt>
            </View>
            <Pressable
              accessibilityRole="button"
              style={s.near}
              onPress={() => navigation.navigate('Near')}
              hitSlop={8}
            >
              <Icon name="map-pin" size={16} color="#fff" />
              <Txt
                color="#fff"
                lines={1}
                style={[{ fontSize: 15, lineHeight: 21, flexShrink: 1 }, font(500)]}
              >
                {place ? t(place.label) : t('Set your place')}
              </Txt>
              <Icon name="chevron-down" size={16} color="#fff" />
            </Pressable>
          </View>
          <RoundBtn
            icon="calendar-check"
            light
            label={t('My bookings')}
            onPress={() => navigation.navigate('Bookings')}
          />
          <RoundBtn
            icon="users"
            light
            label={t('Your Jobs profile')}
            onPress={() => navigation.navigate('Profile')}
          />
        </View>
        <View style={s.tabs}>
          {TABS.map((x, i) => (
            <Pressable
              key={x.kind}
              accessibilityRole="tab"
              accessibilityState={{ selected: i === tab }}
              onPress={() => {
                if (i === tab) return;
                setTab(i);
                setJobs(null);
              }}
              style={[s.tab, i === tab && s.tabOn]}
            >
              <Txt kind="h3" color={i === tab ? C.ink : '#fff'}>
                {t(x.name)}
              </Txt>
              <Txt
                kind="label"
                color={i === tab ? C.ink : '#fff'}
                style={{ fontSize: 15, textAlign: 'right' }}
              >
                {counts ? counts[x.count] : ' '}
              </Txt>
            </Pressable>
          ))}
        </View>
      </View>
      <FlatList
        data={jobs ?? []}
        keyExtractor={j => j.id}
        renderItem={({ item }) => (
          <HomeCard job={item} onPress={() => navigation.navigate('Job', { id: item.id })} />
        )}
        contentContainerStyle={{
          paddingHorizontal: 16,
          paddingBottom: insets.bottom + 20,
          flexGrow: 1,
        }}
        refreshControl={
          <RefreshControl
            refreshing={busy && jobs !== null && page === 0}
            onRefresh={() => load(0)}
            tintColor={C.accent}
          />
        }
        onEndReachedThreshold={0.6}
        onEndReached={() => {
          if (!busy && !last && !error) load(page + 1);
        }}
        ListHeaderComponent={
          <>
            <Txt
              color={C.ink2}
              style={{
                fontSize: 15,
                lineHeight: 21,
                paddingTop: 12,
                paddingBottom: 10,
                paddingHorizontal: 4,
              }}
            >
              {t(info)}
            </Txt>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 12 }}>
              <Pick label={t('All')} on={indoor === null} onPress={() => setIndoor(null)} />
              <Pick
                label={t('Indoor')}
                icon="home"
                on={indoor === true}
                onPress={() => setIndoor(true)}
              />
              <Pick
                label={t('Outdoor')}
                icon="sun"
                on={indoor === false}
                onPress={() => setIndoor(false)}
              />
            </View>
          </>
        }
        ListEmptyComponent={
          error ? (
            <Failed text={error} onRetry={() => load(0)} />
          ) : jobs === null || busy ? (
            <ActivityIndicator size="large" color={tone} style={{ marginTop: 60 }} />
          ) : (
            <View style={{ padding: 8 }}>
              <Txt kind="title">{t('No jobs like this right now')}</Txt>
              <Txt color={C.ink2} style={{ marginTop: 6, marginBottom: 16 }}>
                {t('New jobs come in every day. Look in another tab, or come back later.')}
              </Txt>
              {indoor !== null && (
                <Btn plain label={t('Show all')} onPress={() => setIndoor(null)} />
              )}
            </View>
          )
        }
        ListFooterComponent={
          jobs?.length && error ? (
            <Btn plain label={t('Try again')} onPress={() => load(page)} />
          ) : jobs?.length && busy && page > 0 ? (
            <ActivityIndicator color={tone} />
          ) : null
        }
      />
    </View>
  );
};

const s = StyleSheet.create({
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  brand: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  jobs: { fontSize: 25, lineHeight: 32, letterSpacing: -0.9, ...font(700) },
  near: { flexDirection: 'row', alignItems: 'center', gap: 5, minHeight: 28 },
  tabs: { flexDirection: 'row', alignItems: 'flex-end', gap: 4, paddingHorizontal: 12 },
  tab: {
    flex: 1,
    minHeight: 76,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 8,
    paddingBottom: 4,
    paddingHorizontal: 10,
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  tabOn: { minHeight: 84, backgroundColor: C.paper },
});
