import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from './components/ui/sonner';
import { AuthProvider, useAuth } from './context/AuthContext';
import './App.css';

// Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardLayout from './components/layout/DashboardLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import LeadsPage from './pages/leads/LeadsPage';
import LeadDetailPage from './pages/leads/LeadDetailPage';
import AIScanner from './pages/scanner/AIScanner';
import EstimatesPage from './pages/crm/EstimatesPage';
import RFQPage from './pages/crm/RFQPage';
import TasksPage from './pages/crm/TasksPage';
import EngineeringPage from './pages/engineering/EngineeringPage';
import VendorDashboard from './pages/vendor/VendorDashboard';
import ClientDashboard from './pages/client/ClientDashboard';
import TicketsPage from './pages/client/TicketsPage';

// Protected Route Component
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading, isAuthenticated } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500"></div>
      </div>
    );
  }
  
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to appropriate dashboard based on role
    const roleRoutes = {
      admin: '/dashboard',
      sales_partner: '/dashboard',
      engineer: '/engineering',
      vendor: '/vendor',
      client: '/client',
    };
    return <Navigate to={roleRoutes[user.role] || '/dashboard'} replace />;
  }
  
  return children;
};

function AppRoutes() {
  const { isAuthenticated, user } = useAuth();

  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={isAuthenticated ? <Navigate to="/dashboard" /> : <LandingPage />} />
      <Route path="/login" element={isAuthenticated ? <Navigate to="/dashboard" /> : <LoginPage />} />
      <Route path="/register" element={isAuthenticated ? <Navigate to="/dashboard" /> : <RegisterPage />} />
      
      {/* Protected Dashboard Routes */}
      <Route path="/dashboard" element={
        <ProtectedRoute allowedRoles={['admin', 'sales_partner']}>
          <DashboardLayout>
            <AdminDashboard />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/leads" element={
        <ProtectedRoute allowedRoles={['admin', 'sales_partner']}>
          <DashboardLayout>
            <LeadsPage />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/leads/:id" element={
        <ProtectedRoute allowedRoles={['admin', 'sales_partner', 'engineer']}>
          <DashboardLayout>
            <LeadDetailPage />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/scanner" element={
        <ProtectedRoute allowedRoles={['admin', 'sales_partner']}>
          <DashboardLayout>
            <AIScanner />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/estimates" element={
        <ProtectedRoute allowedRoles={['admin', 'sales_partner']}>
          <DashboardLayout>
            <EstimatesPage />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/rfqs" element={
        <ProtectedRoute allowedRoles={['admin', 'sales_partner']}>
          <DashboardLayout>
            <RFQPage />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/tasks" element={
        <ProtectedRoute allowedRoles={['admin', 'sales_partner', 'engineer']}>
          <DashboardLayout>
            <TasksPage />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/engineering" element={
        <ProtectedRoute allowedRoles={['admin', 'engineer']}>
          <DashboardLayout>
            <EngineeringPage />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/vendor" element={
        <ProtectedRoute allowedRoles={['vendor']}>
          <DashboardLayout>
            <VendorDashboard />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/client" element={
        <ProtectedRoute allowedRoles={['client']}>
          <DashboardLayout>
            <ClientDashboard />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      <Route path="/tickets" element={
        <ProtectedRoute allowedRoles={['admin', 'client']}>
          <DashboardLayout>
            <TicketsPage />
          </DashboardLayout>
        </ProtectedRoute>
      } />
      
      {/* Catch all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
        <Toaster position="top-right" richColors />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
