import { BarChart3, CheckSquare, Home, Inbox, Settings, ShieldCheck, Users } from 'lucide-react';

export const MAIN_NAV = [
  { href: '/home', label: 'Home', icon: Home },
  { href: '/tasks', label: 'My tasks', icon: CheckSquare },
  { href: '/inbox', label: 'Inbox', icon: Inbox },
] as const;

export const REVIEW_NAV = { href: '/review', label: 'Needs review', icon: ShieldCheck } as const;

export const MORE_NAV = [
  { href: '/team', label: 'Team', icon: Users },
  { href: '/reports', label: 'Reports', icon: BarChart3 },
  { href: '/settings', label: 'Settings', icon: Settings },
] as const;
