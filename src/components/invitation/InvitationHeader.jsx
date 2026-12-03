export default function InvitationHeader({ kicker, title, description }) {
  return (
    <>
      <p className="invite-kicker">{kicker}</p>
      <h2>{title || 'Your beautiful event'}</h2>
      <div className="invite-rule" />
      <p className="invite-description">
        {description || 'A wonderful moment, made more memorable together.'}
      </p>
    </>
  );
}
