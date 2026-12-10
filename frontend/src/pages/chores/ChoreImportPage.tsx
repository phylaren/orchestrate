import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { choresApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import type { ChoreImportReport } from '../../api/types';
import { Alert, Button, Field } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { formatFileSize } from '../../lib/format';

const TEMPLATE = [
  'name,description,recurrenceDays,requiresConfirmation',
  'Винести сміття,Пакети біля дверей,2,false',
  'Помити підлогу,Кухня і коридор,7,true',
  'Полити квіти,,3,false'
].join('\n');

function downloadTemplate() {
  const blob = new Blob([`${TEMPLATE}\n`], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'chores-template.csv';
  link.click();
  URL.revokeObjectURL(url);
}

export function ChoreImportPage() {
  const { householdId, can } = useHousehold();
  const [file, setFile] = useState<File | null>(null);
  const [report, setReport] = useState<ChoreImportReport | null>(null);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!can('MANAGE_CHORES')) return <Navigate to={`/households/${householdId}`} replace />;

  function onFileChange(event: ChangeEvent<HTMLInputElement>) {
    setError('');
    setReport(null);
    setFile(event.target.files?.[0] ?? null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!file) {
      setError('Оберіть CSV-файл.');
      return;
    }
    setSubmitting(true);
    setError('');
    setReport(null);
    try {
      setReport(await choresApi.importCsv(householdId, file));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="stack" style={{ maxWidth: 720 }}>
      <div>
        <Link to={`/households/${householdId}`} className="small">
          ← До обов’язків
        </Link>
        <h2 style={{ marginTop: 6 }}>Імпорт обов’язків із CSV</h2>
      </div>
      <div className="card stack">
        <p style={{ margin: 0 }}>
          Перший рядок — заголовок <code>name,description,recurrenceDays,requiresConfirmation</code>. Кожен наступний
          рядок створює один обов’язок. Рядки з помилками буде пропущено.
        </p>
        <div>
          <Button size="sm" onClick={downloadTemplate}>
            Завантажити шаблон
          </Button>
        </div>
      </div>
      <form className="card stack" onSubmit={handleSubmit} noValidate>
        <Field
          label="CSV-файл"
          htmlFor="import-file"
          hint={file ? `${file.name} · ${formatFileSize(file.size)}` : 'Кодування UTF-8, до 5 МБ'}
        >
          <input id="import-file" type="file" accept=".csv,text/csv" onChange={onFileChange} />
        </Field>
        <Alert>{error}</Alert>
        <div>
          <Button type="submit" variant="primary" loading={submitting} disabled={!file}>
            Імпортувати
          </Button>
        </div>
      </form>
      {report && (
        <div className="card stack">
          <Alert kind={report.skipped > 0 ? 'info' : 'success'}>
            Прочитано рядків: {report.read}. Імпортовано: {report.imported}. Пропущено: {report.skipped}.
          </Alert>
          {report.skippedRows.length > 0 && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Рядок</th>
                    <th>Причина</th>
                  </tr>
                </thead>
                <tbody>
                  {report.skippedRows.map((row) => (
                    <tr key={`${row.line}-${row.reason}`}>
                      <td>{row.line}</td>
                      <td>{row.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <div>
            <Link to={`/households/${householdId}`} className="btn btn-primary">
              Переглянути обов’язки
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
