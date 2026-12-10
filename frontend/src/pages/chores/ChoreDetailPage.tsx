import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { choresApi, completionsApi } from '../../api/endpoints';
import { ApiError, errorMessage } from '../../api/errors';
import { Alert, Button, Spinner } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { useAsync } from '../../hooks/useAsync';
import { formatDate, formatRecurrence } from '../../lib/format';
import { CompletionsCard } from './CompletionsCard';
import { ParticipantsCard } from './ParticipantsCard';
import { RotationCard } from './RotationCard';
import { SwapRequestsCard } from './SwapRequestsCard';
import './chores.css';

async function optional<T>(promise: Promise<T>): Promise<T | null> {
  try {
    return await promise;
  } catch (err) {
    if (err instanceof ApiError && (err.status === 404 || err.status === 409)) return null;
    throw err;
  }
}

export function ChoreDetailPage() {
  const { householdId, can } = useHousehold();
  const { choreId = '' } = useParams();
  const navigate = useNavigate();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  const details = useAsync(async () => {
    const [chore, assignment, rotation, participants, completions] = await Promise.all([
      choresApi.get(householdId, choreId),
      optional(choresApi.assignment(householdId, choreId)),
      optional(choresApi.rotation(householdId, choreId)),
      choresApi.participants(householdId, choreId),
      completionsApi.list(householdId, choreId)
    ]);
    return { chore, assignment, rotation, participants, completions };
  }, [householdId, choreId]);

  async function handleDelete() {
    if (!details.data) return;
    if (!window.confirm(`Видалити обов’язок «${details.data.chore.name}»? Історію виконань буде втрачено.`)) return;
    setDeleting(true);
    setError('');
    try {
      await choresApi.remove(householdId, choreId);
      navigate(`/households/${householdId}`, { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setDeleting(false);
    }
  }

  if (details.loading && !details.data) return <Spinner />;
  if (details.error || !details.data) {
    return (
      <div className="stack">
        <Alert>{errorMessage(details.error)}</Alert>
        <Link to={`/households/${householdId}`}>← До обов’язків</Link>
      </div>
    );
  }

  const { chore, assignment, rotation, participants, completions } = details.data;

  return (
    <div className="stack">
      <div className="row-between">
        <div>
          <Link to={`/households/${householdId}`} className="small">
            ← До обов’язків
          </Link>
          <h2 style={{ marginTop: 6 }}>{chore.name}</h2>
          <div className="row">
            <span className="badge">{formatRecurrence(chore.recurrenceDays)}</span>
            {chore.requiresConfirmation && <span className="badge">З підтвердженням</span>}
            {chore.needsAttention && <span className="badge badge-warning">Немає учасників</span>}
            <span className="muted small">Створено {formatDate(chore.createdAt)}</span>
          </div>
        </div>
        {can('MANAGE_CHORES') && (
          <div className="row">
            <Link to="edit" className="btn">
              Редагувати
            </Link>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              Видалити
            </Button>
          </div>
        )}
      </div>

      <Alert>{error}</Alert>

      {chore.description && <p className="description card">{chore.description}</p>}

      <div className="grid-2">
        <RotationCard assignment={assignment} rotation={rotation} />
        <ParticipantsCard choreId={choreId} participants={participants} onChanged={details.reload} />
      </div>

      <CompletionsCard chore={chore} assignment={assignment} completions={completions} onChanged={details.reload} />

      <SwapRequestsCard
        choreId={choreId}
        assignment={assignment}
        participants={participants}
        onChanged={details.reload}
      />
    </div>
  );
}
