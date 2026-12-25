import React, { useState } from 'react';
import { View } from 'react-native';
import type { ReportReason } from '../api';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { AppBar, Btn, C, Choice, Page, Problem, Txt } from '../ui';

type Why = [ReportReason, string, string];
const JOB: Why[] = [
  ['ASKED_FOR_MONEY', 'Asked me for money', 'No one should pay to get a job'],
  ['NOT_REAL', 'The job isn’t real', 'Wrong address, or no such work'],
  ['DIFFERENT_PAY_OR_WORK', 'Pay or work is different', 'Not what the page said'],
  ['BAD_BEHAVIOUR', 'Bad behaviour', 'Rude, unsafe or harassing'],
  ['OTHER', 'Something else', 'None of these'],
];
const PERSON: Why[] = [
  ['NOT_REAL', 'Not who they say they are', 'Wrong name or wrong details'],
  ['ASKED_FOR_MONEY', 'Asked me for money', 'Before starting work'],
  ['BAD_BEHAVIOUR', 'Bad behaviour', 'Rude, unsafe or harassing'],
  ['OTHER', 'Something else', 'None of these'],
];

export const Report = ({ navigation, route }: Props<'Report'>) => {
  const { api, t, problem } = useJobs();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const job = !!route.params.jobId;

  const send = async () => {
    if (!reason) return;
    try {
      await api.report(route.params, reason);
      setSent(true);
    } catch (e) {
      setError(problem(e));
    }
  };

  if (sent) {
    return (
      <Page
        dock={
          <Btn label={t('Done')} onPress={() => navigation.popTo(job ? 'FindWork' : 'MyJobs')} />
        }
      >
        <Txt kind="title" style={{ marginTop: 60 }}>
          {t('Thank you')}
        </Txt>
        <Txt color={C.ink2} style={{ marginTop: 8 }}>
          {t('We check every report and remove what isn’t real.')}
        </Txt>
      </Page>
    );
  }
  return (
    <Page
      bar={
        <AppBar
          title={t(job ? 'Report this job' : 'Report this person')}
          onBack={navigation.goBack}
        />
      }
      dock={<Btn label={t('Send report')} disabled={!reason} onPress={send} />}
    >
      <Txt kind="title" style={{ marginTop: 8 }}>
        {t('What’s wrong?')}
      </Txt>
      <Txt color={C.ink2} style={{ marginTop: 6, marginBottom: 16 }}>
        {t('They won’t know it was you.')}
        {job ? ` ${t('We’ll also hide this job from you.')}` : ''}
      </Txt>
      <View style={{ gap: 8 }}>
        {(job ? JOB : PERSON).map(([code, title, text]) => (
          <Choice
            key={code}
            title={t(title)}
            text={t(text)}
            on={reason === code}
            onPress={() => setReason(code)}
          />
        ))}
      </View>
      <Problem text={error} />
    </Page>
  );
};
