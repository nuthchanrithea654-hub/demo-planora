import { Check } from 'lucide-react';

const choices = [
  ['going', "Yes, I'll be there!"],
  ['maybe', 'Maybe'],
  ['declined', "Sorry, I can't make it"],
];

export default function AttendanceChoices({ value, onChange }) {
  return (
    <fieldset className="attendance-fieldset">
      <legend className="field-label">Can you make it?</legend>
      <div className="attendance-choices">
        {choices.map(([status, label]) => (
          <label key={status} className={value === status ? 'active' : ''}>
            <input
              type="radio"
              name="attendance"
              value={status}
              checked={value === status}
              onChange={() => onChange(status)}
            />
            <span>{label}</span>
            <Check size={17} aria-hidden="true" />
          </label>
        ))}
      </div>
    </fieldset>
  );
}
