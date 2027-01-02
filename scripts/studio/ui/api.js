// The studio server's HTTP API, exactly as scripts/studio/server.mjs serves it. Every call
// returns { status, body } and never throws on an HTTP error; the caller decides what a 409 or 422
// means. A call throws only when the server cannot be reached (the page then shows it disconnected).

async function call(method, path, body) {
  const init = { method, cache: 'no-store', headers: {} };
  if (body !== undefined) { init.headers['content-type'] = 'application/json'; init.body = JSON.stringify(body); }
  const r = await fetch(path, init);
  let json = null;
  try { json = await r.json(); } catch { /* an empty or non-JSON answer */ }
  return { status: r.status, body: json };
}

export const getPiece = () => call('GET', '/api/piece');
/** Every animation there is, with its labels: { labels, entries, layouts }. */
export const getLibrary = async () => { const r = await call('GET', '/api/library'); if (r.status !== 200) throw new Error(r.body?.reason ?? r.body?.error ?? `status ${r.status}`); return r.body; };
export const postEdit = ({ version, edits, label }) => call('POST', '/api/edit', { version, edits, ...(label ? { label: label.slice(0, 200) } : {}) });
/** Undo by receipt: refused with 409 `changed` once the file is not that receipt's result. */
export const postUndo = (receipt) => call('POST', '/api/undo', { receipt });
export const putSelection = ({ path, t, format }) => call('PUT', '/api/selection', { path, t, format });
export const postCheck = (format) => call('POST', '/api/check', { format });
/** Export (gate, render, sound): 202 when started; progress arrives as `export` events (listen's onExport). */
export const postExport = ({ formats, force, sound }) => call('POST', '/api/export', { formats, force: Boolean(force), sound: Boolean(sound) });
export const getExport = () => call('GET', '/api/export');
/** The sound made for the piece: { url, stale } (stale: the story changed after it), or null. */
export const getSound = () => call('GET', '/api/sound');
export const cancelExport = () => call('POST', '/api/export/cancel', {});
/** The scored review of the piece for `format`, from the two reports on disk now. */
export const getScore = (format) => call('GET', `/api/score?format=${encodeURIComponent(format)}`);
/** The piece's versions, newest first, and what no version holds yet. */
export const getVersions = () => call('GET', '/api/versions');
/** Save the piece as its next version: 422 `refused` without a title or a request. */
export const postVersion = ({ title, notes, closes = [] }) => call('POST', '/api/versions', { title, notes, closes });
/** Bring a version back as a new one: 409 `unsaved` (with the changes) or `exporting`; nothing is touched on a refusal. */
export const postRestore = (version) => call('POST', '/api/versions/restore', { version });
/** Comments on the film at an instant: every one, oldest first. */
export const getComments = () => call('GET', '/api/comments');
export const postComment = ({ t, format, text, strokes }) => call('POST', '/api/comments', { t, format, text, strokes });
/** Close a comment by hand (a version that answers it closes it through postVersion's `closes`). */
export const closeComment = (id) => call('POST', '/api/comments/close', { id });
export const getVersionDiff = (from, to) => call('GET', `/api/versions/diff?from=${from}&to=${to}`);

/** The piece's journal receipts (the server reads out/studio/journal.jsonl); [] when there is none. */
export async function getJournal() {
  try {
    const { status, body } = await call('GET', '/api/journal');
    return status === 200 && Array.isArray(body?.receipts) ? body.receipts.filter((x) => x && typeof x.id === 'string') : [];
  } catch { return []; }
}

/**
 * SSE: onChanged({ version, by, file, receipt? }) for every `changed`, onExport(event) for every `export`, onVersions({ latest }) for every `versions`, onHello({ version }) on every
 * (re)connect, onDown(reason|null) when the stream drops: null while the browser reconnects by itself,
 * else the server's reason for refusing it (it is then retried every 5 s). Returns a closer.
 */
export function listen({ onChanged, onHello, onDown, onExport, onVersions, onComments }) {
  let es = null, retry = 0, closed = false;
  const open = () => {
    es = new EventSource('/api/events');
    es.addEventListener('changed', (e) => { try { onChanged(JSON.parse(e.data)); } catch { /* a malformed frame */ } });
    es.addEventListener('export', (e) => { try { onExport?.(JSON.parse(e.data)); } catch { /* a malformed frame */ } });
    es.addEventListener('comments', () => { try { onComments?.(); } catch { /* the page's own error */ } });
    es.addEventListener('versions', (e) => { try { onVersions?.(JSON.parse(e.data)); } catch { /* a malformed frame */ } });
    es.addEventListener('hello', (e) => { try { onHello(JSON.parse(e.data)); } catch { /* a malformed frame */ } });
    es.onerror = async () => {
      if (closed) return;
      if (es.readyState !== EventSource.CLOSED) { onDown(null); return; }
      // refused outright (no reconnect): ask why, then try again in a while
      let reason = 'the server refused the live connection';
      try {
        const ctl = new AbortController();
        const r = await fetch('/api/events', { cache: 'no-store', signal: ctl.signal });
        if (r.status !== 200) reason = (await r.json().catch(() => null))?.reason ?? `status ${r.status}`;
        ctl.abort();
      } catch { reason = null; }   // unreachable: the caller's probe says so
      onDown(reason ?? null);
      clearTimeout(retry);
      retry = setTimeout(() => { if (!closed) open(); }, 5000);
    };
  };
  open();
  return () => { closed = true; clearTimeout(retry); es?.close(); };
}

const done = async (r) => { const { status, body } = await r; if (status !== 200) throw new Error(body?.reason ?? body?.error ?? `status ${status}`); return body; };
/** What the person saved, outside every project, and the examples: { entries, unusable, examples }. These throw the server's reason. */
export const getSaved = () => done(call('GET', '/api/saved'));
/** Save { kind: 'animation', name, entry, settings } or { kind: 'sequence', name, scenes: [ids] }. */
export const postSaved = (entry) => done(call('POST', '/api/saved', entry));
export const removeSaved = (id) => done(call('POST', '/api/saved/remove', { id }));
export const importSaved = (text) => done(call('POST', '/api/saved/import', { text }));
export const getPictures = async () => (await done(call('GET', '/api/assets'))).pictures;
/** Copies a picture (a File) into the piece with where it is from: its path there. */
export async function postPicture(file, { licence, author = '', source = '' }) {
  const r = await fetch(`/api/asset?${new URLSearchParams({ name: file.name, licence, author, source })}`, { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file });
  return (await done(r.json().catch(() => null).then((body) => ({ status: r.status, body })))).asset;
}
