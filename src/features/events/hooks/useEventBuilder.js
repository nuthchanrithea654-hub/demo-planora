import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useEvents } from '../../../context/EventContext';
import { useToast } from '../../../components/feedback/Feedback';
import { findTemplate } from '../../../data/templates';
import {
  clearDraft,
  findSaveProblem,
  initialEventForm,
  saveDraft,
  saveMessage,
  toEventPayload,
  validateEventDetails,
} from '../utils/eventForm';

// State and workflow for creating or editing an event. Components receive values and callbacks only.
export function useEventBuilder(id, templateParam) {
  const notify = useToast();
  const navigate = useNavigate();
  const { events, createEvent, updateEvent } = useEvents();
  const existing = events.find((e) => e.id === id);
  const [form, setForm] = useState(() => initialEventForm(existing, templateParam));
  const [tab, setTab] = useState('details');
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [uploadBusy, setUploadBusy] = useState(false);
  const [busy, setBusy] = useState(false);
  const submitting = useRef(false);

  useEffect(() => {
    if (!id) saveDraft(form);
  }, [form, id]);

  const patch = (values) => setForm((prev) => ({ ...prev, ...values }));
  const update = (key, value) => {
    patch({ [key]: value });
    setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
  };
  const chooseTemplate = (templateId) => {
    const template = findTemplate(templateId);
    patch({ templateId, accentColor: template.accent, category: template.category });
  };
  const chooseCoverStyle = (coverStyle) => {
    update('coverStyle', coverStyle);
    patch({ coverImage: '', coverImageId: '' });
  };
  const toggleRsvpOption = (key) =>
    setForm((prev) => ({
      ...prev,
      rsvpSettings: { ...prev.rsvpSettings, [key]: !prev.rsvpSettings[key] },
    }));

  const fail = (message, nextTab) => {
    setError(message);
    if (nextTab) setTab(nextTab);
    return false;
  };
  const validateDetails = () => {
    const errors = validateEventDetails(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) return fail('Please check the highlighted event details.', 'details');
    setError('');
    return true;
  };
  const next = () => {
    if (!busy && !uploadBusy && validateDetails()) setTab('design');
  };

  const persist = async (data) => {
    if (existing) {
      await updateEvent({ ...data, id: existing.id, slug: existing.slug });
      return existing.id;
    }
    return (await createEvent(data)).id;
  };
  const save = async (publish) => {
    if (submitting.current || uploadBusy) return;
    if (id && !existing) return fail('This event is not available. Return to your studio.');
    if (!validateDetails()) return;
    const problem = findSaveProblem(form);
    if (problem) return fail(problem.message, problem.tab);
    submitting.current = true;
    setError('');
    setBusy(true);
    try {
      navigate(`/studio/events/${await persist(toEventPayload(form, existing, publish))}`);
      clearDraft();
      notify(saveMessage(existing, publish));
    } catch (saveError) {
      setError(saveError.message);
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  };

  return {
    existing,
    form,
    fieldErrors,
    tab,
    showDetails: () => setTab('details'),
    error,
    busy,
    locked: busy || uploadBusy,
    setUploadBusy,
    update,
    patch,
    chooseTemplate,
    chooseCoverStyle,
    toggleRsvpOption,
    next,
    save,
  };
}
