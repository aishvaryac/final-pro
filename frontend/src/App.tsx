/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from './components/AdminLayout';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProtectedRoute } from './components/ProtectedRoute';
import { StudentLayout } from './components/StudentLayout';
import { AuthProvider } from './context/AuthContext';
import { AdminComplaintsPage } from './pages/admin/AdminComplaintsPage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminReportsPage } from './pages/admin/AdminReportsPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AboutPage } from './pages/public/AboutPage';
import { ContactPage } from './pages/public/ContactPage';
import { FeaturesPage } from './pages/public/FeaturesPage';
import { HomePage } from './pages/public/HomePage';
import { HowItWorksPage } from './pages/public/HowItWorksPage';
import { LoginPage } from './pages/public/LoginPage';
import { TrackComplaintPage } from './pages/public/TrackComplaintPage';
import { DailyAssessmentsPage } from './pages/student/DailyAssessmentsPage';
import { RaiseComplaintPage } from './pages/student/RaiseComplaintPage';
import { StudentComplaintsPage } from './pages/student/StudentComplaintsPage';
import { StudentHomePage } from './pages/student/StudentHomePage';
import { StudentNotificationsPage } from './pages/student/StudentNotificationsPage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/track" element={<TrackComplaintPage />} />
          <Route path="/track/:code" element={<TrackComplaintPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Student & Faculty Portal Pages */}
          <Route
            path="/student"
            element={
              <ProtectedRoute allowedRoles={['student', 'faculty']}>
                <StudentLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/student/home" replace />} />
            <Route path="home" element={<StudentHomePage />} />
            <Route path="complaints" element={<StudentComplaintsPage />} />
            <Route path="new" element={<RaiseComplaintPage />} />
            <Route
              path="assessments"
              element={
                <ProtectedRoute allowedRoles={['student']}>
                  <DailyAssessmentsPage />
                </ProtectedRoute>
              }
            />
            <Route path="notifications" element={<StudentNotificationsPage />} />
            <Route path="profile" element={<StudentProfilePage />} />
          </Route>

          {/* Admin & Manager / HOD Portal Pages */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['admin', 'manager']}>
                <AdminLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboardPage />} />
            <Route path="complaints" element={<AdminComplaintsPage />} />
            <Route path="users" element={<AdminUsersPage />} />
            <Route path="reports" element={<AdminReportsPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <OfflineIndicator />
      </BrowserRouter>
    </AuthProvider>
  );
}
