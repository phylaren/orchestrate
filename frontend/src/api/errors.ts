import type { FieldError, ProblemDetail } from './types';

const MESSAGES: Record<string, string> = {
  ACCESS_DENIED: 'Недостатньо прав для цієї дії.',
  AI_ANALYSIS_BUSY: 'Сервіс аналізу зайнятий. Спробуйте за хвилину.',
  ALREADY_HOUSEHOLD_MEMBER: 'Ви вже є учасником цього дому.',
  ALREADY_PARTICIPANT: 'Користувач уже в групі виконання.',
  AUTHENTICATION_REQUIRED: 'Потрібно увійти.',
  AUDIT_EXPORT_ALREADY_DONE: 'Експорт за цей момент уже виконано.',
  AUDIT_EXPORT_RUNNING: 'Експорт уже виконується.',
  CANNOT_REMOVE_OWNER: 'Власника не можна видалити з дому.',
  COMPLETION_ALREADY_EXISTS_FOR_CYCLE: 'У цьому циклі виконання вже відмічене.',
  COMPLETION_DELETE_FORBIDDEN: 'Видалити запис може лише виконавець або учасник із правом керувати обов’язками.',
  COMPLETION_NOT_DELETABLE: 'Виконання вже підтверджене або відхилене.',
  CONCURRENT_MODIFICATION: 'Дані щойно змінив хтось інший. Оновіть сторінку.',
  CONFIRMER_LACKS_PERMISSION: 'Немає права підтверджувати виконання.',
  CONFIRMER_NOT_HOUSEHOLD_MEMBER: 'Підтверджувач не є учасником дому.',
  CYCLE_IN_PAST: 'Цикл уже минув.',
  CYCLE_TOO_FAR: 'Цикл занадто далеко в майбутньому.',
  EMAIL_ALREADY_TAKEN: 'Цей email уже зареєстровано.',
  EMPTY_FILE: 'Файл порожній.',
  EXPORT_BOUNDARY_IN_FUTURE: 'Межа експорту не може бути в майбутньому.',
  HOUSEHOLD_LIMIT_REACHED: 'Досягнуто ліміту домогосподарств.',
  HOUSEHOLD_NOT_FOUND: 'Домогосподарство не знайдено.',
  INVALID_CONFIRMATION_STATUS: 'Цей статус виконання вже не можна змінити.',
  INVALID_CREDENTIALS: 'Невірний email або пароль.',
  INVALID_IMPORT_HEADER: 'Невірний заголовок CSV-файлу.',
  INVALID_OLD_PASSWORD: 'Поточний пароль введено невірно.',
  INVALID_PERIOD: 'Невірний період.',
  INVALID_REFRESH_TOKEN: 'Сесія завершилась. Увійдіть знову.',
  INVALID_SWAP_REQUEST_RECIPIENT: 'Не можна надіслати запит самому собі.',
  INVALID_SWAP_REQUEST_STATUS: 'Запит уже оброблено.',
  INVALID_TOKEN: 'Сесія завершилась. Увійдіть знову.',
  INVITATION_CODE_EXPIRED: 'Строк дії коду запрошення минув.',
  INVITATION_CODE_NOT_FOUND: 'Код запрошення не знайдено.',
  MEMBERSHIP_NOT_FOUND: 'Учасника не знайдено.',
  MISSING_CYCLE_NUMBER: 'Вкажіть номер циклу.',
  NOT_CHORE_PARTICIPANT: 'Обидва користувачі мають бути в групі виконання.',
  NOT_CURRENT_RESPONSIBLE: 'Відмітити виконання може лише поточний відповідальний.',
  NOT_HOUSEHOLD_MEMBER: 'Користувач не є учасником дому.',
  NOT_HOUSEHOLD_OWNER: 'Дію може виконати лише власник дому.',
  NOT_IN_SAME_GROUP: 'Користувачі не в одній групі виконання.',
  NOT_SWAP_REQUEST_INITIATOR: 'Змінити запит може лише ініціатор.',
  NOT_SWAP_REQUEST_RECEIVER: 'Відповісти може лише отримувач запиту.',
  NO_ACTIVE_ASSIGNMENT: 'У групі виконання немає учасників.',
  NO_ROTATION_SCHEDULE: 'Ротацію ще не сформовано.',
  OWNERSHIP_TRANSFER_TO_SELF: 'Не можна передати власність самому собі.',
  OWNER_MUST_TRANSFER_OWNERSHIP: 'Спершу передайте власність іншому учаснику.',
  OWNER_PERMISSIONS_IMMUTABLE: 'Права власника змінити не можна.',
  PAYLOAD_TOO_LARGE: 'Файл завеликий (максимум 5 МБ).',
  PERMISSION_ESCALATION_NOT_ALLOWED: 'Не можна надати права, яких немає у вас.',
  RATE_LIMITED: 'Забагато запитів. Зачекайте трохи.',
  RESOURCE_NOT_FOUND: 'Ресурс не знайдено.',
  SAME_USER_SWAP: 'Не можна обмінятися з самим собою.',
  SELF_CONFIRMATION_NOT_ALLOWED: 'Не можна підтверджувати власне виконання.',
  SELF_PERMISSION_CHANGE_NOT_ALLOWED: 'Не можна змінювати власні права.',
  SERVICE_UNAVAILABLE: 'Сервіс тимчасово недоступний.',
  SWAP_BLOCKED_BY_PENDING_COMPLETION: 'Обмін заблоковано непідтвердженим виконанням поточного циклу.',
  SWAP_CONFLICTS_WITH_SCHEDULED_SWAP: 'Обмін конфліктує з уже прийнятим обміном у цьому циклі.',
  SWAP_HAS_NO_EFFECT_IN_CYCLE: 'Обмін нічого не змінить у вибраному циклі.',
  SWAP_REQUEST_ALREADY_EXISTS: 'Такий запит уже очікує відповіді.',
  SWAP_REQUEST_NOT_EDITABLE: 'Запит уже не можна змінити.',
  SWAP_REQUEST_NOT_FOUND: 'Запит на обмін не знайдено.',
  UNSUPPORTED_IMAGE_TYPE: 'Підтримуються лише JPEG, PNG і WebP.',
  UNSUPPORTED_SWAP_TYPE: 'Непідтримуваний тип обміну.',
  USER_NOT_FOUND: 'Користувача не знайдено.',
  USER_NOT_IN_ROTATION: 'Користувач не бере участі в ротації.',
  VALIDATION_FAILED: 'Перевірте правильність заповнення полів.'
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string | undefined;
  readonly fieldErrors: FieldError[];
  readonly problem: ProblemDetail | null;

  constructor(status: number, problem: ProblemDetail | null) {
    super(describe(status, problem));
    this.name = 'ApiError';
    this.status = status;
    this.code = problem?.code;
    this.fieldErrors = Array.isArray(problem?.errors) ? problem!.errors : [];
    this.problem = problem;
  }

  fieldMessage(field: string): string | undefined {
    return this.fieldErrors.find((error) => error.field === field)?.message;
  }
}

function describe(status: number, problem: ProblemDetail | null): string {
  if (problem?.code) {
    if (MESSAGES[problem.code]) return MESSAGES[problem.code];
    if (problem.code.endsWith('_NOT_FOUND')) return 'Не знайдено.';
  }
  if (status === 0) return 'Немає з’єднання із сервером.';
  if (status === 401) return MESSAGES.AUTHENTICATION_REQUIRED;
  if (status === 403) return MESSAGES.ACCESS_DENIED;
  if (status === 404) return 'Не знайдено.';
  if (status === 413) return MESSAGES.PAYLOAD_TOO_LARGE;
  if (status === 429) return MESSAGES.RATE_LIMITED;
  if (status >= 500) return 'Помилка сервера. Спробуйте пізніше.';
  return problem?.detail || problem?.title || 'Щось пішло не так.';
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Щось пішло не так.';
}
