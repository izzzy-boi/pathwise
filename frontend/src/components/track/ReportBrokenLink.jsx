import { useState } from 'react';
import { api } from '../../lib/api';

export default function ReportBrokenLink({ trackId, resourceId }) {
  const [status, setStatus] = useState('ready');
  const [message, setMessage] = useState('');

  async function report() {
    setStatus('sending');
    setMessage('');
    try {
      const { alreadyReported } = await api.post(`/tracks/${trackId}/steps/${resourceId}/report-link`, {});
      setMessage(alreadyReported ? 'You already reported this link.' : 'Link reported. An admin will review it.');
      setStatus('sent');
    } catch (error) {
      setMessage(error.message);
      setStatus('error');
    }
  }

  return (
    <div className="proof-report">
      {status !== 'sent' && <button type="button" className="pw-button" onClick={report} disabled={status === 'sending'}>
        {status === 'sending' ? 'Reporting…' : status === 'error' ? 'Retry report' : 'Report broken link'}
      </button>}
      {message && <p role={status === 'error' ? 'alert' : 'status'}>{message}</p>}
    </div>
  );
}
