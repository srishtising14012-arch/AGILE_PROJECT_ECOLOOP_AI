import type { UserRole } from '@/lib/types';

export type ParticipantRole = Exclude<UserRole, 'admin'>;

export function normalizeRoles(role: unknown, roles: unknown): UserRole[] {
  if (role === 'admin') return ['admin'];
  const enabled = Array.isArray(roles)
    ? roles.filter((value): value is ParticipantRole => value === 'provider' || value === 'receiver')
    : [];
  if (role === 'provider' || role === 'receiver') {
    return [role, ...new Set(enabled.filter((value) => value !== role))];
  }
  return [...new Set(enabled)];
}

export function hasRole(
  profile: { role?: unknown; roles?: unknown } | null | undefined,
  role: UserRole
): boolean {
  if (profile?.role === 'admin') return role === 'admin';
  return normalizeRoles(profile?.role, profile?.roles).includes(role);
}
