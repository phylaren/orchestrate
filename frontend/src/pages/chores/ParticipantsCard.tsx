import { useState } from 'react';
import { choresApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import type { Participant } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { Avatar } from '../../components/Avatar';
import { Alert, Button, EmptyState } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { formatDate } from '../../lib/format';

interface Props {
  choreId: string;
  participants: Participant[];
  onChanged: () => Promise<void>;
}

export function ParticipantsCard({ choreId, participants, onChanged }: Props) {
  const { householdId, members, can } = useHousehold();
  const { user } = useAuth();
  const [selected, setSelected] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const joined = participants.some((participant) => participant.user.id === user?.id);
  const candidates = members.filter((member) => !participants.some((p) => p.user.id === member.user.id));
  const canAssign = can('ASSIGN_PARTICIPANTS');
  const canManage = can('MANAGE_CHORES');

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await action();
      await onChanged();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function remove(participant: Participant) {
    const self = participant.user.id === user?.id;
    const question = self
      ? 'Вийти з групи виконання?'
      : `Видалити ${participant.user.displayName ?? 'учасника'} з групи виконання?`;
    if (!window.confirm(question)) return;
    void run(() => choresApi.removeParticipant(householdId, choreId, participant.user.id));
  }

  return (
    <div className="card stack">
      <div className="row-between">
        <h3>Група виконання</h3>
        {!joined && (
          <Button size="sm" variant="primary" loading={busy} onClick={() => run(() => choresApi.join(householdId, choreId))}>
            Приєднатися
          </Button>
        )}
      </div>
      <Alert>{error}</Alert>
      {participants.length === 0 ? (
        <EmptyState>У групі ще немає учасників.</EmptyState>
      ) : (
        <ul className="list">
          {participants.map((participant) => {
            const self = participant.user.id === user?.id;
            return (
              <li key={participant.user.id} className="row-between">
                <div className="row">
                  <Avatar name={participant.user.displayName} size="sm" />
                  <div>
                    <div>
                      {participant.user.displayName ?? 'Колишній учасник'} {self && <span className="muted">(ви)</span>}
                    </div>
                    <div className="muted small">
                      з {formatDate(participant.joinedAt)}
                      {participant.addedByAdmin && ' · додано адміністратором'}
                    </div>
                  </div>
                </div>
                {(self || canManage) && (
                  <Button size="sm" variant="ghost" disabled={busy} onClick={() => remove(participant)}>
                    {self ? 'Вийти' : 'Видалити'}
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {canAssign && candidates.length > 0 && (
        <div className="row">
          <select value={selected} onChange={(e) => setSelected(e.target.value)} style={{ flex: 1, minWidth: 180 }}>
            <option value="">Додати мешканця…</option>
            {candidates.map((member) => (
              <option key={member.user.id} value={member.user.id}>
                {member.user.displayName}
              </option>
            ))}
          </select>
          <Button
            size="sm"
            disabled={!selected}
            loading={busy}
            onClick={() =>
              run(async () => {
                await choresApi.addParticipant(householdId, choreId, selected);
                setSelected('');
              })
            }
          >
            Додати
          </Button>
        </div>
      )}
    </div>
  );
}
