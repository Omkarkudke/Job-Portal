import React, { useState } from 'react';
import { Linking, Pressable, StyleSheet } from 'react-native';
import type { Detail, MyJob } from '../api';
import { payText, Preview, UNIT } from '../cards';
import { DOC, Draft, fromJob, toSave } from '../draft';
import type { IconName } from '../icons';
import { readyJob } from '../joblist';
import { useJobs } from '../JobsContext';
import type { Props } from '../routes';
import { Hint, Step, StepTitle, TextBtn, TickRow, Tile, Tiles } from '../steps';
import { Btn, C, Failed, Icon, Input, Loading, Photo, Problem, Row, Txt } from '../ui';
import { useLoad } from '../useLoad';
import { jobLines } from './PostJob';

const EXTRAS: [string, IconName][] = [
  ['Lunch', 'soup'],
  ['Tea', 'tea'],
  ['Festival bonus', 'gift'],
  ['Uniform', 'shirt'],
  ['Place to stay', 'bed'],
  ['Travel money', 'bike'],
];
const TEACH = 'We will teach you the work';
const DONE_BEFORE = 'Has done this work before';
const PAPERS = [DOC, 'Passport size photo', 'School or college marksheet', 'Driving licence'];

type Name = 'photo' | 'work' | 'extras' | 'skills' | 'papers';
const STEPS: Name[] = ['photo', 'work', 'extras', 'skills', 'papers'];

const has = (list: Detail[], type: Detail['type'], text: string) =>
  list.some(x => x.type === type && x.text === text && x.yes !== false);

/** Adds the line, or takes it away when it is already there. */
export const flip = (list: Detail[], type: Detail['type'], text: string): Detail[] => {
  const rest = list.filter(x => x.type !== type || x.text !== text);
  if (has(list, type, text)) return rest;
  const line: Detail =
    type === 'TASK'
      ? { type, text, yes: true, must: false }
      : { type, text, must: type !== 'EXTRA' && type !== 'DRESS' };
  return [...rest, line];
};

export const Details = ({ navigation, route }: Props<'Details'>) => {
  const { api } = useJobs();
  const [job, setJob] = useState<MyJob | null>(null);
  const { error, reload } = useLoad(async () => {
    if (!job) setJob(await api.myJob(route.params.id));
  });
  if (!job)
    return error ? (
      <Failed text={error} onRetry={reload} onBack={navigation.goBack} />
    ) : (
      <Loading />
    );
  return <Form job={job} setJob={setJob} navigation={navigation} />;
};

const Form = ({
  job,
  setJob,
  navigation,
}: {
  job: MyJob;
  setJob: (job: MyJob) => void;
  navigation: Props<'Details'>['navigation'];
}) => {
  const { api, host, t, problem } = useJobs();
  const [at, setAt] = useState(0);
  const [list, setList] = useState(job.details);
  const [photo, setPhoto] = useState({ key: job.photoKey, url: job.photoUrl });
  const [typing, setTyping] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const step = STEPS[at];
  const ready = readyJob(job.title);
  const texts = (type: Detail['type']) => list.filter(x => x.type === type).map(x => x.text);
  const tap = (type: Detail['type'], text: string) => {
    setError(null);
    setList(flip(list, type, text));
  };

  const go = (to: number) => {
    setError(null);
    setTyping(null);
    // Skipped or going back: only what is saved counts
    setList(job.details);
    setAt(to);
  };
  /** Each answer is saved at once, so stopping halfway loses nothing. */
  const save = async (change: Partial<Draft>) => {
    try {
      const saved = await api.edit(job.id, toSave({ ...fromJob(job), ...change }));
      setJob(saved);
      return saved;
    } catch (e) {
      setError(problem(e));
      return null;
    }
  };
  const next = async () => {
    // A line typed but not yet added still counts
    const own = typing?.trim();
    const details = own && !has(list, 'TASK', own) ? flip(list, 'TASK', own) : list;
    const saved = await save({ details });
    if (!saved) return;
    setTyping(null);
    setList(saved.details);
    setAt(at + 1);
  };
  const choosePhoto = async () => {
    try {
      setError(null);
      const file = await host.pickPhoto();
      if (!file) return;
      const sent = await api.photo(file);
      setPhoto({ key: sent.photoKey, url: sent.photoUrl });
      await save({ photoKey: sent.photoKey });
    } catch (e) {
      setError(problem(e));
    }
  };

  if (at === STEPS.length) {
    const share = () => {
      const text = `${t(job.title)}\n${payText(job)} ${t(UNIT[job.payUnit])}\n${t(job.area)}, ${t('Beed')}\n${t('See it in Jobs, in the QuickVerse app.')}`;
      Linking.openURL(`https://wa.me/?text=${encodeURIComponent(text)}`).catch(() =>
        setError(t('Something went wrong. Please try again'))
      );
    };
    return (
      <Step
        buttons={
          <>
            <Problem text={error} />
            <Btn label={t('Go to my jobs')} onPress={navigation.goBack} />
            <Btn plain icon="share" label={t('Share on WhatsApp')} onPress={share} />
          </>
        }
      >
        <StepTitle
          title={t('Your job looks great')}
          text={t('We will tell you when someone books.')}
        />
        <Preview job={job} photoUrl={photo.url} lines={jobLines(fromJob(job), t, false)} />
      </Step>
    );
  }

  const body: Record<Name, () => React.ReactNode> = {
    photo: () => (
      <>
        <StepTitle title={t('Add a photo of your shop')} />
        {photo.url ? (
          <Photo uri={photo.url} style={s.photo} />
        ) : (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('Choose a photo')}
            onPress={choosePhoto}
            style={[s.photo, s.noPhoto]}
          >
            <Icon name="camera" size={40} color={C.ink3} />
          </Pressable>
        )}
        <Hint text={t('Show the place where they will work.')} />
        {photo.url && (
          <TextBtn icon="camera" label={t('Choose another photo')} onPress={choosePhoto} />
        )}
      </>
    ),
    work: () => (
      <>
        <StepTitle title={t('What is the daily work?')} text={t('Tap all that fit.')} />
        {[...new Set([...(ready?.tasks ?? []), ...texts('TASK')])].map(x => (
          <TickRow key={x} label={t(x)} on={has(list, 'TASK', x)} onPress={() => tap('TASK', x)} />
        ))}
        {typing === null ? (
          <TextBtn icon="plus" label={t('Add your own')} onPress={() => setTyping('')} />
        ) : (
          <Row>
            <Input
              autoFocus
              value={typing}
              onChangeText={setTyping}
              maxLength={80}
              accessibilityLabel={t('Add your own')}
              style={{ flex: 1 }}
            />
            <Btn
              label={t('Add')}
              onPress={() => {
                const text = typing.trim();
                if (text && !has(list, 'TASK', text)) tap('TASK', text);
                setTyping(null);
              }}
            />
          </Row>
        )}
      </>
    ),
    extras: () => (
      <>
        <StepTitle title={t('Do you give extras?')} text={t('Tap all that you give.')} />
        <Tiles>
          {EXTRAS.map(([x, icon]) => (
            <Tile
              key={x}
              icon={icon}
              label={t(x)}
              on={has(list, 'EXTRA', x)}
              onPress={() => tap('EXTRA', x)}
            />
          ))}
        </Tiles>
      </>
    ),
    skills: () => (
      <>
        <StepTitle title={t('What must they know?')} />
        <TickRow
          label={t('Nothing. I will teach them.')}
          on={has(list, 'EXTRA', TEACH)}
          onPress={() => {
            const on = has(list, 'EXTRA', TEACH);
            setList(flip(on ? list : list.filter(x => x.text !== DONE_BEFORE), 'EXTRA', TEACH));
          }}
        />
        {[
          ...new Set([
            DONE_BEFORE,
            'Can speak Marathi and Hindi',
            'Can use a computer',
            ...(ready?.must ?? []),
            ...texts('REQUIREMENT'),
          ]),
        ].map(x => (
          <TickRow
            key={x}
            label={t(x)}
            on={has(list, 'REQUIREMENT', x)}
            onPress={() =>
              setList(
                flip(
                  x === DONE_BEFORE ? list.filter(y => y.text !== TEACH) : list,
                  'REQUIREMENT',
                  x
                )
              )
            }
          />
        ))}
        <Hint text={t('Ask for less, and more people can come.')} />
      </>
    ),
    papers: () => (
      <>
        <StepTitle title={t('What should they bring?')} />
        {[...new Set([...PAPERS, ...texts('DOCUMENT')])].map(x => (
          <TickRow
            key={x}
            label={t(x)}
            on={has(list, 'DOCUMENT', x)}
            onPress={() => tap('DOCUMENT', x)}
          />
        ))}
        <Hint text={t('Only look at the papers. Do not keep copies.')} />
      </>
    ),
  };

  return (
    <Step
      key={step}
      progress={(at + 1) / STEPS.length}
      close={at === 0}
      onBack={() => (at === 0 ? navigation.goBack() : go(at - 1))}
      onSkip={() => go(at + 1)}
      buttons={
        <>
          <Problem text={error} />
          {step === 'photo' ? (
            photo.url ? (
              <Btn label={t('Next')} onPress={() => go(1)} />
            ) : (
              <Btn icon="camera" label={t('Choose a photo')} onPress={choosePhoto} />
            )
          ) : (
            <Btn label={t(at === STEPS.length - 1 ? 'Finish' : 'Next')} onPress={next} />
          )}
        </>
      }
    >
      {body[step]()}
      {step === 'photo' && !photo.url && (
        <Txt kind="small" color={C.ink3} style={{ textAlign: 'center', marginTop: 12 }}>
          {t('A real photo works best, not a poster.')}
        </Txt>
      )}
    </Step>
  );
};

const s = StyleSheet.create({
  photo: { height: 260, borderRadius: 22 },
  noPhoto: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: C.card,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: C.edge,
  },
});
