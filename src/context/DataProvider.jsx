import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EventContext, LocalEventProvider } from './EventContext';
import { useAuth } from '../features/auth/AuthContext';
import { api, connected } from '../services/apiClient';
import { ErrorState, PageLoader, useToast } from '../components/feedback/Feedback';
const empty = { events: [], rsvps: [], tasks: [], notifications: [] };
export function DataProvider({ children }) {
  return connected ? (
    <RemoteProvider>{children}</RemoteProvider>
  ) : (
    <LocalEventProvider>{children}</LocalEventProvider>
  );
}
function RemoteProvider({ children }) {
  const { user, loading: authLoading } = useAuth();
  const [state, setState] = useState(empty);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [version, setVersion] = useState(0);
  const notify = useToast();
  const userScope = useRef(user?.id);
  userScope.current = user?.id;
  const load = useCallback(async (signal) => {
    const scope = userScope.current;
    const events = await api('/events', { signal });
    const [rsvps, tasks, notifications] = await Promise.all([
      Promise.all(events.map((e) => api(`/events/${e.id}/rsvps`, { signal }))).then((a) =>
        a.flat(),
      ),
      Promise.all(events.map((e) => api(`/events/${e.id}/tasks`, { signal }))).then((a) =>
        a.flat(),
      ),
      api('/notifications', { signal }),
    ]);
    if (!signal?.aborted && scope === userScope.current)
      setState({ events, rsvps, tasks, notifications });
  }, []);
  useEffect(() => {
    setState(empty);
    setError('');
    if (!user) return;
    const controller = new AbortController();
    setLoading(true);
    load(controller.signal)
      .catch((e) => {
        if (!controller.signal.aborted) setError(e.message);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [user, load, version]);
  useEffect(() => {
    if (!user) return;
    let timer;
    const controller = new AbortController();
    const poll = async () => {
      try {
        await load(controller.signal);
      } catch {
      } finally {
        if (!controller.signal.aborted) timer = setTimeout(poll, 20000);
      }
    };
    timer = setTimeout(poll, 20000);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [user, load]);
  const actions = useMemo(() => {
    const mutate = async (path, method, body) => {
      const data = await api(path, { method, body });
      try {
        await load();
      } catch (error) {
        notify(`Saved, but the workspace could not refresh: ${error.message}`);
      }
      return data;
    };
    const safe = async (fn) => {
      try {
        await fn();
      } catch (e) {
        notify(e.message);
      }
    };
    return {
      createEvent: (data) => mutate('/events', 'POST', data),
      updateEvent: (data) => mutate(`/events/${data.id}`, 'PATCH', data),
      deleteEvent: (id) => mutate(`/events/${id}`, 'DELETE'),
      submitRsvp: (values) =>
        api(`/public/events/${values.slug}/rsvps`, { method: 'POST', body: values }),
      addTask: (eventId, title) => mutate(`/events/${eventId}/tasks`, 'POST', { title }),
      toggleTask: (id) =>
        safe(() => {
          const task = state.tasks.find((t) => t.id === id);
          return mutate(`/tasks/${id}`, 'PATCH', { title: task.title, done: !task.done });
        }),
      removeTask: (id) => safe(() => mutate(`/tasks/${id}`, 'DELETE')),
      markRead: (id, read) => safe(() => mutate(`/notifications/${id}/read`, 'PATCH', { read })),
    };
  }, [load, state.tasks, notify]);
  const value = useMemo(() => ({ ...state, ...actions }), [state, actions]);
  const organizerPath = /^\/(studio|create|calendar|tasks)(\/|$)/.test(window.location.pathname);
  if (organizerPath && (authLoading || (user && loading))) return <PageLoader />;
  if (organizerPath && user && error)
    return <ErrorState message={error} onRetry={() => setVersion((v) => v + 1)} />;
  return <EventContext.Provider value={value}>{children}</EventContext.Provider>;
}
