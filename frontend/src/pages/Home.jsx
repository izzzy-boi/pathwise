import { useEffect, useState } from 'react';
import { api } from '../lib/api';

export default function Home() {
  const [status, setStatus] = useState('checking');

  useEffect(() => {
    api
      .get('/health')
      .then(() => setStatus('connected'))
      .catch(() => setStatus('offline'));
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold">Find the career path that fits you</h1>
      <p className="mt-3 text-slate-600">
        PathWise helps Software Engineering students pick a career track and follow it step by step.
      </p>

      {/* Temporary check that the frontend can reach the backend. Remove once real screens exist. */}
      <p className="mt-8 text-sm">
        API status:{' '}
        <span
          className={
            status === 'connected'
              ? 'font-semibold text-green-600'
              : status === 'offline'
                ? 'font-semibold text-red-600'
                : 'text-slate-500'
          }
        >
          {status}
        </span>
      </p>
    </div>
  );
}