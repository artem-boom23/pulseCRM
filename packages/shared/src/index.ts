export * from './theme';

export enum Role {
  OWNER = 'OWNER',
  MANAGER = 'MANAGER',
  TRAINER = 'TRAINER',
  CLIENT = 'CLIENT',
}

export enum MembershipStatus {
  ACTIVE = 'ACTIVE',
  EXPIRING = 'EXPIRING',
  FROZEN = 'FROZEN',
  EXPIRED = 'EXPIRED',
}

export enum SessionType {
  GROUP = 'GROUP',
  PERSONAL = 'PERSONAL',
  TRIAL_PERSONAL = 'TRIAL_PERSONAL',
}

export interface Task {
  id: string;
  title: string;
  description?: string | null;
  dueDate?: string | null;
  isDone: boolean;
  doneAt?: string | null;
  author: { id: string; fullName: string };
  assignee?: { id: string; fullName: string };
  createdAt: string;
}

export interface TrainerStats {
  group: number;
  personal: number;
  trial: number;
  deltaGroup: number | null;
  deltaPersonal: number | null;
  deltaTrial: number | null;
}

export enum BookingStatus {
  BOOKED = 'BOOKED',
  ATTENDED = 'ATTENDED',
  CANCELLED = 'CANCELLED',
}

export enum TenantPlan {
  TRIAL = 'TRIAL',
  STARTER = 'STARTER',
  PRO = 'PRO',
  ENTERPRISE = 'ENTERPRISE',
}

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  role: Role;
  tenantId: string | null;
  clubId: string | null;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

export interface LoginResponse extends AuthTokens {
  user: AuthUser;
}

export interface RefreshResponse extends AuthTokens {}

export interface Plan {
  id: string;
  name: string;
  priceCents: number;
  durationDays: number;
  visitLimit: number | null;
  isActive: boolean;
  clubId: string | null;
}

export interface Member {
  id: string;
  fullName: string;
  phone: string;
  email?: string | null;
  joinedAt: string;
  currentMembership?: {
    planName: string;
    status: MembershipStatus;
    endDate: string;
    visitsLeft: number | null;
  } | null;
  checkedIn?: boolean;
}

export interface Membership {
  id: string;
  memberId: string;
  planId: string;
  plan: Plan;
  status: MembershipStatus;
  startDate: string;
  endDate: string;
  visitsLeft: number | null;
  frozenUntil: string | null;
}

export interface ClassSession {
  id: string;
  title: string;
  type: SessionType;
  startsAt: string;
  endsAt: string;
  capacity: number;
  trainerId?: string | null;
  trainerName?: string | null;
  bookedCount: number;
  spotsLeft: number;
  myBooking?: { id: string; status: BookingStatus } | null;
}

export interface DashboardStats {
  activeMembers: number;
  monthRevenueCents: number;
  checkInsToday: number;
  expiringSoon: number;
  weeklyAttendance: { day: string; count: number }[];
}

export interface Club {
  id: string;
  name: string;
  address?: string | null;
  timezone: string;
}

export interface Tenant {
  id: string;
  name: string;
  plan: TenantPlan;
  isActive: boolean;
  brandName?: string | null;
  brandColor?: string | null;
}

export const ROLE_LABELS: Record<Role, string> = {
  [Role.OWNER]: 'Владелец',
  [Role.MANAGER]: 'Администратор',
  [Role.TRAINER]: 'Тренер',
  [Role.CLIENT]: 'Клиент',
};

export const TENANT_PLAN_LABELS: Record<TenantPlan, string> = {
  [TenantPlan.TRIAL]: 'Пробный',
  [TenantPlan.STARTER]: 'Стартер',
  [TenantPlan.PRO]: 'Про',
  [TenantPlan.ENTERPRISE]: 'Энтерпрайз',
};
