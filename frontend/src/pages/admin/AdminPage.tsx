import { useMemo, useState, type FormEvent } from 'react';
import { adminApi, usersApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import type { AuditExportReport } from '../../api/types';
import { useAuth } from '../../auth/AuthContext';
import { Avatar } from '../../components/Avatar';
import { Alert, Button, EmptyState, Field, Spinner } from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { formatDate, formatDateTime } from '../../lib/format';

function defaultBoundary(): string {
  const date = new Date();
  date.setDate(date.getDate() - 30);
  date.setSeconds(0, 0);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
}

export function AdminPage() {
  const { user } = useAuth();
  const users = useAsync(() => usersApi.list(), []);
  const [query, setQuery] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const [before, setBefore] = useState(defaultBoundary);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState('');
  const [report, setReport] = useState<AuditExportReport | null>(null);

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    const list = users.data ?? [];
    if (!term) return list;
    return list.filter(
      (item) => item.displayName.toLowerCase().includes(term) || item.email.toLowerCase().includes(term)
    );
  }, [users.data, query]);

  async function remove(id: string, name: string) {
    if (!window.confirm(`Видалити користувача ${name}? Дані буде анонімізовано.`)) return;
    setBusy(id);
    setError('');
    setNotice('');
    try {
      await usersApi.remove(id);
      setNotice(`Користувача ${name} видалено.`);
      await users.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function handleExport(event: FormEvent) {
    event.preventDefault();
    setExportError('');
    setReport(null);
    const boundary = new Date(before);
    if (Number.isNaN(boundary.getTime())) {
      setExportError('Вкажіть коректну дату.');
      return;
    }
    if (boundary.getTime() > Date.now()) {
      setExportError('Межа експорту не може бути в майбутньому.');
      return;
    }
    setExporting(true);
    try {
      setReport(await adminApi.exportAuditLog(boundary.toISOString()));
    } catch (err) {
      setExportError(errorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="stack">
      <h1>Адміністрування</h1>

      <div className="card stack">
        <div className="row-between">
          <h3>Користувачі{users.data ? ` (${users.data.length})` : ''}</h3>
          <input
            type="text"
            aria-label="Пошук користувачів"
            placeholder="Пошук за ім’ям або email"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            style={{ maxWidth: 280 }}
          />
        </div>
        <Alert>{error}</Alert>
        <Alert kind="success">{notice}</Alert>
        {users.loading && !users.data ? (
          <Spinner />
        ) : users.error ? (
          <Alert>{errorMessage(users.error)}</Alert>
        ) : filtered.length === 0 ? (
          <EmptyState>Користувачів не знайдено.</EmptyState>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Користувач</th>
                  <th>Email</th>
                  <th>Зареєстровано</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <div className="row">
                        <Avatar name={item.displayName} size="sm" />
                        {item.displayName}
                        {item.id === user?.id && <span className="muted">(ви)</span>}
                      </div>
                    </td>
                    <td>{item.email}</td>
                    <td>{formatDate(item.createdAt)}</td>
                    <td style={{ textAlign: 'right' }}>
                      {item.id !== user?.id && (
                        <Button
                          size="sm"
                          variant="danger"
                          loading={busy === item.id}
                          onClick={() => remove(item.id, item.displayName)}
                        >
                          Видалити
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <form className="card stack" onSubmit={handleExport} noValidate style={{ maxWidth: 720 }}>
        <h3>Експорт журналу аудиту</h3>
        <p className="muted small" style={{ margin: 0 }}>
          Записи, старші за вказаний момент, буде вивантажено у файл і видалено з бази.
        </p>
        <Field label="Експортувати записи до" htmlFor="audit-before">
          <input
            id="audit-before"
            type="datetime-local"
            value={before}
            onChange={(e) => setBefore(e.target.value)}
            style={{ maxWidth: 260 }}
          />
        </Field>
        <Alert>{exportError}</Alert>
        {report && (
          <Alert kind="success">
            Статус: {report.status}. Межа: {formatDateTime(report.before)}. Прочитано: {report.read}, експортовано:{' '}
            {report.exported}, видалено: {report.deleted}, пропущено: {report.skipped}.
            {report.fileName && (
              <>
                {' '}
                Файл: <code>{report.fileName}</code>
              </>
            )}
          </Alert>
        )}
        <div>
          <Button type="submit" variant="primary" loading={exporting}>
            Експортувати
          </Button>
        </div>
      </form>
    </div>
  );
}
