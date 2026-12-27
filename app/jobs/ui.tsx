import React, { ReactNode, useEffect, useRef, useState } from 'react';
// The same limit as the QuickVerse app's own Text: above 1.3× the phone's text size stops growing.
/* eslint-disable no-restricted-imports */
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text as RNText,
  TextInput as RNTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
/* eslint-enable no-restricted-imports */

import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';
import { ICONS, IconName } from './icons';
import { useJobs } from './JobsContext';

/** For the few places that need a bare text box. */
export const TextInput = RNTextInput;

const Text = (props: TextProps) => <RNText maxFontSizeMultiplier={1.3} {...props} />;

export const C = {
  paper: '#F4F2ED',
  card: '#FFFFFF',
  ink: '#1B1916',
  ink2: '#57534D',
  ink3: '#6E6963',
  line: 'rgba(27,25,22,0.12)',
  line2: 'rgba(27,25,22,0.08)',
  edge: 'rgba(27,25,22,0.2)',
  fill: '#EAE7E0',
  accent: '#116B4B',
  soft: '#E2EEE7',
  blue: '#1F4E8C',
  red: '#C62828',
  orange: '#C2570C',
};

const FONT = {
  400: 'AnekDevanagari-Regular',
  500: 'AnekDevanagari-Medium',
  600: 'AnekDevanagari-SemiBold',
  700: 'AnekDevanagari-Bold',
};
type Weight = keyof typeof FONT;

/** size / line height / weight, from the v1 design */
const TYPE = {
  display: [38, 44, 600],
  title: [28, 34, 600],
  h2: [21, 26, 600],
  h3: [18, 24, 600],
  body: [16, 24, 400],
  strong: [16, 22, 600],
  small: [14, 20, 400],
  label: [13, 18, 500],
  pay: [26, 31, 700],
} satisfies Record<string, [number, number, Weight]>;

export const font = (weight: Weight) => ({ fontFamily: FONT[weight] });

export const Txt = ({
  kind = 'body',
  color = C.ink,
  style,
  children,
  lines,
}: {
  kind?: keyof typeof TYPE;
  color?: string;
  style?: StyleProp<TextStyle>;
  children: ReactNode;
  lines?: number;
}) => {
  const [fontSize, lineHeight, weight] = TYPE[kind];
  return (
    <Text
      numberOfLines={lines}
      style={[{ fontSize, lineHeight, color, fontFamily: FONT[weight as Weight] }, style]}
    >
      {children}
    </Text>
  );
};

export const Icon = ({
  name,
  size = 20,
  color = C.ink,
}: {
  name: IconName;
  size?: number;
  color?: string;
}) => (
  <SvgXml
    width={size}
    height={size}
    xml={`<svg viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="${size <= 16 ? 2 : 1.75}" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</svg>`}
  />
);

/** `busy` shows a spinner and stops a second tap while the first is still working. */
export const Btn = ({
  label,
  onPress,
  icon,
  plain,
  danger,
  small,
  disabled,
  style,
}: {
  label: string;
  onPress: () => void | Promise<unknown>;
  icon?: IconName;
  plain?: boolean;
  danger?: boolean;
  small?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) => {
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const color = danger ? C.red : plain ? C.ink : '#fff';
  const press = async () => {
    if (working.current) return;
    const work = onPress();
    if (!(work instanceof Promise)) return;
    working.current = true;
    setBusy(true);
    try {
      await work;
    } finally {
      working.current = false;
      if (mounted.current) setBusy(false);
    }
  };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled, busy }}
      disabled={disabled || busy}
      onPress={press}
      style={({ pressed }) => [
        s.btn,
        small && s.btnSmall,
        plain || danger ? s.btnPlain : s.btnMain,
        (disabled || pressed) && { opacity: disabled ? 0.4 : 0.8 },
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} />
      ) : (
        icon && <Icon name={icon} size={18} color={color} />
      )}
      <Text style={[s.btnText, small && { fontSize: 15 }, { color }]}>{label}</Text>
    </Pressable>
  );
};

export const RoundBtn = ({
  icon,
  label,
  onPress,
  onPhoto,
  light,
  dot,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  onPhoto?: boolean;
  light?: boolean;
  dot?: boolean;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityLabel={label}
    hitSlop={6}
    onPress={onPress}
    style={[s.round, onPhoto && s.roundPhoto, light && s.roundLight]}
  >
    <Icon name={icon} color={light ? '#fff' : C.ink} />
    {dot && <View style={[s.dot, light && { backgroundColor: '#fff', borderWidth: 0 }]} />}
  </Pressable>
);

export const AppBar = ({
  title,
  right,
  close,
  onBack,
}: {
  title?: string;
  right?: ReactNode;
  close?: boolean;
  onBack?: () => void;
}) => {
  const { t } = useJobs();
  return (
    <View style={s.appbar}>
      {onBack && (
        <RoundBtn
          icon={close ? 'x' : 'arrow-left'}
          label={t(close ? 'Close' : 'Back')}
          onPress={onBack}
        />
      )}
      <Txt kind="h3" style={s.grow} lines={2}>
        {title ?? ''}
      </Txt>
      {right}
    </View>
  );
};

/** A page: bar on top, scrolling body, buttons fixed at the bottom. */
export const Page = ({
  bar,
  dock,
  children,
  flush,
}: {
  bar?: ReactNode;
  dock?: ReactNode;
  children: ReactNode;
  flush?: boolean;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <View style={[s.page, { paddingTop: insets.top }]}>
      {bar}
      <ScrollView
        style={s.grow}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: flush ? 0 : 24,
          paddingTop: 6,
          paddingBottom: 28,
        }}
      >
        {children}
      </ScrollView>
      {dock ? <Dock>{dock}</Dock> : <View style={{ height: insets.bottom }} />}
    </View>
  );
};

export const Dock = ({ children }: { children: ReactNode }) => {
  const insets = useSafeAreaInsets();
  return <View style={[s.dock, { paddingBottom: insets.bottom + 12 }]}>{children}</View>;
};

export const Card = ({
  children,
  style,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) => <View style={[s.card, style]}>{children}</View>;

export const Row = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => (
  <View style={[s.row, style]}>{children}</View>
);

export const Line = ({
  label,
  value,
  icon,
  no,
  last,
}: {
  label: string;
  value: string;
  icon?: IconName;
  no?: boolean;
  last?: boolean;
}) => (
  <View style={[s.line, last && { borderBottomWidth: 0 }]}>
    {icon && <Icon name={icon} size={18} color={C.ink2} />}
    <Txt color={C.ink2} style={s.grow}>
      {label}
    </Txt>
    <Txt kind="strong" color={no ? C.ink3 : C.ink} style={s.value}>
      {value}
    </Txt>
  </View>
);

export const Tag = ({ text, icon, tone }: { text: string; icon?: IconName; tone?: string }) => (
  <View style={[s.tag, tone ? { backgroundColor: tone } : null]}>
    {icon && <Icon name={icon} size={15} color={tone ? '#fff' : C.ink} />}
    <Txt kind="label" color={tone ? '#fff' : C.ink} style={font(600)}>
      {text}
    </Txt>
  </View>
);

export const Photo = ({
  uri,
  style,
  icon = 'briefcase',
}: {
  uri: string | null;
  style?: StyleProp<ViewStyle>;
  icon?: IconName;
}) => {
  const [failed, setFailed] = useState<string | null>(null);
  return (
    <View style={[s.photo, style]}>
      {uri && failed !== uri ? (
        <Image
          source={{ uri }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
          onError={() => setFailed(uri)}
        />
      ) : (
        <Icon name={icon} size={28} color={C.ink3} />
      )}
    </View>
  );
};

// ---------- forms ----------

export const Field = ({
  label,
  hint,
  children,
  help,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  help?: string;
}) => (
  <View style={{ marginTop: 26 }}>
    <Row style={{ marginBottom: 10 }}>
      <Txt kind="strong" style={s.grow}>
        {label}
      </Txt>
      {hint && (
        <Txt kind="label" color={C.ink3}>
          {hint}
        </Txt>
      )}
    </Row>
    {children}
    {help && (
      <Txt kind="small" color={C.ink3} style={{ marginTop: 8 }}>
        {help}
      </Txt>
    )}
  </View>
);

export const Input = ({ before, style, ...rest }: TextInputProps & { before?: string }) => (
  <View style={[s.input, rest.multiline && { alignItems: 'flex-start' }, style]}>
    {before && <Txt color={C.ink3}>{before}</Txt>}
    <RNTextInput
      maxFontSizeMultiplier={1.3}
      placeholderTextColor={C.ink3}
      {...rest}
      style={[
        s.inputText,
        rest.multiline && s.inputArea,
        Platform.OS === 'web' && ({ outlineStyle: 'none' } as object),
      ]}
    />
  </View>
);

export const Pick = ({
  label,
  on,
  onPress,
  icon,
}: {
  label: string;
  on?: boolean;
  onPress: () => void;
  icon?: IconName;
}) => (
  <Pressable
    accessibilityRole="button"
    accessibilityState={{ selected: !!on }}
    onPress={onPress}
    style={[s.pick, on && s.on]}
  >
    {icon && <Icon name={icon} size={16} color={on ? '#fff' : C.ink} />}
    <Text style={[s.pickText, on && { color: '#fff' }]}>{label}</Text>
  </Pressable>
);

export const Picks = ({ children }: { children: ReactNode }) => (
  <View style={s.picks}>{children}</View>
);

export const Seg = <V extends string>({
  options,
  value,
  onChange,
}: {
  options: [V, string][];
  value: V;
  onChange: (value: V) => void;
}) => (
  <View style={s.seg}>
    {options.map(([v, label]) => (
      <Pressable
        key={v}
        accessibilityRole="button"
        accessibilityState={{ selected: v === value }}
        onPress={() => onChange(v)}
        style={[s.segItem, v === value && s.segOn]}
      >
        <Text style={[s.segText, v === value && { color: C.ink, ...font(600) }]}>{label}</Text>
      </Pressable>
    ))}
  </View>
);

export const Choice = ({
  title,
  text,
  on,
  onPress,
  icon,
  many,
}: {
  title: string;
  text?: string;
  on: boolean;
  onPress: () => void;
  icon?: ReactNode;
  many?: boolean;
}) => (
  <Pressable
    accessibilityRole={many ? 'checkbox' : 'radio'}
    accessibilityState={{ checked: on }}
    onPress={onPress}
    style={[s.choice, on && { borderColor: C.ink, borderWidth: 2, margin: -1 }]}
  >
    {icon}
    <View style={s.grow}>
      <Txt kind="strong">{title}</Txt>
      {text && (
        <Txt kind="small" color={C.ink2}>
          {text}
        </Txt>
      )}
    </View>
    {many ? (
      <Tick on={on} />
    ) : (
      <View style={[s.radio, on && { borderWidth: 7, borderColor: C.ink }]} />
    )}
  </Pressable>
);

const Tick = ({ on }: { on: boolean }) => (
  <View style={[s.tick, on && s.on]}>{on && <Icon name="check" size={16} color="#fff" />}</View>
);

export const Agree = ({
  text,
  bold,
  on,
  onPress,
}: {
  text: string;
  bold?: string;
  on: boolean;
  onPress: () => void;
}) => (
  <Pressable
    accessibilityRole="checkbox"
    accessibilityState={{ checked: on }}
    onPress={onPress}
    style={s.promise}
  >
    <Tick on={on} />
    <View style={s.grow}>
      <Txt style={{ fontSize: 15, lineHeight: 22 }}>{text}</Txt>
      {bold && (
        <Txt kind="strong" style={{ fontSize: 15 }}>
          {bold}
        </Txt>
      )}
    </View>
  </Pressable>
);

export const Stepper = ({
  title,
  text,
  value,
  min = 1,
  max,
  onChange,
}: {
  title: string;
  text?: string;
  value: number;
  min?: number;
  max: number;
  onChange: (value: number) => void;
}) => (
  <Card style={s.stepper}>
    <View style={s.grow}>
      <Txt kind="strong">{title}</Txt>
      {text && (
        <Txt kind="small" color={C.ink2}>
          {text}
        </Txt>
      )}
    </View>
    {([-1, 1] as const).map(step => {
      const off = step < 0 ? value <= min : value >= max;
      return (
        <React.Fragment key={step}>
          {step > 0 && (
            <Txt kind="h3" style={s.count}>
              {value}
            </Txt>
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={step < 0 ? '−1' : '+1'}
            disabled={off}
            onPress={() => onChange(value + step)}
            style={[s.step, off && { opacity: 0.35 }]}
          >
            <Icon name={step < 0 ? 'minus' : 'plus'} size={18} />
          </Pressable>
        </React.Fragment>
      );
    })}
  </Card>
);

/** A window that slides over the page. */
export const Sheet = ({
  open,
  onClose,
  children,
}: {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
}) => {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={open} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={s.shade} onPress={onClose} />
      <View style={[s.sheet, { paddingBottom: insets.bottom + 20 }]}>{children}</View>
    </Modal>
  );
};

/** One question with a yes and a no. `Alert` is not used because it does not follow the chosen language. */
export const Ask = ({
  open,
  title,
  text,
  yes,
  danger,
  onYes,
  onClose,
}: {
  open: boolean;
  title: string;
  text?: string;
  yes: string;
  danger?: boolean;
  onYes: () => Promise<unknown>;
  onClose: () => void;
}) => {
  const { t } = useJobs();
  return (
    <Sheet open={open} onClose={onClose}>
      <Txt kind="title">{title}</Txt>
      {text && (
        <Txt color={C.ink2} style={{ marginTop: 8 }}>
          {text}
        </Txt>
      )}
      <Btn label={yes} danger={danger} onPress={onYes} style={{ marginTop: 20 }} />
      <Btn label={t('Go back')} plain onPress={onClose} style={{ marginTop: 8 }} />
    </Sheet>
  );
};

// ---------- messages ----------

export const Problem = ({ text }: { text: string | null }) =>
  text ? (
    <View style={s.problem} accessibilityLiveRegion="polite" accessibilityRole="alert">
      <Txt kind="small" color={C.red} style={font(600)}>
        {text}
      </Txt>
    </View>
  ) : null;

export const Loading = () => (
  <View style={s.middle}>
    <ActivityIndicator size="large" color={C.accent} />
  </View>
);

export const Failed = ({
  text,
  onRetry,
  onBack,
}: {
  text: string;
  onRetry: () => void;
  onBack?: () => void;
}) => {
  const { t } = useJobs();
  return (
    <View style={s.middle}>
      <Txt kind="h3" style={{ textAlign: 'center', marginBottom: 20 }}>
        {text}
      </Txt>
      <Btn label={t('Try again')} onPress={onRetry} style={{ alignSelf: 'stretch' }} />
      {onBack && (
        <Btn
          label={t('Go back')}
          plain
          onPress={onBack}
          style={{ alignSelf: 'stretch', marginTop: 8 }}
        />
      )}
    </View>
  );
};

export const Link = ({
  before,
  label,
  onPress,
}: {
  before?: string;
  label: string;
  onPress: () => void;
}) => (
  <Pressable accessibilityRole="link" onPress={onPress} style={s.link}>
    <Txt style={{ fontSize: 15, textAlign: 'center' }} color={C.ink2}>
      {before ? `${before} ` : ''}
      <Text style={{ ...font(600), color: C.ink, textDecorationLine: 'underline' }}>{label}</Text>
    </Txt>
  </Pressable>
);

const s = StyleSheet.create({
  grow: { flex: 1 },
  page: { flex: 1, backgroundColor: C.paper },
  middle: {
    flex: 1,
    minHeight: 240,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
    backgroundColor: C.paper,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  appbar: {
    minHeight: 60,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 24,
    paddingVertical: 8,
  },
  round: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roundPhoto: { borderRadius: 22 },
  roundLight: { borderRadius: 22, borderWidth: 0, backgroundColor: 'rgba(255,255,255,0.17)' },
  dot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: C.accent,
    borderWidth: 1,
    borderColor: '#fff',
  },
  btn: {
    minHeight: 52,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnSmall: { minHeight: 44, borderRadius: 12, paddingHorizontal: 12 },
  btnMain: { backgroundColor: C.accent },
  btnPlain: { backgroundColor: C.card, borderWidth: 1, borderColor: C.edge },
  btnText: { fontSize: 16, lineHeight: 22, textAlign: 'center', flexShrink: 1, ...font(600) },
  dock: {
    backgroundColor: C.card,
    borderTopWidth: 1,
    borderColor: C.line,
    paddingHorizontal: 24,
    paddingTop: 12,
  },
  card: {
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 20,
    paddingHorizontal: 16,
  },
  line: {
    minHeight: 54,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderBottomWidth: 1,
    borderColor: C.line2,
  },
  value: { maxWidth: '60%', textAlign: 'right' },
  tag: {
    minHeight: 30,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: C.fill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  photo: {
    backgroundColor: C.fill,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    minHeight: 52,
    borderRadius: 14,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.edge,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
  },
  inputText: {
    flex: 1,
    minWidth: 0,
    paddingVertical: 12,
    fontSize: 16,
    color: C.ink,
    ...font(400),
  },
  inputArea: { minHeight: 96, textAlignVertical: 'top', lineHeight: 24 },
  picks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  pick: {
    minHeight: 44,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.edge,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pickText: { fontSize: 15, lineHeight: 21, color: C.ink, flexShrink: 1, ...font(500) },
  on: { backgroundColor: C.ink, borderColor: C.ink },
  seg: {
    flexDirection: 'row',
    minHeight: 52,
    padding: 4,
    gap: 4,
    borderRadius: 14,
    backgroundColor: C.fill,
  },
  segItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'transparent',
    paddingHorizontal: 4,
  },
  segOn: { backgroundColor: C.card, borderColor: C.line },
  segText: { fontSize: 15, lineHeight: 21, color: C.ink2, textAlign: 'center', ...font(500) },
  choice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 16,
  },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 1.5, borderColor: C.edge },
  tick: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: C.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promise: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
    backgroundColor: C.card,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 16,
    paddingVertical: 14,
    paddingHorizontal: 16,
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    paddingVertical: 12,
    paddingRight: 12,
  },
  step: {
    width: 44,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: C.edge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  count: { minWidth: 26, textAlign: 'center' },
  shade: { flex: 1, backgroundColor: 'rgba(27,25,22,0.55)' },
  sheet: {
    backgroundColor: C.card,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 24,
    paddingTop: 28,
    marginTop: -28,
    maxHeight: '85%',
  },
  problem: { backgroundColor: '#FBE9E7', borderRadius: 12, padding: 12, marginVertical: 10 },
  link: { minHeight: 44, justifyContent: 'center', paddingVertical: 8 },
});
