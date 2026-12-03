import { useState } from 'react';
import { Users } from 'lucide-react';
import EmptyState from '../../../../components/ui/EmptyState';
import { seatsFor } from '../../../../utils/rsvps';

const PREVIEW_COUNT = 5;
const statusLabels = { going: 'Attending', maybe: 'Maybe' };

function GuestRow({ response }) {
  return (
    <tr>
      <td>
        <div className="guest-person">
          <span className="guest-avatar">{response.name.slice(0, 1).toUpperCase()}</span>
          <div>
            <strong>{response.name}</strong>
            <small>{response.email}</small>
          </div>
        </div>
      </td>
      <td>
        <span className={`guest-status ${response.status === 'going' ? 'is-going' : 'is-declined'}`}>
          {statusLabels[response.status] ?? 'Not attending'}
        </span>
      </td>
      <td>{seatsFor(response)}</td>
    </tr>
  );
}

export default function GuestResponses({ responses }) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? responses : responses.slice(0, PREVIEW_COUNT);
  return (
    <section className="detail-box">
      <div className="detail-section-heading">
        <div>
          <h2>Guest responses</h2>
          <p>Know who's joining the celebration.</p>
        </div>
        <span className="count-pill">{responses.length} replies</span>
      </div>
      {responses.length ? (
        <div className="guest-table-wrap">
          <table className="guest-table">
            <thead>
              <tr>
                <th>Guest</th>
                <th>Status</th>
                <th>People</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((response) => (
                <GuestRow key={response.id} response={response} />
              ))}
            </tbody>
          </table>
          {responses.length > PREVIEW_COUNT && (
            <button type="button" className="show-more" onClick={() => setShowAll(!showAll)}>
              {showAll ? 'Show less' : 'View all responses'}
            </button>
          )}
        </div>
      ) : (
        <EmptyState
          icon={Users}
          title="No guests just yet"
          description="Guest responses will appear here after someone fills in the RSVP form."
        />
      )}
    </section>
  );
}
