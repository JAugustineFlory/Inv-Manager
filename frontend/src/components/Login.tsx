import { useState } from 'react';
import type { FormEvent } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';

import { login, registerAccount } from '../api';

type LoginProps = {
  onAuthenticated: (token: string) => void;
};

function Login({ onAuthenticated }: LoginProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!isLogin && password !== passwordConfirmation) {
      setError('The passwords do not match.');
      return;
    }

    setSubmitting(true);

    try {
      if (!isLogin) {
        await registerAccount({
          name: name.trim(),
          email: email.trim(),
          password,
        });
      }

      const tokenResponse = await login({
        email: email.trim(),
        password,
      });

      onAuthenticated(tokenResponse.access_token);
      navigate('/items/myInventory', { replace: true });
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : 'An unexpected error occurred.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function toggleMode() {
    setError(null);
    setIsLogin((current) => !current);
  }

  return (
    <>
      <h2>{isLogin ? 'Login' : 'Sign Up'}</h2>
      <hr />

      <div className="login-main">
        <div>
          <form onSubmit={handleSubmit} className="login item-card">
            {!isLogin && (
              <input
                type="text"
                name="name"
                placeholder="Name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={100}
              />
            )}

            <input
              type="email"
              name="email"
              placeholder="Enter Email Address"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />

            <input
              type="password"
              name="password"
              placeholder="Enter Password"
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              minLength={isLogin ? undefined : 8}
              maxLength={128}
            />

            {!isLogin && (
              <input
                type="password"
                name="password-confirmation"
                placeholder="Verify Password"
                autoComplete="new-password"
                value={passwordConfirmation}
                onChange={(event) =>
                  setPasswordConfirmation(event.target.value)
                }
                required
                minLength={8}
                maxLength={128}
              />
            )}

            <button
              className="login-btn"
              type="submit"
              disabled={submitting}
            >
              {submitting
                ? 'Please wait...'
                : isLogin
                  ? 'Log In'
                  : 'Create Account'}
            </button>
          </form>

          {error && <p role="alert">{error}</p>}

          <div className="have-account">
            <p className="have-account">
              {isLogin
                ? "Don't have an account?"
                : 'Already have an account?'}
            </p>
            <button type="button" onClick={toggleMode}>
              {isLogin ? 'Sign up' : 'Log in'}
            </button>
          </div>
        </div>

        <div className="info item-card">
          <ul>
            <li>Quickly</li>
            <li>View all global inventories</li>
            <li>Easy overview</li>
          </ul>
          <NavLink to="/items/all">View Catalog</NavLink>
        </div>
      </div>
    </>
  );
}

export default Login;