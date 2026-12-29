import { describe, expect, it } from 'vitest';
import { canChangeRole, canLeaveOwnerRole, canManageSpace, canManageTeam, canMoveTask, canRemoveMember, canReview, hasRole, resolveMove } from './permissions';
import type { Role, Status } from './types';

const ROLES: Role[] = ['owner', 'manager', 'member', 'client'];
const STATUSES: Status[] = ['todo', 'in_progress', 'review', 'done'];
const PAIRS = STATUSES.flatMap((from) => STATUSES.map((to) => [from, to] as const));

describe('canMoveTask', () => {
  it.each(PAIRS)('owner and manager can move %s to %s', (from, to) => {
    expect(canMoveTask('owner', from, to)).toBe(true);
    expect(canMoveTask('manager', from, to)).toBe(true);
  });

  it.each(PAIRS)('client cannot move %s to %s', (from, to) => {
    expect(canMoveTask('client', from, to)).toBe(false);
  });

  it.each(PAIRS)('member move %s to %s', (from, to) => {
    expect(canMoveTask('member', from, to)).toBe(from !== 'done' && to !== 'done');
  });
});

describe('resolveMove', () => {
  it('sends a member finishing a task to review', () => {
    expect(resolveMove('member', 'todo', 'done')).toBe('review');
    expect(resolveMove('member', 'in_progress', 'done')).toBe('review');
  });

  it('lets a manager finish and reopen', () => {
    expect(resolveMove('manager', 'review', 'done')).toBe('done');
    expect(resolveMove('owner', 'done', 'todo')).toBe('todo');
  });

  it('blocks a member from reopening a done task', () => {
    expect(resolveMove('member', 'done', 'todo')).toBeNull();
    expect(resolveMove('member', 'done', 'review')).toBeNull();
  });

  it('allows a member to reorder inside a column, including done', () => {
    expect(resolveMove('member', 'todo', 'todo')).toBe('todo');
    expect(resolveMove('member', 'done', 'done')).toBe('done');
  });

  it('blocks every client move', () => {
    for (const [from, to] of PAIRS) expect(resolveMove('client', from, to)).toBeNull();
  });
});

describe('manager-only rules', () => {
  it.each(ROLES)('%s', (role) => {
    const allowed = role === 'owner' || role === 'manager';
    expect(canManageSpace(role)).toBe(allowed);
    expect(canManageTeam(role)).toBe(allowed);
    expect(canReview(role)).toBe(allowed);
  });
});

describe('company account rules', () => {
  it('lets only the owner change roles', () => {
    expect(ROLES.filter(canChangeRole)).toEqual(['owner']);
  });

  it('stops a manager removing a manager or the owner', () => {
    expect(canRemoveMember('manager', 'member')).toBe(true);
    expect(canRemoveMember('manager', 'manager')).toBe(false);
    expect(canRemoveMember('manager', 'owner')).toBe(false);
    expect(canRemoveMember('member', 'member')).toBe(false);
    expect(canRemoveMember('owner', 'manager')).toBe(true);
  });

  it('keeps the last owner', () => {
    expect(canLeaveOwnerRole(1)).toBe(false);
    expect(canLeaveOwnerRole(2)).toBe(true);
  });

  it('orders roles', () => {
    expect(hasRole('owner', 'manager')).toBe(true);
    expect(hasRole('member', 'manager')).toBe(false);
    expect(hasRole('client', 'client')).toBe(true);
  });
});
