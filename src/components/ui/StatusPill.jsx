export default function StatusPill({ published }) {
  return (
    <span className={`status-pill ${published ? 'status-published' : 'status-draft'}`}>
      {published ? 'Published' : 'Draft'}
    </span>
  );
}
