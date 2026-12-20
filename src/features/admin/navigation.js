import { ClipboardList, Compass, FolderCog, LayoutDashboard, Settings, UserCog, Users } from 'lucide-react';

const adminNavigation = [
  { path: '/', icon: LayoutDashboard, key: 'dashboard' },
  { path: '/manage-users', icon: Users, key: 'manage_users' },
  { path: '/manage-owners', icon: UserCog, key: 'manage_owners' },
  { path: '/manage-requests', icon: ClipboardList, key: 'shopkeeper_requests' },
  { path: '/manage-categories', icon: FolderCog, key: 'manage_categories' },
  { path: '/explore', icon: Compass, key: 'explore' },
  { path: '/settings', icon: Settings, key: 'settings' }
];

export default adminNavigation;
