import { useMemo, useState } from 'react';
import { householdsApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import { useAuth } from '../../auth/AuthContext';
import { Alert, Button, EmptyState, Field, Spinner } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { useAsync } from '../../hooks/useAsync';
import { currentMonth, isValidPeriod, lastDays, periodToInstants, type Period } from '../../lib/period';
import './statistics.css';

const PRESETS: { label: string; period: () => Period }[] = [
  { label: '7 днів', period: () => lastDays(7) },
  { label: '30 днів', period: () => lastDays(30) },
  { label: 'Цей місяць', period: () => currentMonth() },
  { label: '90 днів', period: () => lastDays(90) }
];

export function StatisticsPage() {
  const { householdId } = useHousehold();
  const { user } = useAuth();
  const [draft, setDraft] = useState<Period>(() => lastDays(30));
  const [period, setPeriod] = useState<Period>(draft);
  const valid = isValidPeriod(draft);

  const stats = useAsync(() => {
    const { from, to } = periodToInstants(period);
    return householdsApi.statistics(householdId, from, to);
  }, [householdId, period.from, period.to]);

  const summary = useMemo(() => {
    const members = [...(stats.data?.members ?? [])].sort((a, b) => b.totalCount - a.totalCount);
    const total = members.reduce((sum, member) => sum + member.totalCount, 0);
    const max = Math.max(1, ...members.map((member) => member.totalCount));
    const byChore = new Map<string, { name: string; count: number }>();
    members.forEach((member) =>
      member.byChore.forEach((item) => {
        const current = byChore.get(item.choreId) ?? { name: item.choreName, count: 0 };
        current.count += item.count;
        byChore.set(item.choreId, current);
      })
    );
    const chores = [...byChore.values()].sort((a, b) => b.count - a.count);
    const choreMax = Math.max(1, ...chores.map((chore) => chore.count));
    const mine = members.find((member) => member.user.id === user?.id)?.totalCount ?? 0;
    return { members, total, max, chores, choreMax, mine };
  }, [stats.data, user?.id]);

  function applyPreset(next: Period) {
    setDraft(next);
    setPeriod(next);
  }

  return (
    <div className="stack">
      <div className="card stack">
        <div className="row">
          {PRESETS.map((preset) => (
            <Button key={preset.label} size="sm" onClick={() => applyPreset(preset.period())}>
              {preset.label}
            </Button>
          ))}
        </div>
        <div className="row" style={{ alignItems: 'flex-end' }}>
          <Field label="З" htmlFor="stats-from">
            <input
              id="stats-from"
              type="date"
              value={draft.from}
              onChange={(e) => setDraft({ ...draft, from: e.target.value })}
            />
          </Field>
          <Field label="По" htmlFor="stats-to">
            <input id="stats-to" type="date" value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} />
          </Field>
          <Button variant="primary" disabled={!valid} onClick={() => setPeriod(draft)}>
            Показати
          </Button>
        </div>
        {!valid && <span className="field-error">Дата початку має бути не пізніше дати кінця.</span>}
        <p className="muted small" style={{ margin: 0 }}>
          Враховуються лише підтверджені виконання та ті, що не потребують підтвердження.
        </p>
      </div>

      {stats.loading && !stats.data ? (
        <Spinner />
      ) : stats.error ? (
        <Alert>{errorMessage(stats.error)}</Alert>
      ) : (
        <>
          <div className="stat-tiles">
            <div className="card stat-tile">
              <div className="stat-value">{summary.total}</div>
              <div className="stat-label">виконань за період</div>
            </div>
            <div className="card stat-tile">
              <div className="stat-value">{summary.mine}</div>
              <div className="stat-label">з них ваших</div>
            </div>
            <div className="card stat-tile">
              <div className="stat-value">{summary.chores.length}</div>
              <div className="stat-label">обов’язків виконувалось</div>
            </div>
          </div>

          <div className="grid-2" style={{ alignItems: 'start' }}>
            <div className="card stack-sm">
              <h3>За учасниками</h3>
              {summary.members.length === 0 ? (
                <EmptyState>Немає даних.</EmptyState>
              ) : (
                summary.members.map((member) => (
                  <div key={member.user.id} className="bar-row">
                    <span className="bar-label" title={member.user.displayName ?? undefined}>
                      {member.user.displayName}
                      {member.user.id === user?.id && <span className="muted"> (ви)</span>}
                    </span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${(member.totalCount / summary.max) * 100}%` }} />
                    </div>
                    <span className="bar-value">{member.totalCount}</span>
                  </div>
                ))
              )}
            </div>
            <div className="card stack-sm">
              <h3>За обов’язками</h3>
              {summary.chores.length === 0 ? (
                <EmptyState>За цей період виконань немає.</EmptyState>
              ) : (
                summary.chores.map((chore) => (
                  <div key={chore.name} className="bar-row">
                    <span className="bar-label" title={chore.name}>
                      {chore.name}
                    </span>
                    <div className="bar-track">
                      <div className="bar-fill" style={{ width: `${(chore.count / summary.choreMax) * 100}%` }} />
                    </div>
                    <span className="bar-value">{chore.count}</span>
                  </div>
                ))
              )}
            </div>
          </div>

          {summary.members.some((member) => member.byChore.length > 0) && (
            <div className="card table-wrap">
              <h3>Деталізація</h3>
              <table>
                <thead>
                  <tr>
                    <th>Учасник</th>
                    <th>Обов’язок</th>
                    <th style={{ textAlign: 'right' }}>Кількість</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.members.flatMap((member) =>
                    member.byChore.map((item, index) => (
                      <tr key={`${member.user.id}-${item.choreId}`}>
                        <td>{index === 0 ? member.user.displayName : ''}</td>
                        <td>{item.choreName}</td>
                        <td style={{ textAlign: 'right' }}>{item.count}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  );
}
