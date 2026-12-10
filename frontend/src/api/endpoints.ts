import { api, request } from './client';
import type {
  Assignment,
  AuditExportReport,
  AuthResponse,
  Chore,
  ChoreImportReport,
  ChoreRequest,
  ChoreStatistics,
  Completion,
  CurrentUser,
  Household,
  HouseholdCreated,
  HouseholdPermissions,
  ImageAnalysis,
  InvitationCode,
  Membership,
  MembershipPermission,
  PagedModel,
  Participant,
  PasswordChangeRequest,
  PhotoStatus,
  RoomZone,
  RotationSchedule,
  SwapRequest,
  SwapRequestCreate,
  SwapRequestStatus,
  SwapRequestSummary,
  SwapRequestUpdate,
  UserCreateRequest,
  UserHousehold,
  UserResponse,
  UserUpdateRequest,
  Uuid
} from './types';

const household = (id: Uuid) => `/households/${id}`;
const chore = (householdId: Uuid, choreId: Uuid) => `${household(householdId)}/chores/${choreId}`;

export const authApi = {
  login: (username: string, password: string) =>
    api.post<AuthResponse>('/auth/login', { username, password }, false),
  logout: (refreshToken: string) => api.post<void>('/auth/logout', { refreshToken }, false),
  me: () => api.get<CurrentUser>('/users/me')
};

export const usersApi = {
  register: (body: UserCreateRequest) => api.post<UserResponse>('/users', body, false),
  list: () => api.get<UserResponse[]>('/users'),
  get: (userId: Uuid) => api.get<UserResponse>(`/users/${userId}`),
  update: (userId: Uuid, body: UserUpdateRequest) => api.put<UserResponse>(`/users/${userId}`, body),
  changePassword: (userId: Uuid, body: PasswordChangeRequest) =>
    api.post<void>(`/users/${userId}/password`, body),
  remove: (userId: Uuid) => api.delete(`/users/${userId}`),
  households: (userId: Uuid) => api.get<UserHousehold[]>(`/users/${userId}/households`)
};

export const householdsApi = {
  create: (name: string) => api.post<HouseholdCreated>('/households', { name }),
  get: (id: Uuid) => api.get<Household>(household(id)),
  rename: (id: Uuid, name: string) => api.put<Household>(household(id), { name }),
  remove: (id: Uuid) => api.delete(household(id)),
  transferOwnership: (id: Uuid, newOwnerUserId: Uuid) =>
    api.post<Household>(`${household(id)}/ownership-transfer`, { newOwnerUserId }),
  join: (code: string) => api.post<Membership>('/households/join', { code }),
  members: (id: Uuid) => api.get<Membership[]>(`${household(id)}/members`),
  permissions: (id: Uuid) => api.get<HouseholdPermissions>(`${household(id)}/members/permissions`),
  removeMember: (id: Uuid, userId: Uuid, deleteHousehold = false) =>
    api.delete(`${household(id)}/members/${userId}`, deleteHousehold ? { deleteHousehold } : undefined),
  updatePermissions: (id: Uuid, userId: Uuid, permissions: MembershipPermission[]) =>
    api.put<Membership>(`${household(id)}/members/${userId}/permissions`, { permissions }),
  invitationCode: (id: Uuid) => api.get<InvitationCode>(`${household(id)}/invitation-code`),
  createInvitationCode: (id: Uuid) => api.post<InvitationCode>(`${household(id)}/invitation-code`),
  revokeInvitationCode: (id: Uuid) => api.delete(`${household(id)}/invitation-code`),
  statistics: (id: Uuid, from: string, to: string) =>
    api.get<ChoreStatistics>(`${household(id)}/statistics`, { from, to })
};

export const choresApi = {
  list: (householdId: Uuid) => api.get<Chore[]>(`${household(householdId)}/chores`),
  get: (householdId: Uuid, choreId: Uuid) => api.get<Chore>(chore(householdId, choreId)),
  create: (householdId: Uuid, body: ChoreRequest) => api.post<Chore>(`${household(householdId)}/chores`, body),
  update: (householdId: Uuid, choreId: Uuid, body: ChoreRequest) =>
    api.put<Chore>(chore(householdId, choreId), body),
  remove: (householdId: Uuid, choreId: Uuid) => api.delete(chore(householdId, choreId)),
  assignment: (householdId: Uuid, choreId: Uuid) =>
    api.get<Assignment>(`${chore(householdId, choreId)}/assignment`),
  rotation: (householdId: Uuid, choreId: Uuid) =>
    api.get<RotationSchedule>(`${chore(householdId, choreId)}/rotation`),
  participants: (householdId: Uuid, choreId: Uuid) =>
    api.get<Participant[]>(`${chore(householdId, choreId)}/participants`),
  join: (householdId: Uuid, choreId: Uuid) =>
    api.post<Participant>(`${chore(householdId, choreId)}/participants`),
  addParticipant: (householdId: Uuid, choreId: Uuid, userId: Uuid) =>
    api.put<Participant>(`${chore(householdId, choreId)}/participants/${userId}`),
  removeParticipant: (householdId: Uuid, choreId: Uuid, userId: Uuid) =>
    api.delete(`${chore(householdId, choreId)}/participants/${userId}`),
  importCsv: (householdId: Uuid, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<ChoreImportReport>(`${household(householdId)}/chores/imports`, { method: 'POST', body: form });
  }
};

export const completionsApi = {
  list: (householdId: Uuid, choreId: Uuid) =>
    api.get<Completion[]>(`${chore(householdId, choreId)}/completions`),
  markCompleted: (householdId: Uuid, choreId: Uuid) =>
    api.post<Completion>(`${chore(householdId, choreId)}/completions`),
  decide: (householdId: Uuid, choreId: Uuid, completionId: Uuid, approved: boolean) =>
    api.post<Completion>(`${chore(householdId, choreId)}/completions/${completionId}/confirmation`, { approved }),
  remove: (householdId: Uuid, choreId: Uuid, completionId: Uuid) =>
    api.delete(`${chore(householdId, choreId)}/completions/${completionId}`)
};

export const swapsApi = {
  list: (householdId: Uuid, choreId: Uuid, status?: SwapRequestStatus) =>
    api.get<SwapRequest[]>(`${chore(householdId, choreId)}/swap-requests`, { status }),
  summary: (householdId: Uuid, choreId: Uuid) =>
    api.get<SwapRequestSummary>(`${chore(householdId, choreId)}/swap-requests/summary`),
  create: (householdId: Uuid, choreId: Uuid, body: SwapRequestCreate) =>
    api.post<SwapRequest>(`${chore(householdId, choreId)}/swap-requests`, body),
  update: (householdId: Uuid, choreId: Uuid, requestId: Uuid, body: SwapRequestUpdate) =>
    api.put<SwapRequest>(`${chore(householdId, choreId)}/swap-requests/${requestId}`, body),
  respond: (householdId: Uuid, choreId: Uuid, requestId: Uuid, status: Exclude<SwapRequestStatus, 'PENDING'>) =>
    api.patch<SwapRequest>(`${chore(householdId, choreId)}/swap-requests/${requestId}`, { status }),
  remove: (householdId: Uuid, choreId: Uuid, requestId: Uuid) =>
    api.delete(`${chore(householdId, choreId)}/swap-requests/${requestId}`)
};

export interface AnalysisFilter {
  zone?: RoomZone;
  photoStatus?: PhotoStatus;
  fallback?: boolean;
  page?: number;
  size?: number;
}

export const analysesApi = {
  analyze: (householdId: Uuid, file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<ImageAnalysis>(`${household(householdId)}/image-analyses`, { method: 'POST', body: form });
  },
  history: (householdId: Uuid, filter: AnalysisFilter = {}) =>
    api.get<PagedModel<ImageAnalysis>>(`${household(householdId)}/image-analyses`, { ...filter })
};

export const adminApi = {
  exportAuditLog: (before: string) =>
    request<AuditExportReport>('/admin/audit-log/exports', { method: 'POST', query: { before } })
};
