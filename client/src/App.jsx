import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ProtectedRoute from './components/ProtectedRoute';

import HomePage from './pages/HomePage';
import GenerateTokenPage from './pages/GenerateTokenPage';
import TokenConfirmationPage from './pages/TokenConfirmationPage';
import CheckQueuePage from './pages/CheckQueuePage';
import StaffLoginPage from './pages/StaffLoginPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import ManageQueuePage from './pages/ManageQueuePage';

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-content">
        <Routes>
          {/* Patient-facing pages */}
          <Route path="/" element={<HomePage />} />
          <Route path="/register" element={<GenerateTokenPage />} />
          <Route path="/confirmation" element={<TokenConfirmationPage />} />
          <Route path="/queue" element={<CheckQueuePage />} />

          {/* Staff pages */}
          <Route path="/staff/login" element={<StaffLoginPage />} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/queue"
            element={
              <ProtectedRoute>
                <ManageQueuePage />
              </ProtectedRoute>
            }
          />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </div>
  );
}
