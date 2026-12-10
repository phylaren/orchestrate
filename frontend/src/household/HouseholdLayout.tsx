import { Link, NavLink, Outlet, useParams } from 'react-router-dom';
import { ApiError, errorMessage } from '../api/errors';
import { Alert, Spinner } from '../components/ui';
import { HouseholdProvider, useHousehold, useHouseholdData } from './HouseholdContext';
import './household.css';

interface Tab {
  to: string;
  label: string;
  end?: boolean;
}

const TABS: Tab[] = [
  { to: '', label: 'Обов’язки', end: true },
  { to: 'confirmations', label: 'Підтвердження' },
  { to: 'members', label: 'Учасники' },
  { to: 'statistics', label: 'Статистика' },
  { to: 'photos', label: 'Фото кімнат' },
  { to: 'settings', label: 'Налаштування' }
];

function HouseholdHeader() {
  const { household, members, isOwner } = useHousehold();
  return (
    <div className="household-header">
      <div className="breadcrumbs">
        <Link to="/households">Домогосподарства</Link> / {household.name}
      </div>
      <div className="row-between">
        <h1>{household.name}</h1>
        <div className="row">
          {isOwner && <span className="badge badge-primary">Ви власник</span>}
          <span className="badge">{members.length} учасн.</span>
        </div>
      </div>
      <p className="muted small">Власник: {household.owner?.displayName ?? '—'}</p>
    </div>
  );
}

export function HouseholdLayout() {
  const { householdId = '' } = useParams();
  const { data, error, loading, reload } = useHouseholdData(householdId);

  if (loading && !data) return <Spinner />;
  if (error || !data) {
    const notFound = error instanceof ApiError && (error.status === 404 || error.status === 403);
    return (
      <div className="stack">
        <Alert>{notFound ? 'Дім не знайдено або у вас немає до нього доступу.' : errorMessage(error)}</Alert>
        <Link to="/households">← До списку домогосподарств</Link>
      </div>
    );
  }

  return (
    <HouseholdProvider householdId={householdId} data={data} reload={reload}>
      <HouseholdHeader />
      <nav className="tabs">
        {TABS.map((tab) => (
          <NavLink key={tab.to} to={tab.to} end={tab.end}>
            {tab.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </HouseholdProvider>
  );
}
