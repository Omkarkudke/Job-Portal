import { useFocusEffect } from '@react-navigation/native';
import React, { ReactNode, useCallback, useRef } from 'react';
import { BackHandler, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { IconName } from './icons';
import { useJobs } from './JobsContext';
import { C, font, Icon, RoundBtn, Sheet, Txt } from './ui';

/** One question on a page: a big progress bar on top, the question in the middle, the button at the bottom. */
export const Step = ({
  progress,
  close,
  onBack,
  onSkip,
  buttons,
  head,
  children,
}: {
  /** 0 to 1. Left out: no bar. */
  progress?: number;
  close?: boolean;
  onBack?: () => void;
  onSkip?: () => void;
  buttons?: ReactNode;
  /** Stays on top while the rest scrolls, for a long list. */
  head?: ReactNode;
  children: ReactNode;
}) => {
  const { t } = useJobs();
  const insets = useSafeAreaInsets();
  // The phone's own back button goes one question back, it does not throw the answers away
  const back = useRef(onBack);
  back.current = onBack;
  useFocusEffect(
    useCallback(() => {
      const listener = BackHandler.addEventListener('hardwareBackPress', () => {
        if (!back.current) return false;
        back.current();
        return true;
      });
      return () => listener.remove();
    }, [])
  );
  return (
    <View style={[s.page, { paddingTop: insets.top }]}>
      {progress !== undefined && (
        <View style={s.bar}>
          {onBack && (
            <RoundBtn
              icon={close ? 'x' : 'arrow-left'}
              label={t(close ? 'Close' : 'Back')}
              onPress={onBack}
            />
          )}
          <View
            style={s.track}
            accessibilityRole="progressbar"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
          >
            <View style={[s.done, { width: `${progress * 100}%` }]} />
          </View>
          {onSkip && (
            <Pressable accessibilityRole="button" hitSlop={12} onPress={onSkip} style={s.skip}>
              <Txt kind="strong" color={C.ink2}>
                {t('Skip')}
              </Txt>
            </Pressable>
          )}
        </View>
      )}
      {head && <View style={s.head}>{head}</View>}
      <ScrollView
        style={{ flex: 1 }}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[s.body, head ? { paddingTop: 4 } : { justifyContent: 'center' }]}
      >
        {children}
      </ScrollView>
      <View style={[s.buttons, { paddingBottom: insets.bottom + 16 }]}>{buttons}</View>
    </View>
  );
};

export const StepTitle = ({ title, text }: { title: string; text?: string }) => (
  <View style={{ marginBottom: 20 }}>
    <Txt kind="title" style={{ textAlign: 'center', letterSpacing: -0.4 }}>
      {title}
    </Txt>
    {text && (
      <Txt color={C.ink2} style={{ textAlign: 'center', marginTop: 4 }}>
        {text}
      </Txt>
    )}
  </View>
);

/** A small green card with one short tip. */
export const Hint = ({ text, icon = 'bulb' }: { text: string; icon?: IconName }) => (
  <View style={s.hint}>
    <Icon name={icon} size={20} color={C.accent} />
    <Txt kind="small" style={{ flex: 1 }}>
      {text}
    </Txt>
  </View>
);

export const Tile = ({
  icon,
  label,
  on,
  onPress,
}: {
  icon: IconName;
  label: string;
  on?: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ selected: !!on }}
    onPress={onPress}
    style={({ pressed }) => [s.tile, (on || pressed) && s.on]}
  >
    {({ pressed }) => (
      <>
        <Icon name={icon} size={26} color={on || pressed ? '#fff' : C.ink} />
        <Txt
          kind="strong"
          color={on || pressed ? '#fff' : C.ink}
          style={{ textAlign: 'center' }}
          lines={2}
        >
          {label}
        </Txt>
      </>
    )}
  </Pressable>
);

export const Tiles = ({ children }: { children: ReactNode }) => (
  <View style={s.tiles}>{children}</View>
);

/** Two cards next to each other, each with a value and − + buttons. */
export const Pair = ({ children }: { children: ReactNode }) => (
  <View style={{ flexDirection: 'row', gap: 12 }}>{children}</View>
);

export const PlusMinus = ({
  label,
  children,
  onStep,
}: {
  label: string;
  children: ReactNode;
  onStep: (direction: -1 | 1) => void;
}) => (
  <View style={s.pm}>
    <Txt kind="small" color={C.ink2}>
      {label}
    </Txt>
    {children}
    <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch' }}>
      {([-1, 1] as const).map(d => (
        <Pressable
          key={d}
          accessibilityRole="button"
          accessibilityLabel={`${label} ${d < 0 ? '−' : '+'}`}
          onPress={() => onStep(d)}
          style={({ pressed }) => [s.pmBtn, pressed && { opacity: 0.6 }]}
        >
          <Icon name={d < 0 ? 'minus' : 'plus'} />
        </Pressable>
      ))}
    </View>
  </View>
);

/** A row that opens a small window: "Weekly off … Monday ›". */
export const Open = ({
  label,
  value,
  onPress,
  disabled,
  strong,
}: {
  label: string;
  value?: string;
  onPress: () => void;
  disabled?: boolean;
  /** The label itself is the choice, as in a list of jobs. */
  strong?: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ disabled: !!disabled }}
    disabled={disabled}
    onPress={onPress}
    style={[s.open, disabled && { opacity: 0.5 }]}
  >
    <Txt
      kind={strong ? 'strong' : 'body'}
      color={strong ? C.ink : C.ink2}
      style={strong ? { flex: 1 } : { flexShrink: 0 }}
    >
      {label}
    </Txt>
    {!strong && (
      <Txt kind="strong" style={{ flex: 1, textAlign: 'right' }}>
        {value ?? ''}
      </Txt>
    )}
    <Icon name="chevron-right" size={18} color={C.ink2} />
  </Pressable>
);

/** A big line to tick. */
export const TickRow = ({
  label,
  on,
  onPress,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="checkbox"
    accessibilityState={{ checked: on }}
    onPress={onPress}
    style={[s.tick, on && s.tickOn]}
  >
    <Txt style={[{ flex: 1 }, font(500)]}>{label}</Txt>
    <View style={[s.circle, on && { backgroundColor: C.accent, borderColor: C.accent }]}>
      {on && <Icon name="check" size={16} color="#fff" />}
    </View>
  </Pressable>
);

/** Green text that works as a button. */
export const TextBtn = ({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
}) => (
  <Pressable accessibilityRole="button" onPress={onPress} style={s.textBtn}>
    {icon && <Icon name={icon} size={18} color={C.accent} />}
    <Txt kind="strong" color={C.accent} style={{ textAlign: 'center' }}>
      {label}
    </Txt>
  </Pressable>
);

/** Small choices next to each other inside a window. */
export const Boxes = ({
  options,
  picked,
  onPick,
  width,
}: {
  options: [string, string][];
  picked: string[];
  onPick: (value: string) => void;
  width: `${number}%`;
}) => (
  <View style={s.boxes}>
    {options.map(([value, label]) => {
      const on = picked.includes(value);
      return (
        <Pressable
          key={value}
          accessibilityRole="button"
          accessibilityState={{ selected: on }}
          onPress={() => onPick(value)}
          style={[s.box, { width }, on && s.on]}
        >
          <Txt kind="strong" color={on ? '#fff' : C.ink} style={{ textAlign: 'center' }}>
            {label}
          </Txt>
        </Pressable>
      );
    })}
  </View>
);

export const SmallWindow = ({
  open,
  title,
  onClose,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
}) => (
  <Sheet open={open} onClose={onClose}>
    <Txt kind="h2" style={{ textAlign: 'center', marginBottom: 18 }}>
      {title}
    </Txt>
    {children}
  </Sheet>
);

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: C.paper },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    minHeight: 60,
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  track: { flex: 1, height: 14, borderRadius: 7, backgroundColor: '#DCD7CD', overflow: 'hidden' },
  done: { height: 14, borderRadius: 7, backgroundColor: C.accent },
  skip: { minHeight: 44, justifyContent: 'center' },
  head: { paddingHorizontal: 24, paddingTop: 12 },
  body: { flexGrow: 1, paddingHorizontal: 24, paddingVertical: 16 },
  buttons: { paddingHorizontal: 24, paddingTop: 8, gap: 10 },
  hint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: C.soft,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 16,
  },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 12 },
  tile: {
    width: '48.2%',
    minHeight: 96,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.line,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 8,
  },
  on: { backgroundColor: C.ink, borderColor: C.ink },
  pm: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 20,
    padding: 14,
  },
  pmBtn: {
    flex: 1,
    minHeight: 50,
    borderRadius: 14,
    backgroundColor: C.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  open: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 56,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
  },
  tick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    minHeight: 58,
    marginBottom: 12,
    paddingHorizontal: 18,
    paddingVertical: 12,
    backgroundColor: C.card,
    borderWidth: 2,
    borderColor: C.card,
    borderRadius: 16,
  },
  tickOn: { borderColor: C.accent },
  circle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: C.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBtn: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 6,
  },
  boxes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  box: {
    flexGrow: 1,
    minHeight: 50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: C.edge,
    backgroundColor: C.card,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
});
