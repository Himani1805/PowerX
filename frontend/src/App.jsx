import React, { useEffect, Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { io } from 'socket.io-client';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { socketUrl } from './config/apiConfig.js';
import Layout from './components/Layout.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';

import { selectCurrentToken, selectCurrentRole } from './features/auth/authSlice.js';
import { leadsApiSlice, ALL_LEADS } from './features/leads/leadsApiSlice.js';
import { activitiesApiSlice } from './features/activities/activitiesApiSlice.js';

// Main pages ship in the initial bundle so navigation is instant
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import LeadsPage from './pages/LeadsPage.jsx';
import CreateLeadPage from './pages/CreateLeadPage.jsx';
import EditLeadPage from './pages/EditLeadPage.jsx';
import ViewLeadPage from './pages/ViewLeadPage.jsx';
import ActivitiesPage from './pages/ActivitiesPage.jsx';
import SettingsPage from './pages/SettingsPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import ResetPasswordPage from './pages/ResetPasswordPage.jsx';

// The chart library is large, so it loads in the background
const loadAnalyticsPage = () => import('./pages/AnalyticsPage.jsx');
const AnalyticsPage = lazy(loadAnalyticsPage);

// Simple Loading Spinner
const FullScreenLoader = () => (
  <div className="flex h-screen items-center justify-center bg-slate-50">
    <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
  </div>
);

function App() {
  const dispatch = useDispatch();
  const token = useSelector(selectCurrentToken);
  const role = useSelector(selectCurrentRole);

  // Load the shared data once per session so every page opens from cache
  useEffect(() => {
    if (!token) return undefined;
    const leads = dispatch(leadsApiSlice.endpoints.getLeads.initiate(ALL_LEADS));
    const activities = dispatch(activitiesApiSlice.endpoints.getAllActivities.initiate());
    if (role === 'ADMIN' || role === 'MANAGER') loadAnalyticsPage();
    return () => {
      leads.unsubscribe();
      activities.unsubscribe();
    };
  }, [dispatch, token, role]);

  useEffect(() => {
    const socket = io(socketUrl);

    socket.on('lead_activity_update', (data) => {
      if (data?.notification) {
        toast.info(data.notification, {
          position: "top-right",
          autoClose: 5000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          theme: "light",
        });
      }
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return (
    <BrowserRouter>
      <ToastContainer />
      <Suspense fallback={<FullScreenLoader />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password/:token" element={<ResetPasswordPage />} />

          {/* Protected Routes Wrapper */}
          <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER', 'SALES_EXECUTIVE']} />}>

            {/* Layout Wrapper for Application Pages */}
            {/* This wrapper ensures Layout is rendered for all child routes */}
            <Route element={<Layout><Outlet /></Layout>}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />

              <Route path="/leads" element={<LeadsPage />} />
              <Route path="/leads/new" element={<CreateLeadPage />} />
              <Route path="/leads/:id" element={<ViewLeadPage />} />
              <Route path="/leads/:id/edit" element={<EditLeadPage />} />
              <Route path="/leads/:id/activities" element={<ActivitiesPage />} />

              <Route path="/activities" element={<ActivitiesPage />} />
              <Route element={<ProtectedRoute allowedRoles={['ADMIN', 'MANAGER']} />}>
                <Route path="/analytics" element={
                  <Suspense fallback={
                    <div className="flex h-96 items-center justify-center">
                      <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-600 border-t-transparent"></div>
                    </div>
                  }>
                    <AnalyticsPage />
                  </Suspense>
                } />
              </Route>
              <Route path="/settings" element={<SettingsPage />} />
            </Route>
          </Route>

          {/* 404 Route */}
          <Route path="*" element={
            <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-800">
              <h1 className="text-6xl font-bold text-indigo-600">404</h1>
              <p className="text-xl mt-4">Page Not Found</p>
              <a href="/" className="mt-4 text-indigo-600 hover:underline">Go Home</a>
            </div>
          } />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}

export default App;
