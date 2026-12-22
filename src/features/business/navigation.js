import {
  BarChart3, BookOpen, ClipboardList, CreditCard, LayoutDashboard, MessageCircle, ShieldBan,
  Package, PlusCircle, Receipt, Settings, Users, Warehouse
} from 'lucide-react';

const businessNavigation = [
  { path: '/', icon: LayoutDashboard, key: 'dashboard' },
  { path: '/requirements', icon: ClipboardList, key: 'requirements', roles: ['shopOwner'] },
  { path: '/communications', icon: MessageCircle, key: 'communication', roles: ['shopOwner'] },
  { path: '/shop-users', icon: ShieldBan, key: 'shop_users', roles: ['shopOwner'] },
  { path: '/billing', icon: Receipt, key: 'billing', permission: 'billing' },
  { path: '/products', icon: Package, key: 'products' },
  { path: '/products?action=add', icon: PlusCircle, key: 'add_item', action: true },
  { path: '/inventory', icon: Warehouse, key: 'inventory', permission: 'inventory' },
  { path: '/customers', icon: Users, key: 'customers', permission: 'customers' },
  { path: '/udhaar', icon: CreditCard, key: 'udhaar', permission: 'billing' },
  { path: '/reports', icon: BarChart3, key: 'reports', permission: 'reports' },
  { path: '/guide', icon: BookOpen, key: 'user_guide', roles: ['shopOwner'] },
  { path: '/settings', icon: Settings, key: 'settings', roles: ['shopOwner'] }
];

export default businessNavigation;
