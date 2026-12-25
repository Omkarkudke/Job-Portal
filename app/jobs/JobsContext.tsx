import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createApi, JobsApi, JobsError, Lang, Me, PhotoFile, Place } from './api';
import type { T } from './time';
import { translate } from './text';

/** What the QuickVerse app gives to Jobs. Jobs itself knows nothing else about the app. */
export type JobsHost = {
  /** For example https://…/quickVerse/jobs/v1 */
  baseUrl: string;
  /** The customer's QuickVerse login. Undefined for a guest. */
  sessionKey?: string;
  /** The saved QuickVerse address, if there is one. */
  home?: Place & { address?: string };
  login: () => void;
  sessionEnded: () => void;
  exit: () => void;
  getLocation: () => Promise<{ lat: number; lng: number }>;
  pickPhoto: () => Promise<PhotoFile | null>;
  /** This phone's push address, or null when notifications are off. */
  getDevice: () => Promise<{ appId: string; deviceId: string; token: string } | null>;
};

type Jobs = {
  api: JobsApi;
  host: JobsHost;
  t: T;
  lang: Lang;
  setLang: (lang: Lang) => void;
  me: Me | null;
  setMe: (me: Me | null) => void;
  place: Place | null;
  setPlace: (place: Place | null) => void;
  /** The text to show for something that went wrong, in the person's language. */
  problem: (error: unknown) => string;
};

const Context = createContext<Jobs | null>(null);

export const JobsProvider = ({ host, children }: { host: JobsHost; children: React.ReactNode }) => {
  const latest = useRef(host);
  useEffect(() => {
    latest.current = host;
  });
  const [lang, setLang] = useState<Lang>('en');
  const [me, setProfile] = useState<Me | null>(null);
  const [place, setPlace] = useState<Place | null>(host.home ?? null);

  const api = useMemo(
    () =>
      createApi(
        host.baseUrl,
        () => latest.current.sessionKey,
        () => latest.current.sessionEnded()
      ),
    [host.baseUrl]
  );
  const t = useCallback<T>((text, values) => translate(lang, text, values), [lang]);
  const setMe = useCallback((next: Me | null) => {
    setProfile(next);
    if (next?.started) setLang(next.language);
  }, []);
  const problem = useCallback(
    (error: unknown) =>
      t(error instanceof JobsError ? error.message : 'Something went wrong. Please try again'),
    [t]
  );

  const value = useMemo(
    () => ({ api, host, t, lang, setLang, me, setMe, place, setPlace, problem }),
    [api, host, t, lang, me, setMe, place, problem]
  );
  return <Context.Provider value={value}>{children}</Context.Provider>;
};

export const useJobs = () => {
  const jobs = useContext(Context);
  if (!jobs) throw new Error('useJobs must be used inside JobsProvider');
  return jobs;
};
