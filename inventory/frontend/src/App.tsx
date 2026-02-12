import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import MainLayout from './layouts/MainLayout';

// Pages
import Billing from './pages/Billing';
import Inventory from './pages/Inventory';
import History from './pages/History';
import Sellers from './pages/Sellers';
import Settings from './pages/Settings';
import Adjustments from './pages/AdjustmentsNew';
import Login from './pages/Login';

const ProtectedRoute: React.FC<{ children: React.ReactNode; roles?: string[] }> = ({ children, roles }) => {
  const { user } = useAuth();
  
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <MainLayout>{children}</MainLayout>;
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route path="/" element={
            <ProtectedRoute roles={['admin', 'seller']}>
              {/* <Dashboard /> */}<></>
            </ProtectedRoute>
          } />

          <Route path="/billing" element={
            <ProtectedRoute roles={['admin', 'seller']}>
              <Billing />
            </ProtectedRoute>
          } />

          <Route path="/inventory" element={
            <ProtectedRoute roles={['admin']}>
              <Inventory />
            </ProtectedRoute>
          } />

          <Route path="/history" element={
            <ProtectedRoute roles={['admin', 'seller']}>
              <History />
            </ProtectedRoute>
          } />

          <Route path="/sellers" element={
            <ProtectedRoute roles={['admin']}>
              <Sellers />
            </ProtectedRoute>
          } />

          <Route path="/settings" element={
            <ProtectedRoute roles={['admin']}>
              <Settings />
            </ProtectedRoute>
          } />

          <Route path="/adjustments" element={
            <ProtectedRoute roles={['admin']}>
              <Adjustments />
            </ProtectedRoute>
          } />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
