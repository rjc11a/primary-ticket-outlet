import { CssBaseline, ThemeProvider } from '@mui/material';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth, LoginPage } from '../features/auth';
import DashboardLayout from '../features/dashboard/components/DashboardLayout';
import {
  AdminDashboard,
  AttendeeDashboard,
  ManagerDashboard,
  MyTicketsPage,
  ProfilePage,
} from '../features/dashboard';
import theme from './theme';

function ProtectedRoute({ children }) {
  const { token } = useAuth();
  if (!token) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <BrowserRouter>
        <AuthProvider>
          <CssBaseline />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AttendeeDashboard />} />
              <Route path="manager" element={<ManagerDashboard />} />
              <Route path="admin" element={<AdminDashboard />} />
              <Route path="tickets" element={<MyTicketsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}

