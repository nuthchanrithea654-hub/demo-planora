import { useCallback, useEffect, useState } from 'react';

// Stored preferences are untrusted input: each has an allowlist and never persists an arbitrary value.
const themeName = value => value === 'sage' ? 'sage' : 'warm';
export const modeName = value => value === 'dark' || value === 'light' ? value : null;
export const MODE_KEY = 'planora:mode';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function read(key, normalize) {
  try {
    return normalize(JSON.parse(localStorage.getItem(key)));
  } catch {
    return normalize(null);
  }
}

export function useStoredTheme() {
  const [theme, setTheme] = useState(() => read('planora:theme', themeName));
  useEffect(() => {
    try {
      localStorage.setItem('planora:theme', JSON.stringify(theme));
    } catch { /* Preferences still work when storage is unavailable. */ }
  }, [theme]);
  const choose = useCallback(value => setTheme(themeName(value)), []);
  return [theme, choose];
}

const systemMode = () =>
  typeof matchMedia === 'function' && matchMedia(DARK_QUERY).matches ? 'dark' : 'light';

// Light/dark follows the operating system until the visitor chooses explicitly.
export function useStoredMode() {
  const [saved, setSaved] = useState(() => read(MODE_KEY, modeName));
  const [system, setSystem] = useState(systemMode);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return undefined;
    const query = matchMedia(DARK_QUERY);
    const follow = event => setSystem(event.matches ? 'dark' : 'light');
    query.addEventListener('change', follow);
    return () => query.removeEventListener('change', follow);
  }, []);
  useEffect(() => {
    const sync = event => {
      if (event.key === MODE_KEY) setSaved(read(MODE_KEY, modeName));
    };
    addEventListener('storage', sync);
    return () => removeEventListener('storage', sync);
  }, []);
  const choose = useCallback(value => {
    const next = modeName(value);
    if (!next) return;
    setSaved(next);
    try {
      localStorage.setItem(MODE_KEY, JSON.stringify(next));
    } catch { /* The choice still applies for this visit. */ }
  }, []);
  return [saved ?? system, choose];
}
