import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { choresApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import { Alert, Spinner } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { useAsync } from '../../hooks/useAsync';
import { ChoreForm } from './ChoreForm';

export function ChoreEditPage() {
  const { householdId, can } = useHousehold();
  const { choreId = '' } = useParams();
  const navigate = useNavigate();
  const chore = useAsync(() => choresApi.get(householdId, choreId), [householdId, choreId]);
  const detailPath = `/households/${householdId}/chores/${choreId}`;

  if (!can('MANAGE_CHORES')) return <Navigate to={detailPath} replace />;
  if (chore.loading && !chore.data) return <Spinner />;
  if (chore.error || !chore.data) return <Alert>{errorMessage(chore.error)}</Alert>;

  return (
    <div className="stack" style={{ maxWidth: 640 }}>
      <h2>Редагування: {chore.data.name}</h2>
      <ChoreForm
        initial={{
          name: chore.data.name,
          description: chore.data.description,
          recurrenceDays: chore.data.recurrenceDays,
          requiresConfirmation: chore.data.requiresConfirmation
        }}
        submitLabel="Зберегти"
        onCancel={() => navigate(detailPath)}
        onSubmit={async (value) => {
          await choresApi.update(householdId, choreId, value);
          navigate(detailPath);
        }}
      />
    </div>
  );
}
