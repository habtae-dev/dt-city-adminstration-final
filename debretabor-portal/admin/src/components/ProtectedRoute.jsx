import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { getUser, isSignedIn, canAccess } from '../auth';
import AccessDenied from '../pages/AccessDenied';

// Not signed in -> login. Signed in but this role may not open the page -> the 403 Access Denied screen.
// `path` defaults to the current URL, so wrapping a route element is enough.
export default function ProtectedRoute({ children, path }) {
  const location = useLocation();
  if (!isSignedIn()) return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  const target = path || location.pathname.replace(/\/+$/, '');
  if (!canAccess(getUser(), target)) return <AccessDenied />;
  return children;
}
