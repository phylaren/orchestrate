import { useState, type FormEvent } from 'react';
import { swapsApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import type { Assignment, Participant, SwapRequest, SwapRequestStatus, SwapType } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { Alert, Button, EmptyState, Field } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { useAsync } from '../../hooks/useAsync';
import { formatDateTime, SWAP_STATUS_BADGES, SWAP_STATUS_LABELS, SWAP_TYPE_LABELS } from '../../lib/format';

const MAX_CYCLES_AHEAD = 10;

interface Props {
  choreId: string;
  assignment: Assignment | null;
  participants: Participant[];
  onChanged: () => Promise<void>;
}

interface SwapFormValue {
  swapType: SwapType;
  cycleNumber: number | null;
}

function SwapTerms({
  value,
  onChange,
  minCycle,
  idPrefix
}: {
  value: SwapFormValue;
  onChange: (value: SwapFormValue) => void;
  minCycle: number;
  idPrefix: string;
}) {
  return (
    <>
      <Field
        label="Тип обміну"
        htmlFor={`${idPrefix}-type`}
        hint={
          value.swapType === 'PERMANENT'
            ? 'Ви назавжди міняєтеся місцями в порядку ротації.'
            : 'Отримувач виконає обов’язок замість вас лише у вибраному циклі.'
        }
      >
        <select
          id={`${idPrefix}-type`}
          value={value.swapType}
          onChange={(e) =>
            onChange({
              swapType: e.target.value as SwapType,
              cycleNumber: e.target.value === 'TEMPORARY' ? value.cycleNumber ?? minCycle : null
            })
          }
        >
          <option value="TEMPORARY">{SWAP_TYPE_LABELS.TEMPORARY}</option>
          <option value="PERMANENT">{SWAP_TYPE_LABELS.PERMANENT}</option>
        </select>
      </Field>
      {value.swapType === 'TEMPORARY' && (
        <Field
          label="Номер циклу"
          htmlFor={`${idPrefix}-cycle`}
          hint={`Від ${minCycle} до ${minCycle + MAX_CYCLES_AHEAD - 1}`}
        >
          <input
            id={`${idPrefix}-cycle`}
            type="number"
            min={minCycle}
            max={minCycle + MAX_CYCLES_AHEAD - 1}
            value={value.cycleNumber ?? ''}
            onChange={(e) => onChange({ ...value, cycleNumber: e.target.value ? Number(e.target.value) : null })}
          />
        </Field>
      )}
    </>
  );
}

export function SwapRequestsCard({ choreId, assignment, participants, onChanged }: Props) {
  const { householdId } = useHousehold();
  const { user } = useAuth();
  const [statusFilter, setStatusFilter] = useState<SwapRequestStatus | ''>('PENDING');
  const requests = useAsync(
    () => swapsApi.list(householdId, choreId, statusFilter || undefined),
    [householdId, choreId, statusFilter]
  );
  const minCycle = Math.max(1, (assignment?.cycleNumber ?? 0) + 1);

  const [creating, setCreating] = useState(false);
  const [receiver, setReceiver] = useState('');
  const [terms, setTerms] = useState<SwapFormValue>({ swapType: 'TEMPORARY', cycleNumber: minCycle });
  const [editing, setEditing] = useState<string | null>(null);
  const [editTerms, setEditTerms] = useState<SwapFormValue>({ swapType: 'TEMPORARY', cycleNumber: null });
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');

  const isParticipant = participants.some((participant) => participant.user.id === user?.id);
  const others = participants.filter((participant) => participant.user.id !== user?.id);

  async function run(key: string, action: () => Promise<unknown>, after?: () => void) {
    setBusy(key);
    setError('');
    try {
      await action();
      after?.();
      await Promise.all([requests.reload(), onChanged()]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  function handleCreate(event: FormEvent) {
    event.preventDefault();
    if (!receiver) {
      setError('Оберіть, з ким обмінятися.');
      return;
    }
    if (terms.swapType === 'TEMPORARY' && !terms.cycleNumber) {
      setError('Вкажіть номер циклу.');
      return;
    }
    void run(
      'create',
      () => swapsApi.create(householdId, choreId, { receiverUserId: receiver, ...terms }),
      () => {
        setCreating(false);
        setReceiver('');
        setStatusFilter('PENDING');
      }
    );
  }

  function startEdit(request: SwapRequest) {
    setEditing(request.id);
    setEditTerms({ swapType: request.swapType, cycleNumber: request.cycleNumber });
  }

  function renderActions(request: SwapRequest) {
    if (request.status !== 'PENDING') return null;
    if (request.receiver.id === user?.id) {
      return (
        <div className="row">
          <Button
            size="sm"
            variant="primary"
            loading={busy === `${request.id}-accept`}
            onClick={() =>
              run(`${request.id}-accept`, () => swapsApi.respond(householdId, choreId, request.id, 'ACCEPTED'))
            }
          >
            Прийняти
          </Button>
          <Button
            size="sm"
            variant="danger"
            loading={busy === `${request.id}-reject`}
            onClick={() =>
              run(`${request.id}-reject`, () => swapsApi.respond(householdId, choreId, request.id, 'REJECTED'))
            }
          >
            Відхилити
          </Button>
        </div>
      );
    }
    if (request.initiator.id === user?.id) {
      return (
        <div className="row">
          <Button size="sm" onClick={() => startEdit(request)}>
            Змінити
          </Button>
          <Button
            size="sm"
            variant="ghost"
            loading={busy === `${request.id}-delete`}
            onClick={() => {
              if (!window.confirm('Скасувати запит на обмін?')) return;
              void run(`${request.id}-delete`, () => swapsApi.remove(householdId, choreId, request.id));
            }}
          >
            Скасувати
          </Button>
        </div>
      );
    }
    return null;
  }

  return (
    <div className="card stack">
      <div className="row-between">
        <h3>Обміни чергою</h3>
        <div className="row">
          <select
            aria-label="Фільтр за статусом"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as SwapRequestStatus | '')}
            style={{ width: 'auto' }}
          >
            <option value="">Усі</option>
            <option value="PENDING">{SWAP_STATUS_LABELS.PENDING}</option>
            <option value="ACCEPTED">{SWAP_STATUS_LABELS.ACCEPTED}</option>
            <option value="REJECTED">{SWAP_STATUS_LABELS.REJECTED}</option>
          </select>
          {isParticipant && others.length > 0 && !creating && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setCreating(true);
                setTerms({ swapType: 'TEMPORARY', cycleNumber: minCycle });
              }}
            >
              Запропонувати обмін
            </Button>
          )}
        </div>
      </div>

      <Alert>{error}</Alert>

      {creating && (
        <form className="stack card" style={{ background: 'var(--surface-muted)' }} onSubmit={handleCreate} noValidate>
          <Field label="З ким обмінятися" htmlFor="swap-receiver">
            <select id="swap-receiver" value={receiver} onChange={(e) => setReceiver(e.target.value)}>
              <option value="">Оберіть учасника…</option>
              {others.map((participant) => (
                <option key={participant.user.id} value={participant.user.id}>
                  {participant.user.displayName}
                </option>
              ))}
            </select>
          </Field>
          <SwapTerms value={terms} onChange={setTerms} minCycle={minCycle} idPrefix="swap-new" />
          <div className="row">
            <Button type="submit" variant="primary" loading={busy === 'create'}>
              Надіслати запит
            </Button>
            <Button onClick={() => setCreating(false)}>Скасувати</Button>
          </div>
        </form>
      )}

      {requests.loading && !requests.data ? (
        <div className="muted small">Завантаження…</div>
      ) : requests.error ? (
        <Alert>{errorMessage(requests.error)}</Alert>
      ) : !requests.data || requests.data.length === 0 ? (
        <EmptyState>Запитів немає.</EmptyState>
      ) : (
        <ul className="list">
          {requests.data.map((request) => (
            <li key={request.id} className="stack-sm">
              <div className="row-between">
                <div>
                  <strong>{request.initiator.displayName}</strong> → <strong>{request.receiver.displayName}</strong>
                  <div className="muted small">
                    {SWAP_TYPE_LABELS[request.swapType]}
                    {request.swapType === 'TEMPORARY' && request.cycleNumber != null && `, цикл №${request.cycleNumber}`}
                    {' · '}
                    {formatDateTime(request.createdAt)}
                  </div>
                </div>
                <div className="row">
                  <span className={SWAP_STATUS_BADGES[request.status]}>{SWAP_STATUS_LABELS[request.status]}</span>
                  {editing !== request.id && renderActions(request)}
                </div>
              </div>
              {editing === request.id && (
                <div className="stack card" style={{ background: 'var(--surface-muted)' }}>
                  <SwapTerms value={editTerms} onChange={setEditTerms} minCycle={minCycle} idPrefix={`swap-${request.id}`} />
                  <div className="row">
                    <Button
                      variant="primary"
                      size="sm"
                      loading={busy === `${request.id}-edit`}
                      onClick={() =>
                        run(
                          `${request.id}-edit`,
                          () => swapsApi.update(householdId, choreId, request.id, editTerms),
                          () => setEditing(null)
                        )
                      }
                    >
                      Зберегти
                    </Button>
                    <Button size="sm" onClick={() => setEditing(null)}>
                      Скасувати
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
