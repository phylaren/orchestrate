import { describe, expect, it } from 'vitest';
import { ApiError, errorMessage } from './errors';

describe('ApiError', () => {
  it('translates known problem codes', () => {
    const error = new ApiError(401, { code: 'INVALID_CREDENTIALS', status: 401 });
    expect(error.message).toBe('Невірний email або пароль.');
    expect(error.code).toBe('INVALID_CREDENTIALS');
  });

  it('falls back to the HTTP status', () => {
    expect(new ApiError(403, null).message).toBe('Недостатньо прав для цієї дії.');
    expect(new ApiError(503, null).message).toBe('Помилка сервера. Спробуйте пізніше.');
    expect(new ApiError(0, null).message).toBe('Немає з’єднання із сервером.');
  });

  it('treats unknown not-found codes as not found', () => {
    expect(new ApiError(404, { code: 'BASKET_NOT_FOUND' }).message).toBe('Не знайдено.');
  });

  it('exposes field errors', () => {
    const error = new ApiError(400, {
      code: 'VALIDATION_FAILED',
      errors: [{ field: 'email', code: 'Email', message: 'must be a well-formed email address' }]
    });
    expect(error.fieldMessage('email')).toBe('must be a well-formed email address');
    expect(error.fieldMessage('name')).toBeUndefined();
  });

  it('describes arbitrary errors', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom');
    expect(errorMessage('x')).toBe('Щось пішло не так.');
  });
});
