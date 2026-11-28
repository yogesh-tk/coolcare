import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';

import CustomerLayout from './layouts/CustomerLayout';
import AdminLayout from './layouts/AdminLayout';
import WorkerLayout from './layouts/WorkerLayout';

import CustomerOverview from './dashboards/CustomerDashboard/CustomerOverview';
import RaiseComplaintPage from './dashboards/CustomerDashboard/RaiseComplaintPage';
import ServiceTrackingPage from './dashboards/CustomerDashboard/ServiceTrackingPage';
import CustomerBillsPage from './dashboards/CustomerDashboard/CustomerBillsPage';
import CustomerReviewsPage from './dashboards/CustomerDashboard/CustomerReviewsPage';

import AdminOverview from './dashboards/AdminDashboard/AdminOverview';
import AdminComplaintsPage from './dashboards/AdminDashboard/AdminComplaintsPage';
import AdminCustomersPage from './dashboards/AdminDashboard/AdminCustomersPage';
import AdminWorkersPage from './dashboards/AdminDashboard/AdminWorkersPage';
import AdminCatalogPage from './dashboards/AdminDashboard/AdminCatalogPage';
import AdminBillingPage from './dashboards/AdminDashboard/AdminBillingPage';
import AdminReviewsPage from './dashboards/AdminDashboard/AdminReviewsPage';

import WorkerOverview from './dashboards/WorkerDashboard/WorkerOverview';
import WorkerJobsPage from './dashboards/WorkerDashboard/WorkerJobsPage';
import WorkerBillsPage from './dashboards/WorkerDashboard/WorkerBillsPage';
import WorkerReviewsPage from './dashboards/WorkerDashboard/WorkerReviewsPage';

import ProfileSettings from './components/ProfileSettings';

const App = () => (
  <ThemeProvider>
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Customer Routes */}
          <Route element={<ProtectedRoute allowedRoles={['customer']} />}>
            <Route path="/customer" element={<CustomerLayout />}>
              <Route index element={<CustomerOverview />} />
              <Route path="new-request" element={<RaiseComplaintPage />} />
              <Route path="tracking" element={<ServiceTrackingPage />} />
              <Route path="invoices" element={<CustomerBillsPage />} />
              <Route path="reviews" element={<CustomerReviewsPage />} />
              <Route path="profile" element={<ProfileSettings />} />
            </Route>
          </Route>

          {/* Admin Routes */}
          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminOverview />} />
              <Route path="complaints" element={<AdminComplaintsPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="workers" element={<AdminWorkersPage />} />
              <Route path="catalog" element={<AdminCatalogPage />} />
              <Route path="billing" element={<AdminBillingPage />} />
              <Route path="reviews" element={<AdminReviewsPage />} />
              <Route path="profile" element={<ProfileSettings />} />
            </Route>
          </Route>

          {/* Worker Routes */}
          <Route element={<ProtectedRoute allowedRoles={['worker']} />}>
            <Route path="/worker" element={<WorkerLayout />}>
              <Route index element={<WorkerOverview />} />
              <Route path="jobs" element={<WorkerJobsPage />} />
              <Route path="bills" element={<WorkerBillsPage />} />
              <Route path="reviews" element={<WorkerReviewsPage />} />
              <Route path="profile" element={<ProfileSettings />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <ToastContainer position="top-right" autoClose={3200} theme="colored" />
      </BrowserRouter>
    </AuthProvider>
  </ThemeProvider>
);

export default App;
