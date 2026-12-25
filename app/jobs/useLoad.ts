import { useFocusEffect } from '@react-navigation/native';
import { useCallback, useRef, useState } from 'react';
import { useJobs } from './JobsContext';

/** Loads when the page opens and again each time the person comes back to it. */
export const useLoad = <V>(load: () => Promise<V>) => {
  const { problem } = useJobs();
  const [data, setData] = useState<V | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(load);
  latest.current = load;
  const turn = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++turn.current;
    try {
      const next = await latest.current();
      if (mine !== turn.current) return;
      setData(next);
      setError(null);
    } catch (e) {
      if (mine === turn.current) setError(problem(e));
    }
  }, [problem]);

  useFocusEffect(
    useCallback(() => {
      reload();
      return () => {
        turn.current++;
      };
    }, [reload])
  );
  return { data, error, reload, setData };
};
