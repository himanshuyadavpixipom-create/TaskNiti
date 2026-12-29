import type { Role, Status } from './types';

/** All role rules live here so the UI and the server always agree. */

function isManagerRole(role: Role) {
  return role === 'owner' || role === 'manager';
}

export const canManageSpace = isManagerRole;
export const canManageTeam = isManagerRole;
export const canReview = isManagerRole;
export const canDeleteTask = isManagerRole;

/** Only the company account decides who is a manager. */
export function canChangeRole(actor: Role) {
  return actor === 'owner';
}

/** Managers can remove employees and clients, never another manager or the owner. */
export function canRemoveMember(actor: Role, target: Role) {
  if (actor === 'owner') return true;
  return actor === 'manager' && (target === 'member' || target === 'client');
}

/** A company must always keep one owner. */
export function canLeaveOwnerRole(ownerCount: number) {
  return ownerCount > 1;
}

const RANK: Record<Role, number> = { client: 0, member: 1, manager: 2, owner: 3 };

export function hasRole(role: Role, minRole: Role) {
  return RANK[role] >= RANK[minRole];
}

/** Owners and managers can do any move. Members cannot finish or reopen a task. Clients only watch. */
export function canMoveTask(role: Role, from: Status, to: Status) {
  if (isManagerRole(role)) return true;
  if (role === 'client') return false;
  return from !== 'done' && to !== 'done';
}

/** Where a requested move really lands: a member finishing a task sends it to review, null means blocked. */
export function resolveMove(role: Role, from: Status, to: Status): Status | null {
  if (from === to && role !== 'client') return to;
  if (canMoveTask(role, from, to)) return to;
  if (role === 'member' && to === 'done') return 'review';
  return null;
}
