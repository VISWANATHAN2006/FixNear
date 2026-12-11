import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ToastProvider } from './context/ToastContext'
import ProtectedRoute from './components/ProtectedRoute'
import PublicLayout from './layouts/PublicLayout'
import DashboardLayout from './layouts/DashboardLayout'

// Public Pages
import HomePage from './pages/public/HomePage'
import AboutPage from './pages/public/AboutPage'
import ServicesPage from './pages/public/ServicesPage'
import ProviderSearchPage from './pages/public/ProviderSearchPage'
import ProviderDetailsPage from './pages/public/ProviderDetailsPage'
import ContactPage from './pages/public/ContactPage'
import LoginPage from './pages/public/LoginPage'
import RegisterPage from './pages/public/RegisterPage'
import SmartDiagnosisPage from './pages/public/SmartDiagnosisPage'

// Customer & Shared Pages
import CustomerDashboard from './pages/customer/CustomerDashboard'
import CustomerBookings from './pages/customer/CustomerBookings'
import BookingDetailsPage from './pages/customer/BookingDetailsPage'
import CustomerProfile from './pages/customer/CustomerProfile'
import SavedProvidersPage from './pages/customer/SavedProvidersPage'
import DiagnosisHistoryPage from './pages/customer/DiagnosisHistoryPage'
import NotificationsPage from './pages/shared/NotificationsPage'

// Provider Pages
import ProviderDashboard from './pages/provider/ProviderDashboard'
import ProviderBookings from './pages/provider/ProviderBookings'
import ProviderServices from './pages/provider/ProviderServices'
import ProviderAvailability from './pages/provider/ProviderAvailability'
import ProviderEarnings from './pages/provider/ProviderEarnings'
import ProviderReviews from './pages/provider/ProviderReviews'
import ProviderProfileVerification from './pages/provider/ProviderProfileVerification'

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminVerification from './pages/admin/AdminVerification'
import AdminProviders from './pages/admin/AdminProviders'
import AdminCustomers from './pages/admin/AdminCustomers'
import AdminCategories from './pages/admin/AdminCategories'
import AdminBookings from './pages/admin/AdminBookings'
import AdminPayments from './pages/admin/AdminPayments'
import AdminReviews from './pages/admin/AdminReviews'
import AdminReports from './pages/admin/AdminReports'

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <BrowserRouter>
          <Routes>
            {/* Public Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomePage />} />
              <Route path="/about" element={<AboutPage />} />
              <Route path="/services" element={<ServicesPage />} />
              <Route path="/diagnosis" element={<SmartDiagnosisPage />} />
              <Route path="/providers" element={<ProviderSearchPage />} />
              <Route path="/providers/:id" element={<ProviderDetailsPage />} />
              <Route path="/contact" element={<ContactPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
            </Route>

            {/* Shared Protected Booking Details */}
            <Route
              element={
                <ProtectedRoute allowedRoles={['customer', 'provider', 'admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/bookings/:id" element={<BookingDetailsPage />} />
            </Route>

            {/* Customer Routes */}
            <Route
              path="/customer"
              element={
                <ProtectedRoute allowedRoles={['customer']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<CustomerDashboard />} />
              <Route path="bookings" element={<CustomerBookings />} />
              <Route path="diagnoses" element={<DiagnosisHistoryPage />} />
              <Route path="saved" element={<SavedProvidersPage />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<CustomerProfile />} />
            </Route>

            {/* Provider Routes */}
            <Route
              path="/provider"
              element={
                <ProtectedRoute allowedRoles={['provider']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<ProviderDashboard />} />
              <Route path="bookings" element={<ProviderBookings />} />
              <Route path="services" element={<ProviderServices />} />
              <Route path="availability" element={<ProviderAvailability />} />
              <Route path="earnings" element={<ProviderEarnings />} />
              <Route path="reviews" element={<ProviderReviews />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProviderProfileVerification />} />
            </Route>

            {/* Admin Routes */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="verification" element={<AdminVerification />} />
              <Route path="providers" element={<AdminProviders />} />
              <Route path="customers" element={<AdminCustomers />} />
              <Route path="categories" element={<AdminCategories />} />
              <Route path="bookings" element={<AdminBookings />} />
              <Route path="payments" element={<AdminPayments />} />
              <Route path="reviews" element={<AdminReviews />} />
              <Route path="reports" element={<AdminReports />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
