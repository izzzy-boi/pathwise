import { useCallback, useEffect, useState } from 'react';
import { api } from '../lib/api';

export const trackProgressEvent = 'pathwise:track-progress';

export default function useMyTracks() {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ tracks: [], current: null, loading: true, error: null });

  const refetch = useCallback(() => {
    setResult((data) => ({ ...data, loading: true, error: null }));
    setAttempt((value) => value + 1);
  }, []);

  useEffect(() => {
    let active = true;
    api.get('/tracks/mine').then((data) => {
      if (active) setResult({ ...data, loading: false, error: null });
    }).catch((error) => {
      if (active) setResult((data) => ({ ...data, loading: false, error }));
    });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    window.addEventListener(trackProgressEvent, refetch);
    return () => window.removeEventListener(trackProgressEvent, refetch);
  }, [refetch]);

  async function switchTrack(id) {
    const data = await api.post(`/tracks/${id}/select`, {});
    window.dispatchEvent(new Event(trackProgressEvent));
    return data.track;
  }

  return { ...result, refetch, switchTrack };
}
