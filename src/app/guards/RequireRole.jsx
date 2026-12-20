import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/shared/contexts/AuthContext';

export default function RequireRole({
  roles,
  permission,
  requiresSupplierProfile = false,
  children
}) {
  const { user } = useAuth();

  if (!user || !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  if (requiresSupplierProfile && !user.supplierProfile) {
    return <Navigate to="/" replace />;
  }

  if (
    permission &&
    user.role === 'staff' &&
    !user.permissions?.includes(permission)
  ) {
    return <Navigate to="/" replace />;
  }

  return children || <Outlet />;
}
