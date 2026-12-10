import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { usersApi } from '../api/endpoints';
import { ApiError, errorMessage } from '../api/errors';
import { useAuth } from '../auth/AuthContext';
import { Alert, Button, Field } from '../components/ui';
import './auth.css';

const PASSWORD_MIN = 12;
const PASSWORD_MAX = 128;

interface FormErrors {
  displayName?: string;
  email?: string;
  password?: string;
  confirm?: string;
}

export function RegisterPage() {
  const { status } = useAuth();
  const navigate = useNavigate();
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (status === 'authenticated') return <Navigate to="/households" replace />;

  function validate(): FormErrors {
    const next: FormErrors = {};
    if (!displayName.trim()) next.displayName = 'Вкажіть ім’я.';
    else if (displayName.trim().length > 100) next.displayName = 'Не більше 100 символів.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Невірний формат email.';
    if (password.length < PASSWORD_MIN || password.length > PASSWORD_MAX)
      next.password = `Пароль має містити від ${PASSWORD_MIN} до ${PASSWORD_MAX} символів.`;
    if (confirm !== password) next.confirm = 'Паролі не збігаються.';
    return next;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSubmitting(true);
    try {
      await usersApi.register({ displayName: displayName.trim(), email: email.trim(), password });
      navigate('/login', { replace: true, state: { registered: true } });
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors.length > 0) {
        setErrors({
          displayName: err.fieldMessage('displayName'),
          email: err.fieldMessage('email'),
          password: err.fieldMessage('password')
        });
      }
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <div className="card auth-card">
        <div className="auth-brand">
          <img src="/favicon.svg" alt="" />
          Orchestrate
        </div>
        <h1>Реєстрація</h1>
        <form className="stack" onSubmit={handleSubmit} noValidate>
          <Alert>{error}</Alert>
          <Field label="Ім’я" htmlFor="displayName" error={errors.displayName}>
            <input
              id="displayName"
              type="text"
              autoComplete="name"
              maxLength={100}
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              autoFocus
            />
          </Field>
          <Field label="Email" htmlFor="email" error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field
            label="Пароль"
            htmlFor="password"
            error={errors.password}
            hint={`Від ${PASSWORD_MIN} до ${PASSWORD_MAX} символів`}
          >
            <input
              id="password"
              type="password"
              autoComplete="new-password"
              maxLength={PASSWORD_MAX}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>
          <Field label="Повторіть пароль" htmlFor="confirm" error={errors.confirm}>
            <input
              id="confirm"
              type="password"
              autoComplete="new-password"
              maxLength={PASSWORD_MAX}
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </Field>
          <Button type="submit" variant="primary" loading={submitting}>
            Створити обліковий запис
          </Button>
        </form>
        <p className="auth-footer">
          Вже зареєстровані? <Link to="/login">Увійти</Link>
        </p>
      </div>
    </div>
  );
}
