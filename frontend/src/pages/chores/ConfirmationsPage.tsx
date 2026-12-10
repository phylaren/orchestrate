import { useState } from 'react';
import { Link } from 'react-router-dom';
import { choresApi, completionsApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import type { Chore, Completion } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { Avatar } from '../../components/Avatar';
import { Alert, Button, EmptyState, Spinner } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { useAsync } from '../../hooks/useAsync';
import { formatDateTime, formatRelative } from '../../lib/format';

interface PendingRow {
  chore: Chore;
  completion: Completion;
}

export function ConfirmationsPage() {
  const { householdId, can } = useHousehold();
  const { user } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const canConfirm = can('CONFIRM_COMPLETIONS');

  const pending = useAsync(async () => {
    const chores = await choresApi.list(householdId);
    const withPending = chores.filter((chore) => chore.hasPendingCompletion);
    const lists = await Promise.all(withPending.map((chore) => completionsApi.list(householdId, chore.id)));
    const rows: PendingRow[] = [];
    withPending.forEach((chore, index) => {
      lists[index]
        .filter((completion) => completion.status === 'PENDING')
        .forEach((completion) => rows.push({ chore, completion }));
    });
    return rows.sort((a, b) => a.completion.completedAt.localeCompare(b.completion.completedAt));
  }, [householdId]);

  async function decide(row: PendingRow, approved: boolean) {
    setBusy(row.completion.id);
    setError('');
    setNotice('');
    try {
      await completionsApi.decide(householdId, row.chore.id, row.completion.id, approved);
      setNotice(approved ? `«${row.chore.name}» підтверджено.` : `«${row.chore.name}» відхилено.`);
      await pending.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  if (pending.loading && !pending.data) return <Spinner />;
  if (pending.error) return <Alert>{errorMessage(pending.error)}</Alert>;

  const rows = pending.data ?? [];

  return (
    <div className="stack">
      <div className="row-between">
        <p className="muted" style={{ margin: 0 }}>
          Виконання, які чекають на підтвердження.
          {!canConfirm && ' У вас немає права підтверджувати, тому список лише для перегляду.'}
        </p>
        <Button size="sm" onClick={() => pending.reload()}>
          Оновити
        </Button>
      </div>
      <Alert>{error}</Alert>
      <Alert kind="success">{notice}</Alert>
      {rows.length === 0 ? (
        <div className="card">
          <EmptyState>Немає виконань, що очікують підтвердження.</EmptyState>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Обов’язок</th>
                <th>Виконавець</th>
                <th>Коли</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => {
                const own = row.completion.completedBy?.id === user?.id;
                return (
                  <tr key={row.completion.id}>
                    <td>
                      <Link to={`../chores/${row.chore.id}`}>{row.chore.name}</Link>
                    </td>
                    <td>
                      <div className="row">
                        <Avatar name={row.completion.completedBy?.displayName} size="sm" />
                        {row.completion.completedBy?.displayName ?? 'Колишній учасник'}
                        {own && <span className="muted">(ви)</span>}
                      </div>
                    </td>
                    <td>
                      {formatDateTime(row.completion.completedAt)}
                      <div className="muted small">{formatRelative(row.completion.completedAt)}</div>
                    </td>
                    <td>
                      {canConfirm && !own ? (
                        <div className="row" style={{ justifyContent: 'flex-end' }}>
                          <Button
                            size="sm"
                            variant="primary"
                            loading={busy === row.completion.id}
                            onClick={() => decide(row, true)}
                          >
                            Підтвердити
                          </Button>
                          <Button
                            size="sm"
                            variant="danger"
                            disabled={busy === row.completion.id}
                            onClick={() => decide(row, false)}
                          >
                            Відхилити
                          </Button>
                        </div>
                      ) : own ? (
                        <span className="muted small">Підтвердить інший учасник</span>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
