import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { choresApi, completionsApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import type { Chore } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { Avatar } from '../../components/Avatar';
import { Alert, Button, EmptyState, Spinner } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { useAsync } from '../../hooks/useAsync';
import { formatRecurrence } from '../../lib/format';
import './chores.css';

type Filter = 'all' | 'turn' | 'joined' | 'attention';

const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Усі' },
  { value: 'turn', label: 'Моя черга' },
  { value: 'joined', label: 'Я в групі' },
  { value: 'attention', label: 'Без учасників' }
];

export function ChoreBoardPage() {
  const { householdId, can } = useHousehold();
  const { user } = useAuth();
  const chores = useAsync(() => choresApi.list(householdId), [householdId]);
  const [filter, setFilter] = useState<Filter>('all');
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');

  const isMyTurn = (chore: Chore) => chore.currentResponsible?.id === user?.id;

  const visible = useMemo(() => {
    const list = chores.data ?? [];
    switch (filter) {
      case 'turn':
        return list.filter(isMyTurn);
      case 'joined':
        return list.filter((chore) => chore.joined);
      case 'attention':
        return list.filter((chore) => chore.needsAttention);
      default:
        return list;
    }
  }, [chores.data, filter, user?.id]);

  async function run(chore: Chore, action: () => Promise<unknown>, message: string) {
    setBusy(chore.id);
    setActionError('');
    setNotice('');
    try {
      await action();
      setNotice(message);
      await chores.reload();
    } catch (err) {
      setActionError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack">
      <div className="row-between">
        <div className="filters" role="tablist">
          {FILTERS.map((item) => (
            <Button
              key={item.value}
              size="sm"
              className={filter === item.value ? 'active' : undefined}
              onClick={() => setFilter(item.value)}
            >
              {item.label}
            </Button>
          ))}
        </div>
        {can('MANAGE_CHORES') && (
          <div className="row">
            <Link to="chores/import" className="btn">
              Імпорт CSV
            </Link>
            <Link to="chores/new" className="btn btn-primary">
              Новий обов’язок
            </Link>
          </div>
        )}
      </div>

      <Alert>{actionError}</Alert>
      <Alert kind="success">{notice}</Alert>

      {chores.loading && !chores.data ? (
        <Spinner />
      ) : chores.error ? (
        <Alert>{errorMessage(chores.error)}</Alert>
      ) : visible.length === 0 ? (
        <div className="card">
          <EmptyState>{filter === 'all' ? 'У цьому домі ще немає обов’язків.' : 'Нічого не знайдено.'}</EmptyState>
        </div>
      ) : (
        <div className="grid">
          {visible.map((chore) => (
            <div key={chore.id} className={isMyTurn(chore) ? 'card chore-card my-turn' : 'card chore-card'}>
              <div className="row-between">
                <h3>
                  <Link to={`chores/${chore.id}`}>{chore.name}</Link>
                </h3>
                <span className="badge">{formatRecurrence(chore.recurrenceDays)}</span>
              </div>
              <div className="row">
                {isMyTurn(chore) && <span className="badge badge-primary">Ваша черга</span>}
                {chore.joined && !isMyTurn(chore) && <span className="badge">Ви в групі</span>}
                {chore.needsAttention && <span className="badge badge-warning">Немає учасників</span>}
                {chore.hasPendingCompletion && <span className="badge badge-warning">Очікує підтвердження</span>}
                {chore.requiresConfirmation && <span className="badge">З підтвердженням</span>}
              </div>
              <div className="chore-meta">
                {chore.currentResponsible ? (
                  <>
                    <Avatar name={chore.currentResponsible.displayName} size="sm" />
                    <span>Відповідальний: {chore.currentResponsible.displayName}</span>
                  </>
                ) : (
                  <span>Відповідального немає</span>
                )}
              </div>
              <div className="chore-meta">У групі: {chore.participantCount}</div>
              <div className="chore-actions">
                {isMyTurn(chore) && !chore.hasPendingCompletion && (
                  <Button
                    variant="primary"
                    size="sm"
                    loading={busy === chore.id}
                    onClick={() =>
                      run(chore, () => completionsApi.markCompleted(householdId, chore.id), `«${chore.name}» відмічено як виконане.`)
                    }
                  >
                    Виконано
                  </Button>
                )}
                {!chore.joined && (
                  <Button
                    size="sm"
                    loading={busy === chore.id}
                    onClick={() => run(chore, () => choresApi.join(householdId, chore.id), `Ви приєдналися до «${chore.name}».`)}
                  >
                    Приєднатися
                  </Button>
                )}
                <Link to={`chores/${chore.id}`} className="btn btn-sm btn-ghost">
                  Детальніше
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
