import { ChartColumn, List, Map, Tags, Users, type LucideIcon } from 'lucide-react';
import type { MessageKey } from '@geo-assets/shared';

export interface NavItem {
  to: string;
  label: MessageKey;
  icon: LucideIcon;
}

export const MAIN_NAV: readonly NavItem[] = [
  { to: '/map', label: 'nav.map', icon: Map },
  { to: '/assets', label: 'nav.assets', icon: List },
  { to: '/dashboard', label: 'nav.dashboard', icon: ChartColumn },
];

/** Shown to Admin only; the server refuses these operations to a Viewer (RULE-002). */
export const ADMIN_NAV: readonly NavItem[] = [
  { to: '/admin/categories', label: 'nav.categories', icon: Tags },
  { to: '/admin/users', label: 'nav.users', icon: Users },
];

export const isCurrent = (pathname: string, to: string): boolean =>
  pathname === to || pathname.startsWith(`${to}/`);
