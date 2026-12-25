import React, { useState } from 'react';
import { View } from 'react-native';
import type { Lang } from '../api';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import {
  AppBar,
  Ask,
  Btn,
  C,
  Card,
  Choice,
  Field,
  Icon,
  Line,
  Link,
  Loading,
  Page,
  Problem,
  Seg,
  Txt,
} from '../ui';
import { phoneText } from './Bookings';
import { LANGS } from './Start';

/** Switch between finding work and hiring, change the language, or delete the Jobs profile. */
export const Profile = ({ navigation }: Props<'Profile'>) => {
  const { api, host, t, lang, setLang, me, setMe, problem } = useJobs();
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [switching, setSwitching] = useState(false);
  if (!me) return <Loading />;

  const switchTo = async (mode: 'SEEKING' | 'HIRING') => {
    if (mode === me.mode || switching) return;
    setSwitching(true);
    try {
      setMe(await api.update({ mode }));
      navigation.reset({ index: 0, routes: [{ name: mode === 'HIRING' ? 'MyJobs' : 'FindWork' }] });
    } catch (e) {
      setError(problem(e));
      setSwitching(false);
    }
  };
  const speak = async (language: Lang) => {
    const before = lang;
    setLang(language);
    try {
      setMe(await api.update({ language }));
    } catch (e) {
      setLang(before);
      setError(problem(e));
    }
  };
  const remove = async () => {
    try {
      await api.deleteMe();
      setMe(null);
      host.exit();
    } catch (e) {
      setError(problem(e));
      setDeleting(false);
    }
  };

  return (
    <Page bar={<AppBar title={t('Your Jobs profile')} onBack={navigation.goBack} />}>
      <Card>
        <Line label={t('Name')} value={me.name ?? '–'} />
        <Line label={t('Phone')} value={phoneText(me.phone)} last />
      </Card>
      <Problem text={error} />
      <Field
        label={t('What do you want to do?')}
        help={t('You can switch at any time. Your jobs and bookings stay saved.')}
      >
        <View style={{ gap: 8 }}>
          <Choice
            icon={<Icon name="search" />}
            title={t('I need a job')}
            text={t('Find work and book interviews')}
            on={me.mode === 'SEEKING'}
            onPress={() => switchTo('SEEKING')}
          />
          <Choice
            icon={<Icon name="briefcase" />}
            title={t('I’m hiring')}
            text={t('Post jobs and see who is coming')}
            on={me.mode === 'HIRING'}
            onPress={() => switchTo('HIRING')}
          />
        </View>
      </Field>
      <Field label={t('Language')}>
        <Seg options={LANGS} value={lang} onChange={speak} />
      </Field>
      <Btn plain label={t('Back to QuickVerse')} onPress={host.exit} style={{ marginTop: 30 }} />
      <Txt kind="small" color={C.ink3} style={{ marginTop: 24, textAlign: 'center' }}>
        {t('Never pay money to get a job.')}
      </Txt>
      <Link label={t('Delete my Jobs profile')} onPress={() => setDeleting(true)} />
      <Ask
        open={deleting}
        danger
        title={t('Delete your Jobs profile?')}
        text={t(
          'Your jobs close and your bookings are cancelled. Your QuickVerse account and orders stay.'
        )}
        yes={t('Delete')}
        onYes={remove}
        onClose={() => setDeleting(false)}
      />
    </Page>
  );
};
