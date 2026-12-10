import type {
  ConfirmationStatus,
  MembershipPermission,
  PhotoStatus,
  RoomZone,
  SwapRequestStatus,
  SwapType
} from '../api/types';

const LOCALE = 'uk-UA';

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString(LOCALE, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export function formatRelative(value: string | null | undefined, now: number = Date.now()): string {
  if (!value) return '—';
  const diffMs = new Date(value).getTime() - now;
  const abs = Math.abs(diffMs);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;
  const rtf = new Intl.RelativeTimeFormat(LOCALE, { numeric: 'auto' });
  if (abs < hour) return rtf.format(Math.round(diffMs / minute), 'minute');
  if (abs < day) return rtf.format(Math.round(diffMs / hour), 'hour');
  return rtf.format(Math.round(diffMs / day), 'day');
}

export function pluralize(count: number, one: string, few: string, many: string): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) return one;
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
  return many;
}

export function formatRecurrence(days: number): string {
  if (days === 1) return 'щодня';
  if (days === 7) return 'щотижня';
  if (days === 14) return 'раз на два тижні';
  if (days === 30) return 'щомісяця';
  return `кожні ${days} ${pluralize(days, 'день', 'дні', 'днів')}`;
}

export const PERMISSION_LABELS: Record<MembershipPermission, string> = {
  MANAGE_CHORES: 'Керувати обов’язками',
  CONFIRM_COMPLETIONS: 'Підтверджувати виконання',
  ASSIGN_PARTICIPANTS: 'Призначати учасників',
  INVITE_MEMBERS: 'Запрошувати учасників',
  MANAGE_MEMBERS: 'Керувати учасниками'
};

export const PERMISSION_DESCRIPTIONS: Record<MembershipPermission, string> = {
  MANAGE_CHORES: 'Створювати, змінювати й видаляти обов’язки',
  CONFIRM_COMPLETIONS: 'Підтверджувати або відхиляти виконання інших',
  ASSIGN_PARTICIPANTS: 'Додавати мешканців до груп виконання',
  INVITE_MEMBERS: 'Генерувати й відкликати код запрошення',
  MANAGE_MEMBERS: 'Змінювати права та видаляти учасників'
};

export const CONFIRMATION_LABELS: Record<ConfirmationStatus, string> = {
  NOT_REQUIRED: 'Виконано',
  PENDING: 'Очікує підтвердження',
  CONFIRMED: 'Підтверджено',
  REJECTED: 'Відхилено'
};

export const CONFIRMATION_BADGES: Record<ConfirmationStatus, string> = {
  NOT_REQUIRED: 'badge badge-success',
  PENDING: 'badge badge-warning',
  CONFIRMED: 'badge badge-success',
  REJECTED: 'badge badge-danger'
};

export const SWAP_STATUS_LABELS: Record<SwapRequestStatus, string> = {
  PENDING: 'Очікує відповіді',
  ACCEPTED: 'Прийнято',
  REJECTED: 'Відхилено'
};

export const SWAP_STATUS_BADGES: Record<SwapRequestStatus, string> = {
  PENDING: 'badge badge-warning',
  ACCEPTED: 'badge badge-success',
  REJECTED: 'badge badge-danger'
};

export const SWAP_TYPE_LABELS: Record<SwapType, string> = {
  PERMANENT: 'Постійний',
  TEMPORARY: 'Тимчасовий'
};

export const ZONE_LABELS: Record<RoomZone, string> = {
  KITCHEN: 'Кухня',
  BATHROOM: 'Ванна кімната',
  LIVING_ROOM: 'Вітальня',
  BEDROOM: 'Спальня',
  HALLWAY: 'Коридор',
  BALCONY: 'Балкон',
  OTHER: 'Інше'
};

export const PHOTO_STATUS_LABELS: Record<PhotoStatus, string> = {
  USABLE: 'Придатне',
  POOR_QUALITY: 'Низька якість',
  NOT_A_ROOM: 'Не кімната'
};

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} Б`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} КБ`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}
