export type Uuid = string;
export type IsoInstant = string;

export interface UserSummary {
  id: Uuid;
  displayName: string | null;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresIn: number;
}

export interface CurrentUser {
  id: Uuid;
  email: string;
  displayName: string;
  roles: string[];
}

export interface UserResponse {
  id: Uuid;
  displayName: string;
  email: string;
  createdAt: IsoInstant;
}

export interface UserCreateRequest {
  displayName: string;
  email: string;
  password: string;
}

export interface UserUpdateRequest {
  displayName: string;
  email: string;
}

export interface PasswordChangeRequest {
  oldPassword: string;
  newPassword: string;
}

export const MEMBERSHIP_PERMISSIONS = [
  'MANAGE_CHORES',
  'CONFIRM_COMPLETIONS',
  'ASSIGN_PARTICIPANTS',
  'INVITE_MEMBERS',
  'MANAGE_MEMBERS'
] as const;

export type MembershipPermission = (typeof MEMBERSHIP_PERMISSIONS)[number];

export interface UserHousehold {
  householdId: Uuid;
  householdName: string;
  owner: boolean;
  permissions: MembershipPermission[];
  joinedAt: IsoInstant;
}

export interface Household {
  id: Uuid;
  name: string;
  owner: UserSummary;
  createdAt: IsoInstant;
}

export interface HouseholdCreated extends Household {
  inviteCode: string;
  inviteCodeExpiresAt: IsoInstant;
}

export interface Membership {
  householdId: Uuid;
  user: UserSummary;
  permissions: MembershipPermission[];
  joinedAt: IsoInstant;
}

export interface HouseholdPermissions {
  householdId: Uuid;
  owner: UserSummary;
  members: Membership[];
}

export interface InvitationCode {
  code: string;
  householdId: Uuid;
  createdBy: UserSummary;
  createdAt: IsoInstant;
  expiresAt: IsoInstant;
}

export interface Chore {
  id: Uuid;
  householdId: Uuid;
  name: string;
  description: string | null;
  recurrenceDays: number;
  requiresConfirmation: boolean;
  needsAttention: boolean;
  createdAt: IsoInstant;
  currentResponsible: UserSummary | null;
  participantCount: number;
  joined: boolean;
  hasPendingCompletion: boolean;
}

export interface ChoreRequest {
  name: string;
  description: string | null;
  recurrenceDays: number;
  requiresConfirmation: boolean;
}

export interface Assignment {
  choreId: Uuid;
  currentResponsible: UserSummary | null;
  cycleNumber: number;
  cycleStartedAt: IsoInstant | null;
  dueAt: IsoInstant | null;
  overdue: boolean;
}

export interface RotationSchedule {
  choreId: Uuid;
  order: UserSummary[];
  currentResponsible: UserSummary | null;
  cycleNumber: number;
  cycleStartedAt: IsoInstant | null;
}

export interface Participant {
  choreId: Uuid;
  user: UserSummary;
  addedByAdmin: boolean;
  joinedAt: IsoInstant;
}

export type ConfirmationStatus = 'NOT_REQUIRED' | 'PENDING' | 'CONFIRMED' | 'REJECTED';

export interface Completion {
  id: Uuid;
  choreId: Uuid;
  completedBy: UserSummary | null;
  completedAt: IsoInstant;
  status: ConfirmationStatus;
  confirmedBy: UserSummary | null;
  confirmedAt: IsoInstant | null;
}

export type SwapType = 'PERMANENT' | 'TEMPORARY';
export type SwapRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED';

export interface SwapRequest {
  id: Uuid;
  choreId: Uuid;
  initiator: UserSummary;
  receiver: UserSummary;
  status: SwapRequestStatus;
  swapType: SwapType;
  cycleNumber: number | null;
  createdAt: IsoInstant;
}

export interface SwapRequestCreate {
  receiverUserId: Uuid;
  swapType: SwapType;
  cycleNumber: number | null;
}

export interface SwapRequestUpdate {
  swapType: SwapType;
  cycleNumber: number | null;
}

export interface SwapRequestSummary {
  choreId: Uuid;
  total: number;
  byStatus: Partial<Record<SwapRequestStatus, number>>;
}

export interface ChoreCount {
  choreId: Uuid;
  choreName: string;
  count: number;
}

export interface MemberStatistics {
  user: UserSummary;
  totalCount: number;
  byChore: ChoreCount[];
}

export interface ChoreStatistics {
  from: IsoInstant;
  to: IsoInstant;
  members: MemberStatistics[];
}

export interface ChoreImportReport {
  status: string;
  read: number;
  imported: number;
  skipped: number;
  skippedRows: { line: number; reason: string }[];
}

export const ROOM_ZONES = [
  'KITCHEN',
  'BATHROOM',
  'LIVING_ROOM',
  'BEDROOM',
  'HALLWAY',
  'BALCONY',
  'OTHER'
] as const;

export type RoomZone = (typeof ROOM_ZONES)[number];

export const PHOTO_STATUSES = ['USABLE', 'POOR_QUALITY', 'NOT_A_ROOM'] as const;

export type PhotoStatus = (typeof PHOTO_STATUSES)[number];

export interface ChoreSuggestion {
  name: string;
  description: string;
  recurrenceDays: number;
  estimatedMinutes: number;
  zone: RoomZone;
}

export interface RoomAnalysisResult {
  photoStatus: PhotoStatus;
  dominantZone: RoomZone;
  summary: string;
  suggestions: ChoreSuggestion[];
}

export interface ImageAnalysis {
  id: Uuid;
  fileName: string;
  contentType: string;
  result: RoomAnalysisResult;
  model: string;
  fallback: boolean;
  processingTimeMs: number;
  createdAt: IsoInstant;
}

export interface PageMetadata {
  size: number;
  number: number;
  totalElements: number;
  totalPages: number;
}

export interface PagedModel<T> {
  content: T[];
  page: PageMetadata;
}

export interface AuditExportReport {
  status: string;
  before: IsoInstant;
  fileName: string;
  read: number;
  exported: number;
  deleted: number;
  skipped: number;
}

export interface FieldError {
  field: string;
  code?: string;
  message: string;
}

export interface ProblemDetail {
  type?: string;
  title?: string;
  status?: number;
  detail?: string;
  instance?: string;
  code?: string;
  timestamp?: string;
  errors?: FieldError[];
}
