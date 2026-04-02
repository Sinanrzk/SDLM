import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import MainLayout from './components/layout/MainLayout';
import { useSelector } from 'react-redux';
import type { RootState } from './store/store';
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

// Protected Route Wrapper
const ProtectedRoute: React.FC<{ children: React.ReactElement }> = ({ children }) => {
  const { isAuthenticated } = useSelector((state: RootState) => state.auth);

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

const App: React.FC = () => {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ErrorBoundary>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/select-role" element={
            <ProtectedRoute>
              <RoleSelect />
            </ProtectedRoute>
          } />

          <Route path="/" element={
            <ProtectedRoute>
              <TimerProvider>
                <MainLayout />
              </TimerProvider>
            </ProtectedRoute>
          }>
            <Route index element={<Dashboard />} />
            <Route path="projects" element={<Projects />} />
            <Route path="projects/:projectId" element={<ProjectLayout />}>
              <Route index element={<ProjectDashboard />} />
              <Route path="tasks" element={<Tasks />} />
              <Route path="bugs" element={<Bugs />} />
              <Route path="members" element={<Team />} />
              <Route path="activity" element={<Activity />} />
              <Route path="analytics" element={<Analytics />} />
              <Route path="discussion" element={<ProjectDiscussion />} />
            </Route>
            <Route path="users" element={<UserManagement />} />
            <Route path="profile" element={<Profile />} />
            <Route path="notifications" element={<Notifications />} />
            <Route path="calendar" element={<CalendarPage />} />
            <Route path="performance">
              <Route index element={<PerformanceIndex />} />
              <Route path="member/:id" element={<MemberPerformance />} />
            </Route>
            <Route path="meetings" element={<Meetings />} />
          </Route>
        </Routes>
      </ErrorBoundary>
    </Suspense>
  );
};

export default App;
