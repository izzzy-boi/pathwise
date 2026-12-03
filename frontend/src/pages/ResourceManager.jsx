import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../lib/api';

const trackStyles = [
  { id: 'frontend', name: 'Frontend', color: '#FF6F59' },
  { id: 'backend', name: 'Backend', color: '#35D0C0' },
  { id: 'mobile', name: 'Mobile', color: '#9B8CFF' },
  { id: 'qa', name: 'QA', color: '#FFB020' },
  { id: 'devops', name: 'DevOps', color: '#4DA3FF' },
];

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
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C8F135]';

const secondaryButton =
  `inline-flex min-h-12 items-center justify-center rounded-xl border border-[#6B7A94] px-4 text-sm font-semibold hover:bg-[#263043] disabled:opacity-40 ${focusClass}`;

const primaryButton =
  `inline-flex min-h-12 items-center justify-center rounded-xl bg-[#C8F135] px-5 text-sm font-bold text-[#0C1017] hover:bg-[#D5FA5A] ${focusClass}`;

const inputClass =
  `mt-2 min-h-14 w-full rounded-xl border-2 border-[#6B7A94] bg-[#0C1017] px-4 text-base text-[#F2EFE8] ${focusClass}`;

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
      className="max-w-xl rounded-2xl border border-[#263043] bg-[#151B26] p-5 sm:p-8"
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
          <p role="alert" className="text-sm text-[#FF6F59]">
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

  useEffect(() => {
    let active = true;

    Promise.all([api.get('/admin/tracks'), api.get('/admin/resources')])
      .then(([trackData, resourceData]) => {
        if (!active) return;
        const loadedTracks = trackData.tracks.map((track) => {
          const style = trackStyles.find((item) => item.name.toLowerCase() === track.name.toLowerCase());
          return { ...track, color: style?.color ?? '#C8F135', icon: style?.id };
        });
        setTracks(loadedTracks);
        setSelectedTrackId(loadedTracks[0]?.id ?? null);
        setResources(resourceData.resources);
      })
      .catch((failure) => {
        if (active) setLoadError(failure);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [attempt]);

  const selectedTrack = tracks.find((track) => track.id === selectedTrackId);
  const trackResources = resources.filter(
    (resource) => resource.trackId === selectedTrackId,
  );
  const hiddenCount = trackResources.filter((resource) => !resource.isActive).length;
  const visibleRows = draftOrder ?? trackResources;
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
  return (
    <main className="min-h-dvh bg-[#0C1017] text-[#F2EFE8] [color-scheme:dark]">
      <header className="border-b border-[#263043]">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-5 py-3 sm:px-10">
          <Link
            to="/"
            className={`flex min-h-12 items-center gap-3 rounded-md text-xl font-bold ${focusClass}`}
          >
            <svg aria-hidden="true" width="42" height="24" viewBox="0 0 42 24">
              <path
                d="M4 19 14 5 24 17 38 4"
                fill="none"
                stroke="#C8F135"
                strokeWidth="3"
              />
              <circle cx="4" cy="19" r="3.5" fill="#C8F135" />
              <circle cx="14" cy="5" r="3.5" fill="#C8F135" />
              <circle cx="38" cy="4" r="3.5" fill="#C8F135" />
            </svg>
            PathWise
          </Link>
          <span className="border-l border-[#263043] pl-4 text-sm text-[#A9B2C3]">
            <span className="rounded-md bg-[#C8F135] px-2 py-1 font-bold text-[#0C1017]">Admin</span>
          </span>
          <span className="text-sm font-medium">Resource Manager</span>
        </div>
      </header>

      <div className="mx-auto max-w-7xl lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside className="hidden border-r border-[#263043] px-5 py-8 lg:block">
          <h2 className="mb-5 text-xl font-bold">Career tracks</h2>
          <div role="group" aria-label="Career tracks" className="relative grid gap-2 before:absolute before:inset-y-6 before:left-[7px] before:w-px before:bg-[#6B7A94]">
            {tracks.map((track) => (
              <div key={track.id} className="relative flex items-center gap-3">
                <span aria-hidden="true" className="size-4 shrink-0 rounded-full border-2 border-[#0C1017]" style={{ backgroundColor: track.color }} />
                <button
                  type="button"
                  aria-pressed={track.id === selectedTrackId}
                  disabled={busy || isReordering || Boolean(formResource)}
                  onClick={() => {
                    setSelectedTrackId(track.id);
                    setNotice('');
                  }}
                  className={`flex min-h-12 flex-1 items-center gap-2 rounded-lg border px-2 text-sm font-semibold ${focusClass} ${track.id === selectedTrackId ? 'border-[#858E4E] bg-[#282D20] text-[#E1E9A7]' : 'border-transparent hover:bg-[#151B26]'}`}
                >
                  <TrackIcon track={track} />
                  {track.name}
                  <span className="ml-auto tabular-nums">{resources.filter((item) => item.trackId === track.id).length}</span>
                </button>
              </div>
            ))}
          </div>
        </aside>

        <div className="min-w-0 px-4 py-7 sm:px-8 lg:py-10">
        {error && <p role="alert" className="mb-4 text-[#FF8B78]">{error}</p>}
        {loading ? (
          <p role="status">Loading resources…</p>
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
        ) : formResource ? (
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
                <p className="hidden font-mono text-xs uppercase tracking-widest text-[#A9B2C3] lg:block">Resource Manager / {selectedTrack.name}</p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight sm:text-4xl">{selectedTrack.name} roadmap</h1>
                <p className="mt-2 text-sm text-[#A9B2C3]">{trackResources.length - hiddenCount} visible · {hiddenCount} hidden</p>
              </div>
              <div className="mt-4 lg:hidden">
                <label htmlFor="admin-track" className="text-sm text-[#A9B2C3]">Track</label>
                <div className="relative mt-1">
                  <div className="pointer-events-none absolute inset-y-0 left-3 flex items-center"><TrackIcon track={selectedTrack} /></div>
                  <select
                    id="admin-track"
                    value={selectedTrackId}
                    disabled={busy || isReordering}
                    onChange={(event) => {
                      setSelectedTrackId(Number(event.target.value));
                      setNotice('');
                    }}
                    className={`min-h-12 w-full rounded-lg border border-[#6B7A94] bg-[#151B26] pl-11 pr-3 ${focusClass}`}
                  >
                    {tracks.map((track) => <option key={track.id} value={track.id}>{track.name} ({resources.filter((item) => item.trackId === track.id).length})</option>)}
                  </select>
                </div>
              </div>
              {!isReordering && (
                <div className="mt-4 flex flex-wrap gap-2 lg:mt-0 lg:shrink-0">
                  <button type="button" disabled={busy} onClick={openAddForm} className={primaryButton}>+ Add resource</button>
                  <button
                    type="button"
                    disabled={busy || trackResources.length < 2}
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
              <p className="mt-1 text-sm text-[#A9B2C3]">
                {isReordering ? 'Use the arrows to move resources, then save the order.' : `Manage the resources and order for the ${selectedTrack.name} track.`}
              </p>
              <p role="status" className={notice ? 'mt-4 text-sm text-[#C8F135]' : 'sr-only'}>
                {notice}
              </p>

              {visibleRows.length === 0 ? (
                <p className="mt-4 rounded-xl border border-[#263043] bg-[#151B26] p-5 text-[#A9B2C3]">
                  No resources in this track yet.
                </p>
              ) : (
                <div className="mt-4 overflow-hidden rounded-xl border border-[#364154] bg-[#111722]">
                  <div aria-hidden="true" className="hidden grid-cols-[2rem_minmax(0,1fr)_6rem_6rem_8rem] gap-4 border-b border-[#364154] bg-[#151B26] px-5 py-3 font-mono text-xs uppercase tracking-wide text-[#A9B2C3] lg:grid">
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
                    >
                      {index < visibleRows.length - 1 && (
                        <span
                          aria-hidden="true"
                          className="absolute top-9 -bottom-5 left-4 w-0.5 -translate-x-1/2 bg-(--track-color)"
                        />
                      )}
                      <span
                        aria-hidden="true"
                        className={`relative mt-5 grid size-8 place-items-center rounded-full font-mono text-xs font-bold ${!resource.isActive ? "border-2 border-dashed border-(--track-color) bg-[#111722] text-(--track-color)" : "bg-(--track-color) text-[#0C1017]"}`}
                      >
                        {String(index + 1).padStart(2, '0')}
                      </span>

                      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 border-b border-[#263043] py-4 group-last:border-b-0 lg:grid-cols-[minmax(0,1fr)_6rem_6rem_8rem] lg:gap-4">
                        <div className="min-w-0">
                          <h3 className={`break-words font-semibold ${!resource.isActive ? 'text-[#A9B2C3]' : ''}`}>
                            {resource.title}
                          </h3>
                          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-sm text-[#A9B2C3]">
                            <a
                              href={resource.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="break-words underline hover:text-[#C8F135]"
                            >
                              {new URL(resource.url).hostname}
                            </a>
                            <span>{resource.level?.toLowerCase()}</span>
                            {resource.estMinutes && <span>{resource.estMinutes} min</span>}
                            {resource._count?.linkReports > 0 && (
                              <span>{resource._count.linkReports} broken-link report(s)</span>
                            )}
                          </div>
                        </div>

                        <span className="col-start-1 row-start-2 w-fit rounded-md border border-[#364154] px-2 py-1 text-xs text-[#A9B2C3] lg:col-start-2 lg:row-start-1">
                          {resourceTypes[resource.type]}
                        </span>
                        <span className="col-start-2 row-start-2 text-xs lg:col-start-3 lg:row-start-1 lg:text-sm">
                          {!resource.isActive ? 'Hidden' : <><span aria-hidden="true" className="mr-1 text-[#C8F135]">✓</span>Visible</>}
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
                              disabled={busy} onClick={() => toggleVisibility(resource)}
                            >
                              {!resource.isActive ? 'Show' : 'Hide'}
                            </button>
                          </div>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
                </div>
              )}

              {isReordering && (
                <div className="sticky bottom-0 mt-6 flex justify-end gap-3 border-t border-[#263043] bg-[#0C1017] py-4">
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
