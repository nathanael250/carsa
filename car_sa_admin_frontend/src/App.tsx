import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Login from './pages/Login';
import PasswordRecovery from './pages/PasswordRecovery';
import Dashboard from './pages/Dashboard';
import Services from './pages/Services';
import OilProducts from './pages/OilProducts';
import Users from './pages/Users';
import Garages from './pages/Garages';
import GarageDetails from './pages/GarageDetails';
import Approvals from './pages/Approvals';
import Mechanics from './pages/Mechanics';
import MechanicDetails from './pages/MechanicDetails';
import ServiceRequests from './pages/ServiceRequests';
import Reports from './pages/Reports';
import Revenue from './pages/Revenue';
import Resellers from './pages/Resellers';
import ResellerDashboard from './pages/ResellerDashboard';
import ResellerDetails from './pages/ResellerDetails';
import ResellerPayouts from './pages/ResellerPayouts';
import DataMatrix from './pages/DataMatrix';
import JoinReferral from './pages/JoinReferral';
import Notifications from './pages/Notifications';
import Settings from './pages/Settings';
import RegisterGarageAdmin from './pages/RegisterGarageAdmin';
import Landing from './pages/Landing';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Support from './pages/Support';
import DashboardLayout from './components/DashboardLayout';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import EnvironmentBanner from './components/EnvironmentBanner';
import { authUtils } from './utils/auth';
import './App.css';

function AppRoutes() {
  // Re-read the session on navigation after sign-in and sign-out.
  useLocation();
  const signedInRoute = authUtils.dashboardPath();
  const defaultRoute = signedInRoute || '/';

  return (
    <Routes>
      <Route
        path="/"
        element={
          signedInRoute ? (
            <Navigate to={signedInRoute} replace />
          ) : (
            <Landing />
          )
        }
      />
      <Route
        path="/login"
        element={
          signedInRoute ? (
            <Navigate to={signedInRoute} replace />
          ) : (
            <Login />
          )
        }
      />
      <Route
        path="/reseller"
        element={signedInRoute === '/reseller'
          ? <DashboardLayout />
          : <Navigate to={signedInRoute || '/login'} replace />}
      >
        <Route index element={<ResellerDashboard key="overview" />} />
        <Route path="payouts" element={<ResellerDashboard key="payouts" view="payouts" />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="/forgot-password" element={<PasswordRecovery />} />
      <Route path="/reset-password" element={<Navigate to="/forgot-password" replace />} />
      <Route path="/register-garage-admin" element={<RegisterGarageAdmin />} />
      <Route path="/join" element={<JoinReferral />} />
      <Route path="/join/:code" element={<JoinReferral />} />
      <Route path="/support" element={<Support />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route path="/privacy-policy" element={<Navigate to="/privacy" replace />} />
      <Route path="/verify-garage-admin-email" element={<Navigate to="/login" replace />} />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route
          path="users"
          element={
            <RoleRoute allowed={['super_admin']}>
              <Users />
            </RoleRoute>
          }
        />
        <Route
          path="garages"
          element={
            <RoleRoute allowed={['super_admin', 'garage_admin']}>
              <Garages />
            </RoleRoute>
          }
        />
        <Route
          path="garages/:id"
          element={
            <RoleRoute allowed={['super_admin', 'garage_admin']}>
              <GarageDetails />
            </RoleRoute>
          }
        />
        <Route
          path="approvals"
          element={
            <RoleRoute allowed={['super_admin']}>
              <Approvals />
            </RoleRoute>
          }
        />
        <Route
          path="services"
          element={
            <RoleRoute allowed={['super_admin']}>
              <Services />
            </RoleRoute>
          }
        />
        <Route
          path="oil-products"
          element={
            <RoleRoute allowed={['super_admin']}>
              <OilProducts />
            </RoleRoute>
          }
        />
        <Route
          path="mechanics"
          element={
            <RoleRoute allowed={['garage_admin', 'super_admin']}>
              <Mechanics />
            </RoleRoute>
          }
        />
        <Route
          path="mechanics/:id"
          element={
            <RoleRoute allowed={['garage_admin', 'super_admin']}>
              <MechanicDetails />
            </RoleRoute>
          }
        />
        <Route
          path="service-requests"
          element={
            <RoleRoute allowed={['garage_admin', 'super_admin']}>
              <ServiceRequests />
            </RoleRoute>
          }
        />
        <Route
          path="my-services"
          element={
            <RoleRoute allowed={['garage_admin']}>
              <ServiceRequests />
            </RoleRoute>
          }
        />
        <Route
          path="reports"
          element={
            <RoleRoute allowed={['garage_admin', 'super_admin']}>
              <Reports />
            </RoleRoute>
          }
        />
        <Route
          path="revenue"
          element={
            <RoleRoute allowed={['super_admin']}>
              <Revenue />
            </RoleRoute>
          }
        />
        <Route
          path="resellers"
          element={
            <RoleRoute allowed={['super_admin']}>
              <Resellers />
            </RoleRoute>
          }
        />
        <Route
          path="resellers/:id"
          element={
            <RoleRoute allowed={['super_admin']}>
              <ResellerDetails />
            </RoleRoute>
          }
        />
        <Route
          path="reseller-payouts"
          element={
            <RoleRoute allowed={['super_admin']}>
              <ResellerPayouts />
            </RoleRoute>
          }
        />
        <Route
          path="app-code"
          element={
            <RoleRoute allowed={['super_admin']}>
              <DataMatrix />
            </RoleRoute>
          }
        />
        <Route
          path="notifications"
          element={
            <RoleRoute allowed={['garage_admin', 'super_admin']}>
              <Notifications />
            </RoleRoute>
          }
        />
        <Route
          path="settings"
          element={
            <RoleRoute allowed={['garage_admin', 'super_admin']}>
              <Settings />
            </RoleRoute>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to={defaultRoute} replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <EnvironmentBanner />
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
