export type Status = 'todo' | 'in_progress' | 'review' | 'done';
export type Priority = 'urgent' | 'high' | 'medium' | 'low' | 'none';
export type Role = 'owner' | 'manager' | 'member' | 'client';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Comment {
  id: string;
  authorId: string;
  body: string;
  createdAt: string;
}

export interface Task {
  id: string;
  spaceId: string;
  title: string;
  description: string;
  status: Status;
  priority: Priority;
  assigneeId: string | null;
  /** ISO date (yyyy-mm-dd) or null */
  dueDate: string | null;
  position: number;
  subtasks: Subtask[];
  comments: Comment[];
  createdAt: string;
  closedAt: string | null;
}

export interface Space {
  id: string;
  name: string;
  description: string;
  /** Tailwind-free token name for the colour dot */
  color: SpaceColor;
  archived: boolean;
  /** Clients who can see this space */
  sharedWith: string[];
}

export type SpaceColor = 'lime' | 'mint' | 'teal' | 'info' | 'warning' | 'danger';

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  designation: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  taskId: string | null;
  title: string;
  body: string;
  createdAt: string;
  read: boolean;
}

export interface NotificationPrefs {
  email: boolean;
  assigned: boolean;
  review: boolean;
}

export interface JoinRequest {
  membershipId: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface PendingInvite {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface WorkspaceData {
  workspaceName: string;
  me: Member;
  members: Member[];
  spaces: Space[];
  tasks: Task[];
  notifications: AppNotification[];
  prefs: NotificationPrefs;
  requests: JoinRequest[];
  invites: PendingInvite[];
}
