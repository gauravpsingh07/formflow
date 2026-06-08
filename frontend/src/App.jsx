// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./auth/AuthContext";
import RequireAuth from "./auth/RequireAuth";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Dashboard from "./pages/Dashboard";
import FormsPage from "./pages/FormsPage";
import FormBuilderPage from "./pages/FormBuilderPage";
import AppLayout from "./layout/AppLayout";
import Analytics from "./pages/Analytics";
import Settings from "./pages/Settings";
import FormResponsesPage from "./pages/FormResponsesPage";
import PublicFormPage from "./pages/PublicFormPage";


export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/f/:slug" element={<PublicFormPage />} />

          {/* Protected */}
          <Route
            element={
              <RequireAuth>
                <AppLayout />
              </RequireAuth>
            }
          >
            <Route path="/" element={<Navigate to="/forms" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/forms" element={<FormsPage />} />
            <Route path="/forms/:formId" element={<FormBuilderPage />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/forms/:formId/responses" element={<FormResponsesPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/forms" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
