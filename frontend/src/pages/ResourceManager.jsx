import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Toast } from '../components/Feedback';
import { useMotionPreference } from '../hooks/useMotionPreference';
import { httpLink } from '../lib/roadmap';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import PathWiseLoading from '../components/PathWiseLoading';
import ThemeToggle from '../components/ThemeToggle';
import { PathWiseBrand, RouteArtwork } from '../components/PathWiseBrand';

import { getTrackStyle } from '../careerTracks';

const trackIcons = {
  frontend: 'M3 5h18v14H3z M3 9h18 M9 12l-2 2 2 2 M15 12l2 2-2 2',
  backend: 'M4 4h16v6H4z M4 14h16v6H4z M7 7h1 M7 17h1 M12 7h5 M12 17h5',
  mobile: 'M7 2h10v20H7z M10 6h1 M13 6h1 M10 10h1 M13 10h1 M11 18h2',
  qa: 'M8 5H5v16h14V5h-3 M8 3h8v4H8z M8 14l3 3 5-6',
  devops: 'M6 13a4 4 0 1 1 2-7 5 5 0 0 1 9 1 3 3 0 1 1 1 6z M12 13v7 M5 21v-3h14v3',
};

function TrackIcon({ track }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6 shrink-0" style={{ color: track.color }}>
      <path d={trackIcons[track.icon] ?? trackIcons.frontend} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
const resourceTypes = {
  ARTICLE: 'Article',
  VIDEO: 'Video',
  TASK: 'Task',
  PROJECT: 'Project',
};

const focusClass =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent-text)';

const secondaryButton =
  `inline-flex min-h-12 items-center justify-center rounded-xl border border-(--control-line) px-4 text-sm font-semibold hover:bg-(--inset) disabled:opacity-40 ${focusClass}`;

const primaryButton =
  `inline-flex min-h-12 items-center justify-center rounded-xl bg-(--accent) px-5 text-sm font-bold text-(--action-ink) hover:bg-(--accent-hover) ${focusClass}`;

const inputClass =
  `mt-2 min-h-14 w-full rounded-xl border-2 border-(--control-line) bg-(--canvas) px-4 text-base text-(--ink) ${focusClass}`;

function ResourceForm({ resource, tracks, onSave, onCancel, busy }) {
  const [error, setError] = useState('');
  const isEditing = Boolean(resource.id);

  function handleSubmit(event) {
    event.preventDefault();

    const fields = new FormData(event.currentTarget);
    const title = String(fields.get('title')).trim();
    const url = String(fields.get('url')).trim();
    const trackId = isEditing ? resource.trackId : fields.get('trackId');
    const type = fields.get('type');
    const level = fields.get('level');
    const estMinutes = fields.get('estMinutes');

    if (title.length < 3 || title.length > 200) {
      setError('Title must be 3 to 200 characters.');
      return;
    }

    try {
      const parsedUrl = new URL(url);

      if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        setError('Enter a full URL starting with http:// or https://.');
        return;
      }
    } catch {
      setError('Enter a full URL starting with http:// or https://.');
      return;
    }

    onSave({
      ...resource,
      title,
      url,
      trackId: Number(trackId),
      type,
      level,
      estMinutes: estMinutes ? Number(estMinutes) : null,
    });
  }

  return (
    <section
      aria-labelledby="resource-form-heading"
      className="max-w-xl rounded-2xl border border-(--line) bg-(--panel) p-5 sm:p-8"
    >
      <button type="button" onClick={onCancel} className={secondaryButton}>
        ← Back to resources
      </button>

      <h1 id="resource-form-heading" className="mt-6 text-3xl font-bold">
        {isEditing ? 'Edit resource' : 'Add resource'}
      </h1>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div>
          <label htmlFor="resource-title" className="block text-sm font-semibold">
            Title
          </label>
          <input
            id="resource-title"
            name="title"
            defaultValue={resource.title}
            maxLength={200}
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="resource-track" className="block text-sm font-semibold">
            Track
          </label>
          <select
            id="resource-track"
            name="trackId"
            defaultValue={resource.trackId}
            disabled={isEditing}
            className={inputClass}
          >
            {tracks.map((track) => (
              <option key={track.id} value={track.id}>
                {track.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="resource-type" className="block text-sm font-semibold">
            Resource type
          </label>
          <select
            id="resource-type"
            name="type"
            defaultValue={resource.type}
            className={inputClass}
          >
            {Object.entries(resourceTypes).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="resource-url" className="block text-sm font-semibold">
            Resource URL
          </label>
          <input
            id="resource-url"
            name="url"
            type="url"
            defaultValue={resource.url}
            placeholder="https://example.com/resource"
            required
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="resource-level" className="block text-sm font-semibold">
            Level
          </label>
          <select
            id="resource-level"
            name="level"
            defaultValue={resource.level || 'BEGINNER'}
            className={inputClass}
          >
            <option value="BEGINNER">Beginner</option>
            <option value="INTERMEDIATE">Intermediate</option>
            <option value="ADVANCED">Advanced</option>
          </select>
        </div>

        <div>
          <label htmlFor="resource-minutes" className="block text-sm font-semibold">
            Estimated minutes
          </label>
          <input
            id="resource-minutes"
            name="estMinutes"
            type="number"
            min="1"
            max="1000"
            defaultValue={resource.estMinutes ?? ''}
            className={inputClass}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-(--danger)">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className={`${primaryButton} w-full`}>
          {isEditing ? 'Save changes' : 'Save resource'}
        </button>
      </form>
    </section>
  );
}

export default function ResourceManager() {
  const [searchParams] = useSearchParams();
  const requestedResource = Number(searchParams.get('resource'));
  const reduced = useMotionPreference();
  const [resources, setResources] = useState([]);
  const [tracks, setTracks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [selectedTrackId, setSelectedTrackId] = useState(null);
  const [formResource, setFormResource] = useState(null);
  const [draftOrder, setDraftOrder] = useState(null);
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [draggingId, setDraggingId] = useState(null);

  useEffect(() => {
    let active = true;

    Promise.all([api.get('/admin/tracks'), api.get('/admin/resources')])
      .then(([trackData, resourceData]) => {
        if (!active) return;
        const loadedTracks = trackData.tracks.map((track) => {
          const style = getTrackStyle(track.name);
          return { ...track, color: style?.color ?? '#C8F135', icon: style?.id };
        });
        setTracks(loadedTracks);
        const toEdit = resourceData.resources.find(({ id }) => id === requestedResource);
        setSelectedTrackId(toEdit?.trackId ?? loadedTracks[0]?.id ?? null);
        setFormResource(toEdit ?? null);
        setResources(resourceData.resources);
      })
      .catch((failure) => {
        if (active) setLoadError(failure);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [attempt, requestedResource]);

  const selectedTrack = tracks.find((track) => track.id === selectedTrackId);
  const trackResources = resources.filter(
    (resource) => resource.trackId === selectedTrackId,
  );
  const hiddenCount = trackResources.filter((resource) => !resource.isActive).length;
  const visibleRows = draftOrder ?? trackResources.filter((resource) =>
    `${resource.title} ${resource.type} ${resource.url}`.toLowerCase().includes(query.trim().toLowerCase()));
  const isReordering = draftOrder !== null;

  function openAddForm() {
    setNotice('');
    setFormResource({
      trackId: selectedTrackId,
      title: '',
      type: 'ARTICLE',
      url: '',
      isActive: true,
    });
  }

  async function mutate(operation) {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await operation();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function saveResource({ id, trackId, title, url, type, level, estMinutes }) {
    return mutate(async () => {
      const fields = { title, url, type, level, estMinutes };
      const { resource } = id
        ? await api.put(`/admin/resources/${id}`, fields)
        : await api.post('/admin/resources', { ...fields, trackId });
      setResources((current) => id
        ? current.map((item) => item.id === id ? resource : item)
        : [...current, resource]);
      setSelectedTrackId(resource.trackId);
      setFormResource(null);
      setNotice(id ? 'Changes saved.' : 'Resource added.');
    });
  }

  function toggleVisibility(resource) {
    return mutate(async () => {
      const result = await api.patch(`/admin/resources/${resource.id}/visibility`, { isActive: !resource.isActive });
      setResources((current) => current.map((item) => item.id === resource.id ? result.resource : item));
      setNotice(result.resource.isActive ? 'Resource shown.' : 'Resource hidden.');
    });
  }
  function moveResource(index, direction) {
    setDraftOrder((current) => {
      const destination = index + direction;
      if (destination < 0 || destination >= current.length) return current;

      const next = [...current];
      const [resource] = next.splice(index, 1);
      next.splice(destination, 0, resource);
      return next;
    });
  }

  function saveOrder() {
    return mutate(async () => {
      const result = await api.put(`/admin/tracks/${selectedTrackId}/resources/order`, {
        ids: draftOrder.map((resource) => resource.id),
      });
      setResources((current) => [...current.filter((item) => item.trackId !== selectedTrackId), ...result.resources]);
      setDraftOrder(null);
      setNotice('Resource order saved.');
    });
  }
  function dropResource(targetId) {
    if (busy || draggingId == null || draggingId === targetId) return;
    setDraftOrder((current) => {
      const from = current.findIndex((resource) => resource.id === draggingId);
      const to = current.findIndex((resource) => resource.id === targetId);
      if (from === -1 || to === -1) return current;
      const next = [...current];
      const [removed] = next.splice(from, 1);
      next.splice(to, 0, removed);
      return next;
    });
    setDraggingId(null);
  }
  return (
    <main className="min-h-dvh bg-(--canvas) text-(--ink)">
      <header className="border-b border-(--line)">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3 px-5 py-3 sm:px-10">
          <PathWiseBrand />
          <span className="border-l border-(--line) pl-4 text-sm text-(--muted)">
            <span className="rounded-md bg-(--accent) px-2 py-1 font-bold text-(--action-ink)">Admin</span>
          </span>
          <span className="text-sm font-medium">Resource Manager</span>
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Link className={secondaryButton} to="/admin/link-reports">Broken link reports</Link>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden self-start border-r border-(--line) px-5 py-8 lg:sticky lg:top-0 lg:block lg:max-h-dvh lg:overflow-y-auto">
          <h2 className="mb-5 text-xl font-bold">Career tracks</h2>
          <div role="group" aria-label="Career tracks" className="relative grid gap-2 before:absolute before:inset-y-6 before:left-[7px] before:w-px before:bg-(--control-line)">
            {tracks.map((track) => (
              <div key={track.id} className="relative flex items-center gap-3">
                <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-2 border-(--canvas)" style={{ backgroundColor: track.color }} />
                <button
                  type="button"
                  aria-pressed={track.id === selectedTrackId}
                  disabled={busy || isReordering || Boolean(formResource)}
                  onClick={() => {
                    setSelectedTrackId(track.id);
                    setNotice('');
                  }}
                  className={`flex min-h-12 flex-1 items-center gap-2 rounded-lg border px-2 text-sm font-semibold ${focusClass} ${track.id === selectedTrackId ? 'border-(--accent-text) bg-(--selected) text-(--selected-ink)' : 'border-transparent hover:bg-(--panel)'}`}
                >
                  <TrackIcon track={track} />
                  {track.name}
                  <span className="ml-auto tabular-nums">{resources.filter((item) => item.trackId === track.id).length}</span>
                </button>
              </div>
            ))}
          </div>
        </aside>

        <div className="auth-panel min-w-0 px-4 py-7 sm:px-8 lg:py-10">
        <RouteArtwork className="panel-route" />
        {error && <p role="alert" className="mb-4 text-(--danger)">{error}</p>}
        {loading ? (
          <PathWiseLoading>Loading resources…</PathWiseLoading>
        ) : loadError ? (
          <div className="space-y-4">
            <p role="alert">{loadError.status === 401 ? 'Log in with an admin account to manage resources.' : loadError.status === 403 ? 'This account does not have admin access.' : loadError.message}</p>
            {loadError.status === 401 || loadError.status === 403 ? (
              <Link to="/login" className={primaryButton}>Log in</Link>
            ) : (
              <button type="button" className={secondaryButton} onClick={() => {
                setLoadError(null);
                setLoading(true);
                setAttempt((current) => current + 1);
              }}>Retry</button>
            )}
          </div>
        ) : !selectedTrack ? (
          <p>No tracks are available.</p>
        ) : formResource && !formResource.id ? (
          <ResourceForm
            resource={formResource}
            tracks={tracks}
            busy={busy}
            onSave={saveResource}
            onCancel={() => { if (!busy) { setFormResource(null); setError(''); } }}
          />
        ) : (
          <>
            <div className="gap-x-4 lg:flex lg:items-center lg:justify-between">
              <div>
                <p className="hidden font-mono text-xs uppercase tracking-widest text-(--muted) lg:block">Resource Manager / {selectedTrack.name}</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{selectedTrack.name} roadmap</h1>
                <p className="mt-2 text-sm text-(--muted)">{trackResources.length - hiddenCount} visible · {hiddenCount} hidden</p>
              </div>
              <div className="mt-4 lg:hidden">
                <label htmlFor="admin-track" className="text-sm text-(--muted)">Track</label>
                <div className="relative mt-1">
                  <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center"><TrackIcon track={selectedTrack} /></div>
                  <select
                    id="admin-track"
                    value={selectedTrackId}
                    disabled={busy || isReordering || Boolean(formResource)}
                    onChange={(event) => {
                      setSelectedTrackId(Number(event.target.value));
                      setNotice('');
                    }}
                    className={`min-h-12 w-full rounded-lg border border-(--control-line) bg-(--panel) pl-11 pr-3 ${focusClass}`}
                  >
                    {tracks.map((track) => <option key={track.id} value={track.id}>{track.name} ({resources.filter((item) => item.trackId === track.id).length})</option>)}
                  </select>
                </div>
              </div>
              {!isReordering && (
                <div className="mt-4 flex flex-wrap gap-2 lg:mt-0 lg:shrink-0">
                  <button type="button" disabled={busy || Boolean(formResource)} onClick={openAddForm} className={primaryButton}>+ Add resource</button>
                  <button
                    type="button"
                    disabled={busy || Boolean(formResource) || trackResources.length < 2}
                    className={secondaryButton}
                    onClick={() => {
                      setNotice('');
                      setDraftOrder([...trackResources]);
                    }}
                  >
                    <span aria-hidden="true" className="mr-2">↕</span>Reorder
                  </button>
                </div>
              )}
            </div>

            <section aria-labelledby="selected-track" className="mt-7">
              <h2 id="selected-track" className="text-xl font-bold">{isReordering ? 'Reorder resources' : 'Route editor'}</h2>
              <p className="mt-1 text-sm text-(--muted)">
                {isReordering ? 'Drag a row or use the arrows, then save the order.' : `Manage the resources and order for the ${selectedTrack.name} track.`}
              </p>
              <Toast>{notice}</Toast>
              {!isReordering && <label className="sticky top-0 z-10 mt-4 block rounded-xl bg-(--canvas) py-2">
                <span className="sr-only">Filter resources</span>
                <input type="search" value={query} onChange={(event) => setQuery(event.target.value)}
                  placeholder="Filter resources" className={inputClass} disabled={Boolean(formResource)} />
              </label>}

              {visibleRows.length === 0 ? (
                <p className="mt-4 rounded-xl border border-(--line) bg-(--panel) p-5 text-(--muted)">
                  {trackResources.length ? 'No resources match your search.' : 'No resources in this track yet.'}
                </p>
              ) : (
                <div className="mt-4 overflow-hidden rounded-xl border border-(--line) bg-(--inset)">
                  <div aria-hidden="true" className="hidden grid-cols-[2rem_minmax(0,1fr)_6rem_6rem_8rem] gap-4 border-b border-(--line) bg-(--panel) px-5 py-3 font-mono text-xs uppercase tracking-wide text-(--muted) lg:grid">
                    <span>#</span>
                    <span>Resource</span>
                    <span>Type</span>
                    <span>Visibility</span>
                    <span>Actions</span>
                  </div>
                <ol className="px-3 sm:px-5" style={{ '--track-color': selectedTrack.color }}>
                  {visibleRows.map((resource, index) => (
                    <li
                      key={resource.id}
                      className="group relative grid grid-cols-[2rem_minmax(0,1fr)] gap-4"
                      draggable={isReordering && !busy}
                      onDragStart={(event) => {
                        if (!isReordering || busy) return;
                        event.dataTransfer.effectAllowed = 'move';
                        event.dataTransfer.setData('text/plain', String(resource.id));
                        setDraggingId(resource.id);
                      }}
                      onDragEnd={() => setDraggingId(null)}
                      onDragOver={(event) => { if (isReordering && draggingId != null) event.preventDefault(); }}
                      onDrop={(event) => {
                        if (!isReordering) return;
                        event.preventDefault();
                        dropResource(resource.id);
                      }}
                    >
                      {index < visibleRows.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="absolute top-9 -bottom-5 left-4 w-0.5 -translate-x-1/2 bg-(--track-color)"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className={`relative mt-5 grid size-8 place-items-center rounded-full font-mono text-xs font-bold ${!resource.isActive ? "border-2 border-dashed border-(--track-color) bg-(--inset) text-(--muted)" : "bg-(--track-color) text-(--action-ink)"}`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-(--line) py-4 group-last:border-b-0 lg:grid-cols-[minmax(0,1fr)_6rem_6rem_8rem] lg:gap-4">
                        <div className="min-w-0">
                          <h3 className={`break-words font-semibold ${!resource.isActive ? 'text-(--muted)' : ''}`}>
                            {resource.title}
                          </h3>
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-(--muted)">
                            {httpLink(resource.url) && <a
                              href={httpLink(resource.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="min-w-0 [overflow-wrap:anywhere] underline hover:text-(--accent-text)"
                            >
                              {new URL(resource.url).hostname}
                            </a>}
                            <span>{resource.level?.toLowerCase()}</span>
                            {resource.estMinutes && <span>{resource.estMinutes} min</span>}
                            {resource._count?.linkReports > 0 && (
                              <span>{resource._count.linkReports} broken-link report(s)</span>
                            )}
                          </div>
                        </div>

                        <span className="col-start-1 row-start-2 w-fit rounded-md border border-(--line) px-2 py-1 text-xs text-(--muted) lg:col-start-2 lg:row-start-1">
                          {resourceTypes[resource.type]}
                        </span>
                        <span className="col-start-2 row-start-2 text-xs lg:col-start-3 lg:row-start-1 lg:text-sm">
                          {!resource.isActive ? 'Hidden' : <><span aria-hidden="true" className="mr-1 text-(--accent-text)">✓</span>Visible</>}
                        </span>
                        {isReordering ? (
                          <div className="col-start-2 row-start-1 flex justify-end gap-2 lg:col-start-4">
                            <button
                              type="button"
                              aria-label={`Move ${resource.title} up`}
                              disabled={busy || index === 0}
                              onClick={() => moveResource(index, -1)}
                              className={`${secondaryButton} min-w-12`}
                            >
                              ↑
                            </button>
                            <button
                              type="button"
                              aria-label={`Move ${resource.title} down`}
                              disabled={busy || index === visibleRows.length - 1}
                              onClick={() => moveResource(index, 1)}
                              className={`${secondaryButton} min-w-12`}
                            >
                              ↓
                            </button>
                          </div>
                        ) : (
                          <div className="col-start-2 row-start-1 flex justify-end gap-2 lg:col-start-4">
                            <button
                              type="button"
                              className={`${secondaryButton} px-2 lg:px-3`}
                              disabled={busy || Boolean(formResource)}
                              aria-expanded={formResource?.id === resource.id}
                              onClick={() => {
                                setNotice('');
                                setFormResource(resource);
                              }}
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              className={`${secondaryButton} px-2 lg:px-3`}
                              disabled={busy || Boolean(formResource)} onClick={() => toggleVisibility(resource)}
                            >
                              {!resource.isActive ? 'Show' : 'Hide'}
                            </button>
                          </div>
                        )}
                      </div>
                      <AnimatePresence initial={false}>
                        {formResource?.id === resource.id && (
                          <motion.div className="col-span-full mb-4 min-w-0"
                            initial={reduced ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}
                            exit={reduced ? undefined : { opacity: 0, y: -6 }}>
                            <ResourceForm resource={formResource} tracks={tracks} busy={busy} onSave={saveResource}
                              onCancel={() => { setFormResource(null); setError(''); }} />
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  ))}
                </ol>
                </div>
              )}

              {isReordering && (
                <div className="sticky bottom-0 mt-6 flex justify-end gap-3 border-t border-(--line) bg-(--canvas) py-4">
                  <button
                    type="button"
                    disabled={busy} onClick={() => { setDraftOrder(null); setError(''); }}
                    className={secondaryButton}
                  >
                    Cancel
                  </button>
                  <button type="button" disabled={busy} onClick={saveOrder} className={primaryButton}>
                    Save order
                  </button>
                </div>
              )}
            </section>
          </>
        )}
        </div>
      </div>
    </main>
  );
}
