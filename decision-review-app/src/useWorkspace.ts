import { useCallback, useEffect, useRef, useState } from 'react';
import { useFirebaseAuth } from './firebaseAuth';
import { initialStore, parseStore, type Store } from './model';

const browserKey = 'maybeck-decision-review-v1';
const draftKey = 'maybeck-shared-workspace-draft-v1';
const autoSaveDelay = 900;
const refreshInterval = 4000;
const saveRetryDelay = 3000;
type Mode = 'loading' | 'shared' | 'local' | 'conflict' | 'denied' | 'unavailable';
interface Shared { revision: number; store: Store }

class WorkspaceRequestError extends Error {
  constructor(readonly status: number, readonly accessGranted: boolean) {
    super('Workspace request failed.');
  }
}

export function previousBrowserWorkspace(): Store | null {
  try {
    const value = localStorage.getItem(browserKey);
    return value ? parseStore(JSON.parse(value)) : null;
  } catch { return null; }
}
function savedDraft(): Shared | null {
  try {
    const raw = localStorage.getItem(draftKey);
    if (!raw) return null;
    const value = JSON.parse(raw);
    return Number.isInteger(value.revision) ? { revision: value.revision, store: parseStore(value.store) } : null;
  } catch { return null; }
}

async function requestWorkspace(getToken: () => Promise<string | null>, init?: RequestInit): Promise<Response> {
  const token = await getToken();
  if (!token) throw new WorkspaceRequestError(401, false);
  const headers = new Headers(init?.headers);
  headers.set('Authorization', `Bearer ${token}`);
  return fetch('/api/workspace', { ...init, headers, cache: 'no-store' });
}

async function readShared(getToken: () => Promise<string | null>): Promise<Shared> {
  const response = await requestWorkspace(getToken);
  if (!response.ok) {
    throw new WorkspaceRequestError(
      response.status,
      response.headers.get('X-Workspace-Access') === 'granted',
    );
  }
  const data = await response.json();
  if (!Number.isInteger(data.revision) || data.revision < 1) throw new Error('Invalid shared workspace.');
  return { revision: data.revision, store: parseStore(data.store) };
}

export function useWorkspace() {
  const { isLoaded, isSignedIn, getToken } = useFirebaseAuth();
  const [store, setStore] = useState<Store>(() => initialStore());
  const [mode, setMode] = useState<Mode>('loading');
  const [revision, setRevision] = useState(0);
  const [baseline, setBaseline] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [storageError, setStorageError] = useState(false);
  const [failedSave, setFailedSave] = useState('');
  const [saveRetries, setSaveRetries] = useState(0);
  const storeRef = useRef(store);
  const modeRef = useRef(mode);
  const revisionRef = useRef(revision);
  const baselineRef = useRef(baseline);
  const busyRef = useRef(busy);
  storeRef.current = store;
  modeRef.current = mode;
  revisionRef.current = revision;
  baselineRef.current = baseline;
  busyRef.current = busy;
  const dirty = (mode === 'shared' || mode === 'conflict') && JSON.stringify(store) !== baseline;

  useEffect(() => {
    let active = true;
    if (!isLoaded) return;
    if (!isSignedIn) {
      setStore(initialStore());
      setMode('loading');
      setRevision(0);
      setBaseline('');
      setMessage('');
      return;
    }

    readShared(getToken).then((shared) => {
      if (!active) return;
      const draft = savedDraft();
      setBaseline(JSON.stringify(shared.store));
      setRevision(draft?.revision ?? shared.revision);
      setStore(draft?.store ?? shared.store);
      setMode(draft && draft.revision !== shared.revision ? 'conflict' : 'shared');
      if (draft) setMessage('Recovered your browser’s unsaved shared-workspace draft.');
    }).catch((error: unknown) => {
      if (!active) return;
      if (error instanceof WorkspaceRequestError && (error.status === 401 || error.status === 403)) {
        setStore(initialStore());
        setMode('denied');
        setMessage('Your account is not authorized for this workspace. Sign in with an authorized account or contact the Project Manager.');
      } else if (error instanceof WorkspaceRequestError && error.accessGranted) {
        setStore(previousBrowserWorkspace() ?? initialStore());
        setMode('local');
        setMessage('Shared storage is unavailable. Changes are saved in this browser only.');
      } else {
        setStore(initialStore());
        setMode('unavailable');
        setMessage('Could not verify access to the shared workspace. Try again later.');
      }
    });
    return () => { active = false; };
  }, [getToken, isLoaded, isSignedIn]);

  useEffect(() => {
    if (mode === 'loading' || mode === 'denied' || mode === 'unavailable') return;
    try {
      if (mode === 'local') localStorage.setItem(browserKey, JSON.stringify(store));
      else if (dirty) localStorage.setItem(draftKey, JSON.stringify({ revision, store }));
      else localStorage.removeItem(draftKey);
      setStorageError(false);
    } catch { setStorageError(true); }
  }, [store, mode, revision, dirty]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const save = useCallback(async () => {
    if (mode !== 'shared' || !dirty || busy) return;
    setBusy(true); setMessage(''); setFailedSave('');
    const submitted = store;
    const submittedJson = JSON.stringify(submitted);
    try {
      const response = await requestWorkspace(getToken, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision, store: submitted }),
      });
      if (response.status === 409) {
        setMode('conflict'); setMessage('Someone saved a newer version. Export your draft before loading the latest workspace.'); return;
      }
      if (!response.ok) {
        const requestError = new WorkspaceRequestError(
          response.status,
          response.headers.get('X-Workspace-Access') === 'granted',
        );
        if (requestError.status === 401 || requestError.status === 403) {
          setMode('denied');
          setMessage('Your account no longer has access to this workspace.');
          return;
        }
        throw requestError;
      }
      const saved = await response.json();
      setRevision(saved.revision);
      setBaseline(submittedJson);
      setFailedSave('');
      setSaveRetries(0);
      setMessage('Changes saved to the shared workspace.');
    } catch (error) {
      if (error instanceof WorkspaceRequestError && (error.status === 401 || error.status === 403)) {
        setMode('denied');
        setMessage('Your account no longer has access to this workspace.');
      } else {
        setFailedSave(submittedJson);
        setSaveRetries((retries) => retries + 1);
        setMessage('Could not save. Your draft remains in this browser; the app will retry automatically.');
      }
    } finally { setBusy(false); }
  }, [busy, dirty, getToken, mode, revision, store]);

  const reload = useCallback(async () => {
    setBusy(true); setMessage('');
    try {
      const shared = await readShared(getToken);
      setStore(shared.store); setRevision(shared.revision); setBaseline(JSON.stringify(shared.store));
      setFailedSave('');
      setSaveRetries(0);
      setMode('shared'); setMessage('Loaded the latest shared workspace.');
    } catch (error) {
      if (error instanceof WorkspaceRequestError && (error.status === 401 || error.status === 403)) {
        setMode('denied');
        setMessage('Your account no longer has access to this workspace.');
      } else if (error instanceof WorkspaceRequestError && error.accessGranted) {
        setStore(previousBrowserWorkspace() ?? initialStore());
        setMode('local');
        setMessage('Shared storage is unavailable. Changes are saved in this browser only.');
      } else {
        setMode('unavailable');
        setMessage('Could not verify access to the shared workspace. Your current draft is unchanged.');
      }
    }
    finally { setBusy(false); }
  }, [getToken]);

  useEffect(() => {
    if (mode !== 'shared' || !dirty || busy) return;
    const retryingSameDraft = failedSave === JSON.stringify(store);
    const delay = retryingSameDraft
      ? Math.min(saveRetryDelay * 2 ** Math.min(saveRetries - 1, 4), 48000)
      : autoSaveDelay;
    const timeout = window.setTimeout(() => { void save(); }, delay);
    return () => window.clearTimeout(timeout);
  }, [busy, dirty, failedSave, mode, save, saveRetries, store]);

  useEffect(() => {
    if (mode !== 'shared' || dirty || busy) return;
    let active = true;
    let checking = false;
    const checkForUpdates = async () => {
      if (!active || checking || document.visibilityState === 'hidden') return;
      checking = true;
      try {
        const latest = await readShared(getToken);
        if (!active) return;
        if (latest.revision <= revisionRef.current) {
          setMessage((current) => current === 'Could not check for shared updates. The app will try again automatically.' ? '' : current);
          return;
        }
        if (modeRef.current !== 'shared' || busyRef.current) return;
        if (JSON.stringify(storeRef.current) !== baselineRef.current) {
          setMode('conflict');
          setMessage('A newer shared version was saved while you were editing. Your draft is preserved; export it before loading the latest version.');
          return;
        }
        setStore(latest.store);
        setRevision(latest.revision);
        setBaseline(JSON.stringify(latest.store));
        setMessage('Loaded a newer shared version automatically.');
      } catch (error) {
        if (!active) return;
        if (error instanceof WorkspaceRequestError && (error.status === 401 || error.status === 403)) {
          setMode('denied');
          setMessage('Your account no longer has access to this workspace.');
        } else {
          setMessage('Could not check for shared updates. The app will try again automatically.');
        }
      } finally {
        checking = false;
      }
    };
    const interval = window.setInterval(() => { void checkForUpdates(); }, refreshInterval);
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') void checkForUpdates();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [busy, dirty, getToken, mode, revision]);

  return { store, setStore, mode, dirty, busy, message, storageError, save, reload };
}
