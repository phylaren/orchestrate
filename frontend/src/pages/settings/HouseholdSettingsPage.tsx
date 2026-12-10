import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { householdsApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import { useAuth } from '../../auth/AuthContext';
import { Alert, Button, Field } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { formatDate } from '../../lib/format';

export function HouseholdSettingsPage() {
  const { householdId, household, members, isOwner, reload } = useHousehold();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(household.name);
  const [renaming, setRenaming] = useState(false);
  const [renameError, setRenameError] = useState('');
  const [renameNotice, setRenameNotice] = useState('');

  const [newOwner, setNewOwner] = useState('');
  const [transferring, setTransferring] = useState(false);
  const [transferError, setTransferError] = useState('');

  const [dangerBusy, setDangerBusy] = useState(false);
  const [dangerError, setDangerError] = useState('');
  const [confirmName, setConfirmName] = useState('');

  const others = members.filter((member) => member.user.id !== user?.id);

  async function handleRename(event: FormEvent) {
    event.preventDefault();
    setRenameError('');
    setRenameNotice('');
    const trimmed = name.trim();
    if (!trimmed) {
      setRenameError('Вкажіть назву.');
      return;
    }
    setRenaming(true);
    try {
      await householdsApi.rename(householdId, trimmed);
      await reload();
      setRenameNotice('Назву змінено.');
    } catch (err) {
      setRenameError(errorMessage(err));
    } finally {
      setRenaming(false);
    }
  }

  async function handleTransfer(event: FormEvent) {
    event.preventDefault();
    if (!newOwner) return;
    const target = others.find((member) => member.user.id === newOwner);
    if (!window.confirm(`Передати власність ${target?.user.displayName ?? 'учаснику'}? Ви залишитеся учасником дому.`)) return;
    setTransferring(true);
    setTransferError('');
    try {
      await householdsApi.transferOwnership(householdId, newOwner);
      setNewOwner('');
      await reload();
    } catch (err) {
      setTransferError(errorMessage(err));
    } finally {
      setTransferring(false);
    }
  }

  async function handleLeave() {
    if (!user || !window.confirm(`Вийти з дому «${household.name}»?`)) return;
    setDangerBusy(true);
    setDangerError('');
    try {
      await householdsApi.removeMember(householdId, user.id);
      navigate('/households', { replace: true });
    } catch (err) {
      setDangerError(errorMessage(err));
      setDangerBusy(false);
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Остаточно видалити дім «${household.name}» разом з усіма обов’язками?`)) return;
    setDangerBusy(true);
    setDangerError('');
    try {
      await householdsApi.remove(householdId);
      navigate('/households', { replace: true });
    } catch (err) {
      setDangerError(errorMessage(err));
      setDangerBusy(false);
    }
  }

  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      <div className="card stack-sm">
        <h3>Про дім</h3>
        <div className="small">
          <span className="muted">Створено: </span>
          {formatDate(household.createdAt)}
        </div>
        <div className="small">
          <span className="muted">Власник: </span>
          {household.owner?.displayName ?? '—'}
        </div>
        <div className="small">
          <span className="muted">Ідентифікатор: </span>
          <code>{household.id}</code>
        </div>
      </div>

      {isOwner && (
        <form className="card stack" onSubmit={handleRename} noValidate>
          <h3>Назва</h3>
          <Alert>{renameError}</Alert>
          <Alert kind="success">{renameNotice}</Alert>
          <Field label="Назва дому" htmlFor="settings-name" hint="До 120 символів">
            <input
              id="settings-name"
              type="text"
              maxLength={120}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <div>
            <Button type="submit" variant="primary" loading={renaming} disabled={name.trim() === household.name}>
              Зберегти
            </Button>
          </div>
        </form>
      )}

      {isOwner && (
        <form className="card stack" onSubmit={handleTransfer} noValidate>
          <h3>Передати власність</h3>
          <p className="muted small" style={{ margin: 0 }}>
            Новий власник отримає всі права. Щоб вийти з дому, власнику спершу потрібно передати власність.
          </p>
          <Alert>{transferError}</Alert>
          {others.length === 0 ? (
            <p className="muted small">У домі немає інших учасників.</p>
          ) : (
            <div className="row">
              <select value={newOwner} onChange={(e) => setNewOwner(e.target.value)} style={{ flex: 1, minWidth: 200 }}>
                <option value="">Оберіть учасника…</option>
                {others.map((member) => (
                  <option key={member.user.id} value={member.user.id}>
                    {member.user.displayName}
                  </option>
                ))}
              </select>
              <Button type="submit" loading={transferring} disabled={!newOwner}>
                Передати
              </Button>
            </div>
          )}
        </form>
      )}

      <div className="card stack" style={{ borderColor: 'var(--danger)' }}>
        <h3>Небезпечна зона</h3>
        <Alert>{dangerError}</Alert>
        {isOwner ? (
          <>
            <p className="small" style={{ margin: 0 }}>
              Видалення дому незворотне: зникнуть усі обов’язки, історія виконань і запрошення. Щоб підтвердити, введіть
              назву дому.
            </p>
            <input
              type="text"
              aria-label="Назва дому для підтвердження"
              value={confirmName}
              onChange={(e) => setConfirmName(e.target.value)}
              placeholder={household.name}
            />
            <div>
              <Button variant="danger" loading={dangerBusy} disabled={confirmName !== household.name} onClick={handleDelete}>
                Видалити дім
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="small" style={{ margin: 0 }}>
              Після виходу вас буде прибрано з усіх груп виконання цього дому.
            </p>
            <div>
              <Button variant="danger" loading={dangerBusy} onClick={handleLeave}>
                Вийти з дому
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
