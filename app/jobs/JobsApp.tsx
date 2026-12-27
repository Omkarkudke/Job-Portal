import { CardStyleInterpolators, createStackNavigator } from '@react-navigation/stack';
import React, { useEffect } from 'react';
import { StatusBar, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { JobsHost, JobsProvider, useJobs } from './JobsContext';
import type { JobsRoutes, Props } from './routes';
import { Book, Change } from './screens/Book';
import { Booked, Bookings } from './screens/Bookings';
import { AddTimes, Close, MyJobs, People, Posted } from './screens/Employer';
import { Details } from './screens/Details';
import { FindWork } from './screens/FindWork';
import { Job } from './screens/Job';
import { Near } from './screens/Near';
import { PostJob } from './screens/PostJob';
import { Profile } from './screens/Profile';
import { Report } from './screens/Report';
import { Start } from './screens/Start';
import { AppBar, Btn, C, Failed, Loading, Txt } from './ui';
import { useLoad } from './useLoad';

const Stack = createStackNavigator<JobsRoutes>();

/** The whole Jobs feature. Put it on one screen of the QuickVerse app. */
export const JobsApp = ({ host }: { host: JobsHost }) => (
  <JobsProvider host={host}>
    <StatusBar barStyle="dark-content" translucent backgroundColor="transparent" />
    {host.sessionKey ? <Signed key={host.sessionKey} /> : <Guest />}
  </JobsProvider>
);

const Guest = () => {
  const { host, t } = useJobs();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: C.paper, paddingTop: insets.top }}>
      <AppBar close onBack={host.exit} />
      <View style={{ flex: 1, justifyContent: 'center', padding: 24 }}>
        <Txt kind="title">{t('Log in to use Jobs')}</Txt>
        <Txt color={C.ink2} style={{ marginTop: 6, marginBottom: 20 }}>
          {t('Use your QuickVerse phone number. No new account is needed.')}
        </Txt>
        <Btn label={t('Log in')} onPress={host.login} />
      </View>
    </View>
  );
};

/** The person who booked sees their booking; the owner sees who is still coming. */
const Cancelled = ({ navigation, route }: Props<'Cancelled'>) => {
  const { api } = useJobs();
  const { jobId, bookingId } = route.params;
  useEffect(() => {
    api.booking(bookingId).then(
      () => navigation.replace('Booked', { id: bookingId }),
      () => navigation.replace('People', { id: jobId })
    );
  }, [api, navigation, jobId, bookingId]);
  return <Loading />;
};

const Signed = () => {
  const { api, host, me, setMe } = useJobs();
  const { data, error, reload } = useLoad(async () => {
    const mine = await api.me();
    setMe(mine);
    return mine;
  });

  // Tell the Jobs backend where to send this phone's notifications. Jobs works without it.
  const started = !!me?.started;
  useEffect(() => {
    if (!started) return;
    host
      .getDevice()
      .then(device => device && api.device(device))
      .catch(() => undefined);
    // `host` is a new object on each render of the app; the login decides when to do this again
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started, api, host.sessionKey]);

  if (!data)
    return error ? <Failed text={error} onRetry={reload} onBack={host.exit} /> : <Loading />;
  return (
    <Stack.Navigator
      initialRouteName={!data.started ? 'Start' : data.mode === 'HIRING' ? 'MyJobs' : 'FindWork'}
      screenOptions={{
        headerShown: false,
        cardStyleInterpolator: CardStyleInterpolators.forHorizontalIOS,
        cardStyle: { flex: 1 },
      }}
    >
      <Stack.Screen name="Start" component={Start} />
      <Stack.Screen name="FindWork" component={FindWork} />
      <Stack.Screen name="Near" component={Near} />
      <Stack.Screen name="Job" component={Job} />
      <Stack.Screen name="Book" component={Book} />
      <Stack.Screen name="Booked" component={Booked} />
      <Stack.Screen name="Change" component={Change} />
      <Stack.Screen name="Bookings" component={Bookings} />
      <Stack.Screen name="Report" component={Report} />
      <Stack.Screen name="Profile" component={Profile} />
      <Stack.Screen name="MyJobs" component={MyJobs} />
      <Stack.Screen name="PostJob" component={PostJob} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Details" component={Details} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Posted" component={Posted} />
      <Stack.Screen name="AddTimes" component={AddTimes} />
      <Stack.Screen name="People" component={People} />
      <Stack.Screen name="Close" component={Close} />
      <Stack.Screen name="Cancelled" component={Cancelled} />
    </Stack.Navigator>
  );
};
