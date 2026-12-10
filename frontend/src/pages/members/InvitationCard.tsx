import { useState } from 'react';
import { householdsApi } from '../../api/endpoints';
import { ApiError, errorMessage } from '../../api/errors';
import { CopyButton } from '../../components/CopyButton';
import { Alert, Button, EmptyState } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { useAsync } from '../../hooks/useAsync';
import { formatDateTime, formatRelative } from '../../lib/format';

export function InvitationCard() {
  const { householdId } = useHousehold();
  const code = useAsync(async () => {
    try {
      return await householdsApi.invitationCode(householdId);
    } catch (err) {
      if (err instanceof ApiError && err.status === 404) return null;
      throw err;
    }
  }, [householdId]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await action();
      await code.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const active = code.data && new Date(code.data.expiresAt).getTime() > Date.now() ? code.data : null;

  return (
    <div className="card stack">
      <h3>Код запрошення</h3>
      <Alert>{error}</Alert>
      {code.loading && code.data === undefined ? (
        <div className="muted small">Завантаження…</div>
      ) : code.error ? (
        <Alert>{errorMessage(code.error)}</Alert>
      ) : active ? (
        <div className="stack-sm">
          <div className="row">
            <span className="invite-code">{active.code}</span>
            <CopyButton value={active.code} />
          </div>
          <span className="muted small">
            Діє до {formatDateTime(active.expiresAt)} ({formatRelative(active.expiresAt)}). Створив{' '}
            {active.createdBy?.displayName ?? '—'}.
          </span>
        </div>
      ) : (
        <EmptyState>Активного коду немає.</EmptyState>
      )}
      <div className="row">
        <Button variant="primary" size="sm" loading={busy} onClick={() => run(() => householdsApi.createInvitationCode(householdId))}>
          {active ? 'Згенерувати новий' : 'Згенерувати'}
        </Button>
        {active && (
          <Button
            variant="danger"
            size="sm"
            disabled={busy}
            onClick={() => {
              if (!window.confirm('Відкликати код? Ним більше не можна буде скористатися.')) return;
              void run(() => householdsApi.revokeInvitationCode(householdId));
            }}
          >
            Відкликати
          </Button>
        )}
      </div>
      {active && <p className="muted small">Новий код одразу скасовує попередній.</p>}
    </div>
  );
}
