import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { householdsApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import { MEMBERSHIP_PERMISSIONS, type Membership, type MembershipPermission } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { Avatar } from '../../components/Avatar';
import { Alert, Button } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { formatDate, PERMISSION_DESCRIPTIONS, PERMISSION_LABELS } from '../../lib/format';
import '../households.css';
import { InvitationCard } from './InvitationCard';

export function MembersPage() {
  const { householdId, household, members, can, reload } = useHousehold();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<MembershipPermission[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const canManage = can('MANAGE_MEMBERS');
  const sorted = [...members].sort((a, b) => {
    if (a.user.id === household.owner?.id) return -1;
    if (b.user.id === household.owner?.id) return 1;
    return (a.user.displayName ?? '').localeCompare(b.user.displayName ?? '', 'uk');
  });

  async function run(key: string, action: () => Promise<unknown>, message: string) {
    setBusy(key);
    setError('');
    setNotice('');
    try {
      await action();
      setNotice(message);
      await reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  function startEdit(member: Membership) {
    setEditing(member.user.id);
    setDraft([...member.permissions]);
  }

  function toggle(permission: MembershipPermission) {
    setDraft((current) =>
      current.includes(permission) ? current.filter((item) => item !== permission) : [...current, permission]
    );
  }

  function remove(member: Membership) {
    const self = member.user.id === user?.id;
    const question = self
      ? `Вийти з дому «${household.name}»?`
      : `Видалити ${member.user.displayName} з дому? Учасника також буде прибрано з усіх груп виконання.`;
    if (!window.confirm(question)) return;
    if (self) {
      void (async () => {
        setBusy(member.user.id);
        setError('');
        try {
          await householdsApi.removeMember(householdId, member.user.id);
          navigate('/households', { replace: true });
        } catch (err) {
          setError(errorMessage(err));
          setBusy(null);
        }
      })();
      return;
    }
    void run(member.user.id, () => householdsApi.removeMember(householdId, member.user.id), 'Учасника видалено.');
  }

  return (
    <div className="stack">
      <Alert>{error}</Alert>
      <Alert kind="success">{notice}</Alert>
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card stack" style={{ gridColumn: can('INVITE_MEMBERS') ? undefined : '1 / -1' }}>
          <h3>Учасники ({members.length})</h3>
          <ul className="list">
            {sorted.map((member) => {
              const isOwner = member.user.id === household.owner?.id;
              const self = member.user.id === user?.id;
              const editable = canManage && !isOwner && !self;
              return (
                <li key={member.user.id} className="stack-sm">
                  <div className="row-between">
                    <div className="row">
                      <Avatar name={member.user.displayName} />
                      <div>
                        <div>
                          <strong>{member.user.displayName}</strong> {self && <span className="muted">(ви)</span>}
                        </div>
                        <div className="muted small">Учасник з {formatDate(member.joinedAt)}</div>
                      </div>
                    </div>
                    <div className="row">
                      {editable && editing !== member.user.id && (
                        <Button size="sm" onClick={() => startEdit(member)}>
                          Права
                        </Button>
                      )}
                      {!isOwner && (self || canManage) && (
                        <Button size="sm" variant="ghost" loading={busy === member.user.id} onClick={() => remove(member)}>
                          {self ? 'Вийти' : 'Видалити'}
                        </Button>
                      )}
                    </div>
                  </div>
                  {editing === member.user.id ? (
                    <div className="stack-sm card" style={{ background: 'var(--surface-muted)' }}>
                      {MEMBERSHIP_PERMISSIONS.map((permission) => (
                        <label key={permission} className="checkbox">
                          <input
                            type="checkbox"
                            checked={draft.includes(permission)}
                            onChange={() => toggle(permission)}
                          />
                          <span>
                            {PERMISSION_LABELS[permission]}
                            <span className="muted small"> — {PERMISSION_DESCRIPTIONS[permission]}</span>
                          </span>
                        </label>
                      ))}
                      <div className="row">
                        <Button
                          size="sm"
                          variant="primary"
                          loading={busy === `${member.user.id}-perm`}
                          onClick={() =>
                            run(
                              `${member.user.id}-perm`,
                              async () => {
                                await householdsApi.updatePermissions(householdId, member.user.id, draft);
                                setEditing(null);
                              },
                              'Права оновлено.'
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
                  ) : (
                    <div className="row">
                      {isOwner ? (
                        <span className="badge badge-primary">Власник · усі права</span>
                      ) : member.permissions.length === 0 ? (
                        <span className="badge">Без адміністративних прав</span>
                      ) : (
                        member.permissions.map((permission) => (
                          <span key={permission} className="badge">
                            {PERMISSION_LABELS[permission]}
                          </span>
                        ))
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
        {can('INVITE_MEMBERS') && <InvitationCard />}
      </div>
    </div>
  );
}
