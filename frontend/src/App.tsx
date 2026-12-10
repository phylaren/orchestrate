import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { Layout } from './components/Layout';
import { RequireAdmin, RequireAuth } from './components/RequireAuth';
import { HouseholdLayout } from './household/HouseholdLayout';
import { AdminPage } from './pages/admin/AdminPage';
import { ChoreBoardPage } from './pages/chores/ChoreBoardPage';
import { ChoreCreatePage } from './pages/chores/ChoreCreatePage';
import { ChoreDetailPage } from './pages/chores/ChoreDetailPage';
import { ChoreEditPage } from './pages/chores/ChoreEditPage';
import { ChoreImportPage } from './pages/chores/ChoreImportPage';
import { ConfirmationsPage } from './pages/chores/ConfirmationsPage';
import { HouseholdsPage } from './pages/HouseholdsPage';
import { MembersPage } from './pages/members/MembersPage';
import { PhotosPage } from './pages/photos/PhotosPage';
import { ProfilePage } from './pages/ProfilePage';
import { HouseholdSettingsPage } from './pages/settings/HouseholdSettingsPage';
import { StatisticsPage } from './pages/statistics/StatisticsPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<Layout />}>
              <Route index element={<Navigate to="/households" replace />} />
              <Route path="/households" element={<HouseholdsPage />} />
              <Route path="/households/:householdId" element={<HouseholdLayout />}>
                <Route index element={<ChoreBoardPage />} />
                <Route path="chores/new" element={<ChoreCreatePage />} />
                <Route path="chores/import" element={<ChoreImportPage />} />
                <Route path="chores/:choreId" element={<ChoreDetailPage />} />
                <Route path="chores/:choreId/edit" element={<ChoreEditPage />} />
                <Route path="confirmations" element={<ConfirmationsPage />} />
                <Route path="members" element={<MembersPage />} />
                <Route path="statistics" element={<StatisticsPage />} />
                <Route path="photos" element={<PhotosPage />} />
                <Route path="settings" element={<HouseholdSettingsPage />} />
              </Route>
              <Route path="/profile" element={<ProfilePage />} />
              <Route element={<RequireAdmin />}>
                <Route path="/admin" element={<AdminPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
