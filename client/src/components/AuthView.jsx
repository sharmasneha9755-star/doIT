import { useState } from 'react';
import { MoonInkIcon, SpiderLogoIcon, SunInkIcon } from './SpiderIcons';
import { SpiderBackdrop } from './SpiderBackdrop';
import { authApi } from '../api/client';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function AuthView({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { showToast } = useToast();

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setErrors({});
    setServerError('');
  };

  const handleChange = (field) => (e) => {
    const value = e.target.value;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
    if (serverError) setServerError('');
  };

  const validate = () => {
    const nextErrors = {};
    if (mode === 'register' && !form.name.trim()) {
      nextErrors.name = 'Full name is required';
    }
    if (!form.email.trim()) {
      nextErrors.email = 'Email is required';
    } else if (!EMAIL_REGEX.test(form.email.trim())) {
      nextErrors.email = 'Enter a valid email address';
    }
    if (!form.password) {
      nextErrors.password = 'Password is required';
    } else if (form.password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters';
    }
    if (mode === 'register' && form.password !== form.confirmPassword) {
      nextErrors.confirmPassword = 'Passwords do not match';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setServerError('');
    try {
      const payload =
        mode === 'login'
          ? { email: form.email.trim(), password: form.password }
          : {
              name: form.name.trim(),
              email: form.email.trim(),
              password: form.password,
              confirmPassword: form.confirmPassword,
            };

      const data =
        mode === 'login'
          ? await authApi.login(payload)
          : await authApi.register(payload);

      showToast({
        message: mode === 'login' ? 'Welcome back!' : 'Account created successfully',
      });
      onAuthSuccess(data.user);
    } catch (err) {
      setServerError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <SpiderBackdrop />
      <button
        type="button"
        className="icon-btn auth-theme-toggle"
        onClick={toggleTheme}
        aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      >
        {theme === 'dark' ? <SunInkIcon size={16} /> : <MoonInkIcon size={16} />}
      </button>

      <div className="auth-zine-shell">
        <div className="auth-poster" aria-hidden="true">
          <div className="auth-poster-art">
            <img
              src="/assets/theme/spider-eyes.jpg"
              alt=""
              className="auth-poster-eyes"
            />
          </div>

          <div className="auth-poster-copy">
            <h2 className="auth-poster-title">
              GET IT DONE.
              <br />
              ZERO NOISE.
            </h2>
            <p className="auth-poster-desc">
              Fast, tactile task tracking with ink-sharp focus. No clutter, no fluff—just your daily hits.
            </p>
          </div>

          <div className="auth-poster-stamp">
            <img
              src="/assets/theme/spider-sketch.jpg"
              alt=""
              className="auth-poster-sketch"
            />
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-header">
            <div className="auth-logo">
              <span className="brand-icon">
                <SpiderLogoIcon size={15} />
              </span>
              <span className="brand-wordmark">doIT</span>
            </div>
            <p className="auth-subtitle">
              {mode === 'login'
                ? 'Sign in to your focused workspace'
                : 'Create an account to organize your tasks'}
            </p>
          </div>

        <div className="auth-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`segment-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => switchMode('login')}
          >
            Sign In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'register'}
            className={`segment-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => switchMode('register')}
          >
            Register
          </button>
        </div>

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          {serverError && <div className="error-banner">{serverError}</div>}

          {mode === 'register' && (
            <div className="field">
              <label className="field-label" htmlFor="auth-name">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                className={`input ${errors.name ? 'has-error' : ''}`}
                placeholder="Jane Doe"
                value={form.name}
                onChange={handleChange('name')}
                autoComplete="name"
                autoFocus
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
          )}

          <div className="field">
            <label className="field-label" htmlFor="auth-email">
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              className={`input ${errors.email ? 'has-error' : ''}`}
              placeholder="you@example.com"
              value={form.email}
              onChange={handleChange('email')}
              autoComplete="email"
              autoFocus={mode === 'login'}
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="field">
            <label className="field-label" htmlFor="auth-password">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              className={`input ${errors.password ? 'has-error' : ''}`}
              placeholder="At least 6 characters"
              value={form.password}
              onChange={handleChange('password')}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          {mode === 'register' && (
            <div className="field">
              <label className="field-label" htmlFor="auth-confirm">
                Confirm Password
              </label>
              <input
                id="auth-confirm"
                type="password"
                className={`input ${errors.confirmPassword ? 'has-error' : ''}`}
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={handleChange('confirmPassword')}
                autoComplete="new-password"
              />
              {errors.confirmPassword && (
                <span className="field-error">{errors.confirmPassword}</span>
              )}
            </div>
          )}

          <button type="submit" className="btn-primary auth-submit-btn" disabled={submitting}>
            {submitting
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
