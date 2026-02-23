/**
 * ProtectedRoute
 *
 * Wraps routes that require authentication and optionally a specific role.
 *
 * Usage:
 *   <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
 *     <Route path="/admin" element={<AdminDashboard />} />
 *   </Route>
 */

import React from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";
import { CircularProgress, Box } from "@mui/material";

export default function ProtectedRoute({ allowedRoles }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <Box display="flex" justifyContent="center" alignItems="center" minHeight="100vh">
        <CircularProgress />
      </Box>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    // Redirect to the user's own dashboard if they hit a route they don't have access to
    const dashboardMap = {
      admin: "/admin",
      security: "/security",
      tenant: "/tenant",
    };
    return <Navigate to={dashboardMap[user.role] || "/login"} replace />;
  }

  return <Outlet />;
}
