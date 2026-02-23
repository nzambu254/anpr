import React from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { AuthProvider } from "./contexts/AuthContext";
import ProtectedRoute from "./components/common/ProtectedRoute";

// Pages
import Home from "./pages/Home";
import LoginPage from "./pages/LoginPage";
import AdminDashboard from "./pages/AdminDashboard";
import SecurityDashboard from "./pages/SecurityDashboard";
import TenantDashboard from "./pages/TenantDashboard";

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Toaster position="top-right" />

        <Routes>
          {/* Public */}
          <Route path="/login" element={<LoginPage />} />

          {/* Home – redirects to role-based dashboard */}
          <Route path="/" element={<Home />} />

          {/* Admin routes */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            {/* Future: /admin/users, /admin/reports, /admin/settings */}
          </Route>

          {/* Security routes */}
          <Route element={<ProtectedRoute allowedRoles={["admin", "security"]} />}>
            <Route path="/security" element={<SecurityDashboard />} />
            {/* Future: /security/scan, /security/events */}
          </Route>

          {/* Tenant routes */}
          <Route element={<ProtectedRoute allowedRoles={["admin", "tenant"]} />}>
            <Route path="/tenant" element={<TenantDashboard />} />
            {/* Future: /tenant/vehicles, /tenant/guests, /tenant/notifications */}
          </Route>

          {/* Catch-all */}
          <Route path="*" element={<Home />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
