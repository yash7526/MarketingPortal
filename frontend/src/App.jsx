import { useEffect } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage.jsx';
import UserLayout from './layouts/UserLayout.jsx';
import AdminLayout from './layouts/AdminLayout.jsx';
import HomePage from './pages/user/HomePage.jsx';
import LibraryPage from './pages/user/LibraryPage.jsx';
import ProfilePage from './pages/user/ProfilePage.jsx';
import SavedPage from './pages/user/SavedPage.jsx';
import DownloadsPage from './pages/user/DownloadsPage.jsx';
import NotificationsPage from './pages/user/NotificationsPage.jsx';
import DashboardPage from './pages/admin/DashboardPage.jsx';
import AssetsPage from './pages/admin/AssetsPage.jsx';
import FoldersPage from './pages/admin/FoldersPage.jsx';
import UsersPage from './pages/admin/UsersPage.jsx';
import { useAuth } from './context/AuthContext.jsx';

function ProtectedRoute({ children, requireAdmin = false }) {
  const { user, token } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (requireAdmin && user?.role !== 'Administrator') return <Navigate to="/user/home" replace />;
  return children;
}

export default function App() {
  const navigate = useNavigate();

  // Session expired / revoked mid-session (see api.js's 401 interceptor) —
  // send the user back to login via the router instead of a hard reload.
  useEffect(() => {
    const onUnauthorized = () => navigate('/login', { replace: true });
    window.addEventListener('auth:unauthorized', onUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', onUnauthorized);
  }, [navigate]);

  return (
    <Routes>
      <Route path="/" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/user"
        element={
          <ProtectedRoute>
            <UserLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/user/home" replace />} />
        <Route path="home" element={<HomePage />} />
        <Route path="library" element={<LibraryPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="saved" element={<SavedPage />} />
        <Route path="downloads" element={<DownloadsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>

      <Route
        path="/admin"
        element={
          <ProtectedRoute requireAdmin>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/admin/dashboard" replace />} />
        <Route path="dashboard" element={<DashboardPage />} />
        <Route path="assets" element={<AssetsPage />} />
        <Route path="folders" element={<FoldersPage />} />
        <Route path="users" element={<UsersPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/login" replace />} />
    </Routes>
  );
}
