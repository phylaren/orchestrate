import { Navigate, useNavigate } from 'react-router-dom';
import { choresApi } from '../../api/endpoints';
import { useHousehold } from '../../household/HouseholdContext';
import { ChoreForm } from './ChoreForm';

export function ChoreCreatePage() {
  const { householdId, can } = useHousehold();
  const navigate = useNavigate();

  if (!can('MANAGE_CHORES')) return <Navigate to={`/households/${householdId}`} replace />;

  return (
    <div className="stack" style={{ maxWidth: 640 }}>
      <h2>Новий обов’язок</h2>
      <ChoreForm
        submitLabel="Створити"
        onCancel={() => navigate(`/households/${householdId}`)}
        onSubmit={async (value) => {
          const chore = await choresApi.create(householdId, value);
          navigate(`/households/${householdId}/chores/${chore.id}`);
        }}
      />
    </div>
  );
}
