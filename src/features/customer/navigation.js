import { BookOpen, Compass, LayoutDashboard, MessageCircle, Settings, ShoppingBag } from 'lucide-react';

const customerNavigation = [
  { path: '/', icon: LayoutDashboard, key: 'dashboard' },
  { path: '/explore', icon: Compass, key: 'explore' },
  { path: '/my-orders', icon: ShoppingBag, key: 'my_orders' },
  { path: '/communications', icon: MessageCircle, key: 'communication' },
  { path: '/guide', icon: BookOpen, key: 'user_guide' },
  { path: '/settings', icon: Settings, key: 'settings' }
];

export default customerNavigation;
