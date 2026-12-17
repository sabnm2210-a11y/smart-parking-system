import React, { useEffect } from 'react';

export default function ProtectedRoute({
  user,
  authLoading,
  allowedRoles,
  onUnauthorized,
  onForbidden,
  children,
}) {
  const isAuthenticated = Boolean(user);
  const isAuthorized =
    isAuthenticated && (!allowedRoles || allowedRoles.includes(user.role));

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      onUnauthorized?.();
    } else if (!isAuthorized) {
      onForbidden?.(user.role);
    }
  }, [authLoading, isAuthenticated, isAuthorized, user?.role, onUnauthorized, onForbidden]);

  if (authLoading || !isAuthenticated || !isAuthorized) {
    return null;
  }

  return children;
}
