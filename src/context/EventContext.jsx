import { createContext, useContext, useEffect, useMemo, useReducer } from 'react';
import { randomId, slugify } from '../utils/format';
import { demoState } from '../utils/storedEvents';

const STORAGE_KEY = 'planora:v1:app-data';

const seed = {
  events: [
    {
      id: 'demo-winter',
      slug: 'winter-studio-social-demo-winter',
      title: 'Winter Studio Social',
      category: 'Social',
      description:
        'An evening for good conversations, creative friends, and a little something sparkling.',
      date: '2026-12-12',
      time: '18:30',
      location: 'The Glasshouse, Phnom Penh',
      capacity: 48,
      templateId: 'afterdark',
      accentColor: '#d0a6ef',
      host: 'Planora Studio',
      published: true,
      rsvpSettings: { guestCount: true, dietary: false, message: true },
    },
    {
      id: 'demo-summit',
      slug: 'creative-minds-summit-demo-summit',
      title: 'Creative Minds Summit',
      category: 'Professional',
      description:
        'A gathering of curious minds, original thinkers, and people building what comes next.',
      date: '2026-12-19',
      time: '09:00',
      location: 'Innovation Hall, Phnom Penh',
      capacity: 120,
      templateId: 'editorial',
      accentColor: '#426f72',
      host: 'Planora Studio',
      published: true,
      rsvpSettings: { guestCount: false, dietary: false, message: true },
    },
    {
      id: 'demo-celebration',
      slug: 'a-little-celebration-demo-celebration',
      title: 'A Little Celebration',
      category: 'Birthday',
      description: 'Cake, dancing, and the people who make every year better.',
      date: '2027-01-09',
      time: '17:00',
      location: 'Riverside Terrace, Phnom Penh',
      capacity: 35,
      templateId: 'confetti',
      accentColor: '#e66d56',
      host: 'Planora Studio',
      published: false,
      rsvpSettings: { guestCount: true, dietary: true, message: true },
    },
  ],
  rsvps: [
    {
      id: 'rsvp-a',
      eventId: 'demo-winter',
      name: 'Sophea',
      email: 'sophea@example.com',
      status: 'going',
      guestCount: 1,
      createdAt: '2026-11-20T12:00:00Z',
    },
    {
      id: 'rsvp-b',
      eventId: 'demo-winter',
      name: 'Alex',
      email: 'alex@example.com',
      status: 'going',
      guestCount: 2,
      createdAt: '2026-11-21T10:00:00Z',
    },
    {
      id: 'rsvp-c',
      eventId: 'demo-winter',
      name: 'Dara',
      email: 'dara@example.com',
      status: 'declined',
      guestCount: 0,
      createdAt: '2026-11-22T09:00:00Z',
    },
    {
      id: 'rsvp-d',
      eventId: 'demo-summit',
      name: 'Mina',
      email: 'mina@example.com',
      status: 'going',
      guestCount: 1,
      createdAt: '2026-11-22T09:00:00Z',
    },
  ],
  tasks: [
    { id: 'task-a', eventId: 'demo-winter', title: 'Confirm the venue', done: true },
    { id: 'task-b', eventId: 'demo-winter', title: 'Finalize the guest list', done: false },
    { id: 'task-c', eventId: 'demo-summit', title: 'Prepare speaker welcome packs', done: false },
  ],
};

function readState() {
  if (typeof window === 'undefined') return seed;
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    const result = demoState.safeParse(stored);
    if (result.success) return result.data;
    if (window.localStorage.getItem(STORAGE_KEY))
      window.localStorage.setItem(
        `${STORAGE_KEY}:backup`,
        window.localStorage.getItem(STORAGE_KEY),
      );
  } catch {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) window.localStorage.setItem(`${STORAGE_KEY}:backup`, raw);
    } catch {}
  }
  return seed;
}

function reducer(state, action) {
  switch (action.type) {
    case 'ADD_EVENT':
      return { ...state, events: [action.event, ...state.events] };
    case 'UPDATE_EVENT':
      return {
        ...state,
        events: state.events.map((e) => (e.id === action.event.id ? action.event : e)),
      };
    case 'DELETE_EVENT':
      return {
        events: state.events.filter((e) => e.id !== action.id),
        rsvps: state.rsvps.filter((r) => r.eventId !== action.id),
        tasks: state.tasks.filter((t) => t.eventId !== action.id),
      };
    case 'ADD_RSVP':
      return {
        ...state,
        rsvps: [
          ...state.rsvps.filter(
            (r) =>
              !(
                r.eventId === action.rsvp.eventId &&
                r.email.toLowerCase() === action.rsvp.email.toLowerCase()
              ),
          ),
          action.rsvp,
        ],
      };
    case 'ADD_TASK':
      return { ...state, tasks: [...state.tasks, action.task] };
    case 'TOGGLE_TASK':
      return {
        ...state,
        tasks: state.tasks.map((t) => (t.id === action.id ? { ...t, done: !t.done } : t)),
      };
    case 'REMOVE_TASK':
      return { ...state, tasks: state.tasks.filter((t) => t.id !== action.id) };
    default:
      return state;
  }
}

export const EventContext = createContext(null);

export function LocalEventProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, readState);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* browser storage unavailable; app still works for this session */
    }
  }, [state]);

  const actions = useMemo(
    () => ({
      createEvent: (values) => {
        const id = randomId();
        const event = { ...values, id, slug: `${slugify(values.title)}-${id.slice(0, 8)}` };
        dispatch({ type: 'ADD_EVENT', event });
        return event;
      },
      updateEvent: (event) => dispatch({ type: 'UPDATE_EVENT', event }),
      deleteEvent: (id) => dispatch({ type: 'DELETE_EVENT', id }),
      submitRsvp: (values) =>
        dispatch({
          type: 'ADD_RSVP',
          rsvp: { ...values, id: randomId(), createdAt: new Date().toISOString() },
        }),
      addTask: (eventId, title) =>
        dispatch({
          type: 'ADD_TASK',
          task: { id: randomId(), eventId, title: title.trim(), done: false },
        }),
      toggleTask: (id) => dispatch({ type: 'TOGGLE_TASK', id }),
      removeTask: (id) => dispatch({ type: 'REMOVE_TASK', id }),
    }),
    [],
  );

  const value = useMemo(() => ({ ...state, ...actions }), [state, actions]);
  return <EventContext.Provider value={value}>{children}</EventContext.Provider>;
}

export function useEvents() {
  const context = useContext(EventContext);
  if (!context) throw new Error('useEvents must be used within EventProvider');
  return context;
}
