import type { UserRole } from '../types/account';

export const ROLES: UserRole[] = ['user', 'mycologist', 'admin'];

/** Mycologists and admins review the draft keys; everyone else sees validated content only. */
export function canSeeDrafts(role: UserRole | null | undefined): boolean {
  return role === 'mycologist' || role === 'admin';
}

export function isAdmin(role: UserRole | null | undefined): boolean {
  return role === 'admin';
}
