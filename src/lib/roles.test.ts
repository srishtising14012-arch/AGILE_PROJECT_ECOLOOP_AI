import { describe, expect, it } from 'vitest';
import { hasRole, normalizeRoles } from './roles';

describe('profile role normalization', () => {
  it('uses the roles array and removes invalid or duplicate roles', () => {
    expect(normalizeRoles('provider', ['provider', 'receiver', 'admin', 'receiver'])).toEqual([
      'provider',
      'receiver',
    ]);
  });

  it('supports legacy single-role profiles', () => {
    expect(normalizeRoles('receiver', undefined)).toEqual(['receiver']);
    expect(normalizeRoles('provider', ['receiver'])).toEqual(['provider', 'receiver']);
    expect(hasRole({ role: 'provider' }, 'provider')).toBe(true);
    expect(hasRole({ role: 'provider' }, 'receiver')).toBe(false);
  });

  it('keeps admin separate from participant roles', () => {
    expect(normalizeRoles('admin', ['provider', 'receiver'])).toEqual(['admin']);
    expect(hasRole({ role: 'admin', roles: ['provider', 'receiver'] }, 'provider')).toBe(false);
  });
});
