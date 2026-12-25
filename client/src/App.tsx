import React, { Suspense, lazy, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import { useDispatch, useSelector } from 'react-redux';
import type { RootState } from './store/store';
import { setUser } from './store/slices/authSlice';
import { isAdmin } from './constants/roles';
import api from './services/api';
import { CircularProgress, Box, Typography } from '@mui/material';
import ErrorBoundary from './components/ErrorBoundary';

// Lazy Load Pages
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Projects = lazy(() => import('./pages/Projects'));
const ProjectLayout = lazy(() => import('./components/layout/ProjectLayout'));
const ProjectDashboard = lazy(() => import('./pages/ProjectDashboard'));
const Tasks = lazy(() => import('./pages/Tasks'));
const Bugs = lazy(() => import('./pages/Bugs'));
const Team = lazy(() => import('./pages/Team'));
const UserManagement = lazy(() => import('./pages/UserManagement'));
const Profile = lazy(() => import('./pages/Profile'));
const Activity = lazy(() => import('./pages/Activity'));
const Notifications = lazy(() => import('./pages/Notifications'));
const RoleSelect = lazy(() => import('./pages/RoleSelect'));
const CalendarPage = lazy(() => import('./pages/Calendar'));
const Analytics = lazy(() => import('./pages/Analytics'));
const ProjectDiscussion = lazy(() => import('./pages/ProjectDiscussion'));
import { TimerProvider } from './components/layout/GlobalTimer';
const PerformanceIndex = lazy(() => import('./pages/Performance'));
const MemberPerformance = lazy(() => import('./pages/Performance/MemberPerformance'));
const Meetings = lazy(() => import('./pages/Meetings'));

// Loading Spinner
const LoadingFallback = () => (
  <Box sx={{
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e293b 100%)',
    color: 'white'
  }}>
    <CircularProgress size={60} thickness={4} sx={{ mb: 4, color: '#3b82f6' }} />
    <Typography variant="h6" sx={{ opacity: 0.8, letterSpacing: 2, fontWeight: 300 }}>
      LOADING SYSTEM
    </Typography>
  </Box>
);

// Protected Route Wrapper (must be logged in)
const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

// Onboarded Route Wrapper (must be logged in AND have claimed Employee ID + Role ID)
const OnboardedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user && user.isOnboarded === false) {
    return <Navigate to="/onboarding" replace />;
  }

  return children;
};

// Admin-only Route Wrapper
const AdminRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated, user } = useSelector((state: RootState) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (user && user.isOnboarded === false) {
    return <Navigate to="/onboarding" replace />;
  }

  if (!isAdmin(user?.globalRole)) {
    return <Navigate to="/" replace />;
  }

  return children;
};

const App: React.FC = () => {
  const dispatch = useDispatch();
  const { isAuthenticated, token } = useSelector((state: RootState) => state.auth);

  // Refresh cached user profile from the server so role, active status, IDs, and onboarding stay in sync
  useEffect(() => {
    if (!isAuthenticated || !token) return;

    let cancelled = false;
    const refreshProfile = async () => {
      try {
        const response = await api.get('/users/profile');
        if (!cancelled && response.data) {
          dispatch(setUser(response.data));
        }
      } catch {
        // 401/403 deactivation is handled by api interceptor
      }
    };

    refreshProfile();
    const handleFocus = () => { refreshProfile(); };
    window.addEventListener('focus', handleFocus);
    return () => {
      cancelled = true;
      window.removeEventListener('focus', handleFocus);
    };
  }, [dispatch, isAuthenticated, token]);

  return (
    <Suspense fallback={<LoadingFallback />}>
      <ErrorBoundary>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/onboarding" element={
            <ProtectedRoute>
              <RoleSelect />
            </ProtectedRoute>
          } />
          <Route path="/select-role" element={<Navigate to="/onboarding" replace />} />

          <Route path="/" element={
            <ProtectedRoute>
              <TimerProvider>
                <MainLayout />
              </TimerProvider>
            </ProtectedRoute>
          }>
            <Route index element={<OnboardedRoute><Dashboard /></OnboardedRoute>} />
            <Route path="projects" element={<OnboardedRoute><Projects /></OnboardedRoute>} />
            <Route path="projects/:projectId" element={<OnboardedRoute><ProjectLayout /></OnboardedRoute>}>
              <Route index element={<ProjectDashboard />} />
              <Route path="tasks" element={<Tasks />} />
              <Route path="bugs" element={<Bugs />} />
              <Route path="members" element={<Team />} />
              <Route path="activity" element={<Activity />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="discussion" element={<ProjectDiscussion />} />
            </Route>
            <Route path="users" element={<AdminRoute><UserManagement /></AdminRoute>} />
            <Route path="profile" element={<Profile />} />
            <Route path="notifications" element={<OnboardedRoute><Notifications /></OnboardedRoute>} />
            <Route path="calendar" element={<OnboardedRoute><CalendarPage /></OnboardedRoute>} />
            <Route path="performance">
              <Route index element={<OnboardedRoute><PerformanceIndex /></OnboardedRoute>} />
              <Route path="member/:id" element={<OnboardedRoute><MemberPerformance /></OnboardedRoute>} />
            </Route>
            <Route path="meetings" element={<OnboardedRoute><Meetings /></OnboardedRoute>} />
          </Route>
        </Routes>
      </ErrorBoundary>
    </Suspense>
  );
};

export default App;
