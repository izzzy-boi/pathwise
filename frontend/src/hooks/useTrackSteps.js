import { useEffect, useState } from 'react';
import { applyCompletion, completeStep, loadRoadmap } from '../lib/roadmap';
import { trackProgressEvent } from './useMyTracks';

export default function useTrackSteps(id) {
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    loadRoadmap(id).then((data) => {
      if (active) setResult(data);
    }).catch((failure) => { if (active) setError(failure); });
    return () => { active = false; };
  }, [id, attempt]);

  function retry() {
    setError(null);
    setAttempt((value) => value + 1);
  }

  async function submit(resourceId, proof) {
    try {
      const data = await completeStep(id, resourceId, proof);
      setResult((current) => applyCompletion(current, data));
      window.dispatchEvent(new Event(trackProgressEvent));
      return data;
    } catch (failure) {
      if (failure.status === 409) {
        try {
          setResult(await loadRoadmap(id));
          window.dispatchEvent(new Event(trackProgressEvent));
        } catch { /* Keep the last available roadmap. */ }
      }
      throw failure;
    }
  }

  return { result, error, retry, submit };
}
