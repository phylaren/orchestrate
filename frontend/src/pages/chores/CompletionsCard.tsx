import { useState } from 'react';
import { completionsApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import type { Assignment, Chore, Completion } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { Alert, Button, EmptyState } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { CONFIRMATION_BADGES, CONFIRMATION_LABELS, formatDateTime } from '../../lib/format';

interface Props {
  chore: Chore;
  assignment: Assignment | null;
  completions: Completion[];
  onChanged: () => Promise<void>;
}

const VISIBLE_LIMIT = 10;

export function CompletionsCard({ chore, assignment, completions, onChanged }: Props) {
  const { householdId, can } = useHousehold();
  const { user } = useAuth();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [showAll, setShowAll] = useState(false);

  const sorted = [...completions].sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  const visible = showAll ? sorted : sorted.slice(0, VISIBLE_LIMIT);
  const myTurn = assignment?.currentResponsible?.id === user?.id;
  const currentCycleDone = chore.hasPendingCompletion;
  const canConfirm = can('CONFIRM_COMPLETIONS');
  const canManage = can('MANAGE_CHORES');

  async function run(key: string, action: () => Promise<unknown>) {
    setBusy(key);
    setError('');
    try {
      await action();
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="card stack">
      <div className="row-between">
        <h3>Історія виконань</h3>
        {myTurn && !currentCycleDone && (
          <Button
            variant="primary"
            loading={busy === 'mark'}
            onClick={() => run('mark', () => completionsApi.markCompleted(householdId, chore.id))}
          >
            Відмітити виконаним
          </Button>
        )}
      </div>
      {myTurn && !currentCycleDone && chore.requiresConfirmation && (
        <p className="muted small">Після відмітки виконання має підтвердити інший учасник.</p>
      )}
      <Alert>{error}</Alert>
      {sorted.length === 0 ? (
        <EmptyState>Ще жодного виконання.</EmptyState>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Коли</th>
                <th>Хто</th>
                <th>Статус</th>
                <th>Підтвердив</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visible.map((completion) => {
                const own = completion.completedBy?.id === user?.id;
                const pending = completion.status === 'PENDING';
                const deletable =
                  (own || canManage) && (completion.status === 'PENDING' || completion.status === 'NOT_REQUIRED');
                return (
                  <tr key={completion.id}>
                    <td>{formatDateTime(completion.completedAt)}</td>
                    <td>{completion.completedBy?.displayName ?? 'Колишній учасник'}</td>
                    <td>
                      <span className={CONFIRMATION_BADGES[completion.status]}>
                        {CONFIRMATION_LABELS[completion.status]}
                      </span>
                    </td>
                    <td className="small">
                      {completion.confirmedBy ? (
                        <>
                          {completion.confirmedBy.displayName}
                          <div className="muted">{formatDateTime(completion.confirmedAt)}</div>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td>
                      <div className="row" style={{ justifyContent: 'flex-end' }}>
                        {pending && canConfirm && !own && (
                          <>
                            <Button
                              size="sm"
                              variant="primary"
                              loading={busy === `${completion.id}-ok`}
                              onClick={() =>
                                run(`${completion.id}-ok`, () =>
                                  completionsApi.decide(householdId, chore.id, completion.id, true)
                                )
                              }
                            >
                              Підтвердити
                            </Button>
                            <Button
                              size="sm"
                              variant="danger"
                              loading={busy === `${completion.id}-no`}
                              onClick={() =>
                                run(`${completion.id}-no`, () =>
                                  completionsApi.decide(householdId, chore.id, completion.id, false)
                                )
                              }
                            >
                              Відхилити
                            </Button>
                          </>
                        )}
                        {deletable && (
                          <Button
                            size="sm"
                            variant="ghost"
                            loading={busy === `${completion.id}-del`}
                            onClick={() => {
                              if (!window.confirm('Видалити цей запис про виконання?')) return;
                              void run(`${completion.id}-del`, () =>
                                completionsApi.remove(householdId, chore.id, completion.id)
                              );
                            }}
                          >
                            Видалити
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {sorted.length > VISIBLE_LIMIT && (
        <div>
          <Button size="sm" variant="ghost" onClick={() => setShowAll((value) => !value)}>
            {showAll ? 'Згорнути' : `Показати всі (${sorted.length})`}
          </Button>
        </div>
      )}
    </div>
  );
}
