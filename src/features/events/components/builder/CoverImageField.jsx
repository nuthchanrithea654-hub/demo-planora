import { useEffect, useRef, useState } from 'react';
import { ImagePlus, LoaderCircle } from 'lucide-react';
import { api, connected } from '../../../../services/apiClient';

function uploadLabel(busy, value) {
  if (busy) return 'Uploading…';
  return value ? 'Replace image' : 'Choose image';
}

export default function CoverImageField({ value, onChange, onBusyChange, onPreviewChange }) {
  const input = useRef(null);
  const pending = useRef(false);
  const objectUrl = useRef('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  useEffect(() => () => URL.revokeObjectURL(objectUrl.current), []);
  const clearPreview = () => {
    URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = '';
    onPreviewChange('');
  };
  const choose = async (event) => {
    const selected = event.target.files?.[0];
    event.target.value = '';
    if (!selected || pending.current) return;
    setError('');
    setSuccess(false);
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
      setError('Choose a JPG, PNG, or WebP image.');
      return;
    }
    if (!selected.size || selected.size > 5 * 1024 * 1024) {
      setError('Choose a non-empty image up to 5 MB.');
      return;
    }
    clearPreview();
    objectUrl.current = URL.createObjectURL(selected);
    onPreviewChange(objectUrl.current);
    pending.current = true;
    setBusy(true);
    onBusyChange(true);
    try {
      const image = await api('/uploads', { method: 'POST', body: selected });
      onChange(image);
      setSuccess(true);
    } catch (e) {
      setError(e.message);
    } finally {
      clearPreview();
      pending.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  };
  return (
    <div className="upload-panel" aria-busy={busy}>
      <div className="upload-heading">
        <ImagePlus size={20} />
        <span>
          <strong>Upload your own cover</strong>
          <small>Make it personal with a JPG, PNG, or WebP photo up to 5 MB.</small>
        </span>
      </div>
      {!connected && (
        <p className="notice">
          Photo uploads require a connected API and configured image storage.
        </p>
      )}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        aria-label="Choose cover photo"
        onChange={choose}
        hidden
      />
      <button
        type="button"
        className="btn btn-outline"
        disabled={busy || !connected}
        onClick={() => input.current?.click()}
      >
        {busy && <LoaderCircle size={16} className="spin" />}
        {uploadLabel(busy, value)}
      </button>
      {(objectUrl.current || value) && (
        <img
          className="cover-upload-preview"
          src={objectUrl.current || value}
          alt="Selected event cover"
        />
      )}
      {busy && <p role="status">Uploading and validating your cover…</p>}
      {success && <p role="status">Cover uploaded and ready to save.</p>}
      {value && (
        <button
          className="reset-image"
          type="button"
          disabled={busy}
          onClick={() => {
            onChange({ coverImage: '', coverImageId: '' });
            setSuccess(false);
            setError('');
          }}
        >
          Remove cover photo
        </button>
      )}
      <label className="field">
        <span>Cover image URL (HTTPS, optional)</span>
        <input
          type="url"
          value={value}
          disabled={busy}
          onChange={(e) => {
            onChange({ coverImage: e.target.value, coverImageId: '' });
            setSuccess(false);
          }}
          placeholder="https://your-image-host/cover.webp"
        />
      </label>
      {error && (
        <p className="inline-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
