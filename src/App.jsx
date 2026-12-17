import React, { useState, useEffect, useCallback } from 'react';
import { ParkingSquare } from 'lucide-react';
import LoginPage from './components/LoginPage';
import RegisterPage from './components/RegisterPage';
import AdminLoginPage from './components/AdminLoginPage';
import ForgotPasswordPage from './components/ForgotPasswordPage';
import AccessDeniedPage from './components/AccessDeniedPage';
import ParkingDashboard from './components/ParkingDashboard';
import UserDashboard from './components/UserDashboard';
import ProtectedRoute from './components/ProtectedRoute';
import {
  AUTH_UNAUTHORIZED_EVENT,
  clearAuthToken,
  fetchCurrentAccount,
  getAuthToken,
  loginAccount,
  logoutAccount,
  registerUser,
} from './api/parkingApi';

const ADMIN_TAB_TO_PATH = {
  overview: '/dashboard',
  map: '/map',
  operations: '/operations',
  history: '/history',
  users: '/users',
};

const PATH_TO_ADMIN_TAB = {
  '/dashboard': 'overview',
  '/map': 'map',
  '/operations': 'operations',
  '/history': 'history',
  '/users': 'users',
};

const USER_TAB_TO_PATH = {
  book: '/user/dashboard',
  bookings: '/user/bookings',
  profile: '/user/profile',
};

const PATH_TO_USER_TAB = {
  '/user/dashboard': 'book',
  '/user/bookings': 'bookings',
  '/user/profile': 'profile',
};

const PUBLIC_PATHS = ['/login', '/register', '/forgot-password', '/admin/login'];

function normalizePath(path) {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

function getHomePathForRole(role) {
  return role === 'ADMIN' ? '/dashboard' : '/user/dashboard';
}

export default function App() {
  const [pathname, setPathname] = useState(() => normalizePath(window.location.pathname));
  const [account, setAccount] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loginNotice, setLoginNotice] = useState('');

  const navigate = useCallback((targetPath, { replace = false } = {}) => {
    const cleanTarget = normalizePath(targetPath);
    if (normalizePath(window.location.pathname) !== cleanTarget) {
      if (replace) {
        window.history.replaceState(null, '', cleanTarget);
      } else {
        window.history.pushState(null, '', cleanTarget);
      }
    }
    setPathname(cleanTarget);
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      setPathname(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    let active = true;
    const token = getAuthToken();

    if (!token) {
      const current = normalizePath(window.location.pathname);
      if (!PUBLIC_PATHS.includes(current)) {
        navigate('/login', { replace: true });
      }
      setAuthLoading(false);
      return () => {
        active = false;
      };
    }

    fetchCurrentAccount()
      .then((currentAccount) => {
        if (!active) return;
        if (currentAccount && (currentAccount.role === 'ADMIN' || currentAccount.role === 'USER')) {
          setAccount(currentAccount);
        } else {
          clearAuthToken();
          setAccount(null);
          navigate('/login', { replace: true });
        }
      })
      .catch(() => {
        if (!active) return;
        clearAuthToken();
        setAccount(null);
        const current = normalizePath(window.location.pathname);
        if (!PUBLIC_PATHS.includes(current)) {
          navigate('/login', { replace: true });
        }
      })
      .finally(() => {
        if (active) {
          setAuthLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [navigate]);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearAuthToken();
      setAccount(null);
      setLoginNotice('Your session has expired. Please sign in again.');
      navigate('/login', { replace: true });
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
  }, [navigate]);

  const handleLogin = async ({ identifier, password, portal }) => {
    try {
      const authenticated = await loginAccount({ identifier, password, portal });
      if (!authenticated || (authenticated.role !== 'ADMIN' && authenticated.role !== 'USER')) {
        return { ok: false, error: 'Unsupported account role.' };
      }
      setAccount(authenticated);
      setLoginNotice('');
      navigate(getHomePathForRole(authenticated.role), { replace: true });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err.message || 'Invalid credentials.',
      };
    }
  };

  const handleRegister = async (payload) => {
    try {
      const registered = await registerUser(payload);
      setAccount(registered);
      setLoginNotice('');
      navigate('/user/dashboard', { replace: true });
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: err.message || 'Registration failed. Please check your details.',
      };
    }
  };

  const handleLogout = useCallback(async () => {
    const wasAdmin = account?.role === 'ADMIN';
    try {
      await logoutAccount();
    } catch {
      clearAuthToken();
    } finally {
      setAccount(null);
      setLoginNotice('You have been logged out securely.');
      navigate(wasAdmin ? '/admin/login' : '/login', { replace: true });
    }
  }, [account?.role, navigate]);

  const handleSelectAdminTab = useCallback(
    (tabId) => {
      if (!account || account.role !== 'ADMIN') {
        navigate('/login', { replace: true });
        return;
      }
      navigate(ADMIN_TAB_TO_PATH[tabId] || '/dashboard');
    },
    [account, navigate]
  );

  const handleSelectUserTab = useCallback(
    (tabId) => {
      if (!account || account.role !== 'USER') {
        navigate('/login', { replace: true });
        return;
      }
      navigate(USER_TAB_TO_PATH[tabId] || '/user/dashboard');
    },
    [account, navigate]
  );

  const isPublicRoute = PUBLIC_PATHS.includes(pathname);
  const isAdminRoute = Boolean(PATH_TO_ADMIN_TAB[pathname]);
  const isUserRoute = Boolean(PATH_TO_USER_TAB[pathname]);
  const isUserAttemptingAdmin = Boolean(!authLoading && account?.role === 'USER' && isAdminRoute);

  let redirectTarget = null;
  if (!authLoading) {
    if (!account && !isPublicRoute) {
      redirectTarget = '/login';
    } else if (account?.role === 'ADMIN' && !isAdminRoute) {
      redirectTarget = '/dashboard';
    } else if (account?.role === 'USER' && !isUserRoute && !isAdminRoute) {
      redirectTarget = '/user/dashboard';
    }
  }

  useEffect(() => {
    if (redirectTarget) {
      navigate(redirectTarget, { replace: true });
    }
  }, [redirectTarget, navigate]);

  if (authLoading) {
    return (
      <div className="auth-loading-screen" role="status" aria-live="polite">
        <div className="auth-loading-card">
          <div className="brand-icon auth-loading-icon">
            <ParkingSquare size={24} />
          </div>
          <h2>Smart Parking Slot Allocation System</h2>
          <p>Verifying authentication session...</p>
        </div>
      </div>
    );
  }

  if (redirectTarget) {
    return null;
  }

  if (!account && pathname === '/register') {
    return (
      <RegisterPage
        onRegister={handleRegister}
        onNavigateLogin={() => {
          setLoginNotice('');
          navigate('/login');
        }}
      />
    );
  }

  if (!account && pathname === '/forgot-password') {
    return (
      <ForgotPasswordPage
        onNavigateLogin={() => {
          setLoginNotice('');
          navigate('/login');
        }}
        onResetSuccess={(message) => {
          setLoginNotice(message);
          navigate('/login');
        }}
      />
    );
  }

  if (!account && pathname === '/admin/login') {
    return (
      <AdminLoginPage
        onLogin={handleLogin}
        onNavigateUserLogin={() => {
          setLoginNotice('');
          navigate('/login');
        }}
        initialNotice={loginNotice}
      />
    );
  }

  if (!account && pathname === '/login') {
    return (
      <LoginPage
        onLogin={handleLogin}
        onNavigateRegister={() => {
          setLoginNotice('');
          navigate('/register');
        }}
        onNavigateForgotPassword={() => {
          setLoginNotice('');
          navigate('/forgot-password');
        }}
        onNavigateAdminLogin={() => {
          setLoginNotice('');
          navigate('/admin/login');
        }}
        initialNotice={loginNotice}
      />
    );
  }

  if (isUserAttemptingAdmin) {
    return (
      <AccessDeniedPage
        role={account.role}
        onGoHome={() => navigate('/user/dashboard', { replace: true })}
        onLogout={handleLogout}
      />
    );
  }

  if (account?.role === 'ADMIN') {
    const activeAdminTab = PATH_TO_ADMIN_TAB[pathname] || 'overview';
    return (
      <ProtectedRoute
        user={account}
        authLoading={authLoading}
        allowedRoles={['ADMIN']}
        onUnauthorized={() => navigate('/login', { replace: true })}
        onForbidden={(role) => navigate(getHomePathForRole(role), { replace: true })}
      >
        <ParkingDashboard
          admin={account}
          activeTab={activeAdminTab}
          onSelectTab={handleSelectAdminTab}
          onLogout={handleLogout}
        />
      </ProtectedRoute>
    );
  }

  const activeUserTab = PATH_TO_USER_TAB[pathname] || 'book';
  return (
    <ProtectedRoute
      user={account}
      authLoading={authLoading}
      allowedRoles={['USER']}
      onUnauthorized={() => navigate('/login', { replace: true })}
      onForbidden={(role) => navigate(getHomePathForRole(role), { replace: true })}
    >
      <UserDashboard
        user={account}
        activeTab={activeUserTab}
        onSelectTab={handleSelectUserTab}
        onUserUpdated={(updated) => setAccount((prev) => ({ ...prev, ...updated }))}
        onLogout={handleLogout}
      />
    </ProtectedRoute>
  );
}
