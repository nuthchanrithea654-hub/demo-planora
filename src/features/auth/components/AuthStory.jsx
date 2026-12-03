import { Sparkles } from 'lucide-react';

export default function AuthStory() {
  return (
    <div className="auth-story">
      <p className="eyebrow">ROOM FOR SOMETHING WONDERFUL</p>
      <h1>
        Your people.
        <br />
        Your plans.
        <br />
        <em>One lovely space.</em>
      </h1>
      <p>Create the invitation, collect the replies, and enjoy the moments in between.</p>
      <Sparkles size={48} />
    </div>
  );
}
