'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { isUuid, validReviewPath } from '@/lib/inputs';
import type { PinLocation, ReviewPin } from '@/lib/review-types';

const storageKey = 'garage-remade-review';
const clamp = (value: number) => Math.max(0, Math.min(1, value));

type Point = { id: string; left: number; top: number; index: number };
type ActiveStatus = 'loading' | 'ready' | 'error';

function findAnchor(anchor: string) {
  return document.querySelector<HTMLElement>(`[data-review-anchor="${CSS.escape(anchor)}"]`);
}

function bounds(anchor: string) {
  return (findAnchor(anchor) ?? findAnchor('page') ?? document.body).getBoundingClientRect();
}

function preferences() {
  const query = new URLSearchParams(location.search);
  const openRequested = query.get('review') === 'on';
  const target = query.get('pin');
  if (openRequested || target) {
    const updated = new URL(location.href);
    updated.searchParams.delete('review');
    updated.searchParams.delete('pin');
    history.replaceState(history.state, '', updated.href);
  }
  let enabled = openRequested;
  try {
    if (openRequested) localStorage.setItem(storageKey, 'on');
    enabled ||= localStorage.getItem(storageKey) === 'on';
  } catch { /* Storage is optional for the current page. */ }
  return { enabled, target: isUuid(target) ? target : null };
}

export function ReviewLayer() {
  const [enabled, setEnabled] = useState(false);
  const [status, setStatus] = useState<ActiveStatus>('loading');
  const [path, setPath] = useState('');
  const [pins, setPins] = useState<ReviewPin[]>([]);
  const [positions, setPositions] = useState<Point[]>([]);
  const [showPanel, setShowPanel] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [draft, setDraft] = useState<PinLocation | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [section, setSection] = useState('page');
  const [targets, setTargets] = useState<{ id: string; label: string }[]>([]);
  const [showResolved, setShowResolved] = useState(false);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const viaLink = useRef<string | null>(null);
  const noteBox = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const current = location.pathname;
    if (!validReviewPath(current)) return;
    const pref = preferences();
    if (!pref.enabled) return;
    if (pref.target) viaLink.current = pref.target;
    setPath(current);
    setEnabled(true);
    setTargets(Array.from(document.querySelectorAll<HTMLElement>('[data-review-anchor]'), (node) => ({
      id: node.dataset.reviewAnchor!, label: node.dataset.reviewLabel ?? node.dataset.reviewAnchor!,
    })));
  }, []);

  useEffect(() => {
    if (!enabled || !path) return;
    const controller = new AbortController();
    (async () => {
      try {
        const response = await fetch(`/api/review?path=${encodeURIComponent(path)}`, { cache: 'no-store', signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? 'The review service is unavailable.');
        setPins(result.pins);
        setStatus('ready');
        const linked = (result.pins as ReviewPin[]).find((pin) => pin.id === viaLink.current);
        if (linked) {
          setSelected(linked.id);
          setShowPanel(true);
          setShowResolved(Boolean(linked.resolved_at));
          findAnchor(linked.anchor)?.scrollIntoView({ block: 'center' });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setStatus('error');
          setMessage(error instanceof Error ? error.message : 'The review service is unavailable.');
        }
      }
    })();
    return () => controller.abort();
  }, [enabled, path]);

  useEffect(() => {
    if (!enabled || status !== 'ready') return;
    let frame = 0;
    function update() {
      frame = 0;
      setPositions(pins.flatMap((pin, index) => {
        if (pin.resolved_at && !showResolved) return [];
        const rect = bounds(pin.anchor);
        const top = rect.top + pin.y * rect.height;
        if (top < 0 || top > innerHeight) return [];
        const left = Math.max(17, Math.min(innerWidth - 17, rect.left + pin.x * rect.width));
        return [{ id: pin.id, top, left, index: index + 1 }];
      }));
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    const observer = new ResizeObserver(schedule);
    observer.observe(document.body);
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, { passive: true, capture: true });
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [enabled, status, pins, showResolved]);

  useEffect(() => {
    if (!placing) return;
    function pinClick(event: MouseEvent) {
      if (!(event.target instanceof Element) || event.detail === 0 || event.target.closest('[data-review-ui]')) return;
      event.preventDefault();
      event.stopPropagation();
      const anchor = (event.target.closest<HTMLElement>('[data-review-anchor]')?.dataset.reviewAnchor ?? 'page');
      const rect = bounds(anchor);
      setDraft({ anchor, x: clamp((event.clientX - rect.left) / Math.max(1, rect.width)), y: clamp((event.clientY - rect.top) / Math.max(1, rect.height)) });
      setPlacing(false);
      setShowPanel(true);
    }
    function stopOnEscape(event: KeyboardEvent) { if (event.key === 'Escape') setPlacing(false); }
    document.addEventListener('click', pinClick, true);
    document.addEventListener('keydown', stopOnEscape);
    document.body.classList.add('review-placing');
    return () => {
      document.removeEventListener('click', pinClick, true);
      document.removeEventListener('keydown', stopOnEscape);
      document.body.classList.remove('review-placing');
    };
  }, [placing]);

  useEffect(() => { if (draft) noteBox.current?.focus(); }, [draft]);

  function stop() {
    try { localStorage.removeItem(storageKey); } catch { /* The current view is still closed. */ }
    setEnabled(false);
    setPlacing(false);
    setDraft(null);
    setPins([]);
  }

  function choose(pin: ReviewPin) {
    setSelected(pin.id);
    setShowPanel(true);
    findAnchor(pin.anchor)?.scrollIntoView({ block: 'center' });
  }

  async function changePin(method: 'POST' | 'PATCH', note: object) {
    if (busy) return null;
    setBusy(true);
    setMessage('');
    try {
      const response = await fetch('/api/review', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(note) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? 'Could not save this change.');
      return result.pin as ReviewPin;
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save this change.');
      return null;
    } finally { setBusy(false); }
  }

  async function saveNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft) return;
    const body = new FormData(event.currentTarget).get('comment');
    const pin = await changePin('POST', { ...draft, body, path });
    if (pin) {
      setPins((list) => [...list, pin]);
      setDraft(null);
      setSelected(pin.id);
      setMessage('Comment pinned.');
    }
  }

  async function resolve(pin: ReviewPin) {
    const updated = await changePin('PATCH', { id: pin.id, resolved: !pin.resolved_at });
    if (updated) {
      setPins((list) => list.map((item) => item.id === pin.id ? updated : item));
      if (updated.resolved_at && !showResolved) setSelected(null);
      setMessage(updated.resolved_at ? 'Comment resolved.' : 'Comment reopened.');
    }
  }

  if (!enabled) return null;
  const open = pins.filter((pin) => !pin.resolved_at).length;
  return (
    <div className="review-ui" data-review-ui>
      {status === 'ready' && !placing && positions.map(({ id, left, top, index }) => (
        <button className="review-pin" type="button" key={id} style={{ left, top }} aria-label={`Open comment ${index}`}
          onClick={() => { setSelected(id); setShowPanel(true); }}>{index}</button>
      ))}
      {status === 'ready' && showPanel && <aside className="review-panel gr-card gr-stack" aria-label="Comments on this page">
        <div className="review-heading gr-row"><h2>Page comments</h2><button className="review-link" type="button" onClick={() => setShowPanel(false)}>Close</button></div>
        {!draft && <div className="gr-field"><label htmlFor="review-target">Choose a section to annotate</label>
          <select id="review-target" value={section} onChange={(event) => setSection(event.target.value)}>{targets.map(({ id, label }) => <option value={id} key={id}>{label}</option>)}</select>
          <button type="button" className="gr-button gr-button--secondary" onClick={() => { setPlacing(false); setDraft({ anchor: section, x: 0.5, y: 0.3 }); }}>Add comment to section</button>
        </div>}
        {draft && <form className="gr-stack" onSubmit={saveNote}>
          <div className="gr-field"><label htmlFor="review-note">Comment · {targets.find(({ id }) => id === draft.anchor)?.label ?? 'Page'}</label><textarea id="review-note" ref={noteBox} name="comment" maxLength={1600} required rows={4} /></div>
          <div className="gr-row"><button className="gr-button" type="submit" disabled={busy}>Pin comment</button><button className="review-link" type="button" disabled={busy} onClick={() => setDraft(null)}>Cancel</button></div>
        </form>}
        <p className="gr-meta" role="status">{message}</p>
        <label className="gr-row gr-meta"><input type="checkbox" checked={showResolved} onChange={(event) => setShowResolved(event.target.checked)} /> Show resolved</label>
        {!open && !showResolved && <p className="gr-meta">No open comments on this page.</p>}
        <ol className="review-list">
          {pins.map((pin, index) => (pin.resolved_at && !showResolved ? null : <li key={pin.id} className={selected === pin.id ? 'review-selected' : undefined}>
            <button className="review-link" type="button" onClick={() => choose(pin)}>Comment {index + 1} · {pin.anchor}</button>
            <p>{pin.body}</p>
            <button className="review-link gr-meta" type="button" disabled={busy} onClick={() => void resolve(pin)}>{pin.resolved_at ? 'Reopen' : 'Resolve'}</button>
          </li>))}
        </ol>
      </aside>}
      <div className="review-toolbar gr-row" aria-label="Site review">
        {status === 'ready' && <>
          <button className="gr-button" type="button" aria-pressed={placing} onClick={() => { setPlacing((value) => !value); setShowPanel(false); setDraft(null); }}>{placing ? 'Cancel pin' : 'Add pin'}</button>
          <button className="review-link" type="button" aria-expanded={showPanel} onClick={() => { setShowPanel((value) => !value); setPlacing(false); }}>Comments ({open})</button>
          <a className="review-link" href="/admin">All pages</a>
        </>}
        {status === 'loading' && <p className="gr-meta" role="status">Checking review access…</p>}
        {status === 'error' && <p className="gr-meta" role="status">{message} <a href="/admin">Open site review</a></p>}
        <button className="review-link" type="button" onClick={stop}>Turn off</button>
        {placing && <p className="gr-meta review-hint" role="status">Click anywhere on the page to pin a comment, or press Escape to cancel.</p>}
      </div>
    </div>
  );
}
