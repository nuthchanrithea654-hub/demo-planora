import { Check, CircleHelp } from 'lucide-react';
import { connected } from '../../../../services/apiClient';

const options = [
  { key: 'guestCount', name: 'Plus-ones', hint: 'Allow guests to specify how many people are coming.' },
  { key: 'dietary', name: 'Dietary notes', hint: 'Collect optional dietary preferences.' },
  { key: 'message', name: 'A note to the host', hint: 'Let guests include a personal message.' },
];

export default function RsvpSettingsStep({ settings, onToggle }) {
  return (
    <div className="builder-fields">
      <div className="field-title">
        <h2>Make responding easy</h2>
        <p>Guests can RSVP without signing in. Choose which details to collect.</p>
      </div>
      <div className="rsvp-setting-static">
        <Check size={18} />
        <span>
          <strong>Name and email</strong>
          <small>Always included so you can manage responses.</small>
        </span>
        <span className="required-label">Required</span>
      </div>
      {options.map((option) => (
        <label className="setting-row" key={option.key}>
          <span>
            <strong>{option.name}</strong>
            <small>{option.hint}</small>
          </span>
          <input
            type="checkbox"
            aria-label={option.name}
            checked={!!settings[option.key]}
            onChange={() => onToggle(option.key)}
          />
          <span className="switch-track" />
        </label>
      ))}
      <div className="builder-hint">
        <CircleHelp size={18} />
        <p>
          {connected
            ? 'Published invitations collect responses securely through the Planora API.'
            : 'Demo mode: responses stay in this browser. Configure the API for shared invitations.'}
        </p>
      </div>
    </div>
  );
}
