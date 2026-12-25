import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Lang, Mode } from '../api';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { Agree, AppBar, Btn, C, font, Icon, Page, Problem, RoundBtn, Txt } from '../ui';

export const LANGS: [Lang, string][] = [
  ['mr', 'मराठी'],
  ['hi', 'हिंदी'],
  ['en', 'English'],
];

/** Language, then one of two choices, then two ticks. Shown once. */
export const Start = ({ navigation }: Props<'Start'>) => {
  const { api, host, t, lang, setLang, setMe, problem } = useJobs();
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<'lang' | 'role' | 'agree'>('lang');
  const [mode, setMode] = useState<Mode>('SEEKING');
  const [adult, setAdult] = useState(false);
  const [notice, setNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const begin = async () => {
    try {
      setMe(await api.start(mode, lang));
      navigation.reset({ index: 0, routes: [{ name: mode === 'HIRING' ? 'MyJobs' : 'FindWork' }] });
    } catch (e) {
      setError(problem(e));
    }
  };

  if (step === 'agree') {
    return (
      <Page
        bar={<AppBar onBack={() => setStep('role')} />}
        dock={<Btn label={t('Start')} disabled={!adult || !notice} onPress={begin} />}
      >
        <Txt kind="title">{t('Before you start')}</Txt>
        <Txt color={C.ink2} style={{ marginTop: 12 }}>
          {t('We use your QuickVerse name and phone number to make your Jobs profile.')}
        </Txt>
        <Txt color={C.ink2} style={{ marginTop: 10 }}>
          {t(
            mode === 'HIRING'
              ? 'Your shop name, phone number and address are shown only to people who book with you.'
              : 'Your name and phone number are shown only to an owner whose job you book.'
          )}
        </Txt>
        <Txt color={C.ink2} style={{ marginTop: 10, marginBottom: 14 }}>
          {t('You can delete your Jobs profile at any time. Your QuickVerse account stays.')}
        </Txt>
        <Agree on={adult} onPress={() => setAdult(!adult)} text={t('I am 18 years old or older')} />
        <Agree
          on={notice}
          onPress={() => setNotice(!notice)}
          text={t('I agree that Jobs may use my details in this way')}
        />
        <View style={s.never}>
          <Icon name="shield-check" />
          <Txt kind="strong" style={{ flex: 1 }}>
            {t('Never pay money to get a job.')}
          </Txt>
        </View>
        <Problem text={error} />
      </Page>
    );
  }

  return (
    <View style={[s.page, { paddingTop: insets.top + 8, paddingBottom: insets.bottom + 24 }]}>
      <RoundBtn
        icon={step === 'lang' ? 'x' : 'arrow-left'}
        label={t(step === 'lang' ? 'Close' : 'Back')}
        onPress={() => (step === 'lang' ? host.exit() : setStep('lang'))}
      />
      <View style={s.middle}>
        <View style={{ alignItems: 'center' }}>
          <Txt style={s.brand}>Jobs</Txt>
          <Txt kind="label" color={C.ink3} style={{ fontSize: 15, lineHeight: 20 }}>
            Powered by QuickVerse
          </Txt>
        </View>
        {step === 'lang' ? (
          <View style={{ gap: 12 }}>
            {LANGS.map(([code, name]) => (
              <Pressable
                key={code}
                accessibilityRole="button"
                style={s.lang}
                onPress={() => {
                  setLang(code);
                  setStep('role');
                }}
              >
                <Txt style={[{ fontSize: 32, lineHeight: 46 }, font(700)]}>{name}</Txt>
              </Pressable>
            ))}
          </View>
        ) : (
          <View style={s.roles}>
            {(['SEEKING', 'HIRING'] as const).map(m => (
              <Pressable
                key={m}
                accessibilityRole="button"
                style={[s.role, { backgroundColor: m === 'SEEKING' ? C.accent : C.ink }]}
                onPress={() => {
                  setMode(m);
                  setStep('agree');
                }}
              >
                <Txt
                  color="#fff"
                  style={[
                    lang === 'en'
                      ? { fontSize: 42, lineHeight: 46, letterSpacing: -1.2 }
                      : { fontSize: 36, lineHeight: 48 },
                    font(700),
                  ]}
                >
                  {t(m === 'SEEKING' ? 'I need a job' : 'I’m hiring')}
                </Txt>
                <View style={s.go}>
                  <Icon name="arrow-right" size={26} />
                </View>
              </Pressable>
            ))}
          </View>
        )}
      </View>
    </View>
  );
};

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.paper, paddingHorizontal: 24 },
  middle: { flex: 1, justifyContent: 'center', gap: 48 },
  brand: { fontSize: 76, lineHeight: 88, letterSpacing: -2.6, ...font(700) },
  lang: {
    minHeight: 88,
    borderRadius: 24,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roles: { flexDirection: 'row', gap: 12, minHeight: 288 },
  role: {
    flex: 1,
    borderRadius: 28,
    justifyContent: 'space-between',
    paddingTop: 20,
    paddingBottom: 16,
    paddingHorizontal: 16,
  },
  go: {
    alignSelf: 'flex-end',
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
  },
  never: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 20,
    padding: 16,
    borderRadius: 16,
    backgroundColor: C.soft,
  },
});
