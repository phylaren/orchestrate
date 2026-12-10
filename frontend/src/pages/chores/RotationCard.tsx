import type { Assignment, RotationSchedule } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { Avatar } from '../../components/Avatar';
import { EmptyState } from '../../components/ui';
import { formatDateTime, formatRelative } from '../../lib/format';

interface Props {
  assignment: Assignment | null;
  rotation: RotationSchedule | null;
}

export function RotationCard({ assignment, rotation }: Props) {
  const { user } = useAuth();
  const responsible = assignment?.currentResponsible ?? null;

  return (
    <div className="card stack">
      <h3>Поточна черга</h3>
      {!responsible ? (
        <EmptyState>Відповідального немає — додайте учасників до групи.</EmptyState>
      ) : (
        <>
          <div className="row">
            <Avatar name={responsible.displayName} />
            <div>
              <div>
                <strong>{responsible.displayName}</strong>
                {responsible.id === user?.id && <span className="badge badge-primary" style={{ marginLeft: 8 }}>Ви</span>}
              </div>
              <div className="muted small">Цикл №{assignment?.cycleNumber}</div>
            </div>
          </div>
          <div className="stack-sm small">
            <div>
              <span className="muted">Початок циклу: </span>
              {formatDateTime(assignment?.cycleStartedAt)}
            </div>
            <div>
              <span className="muted">Дедлайн: </span>
              {formatDateTime(assignment?.dueAt)}{' '}
              {assignment?.dueAt && <span className="muted">({formatRelative(assignment.dueAt)})</span>}
              {assignment?.overdue && <span className="badge badge-danger" style={{ marginLeft: 8 }}>Прострочено</span>}
            </div>
          </div>
        </>
      )}
      {rotation && rotation.order.length > 0 && (
        <>
          <hr className="divider" />
          <h3>Порядок ротації</h3>
          <ol className="stack-sm" style={{ margin: 0, paddingLeft: 20 }}>
            {rotation.order.map((member) => (
              <li key={member.id}>
                {member.displayName ?? 'Колишній учасник'}
                {member.id === rotation.currentResponsible?.id && <span className="muted"> — зараз</span>}
              </li>
            ))}
          </ol>
        </>
      )}
    </div>
  );
}
