import { useState } from 'react';
import { choresApi } from '../../api/endpoints';
import { errorMessage } from '../../api/errors';
import type { ChoreSuggestion, ImageAnalysis } from '../../api/types';
import { Alert, Button } from '../../components/ui';
import { useHousehold } from '../../household/HouseholdContext';
import { formatRecurrence, PHOTO_STATUS_LABELS, ZONE_LABELS } from '../../lib/format';

export function AnalysisResult({ analysis }: { analysis: ImageAnalysis }) {
  const { householdId, can } = useHousehold();
  const [created, setCreated] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState('');
  const { result } = analysis;

  async function createChore(suggestion: ChoreSuggestion, index: number) {
    setBusy(index);
    setError('');
    try {
      await choresApi.create(householdId, {
        name: suggestion.name.slice(0, 120),
        description: suggestion.description ? suggestion.description.slice(0, 1000) : null,
        recurrenceDays: Math.min(365, Math.max(1, suggestion.recurrenceDays)),
        requiresConfirmation: false
      });
      setCreated((current) => new Set(current).add(index));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="stack-sm">
      <div className="row">
        <span className={result.photoStatus === 'USABLE' ? 'badge badge-success' : 'badge badge-warning'}>
          {PHOTO_STATUS_LABELS[result.photoStatus]}
        </span>
        <span className="badge badge-primary">{ZONE_LABELS[result.dominantZone]}</span>
        {analysis.fallback && <span className="badge badge-warning">Резервний результат</span>}
        <span className="muted small">
          {analysis.model} · {(analysis.processingTimeMs / 1000).toFixed(1)} с
        </span>
      </div>
      {result.summary && <p style={{ margin: 0 }}>{result.summary}</p>}
      {analysis.fallback && (
        <p className="muted small" style={{ margin: 0 }}>
          Модель була недоступна, тому показано типові рекомендації.
        </p>
      )}
      <Alert>{error}</Alert>
      {result.suggestions.length > 0 && (
        <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))' }}>
          {result.suggestions.map((suggestion, index) => (
            <div key={`${suggestion.name}-${index}`} className="suggestion">
              <strong>{suggestion.name}</strong>
              {suggestion.description && <span className="small muted">{suggestion.description}</span>}
              <div className="row">
                <span className="badge">{formatRecurrence(suggestion.recurrenceDays)}</span>
                <span className="badge">≈ {suggestion.estimatedMinutes} хв</span>
                <span className="badge">{ZONE_LABELS[suggestion.zone]}</span>
              </div>
              {can('MANAGE_CHORES') && (
                <div>
                  <Button
                    size="sm"
                    disabled={created.has(index)}
                    loading={busy === index}
                    onClick={() => createChore(suggestion, index)}
                  >
                    {created.has(index) ? 'Додано' : 'Додати як обов’язок'}
                  </Button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
