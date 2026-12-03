import { Link } from 'react-router-dom';
import { connected } from '../../services/apiClient';
import AuthForm from './components/AuthForm';
import AuthStory from './components/AuthStory';
import { useAuthForm } from './hooks/useAuthForm';

const copy = {
  login: { title: 'Welcome back', intro: 'Your next great gathering is waiting.', switchPrompt: 'New to Planora?', switchLabel: 'Get started', switchTo: '/register' },
  register: { title: 'Create your account', intro: 'A thoughtful start to your next gathering.', switchPrompt: 'Already have an account?', switchLabel: 'Sign in', switchTo: '/login' },
};

export default function AuthPage({ register = false }) {
  const form = useAuthForm(register);
  const text = register ? copy.register : copy.login;
  return (
    <main className="subpage">
      <div className="auth-layout container">
        <AuthStory />
        <section className="detail-box auth-card">
          <h2>{text.title}</h2>
          <p className="muted">{text.intro}</p>
          {!connected && (
            <p className="notice">
              Accounts require a configured API. You can explore the{' '}
              <Link to="/studio">browser demo</Link> now.
            </p>
          )}
          <AuthForm
            register={register}
            values={form.values}
            change={form.change}
            submit={form.submit}
            busy={form.busy}
            error={form.error}
          />
          <p>
            {text.switchPrompt}{' '}
            {/* Keep the return path when switching between sign-in and registration. */}
            <Link className="underline-link" state={form.returnState} to={text.switchTo}>
              {text.switchLabel}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
