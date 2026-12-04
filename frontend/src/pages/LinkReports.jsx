import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';
import { httpLink } from '../lib/links';
import { PathWiseBrand } from '../components/PathWiseBrand';
import ThemeToggle from '../components/ThemeToggle';
import { EmptyState, Skeleton, Toast } from '../components/Feedback';

export default function LinkReports() {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [savingId, setSavingId] = useState(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    api.get(`/admin/link-reports?page=${page}`).then((data) => {
      if (!active) return;
      if (!data.reports.length && page > 1) setPage(page - 1);
      else setResult(data);
    }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [page, attempt]);

  function changePage(next) {
    setResult(null);
    setError('');
    setActionError('');
    setPage(next);
  }

  async function resolve(resource) {
    setSavingId(resource.id);
    setActionError('');
    setNotice('');
    try {
      await api.patch(`/admin/link-reports/${resource.id}/resolve`, {});
      setNotice(`Reports for ${resource.title} resolved.`);
      setResult(null);
      setAttempt((value) => value + 1);
    } catch (failure) {
      setActionError(failure.message);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <main className="min-h-dvh bg-(--canvas) text-(--ink)">
      <header className="border-b border-(--line)">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-5 py-3 sm:px-10">
          <PathWiseBrand />
          <span className="rounded-md bg-(--accent) px-2 py-1 text-sm font-bold text-(--action-ink)">Admin</span>
          <div className="ml-auto"><ThemeToggle /></div>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8">
        <Link className="pw-button" to="/admin">← Resource Manager</Link>
        <h1 className="mt-5 text-3xl font-bold sm:text-4xl">Broken link reports</h1>
        <p className="mt-2 mb-6 text-(--muted)">Review links flagged by students. Update the resource if needed, then mark its reports resolved.</p>
        {actionError && <p className="mb-4 text-(--danger)" role="alert">{actionError}</p>}
        {error ? (
          <EmptyState title="Couldn’t load reports" action={<button className="pw-button" type="button" onClick={() => {
            setError(''); setAttempt((value) => value + 1);
          }}>Try again</button>}>{error}</EmptyState>
        ) : !result ? <Skeleton label="Loading reports…" /> : !result.reports.length ? (
          <EmptyState title="No open reports">New broken-link reports will appear here.</EmptyState>
        ) : (
          <>
            <ul className="grid gap-3">
              {result.reports.map(({ resource, count, lastReportedAt }) => {
                const url = httpLink(resource.url);
                return (
                  <li key={resource.id} className="grid gap-4 rounded-2xl border border-(--line) bg-(--panel) p-4 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                    <div className="min-w-0">
                      <p className="text-sm text-(--muted)">{resource.track.name}{!resource.isActive && ' · Hidden'}</p>
                      <h2 className="mt-1 text-lg font-bold">{resource.title}</h2>
                      <p className="mt-1 text-sm text-(--muted)">{count} {count === 1 ? 'report' : 'reports'} · Last reported <time dateTime={lastReportedAt}>{new Date(lastReportedAt).toLocaleDateString()}</time></p>
                      {url && <a className="mt-2 inline-block break-all text-sm font-semibold text-(--accent-text) underline" href={url} target="_blank" rel="noopener noreferrer">{url}</a>}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Link className="pw-button" to={`/admin?resource=${resource.id}`}>Edit resource</Link>
                      <button type="button" className="pw-button pw-button--primary" disabled={savingId !== null} onClick={() => resolve(resource)}>
                        {savingId === resource.id ? 'Resolving…' : 'Mark resolved'}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
            {(page > 1 || result.hasNext) && <nav className="mt-5 flex items-center gap-3" aria-label="Report pages">
              <button type="button" className="pw-button" disabled={page === 1 || savingId !== null} onClick={() => changePage(page - 1)}>Previous</button>
              <span>Page {page}</span>
              <button type="button" className="pw-button" disabled={!result.hasNext || savingId !== null} onClick={() => changePage(page + 1)}>Next</button>
            </nav>}
          </>
        )}
      </div>
      <Toast>{notice}</Toast>
    </main>
  );
}
