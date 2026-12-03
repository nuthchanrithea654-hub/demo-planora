import { useLocation } from 'react-router-dom';
import { ErrorState, PageLoader } from '../../components/feedback/Feedback';
import RsvpReceipt from './components/RsvpReceipt';
import { useRsvpReceipt } from './hooks/useRsvpReceipt';

// The token travels in the URL fragment so it is never sent to servers or logged in referrers.
export default function Confirmation() {
  const { hash } = useLocation();
  return <Receipt key={hash} token={hash.slice(1)} />;
}

function Receipt({ token }) {
  const { receipt, error } = useRsvpReceipt(token);
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;
  if (!receipt) return <PageLoader />;
  return (
    <main className="subpage container">
      <RsvpReceipt receipt={receipt} />
    </main>
  );
}
