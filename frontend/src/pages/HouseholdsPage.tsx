import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { householdsApi, usersApi } from '../api/endpoints';
import { errorMessage } from '../api/errors';
import type { HouseholdCreated } from '../api/types';
import { useAuth } from '../auth/AuthContext';
import { CopyButton } from '../components/CopyButton';
import { Alert, Button, EmptyState, Field, Spinner } from '../components/ui';
import { useAsync } from '../hooks/useAsync';
import { formatDate, formatDateTime, PERMISSION_LABELS } from '../lib/format';
import './households.css';

export function HouseholdsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const households = useAsync(() => usersApi.households(user!.id), [user?.id]);

  const [name, setName] = useState('');
  const [createError, setCreateError] = useState('');
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState<HouseholdCreated | null>(null);

  const [code, setCode] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setCreateError('');
    const trimmed = name.trim();
    if (!trimmed) {
      setCreateError('Вкажіть назву.');
      return;
    }
    setCreating(true);
    try {
      const result = await householdsApi.create(trimmed);
      setCreated(result);
      setName('');
      await households.reload();
    } catch (err) {
      setCreateError(errorMessage(err));
    } finally {
      setCreating(false);
    }
  }

  async function handleJoin(event: FormEvent) {
    event.preventDefault();
    setJoinError('');
    const trimmed = code.trim();
    if (!trimmed) {
      setJoinError('Введіть код запрошення.');
      return;
    }
    setJoining(true);
    try {
      const membership = await householdsApi.join(trimmed);
      navigate(`/households/${membership.householdId}`);
    } catch (err) {
      setJoinError(errorMessage(err));
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="stack">
      <div className="page-header">
        <h1>Домогосподарства</h1>
        <p className="muted">Оберіть дім, створіть новий або приєднайтеся за кодом запрошення.</p>
      </div>

      {households.loading && !households.data ? (
        <Spinner />
      ) : households.error ? (
        <Alert>{errorMessage(households.error)}</Alert>
      ) : households.data && households.data.length > 0 ? (
        <div className="grid">
          {households.data.map((item) => (
            <Link key={item.householdId} to={`/households/${item.householdId}`} className="card card-link household-card">
              <div className="row-between">
                <h3>{item.householdName}</h3>
                {item.owner && <span className="badge badge-primary">Власник</span>}
              </div>
              <p className="muted small">Учасник з {formatDate(item.joinedAt)}</p>
              <div className="row">
                {item.permissions.length === 0 ? (
                  <span className="badge">Мешканець</span>
                ) : (
                  item.permissions.map((permission) => (
                    <span key={permission} className="badge">
                      {PERMISSION_LABELS[permission]}
                    </span>
                  ))
                )}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="card">
          <EmptyState>Ви ще не належите до жодного домогосподарства.</EmptyState>
        </div>
      )}

      <div className="grid-2">
        <form className="card stack" onSubmit={handleCreate} noValidate>
          <h2>Створити дім</h2>
          <Alert>{createError}</Alert>
          {created && (
            <Alert kind="success">
              <div className="stack-sm">
                <span>
                  Дім «{created.name}» створено. Поділіться кодом запрошення (діє до{' '}
                  {formatDateTime(created.inviteCodeExpiresAt)}):
                </span>
                <div className="row">
                  <span className="invite-code">{created.inviteCode}</span>
                  <CopyButton value={created.inviteCode} />
                </div>
                <Link to={`/households/${created.id}`}>Перейти до дому →</Link>
              </div>
            </Alert>
          )}
          <Field label="Назва" htmlFor="household-name" hint="До 120 символів">
            <input
              id="household-name"
              type="text"
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Наприклад, Квартира на Подолі"
            />
          </Field>
          <div>
            <Button type="submit" variant="primary" loading={creating}>
              Створити
            </Button>
          </div>
        </form>

        <form className="card stack" onSubmit={handleJoin} noValidate>
          <h2>Приєднатися за кодом</h2>
          <Alert>{joinError}</Alert>
          <Field label="Код запрошення" htmlFor="invite-code">
            <input
              id="invite-code"
              type="text"
              maxLength={32}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              autoComplete="off"
            />
          </Field>
          <div>
            <Button type="submit" variant="primary" loading={joining}>
              Приєднатися
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
