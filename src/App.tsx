import { Navigate, Route, BrowserRouter as Router, Routes } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import { AuthProvider } from './context/AuthContext';
import './index.css';
import CategoriesPage from './pages/CategoriesPage';
import Dashboard from './pages/Dashboard';
import LoginPage from './pages/LoginPage';
import SubcategoriesPage from './pages/SubcategoriesPage';
import WorkflowEditorPage from './pages/WorkflowEditorPage';
import WorkflowReviewPage from './pages/WorkflowReviewPage';
import UserDetailPage from './pages/UserDetailPage';
import UsersPage from './pages/UsersPage';
import WorkflowStatsPage from './pages/WorkflowStatsPage';
import RatingsPage from './pages/RatingsPage';
import GenerationsPage from './pages/GenerationsPage';
import AdminsPage from './pages/AdminsPage';
import ConfigsPage from './pages/ConfigsPage';
import FinancialsPage from './pages/FinancialsPage';
import FinancialsUsersPage from './pages/FinancialsUsersPage';
import FinancialsGenerationsPage from './pages/FinancialsGenerationsPage';
import FinancialsExchangeRatesPage from './pages/FinancialsExchangeRatesPage';
import WorkflowsPage from './pages/WorkflowsPage';
import WorkflowTypesPage from './pages/WorkflowTypesPage';
import WorkflowTypeEditorPage from './pages/WorkflowTypeEditorPage';
import MarketingOverviewPage from './pages/MarketingOverviewPage';
import CampaignPerformancePage from './pages/CampaignPerformancePage';
import ABTestingPage from './pages/ABTestingPage';

function App() {
  return (
    <Router>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route 
            path="/dashboard" 
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/categories" 
            element={
              <ProtectedRoute>
                <CategoriesPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/subcategories" 
            element={
              <ProtectedRoute>
                <SubcategoriesPage />
              </ProtectedRoute>
            } 
          />
          <Route 
            path="/workflows" 
            element={
              <ProtectedRoute>
                <WorkflowsPage />
              </ProtectedRoute>
            } 
          />
          <Route
            path="/workflow-types"
            element={
              <ProtectedRoute>
                <WorkflowTypesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workflow-types/new"
            element={
              <ProtectedRoute>
                <WorkflowTypeEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workflow-types/edit/:id"
            element={
              <ProtectedRoute>
                <WorkflowTypeEditorPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workflows/review"
            element={
              <ProtectedRoute>
                <WorkflowReviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/workflows/new"
            element={
              <ProtectedRoute>
                <WorkflowEditorPage />
              </ProtectedRoute>
            }
          />
          <Route 
            path="/workflows/edit/:id" 
            element={
              <ProtectedRoute>
                <WorkflowEditorPage />
              </ProtectedRoute>
            } 
          />
          <Route
            path="/workflow-stats"
            element={
              <ProtectedRoute>
                <WorkflowStatsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/ratings"
            element={
              <ProtectedRoute>
                <RatingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/generations"
            element={
              <ProtectedRoute>
                <GenerationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users"
            element={
              <ProtectedRoute>
                <UsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/users/:id"
            element={
              <ProtectedRoute>
                <UserDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/financials/users"
            element={
              <ProtectedRoute>
                <FinancialsUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/financials/generations"
            element={
              <ProtectedRoute>
                <FinancialsGenerationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/financials/exchange-rates"
            element={
              <ProtectedRoute>
                <FinancialsExchangeRatesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/financials"
            element={
              <ProtectedRoute>
                <FinancialsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/marketing/ab-testing"
            element={
              <ProtectedRoute>
                <ABTestingPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/marketing/campaigns"
            element={
              <ProtectedRoute>
                <CampaignPerformancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/marketing"
            element={
              <ProtectedRoute>
                <MarketingOverviewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/configs"
            element={
              <ProtectedRoute>
                <ConfigsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admins"
            element={
              <ProtectedRoute>
                <AdminsPage />
              </ProtectedRoute>
            }
          />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </AuthProvider>
    </Router>
  );
}

export default App;
