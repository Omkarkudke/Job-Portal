import React, { useState } from 'react';
import { View } from 'react-native';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { AppBar, C, Choice, Icon, Page, Problem, Txt } from '../ui';

export const Near = ({ navigation }: Props<'Near'>) => {
  const { host, t, place, setPlace } = useJobs();
  const [error, setError] = useState<string | null>(null);
  const [finding, setFinding] = useState(false);
  const home = host.home;

  const here = async () => {
    if (finding) return;
    setFinding(true);
    setError(null);
    try {
      setPlace({ label: 'Near me', ...(await host.getLocation()) });
      navigation.goBack();
    } catch {
      setError(t('We couldn’t find your location. Turn on location and try again'));
      setFinding(false);
    }
  };

  return (
    <Page bar={<AppBar title={t('Where are you?')} onBack={navigation.goBack} />}>
      <Txt kind="title" style={{ marginTop: 8 }}>
        {t('Show distance from')}
      </Txt>
      <Txt color={C.ink2} style={{ marginTop: 6, marginBottom: 16 }}>
        {t('Nearest jobs show first.')}
      </Txt>
      <View style={{ gap: 8 }}>
        {home && (
          <Choice
            icon={<Icon name="home" />}
            title={t('Home')}
            text={`${home.label} · ${t('Saved in QuickVerse')}`}
            on={place?.label === home.label}
            onPress={() => {
              setPlace(home);
              navigation.goBack();
            }}
          />
        )}
        <Choice
          icon={<Icon name="navigation" />}
          title={t('Where I am now')}
          text={t(finding ? 'Finding you…' : 'Uses your phone’s location')}
          on={place?.label === 'Near me'}
          onPress={here}
        />
      </View>
      <Problem text={error} />
    </Page>
  );
};
