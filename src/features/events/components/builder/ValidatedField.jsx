// A labelled form control that announces its validation error. children receives the ARIA props.
export default function ValidatedField({ label, name, error, children }) {
  const errorId = `${name}-error`;
  return (
    <label className="field">
      {label}{' '}
      {children({ 'aria-invalid': !!error, 'aria-describedby': error ? errorId : undefined })}
      {error && (
        <small id={errorId} className="inline-error">
          {error}
        </small>
      )}
    </label>
  );
}
