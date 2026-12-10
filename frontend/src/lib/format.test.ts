import { describe, expect, it } from 'vitest';
import { initials } from '../components/Avatar';
import { formatFileSize, formatRecurrence, pluralize } from './format';

describe('pluralize', () => {
  it('chooses the Ukrainian plural form', () => {
    expect(pluralize(1, 'день', 'дні', 'днів')).toBe('день');
    expect(pluralize(3, 'день', 'дні', 'днів')).toBe('дні');
    expect(pluralize(5, 'день', 'дні', 'днів')).toBe('днів');
    expect(pluralize(11, 'день', 'дні', 'днів')).toBe('днів');
    expect(pluralize(12, 'день', 'дні', 'днів')).toBe('днів');
    expect(pluralize(21, 'день', 'дні', 'днів')).toBe('день');
    expect(pluralize(24, 'день', 'дні', 'днів')).toBe('дні');
  });
});

describe('formatRecurrence', () => {
  it('names common intervals', () => {
    expect(formatRecurrence(1)).toBe('щодня');
    expect(formatRecurrence(7)).toBe('щотижня');
    expect(formatRecurrence(30)).toBe('щомісяця');
  });

  it('falls back to a day count', () => {
    expect(formatRecurrence(3)).toBe('кожні 3 дні');
    expect(formatRecurrence(10)).toBe('кожні 10 днів');
  });
});

describe('formatFileSize', () => {
  it('uses the closest unit', () => {
    expect(formatFileSize(512)).toBe('512 Б');
    expect(formatFileSize(2048)).toBe('2.0 КБ');
    expect(formatFileSize(5 * 1024 * 1024)).toBe('5.0 МБ');
  });
});

describe('initials', () => {
  it('builds initials from a name', () => {
    expect(initials('Anna Petrenko')).toBe('AP');
    expect(initials('Olena')).toBe('OL');
    expect(initials('  ')).toBe('?');
    expect(initials(null)).toBe('?');
  });
});
