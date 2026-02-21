import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/auth-store';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { SoapNoteCreatePage } from './pages/SoapNoteCreatePage';
import { SoapNoteViewPage } from './pages/SoapNoteViewPage';
import { TaskDashboardPage } from './pages/TaskDashboardPage';
import { ProtectedRoute } from './components/ProtectedRoute';
import { Layout } from './components/Layout';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Layout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="soap-notes/new" element={<SoapNoteCreatePage />} />
          <Route path="soap-notes/:id" element={<SoapNoteViewPage />} />
          <Route path="tasks" element={<TaskDashboardPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
