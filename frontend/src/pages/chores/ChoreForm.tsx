import { useState, type FormEvent } from 'react';
import { ApiError, errorMessage } from '../../api/errors';
import type { ChoreRequest } from '../../api/types';
import { Alert, Button, Field } from '../../components/ui';

interface ChoreFormProps {
  initial?: ChoreRequest;
  submitLabel: string;
  onSubmit: (value: ChoreRequest) => Promise<void>;
  onCancel: () => void;
}

interface Errors {
  name?: string;
  description?: string;
  recurrenceDays?: string;
}

const PRESETS = [1, 3, 7, 14, 30];

export function ChoreForm({ initial, submitLabel, onSubmit, onCancel }: ChoreFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [description, setDescription] = useState(initial?.description ?? '');
  const [recurrence, setRecurrence] = useState(String(initial?.recurrenceDays ?? 7));
  const [requiresConfirmation, setRequiresConfirmation] = useState(initial?.requiresConfirmation ?? false);
  const [errors, setErrors] = useState<Errors>({});
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function validate(): Errors {
    const next: Errors = {};
    if (!name.trim()) next.name = 'Вкажіть назву.';
    else if (name.trim().length > 120) next.name = 'Не більше 120 символів.';
    if (description.length > 1000) next.description = 'Не більше 1000 символів.';
    const days = Number(recurrence);
    if (!Number.isInteger(days) || days < 1 || days > 365) next.recurrenceDays = 'Ціле число від 1 до 365.';
    return next;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        description: description.trim() ? description.trim() : null,
        recurrenceDays: Number(recurrence),
        requiresConfirmation
      });
    } catch (err) {
      if (err instanceof ApiError && err.fieldErrors.length > 0) {
        setErrors({
          name: err.fieldMessage('name'),
          description: err.fieldMessage('description'),
          recurrenceDays: err.fieldMessage('recurrenceDays')
        });
      }
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <form className="card stack" onSubmit={handleSubmit} noValidate>
      <Alert>{error}</Alert>
      <Field label="Назва" htmlFor="chore-name" error={errors.name}>
        <input
          id="chore-name"
          type="text"
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoFocus
        />
      </Field>
      <Field label="Опис" htmlFor="chore-description" error={errors.description} hint={`${description.length}/1000`}>
        <textarea
          id="chore-description"
          maxLength={1000}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </Field>
      <Field label="Періодичність, днів" htmlFor="chore-recurrence" error={errors.recurrenceDays}>
        <div className="row">
          <input
            id="chore-recurrence"
            type="number"
            min={1}
            max={365}
            style={{ maxWidth: 120 }}
            value={recurrence}
            onChange={(e) => setRecurrence(e.target.value)}
          />
          {PRESETS.map((days) => (
            <Button
              key={days}
              size="sm"
              className={recurrence === String(days) ? 'active' : undefined}
              onClick={() => setRecurrence(String(days))}
            >
              {days}
            </Button>
          ))}
        </div>
      </Field>
      <label className="checkbox">
        <input
          type="checkbox"
          checked={requiresConfirmation}
          onChange={(e) => setRequiresConfirmation(e.target.checked)}
        />
        Виконання потребує підтвердження іншим учасником
      </label>
      <div className="row">
        <Button type="submit" variant="primary" loading={submitting}>
          {submitLabel}
        </Button>
        <Button onClick={onCancel}>Скасувати</Button>
      </div>
    </form>
  );
}
