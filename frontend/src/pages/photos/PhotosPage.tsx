import { useEffect, useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import { analysesApi, type AnalysisFilter } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import { PHOTO_STATUSES, ROOM_ZONES, type ImageAnalysis, type PhotoStatus, type RoomZone } from '../../api/types';
import { Alert, Button, EmptyState, Spinner } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { useAsync } from '../../hooks/useAsync';
import { formatDateTime, formatFileSize, PHOTO_STATUS_LABELS, ZONE_LABELS } from '../../lib/format';
import { AnalysisResult } from './AnalysisResult';
import './photos.css';

const MAX_SIZE = 5 * 1024 * 1024;
const ACCEPTED = ['image/jpeg', 'image/png', 'image/webp'];
const PAGE_SIZE = 10;

export function PhotosPage() {
  const { householdId } = useHousehold();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [drag, setDrag] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [latest, setLatest] = useState<ImageAnalysis | null>(null);
  const [filter, setFilter] = useState<AnalysisFilter>({ page: 0, size: PAGE_SIZE });

  const history = useAsync(
    () => analysesApi.history(householdId, filter),
    [householdId, filter.page, filter.zone, filter.photoStatus, filter.fallback]
  );

  useEffect(() => {
    if (!file) {
      setPreview(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  function select(next: File | undefined) {
    setError('');
    setLatest(null);
    if (!next) return;
    if (!ACCEPTED.includes(next.type)) {
      setError('Підтримуються лише JPEG, PNG і WebP.');
      return;
    }
    if (next.size > MAX_SIZE) {
      setError(`Файл завеликий (${formatFileSize(next.size)}). Максимум — 5 МБ.`);
      return;
    }
    setFile(next);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDrag(false);
    select(event.dataTransfer.files[0]);
  }

  async function analyze() {
    if (!file) return;
    setAnalyzing(true);
    setError('');
    try {
      const result = await analysesApi.analyze(householdId, file);
      setLatest(result);
      setFile(null);
      if (inputRef.current) inputRef.current.value = '';
      setFilter((current) => ({ ...current, page: 0 }));
      await history.reload();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  }

  function updateFilter(patch: Partial<AnalysisFilter>) {
    setFilter((current) => ({ ...current, ...patch, page: 0 }));
  }

  const page = history.data?.page;

  return (
    <div className="stack">
      <div className="card stack">
        <h3>Аналіз фото кімнати</h3>
        <p className="muted small" style={{ margin: 0 }}>
          Завантажте фото кімнати — система визначить зону й запропонує обов’язки для прибирання.
        </p>
        <label
          className={drag ? 'dropzone drag' : 'dropzone'}
          onDragOver={(e) => {
            e.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
        >
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPTED.join(',')}
            onChange={(e: ChangeEvent<HTMLInputElement>) => select(e.target.files?.[0])}
          />
          {preview ? (
            <img src={preview} alt="Попередній перегляд" className="photo-preview" />
          ) : (
            <span>Перетягніть фото сюди або натисніть, щоб обрати (JPEG, PNG, WebP до 5 МБ)</span>
          )}
        </label>
        {file && (
          <div className="row-between">
            <span className="small muted">
              {file.name} · {formatFileSize(file.size)}
            </span>
            <div className="row">
              <Button onClick={() => setFile(null)} disabled={analyzing}>
                Прибрати
              </Button>
              <Button variant="primary" loading={analyzing} onClick={analyze}>
                Проаналізувати
              </Button>
            </div>
          </div>
        )}
        {analyzing && <p className="muted small">Аналіз може тривати до хвилини…</p>}
        <Alert>{error}</Alert>
        {latest && (
          <div className="card" style={{ background: 'var(--surface-muted)' }}>
            <AnalysisResult analysis={latest} />
          </div>
        )}
      </div>

      <div className="card stack">
        <div className="row-between">
          <h3>Історія</h3>
          <div className="row">
            <select
              aria-label="Зона"
              value={filter.zone ?? ''}
              onChange={(e) => updateFilter({ zone: (e.target.value || undefined) as RoomZone | undefined })}
              style={{ width: 'auto' }}
            >
              <option value="">Усі зони</option>
              {ROOM_ZONES.map((zone) => (
                <option key={zone} value={zone}>
                  {ZONE_LABELS[zone]}
                </option>
              ))}
            </select>
            <select
              aria-label="Якість фото"
              value={filter.photoStatus ?? ''}
              onChange={(e) =>
                updateFilter({ photoStatus: (e.target.value || undefined) as PhotoStatus | undefined })
              }
              style={{ width: 'auto' }}
            >
              <option value="">Будь-яка якість</option>
              {PHOTO_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {PHOTO_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
            <select
              aria-label="Джерело"
              value={filter.fallback === undefined ? '' : String(filter.fallback)}
              onChange={(e) =>
                updateFilter({ fallback: e.target.value === '' ? undefined : e.target.value === 'true' })
              }
              style={{ width: 'auto' }}
            >
              <option value="">Усі результати</option>
              <option value="false">Від моделі</option>
              <option value="true">Резервні</option>
            </select>
          </div>
        </div>
        {history.loading && !history.data ? (
          <Spinner />
        ) : history.error ? (
          <Alert>{errorMessage(history.error)}</Alert>
        ) : !history.data || history.data.content.length === 0 ? (
          <EmptyState>Аналізів ще немає.</EmptyState>
        ) : (
          <ul className="list">
            {history.data.content.map((item) => (
              <li key={item.id}>
                <details className="history-item">
                  <summary className="row-between">
                    <div>
                      <strong>{item.fileName}</strong>
                      <div className="muted small">{formatDateTime(item.createdAt)}</div>
                    </div>
                    <div className="row">
                      <span className="badge badge-primary">{ZONE_LABELS[item.result.dominantZone]}</span>
                      <span className="badge">{item.result.suggestions.length} пропоз.</span>
                    </div>
                  </summary>
                  <div style={{ marginTop: 12 }}>
                    <AnalysisResult analysis={item} />
                  </div>
                </details>
              </li>
            ))}
          </ul>
        )}
        {page && page.totalPages > 1 && (
          <div className="pagination">
            <Button
              size="sm"
              disabled={page.number === 0}
              onClick={() => setFilter((current) => ({ ...current, page: (current.page ?? 0) - 1 }))}
            >
              ← Назад
            </Button>
            <span className="small muted">
              {page.number + 1} / {page.totalPages}
            </span>
            <Button
              size="sm"
              disabled={page.number + 1 >= page.totalPages}
              onClick={() => setFilter((current) => ({ ...current, page: (current.page ?? 0) + 1 }))}
            >
              Далі →
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
