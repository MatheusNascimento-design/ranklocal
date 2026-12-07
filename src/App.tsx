import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { PublicFunnelPage } from './pages/PublicFunnelPage';

const LandingPage = lazy(() =>
  import('./pages/LandingPage').then((m) => ({ default: m.LandingPage }))
);
const AppLayout = lazy(() =>
  import('./components/AppLayout').then((m) => ({ default: m.AppLayout }))
);
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const BusinessProfilePage = lazy(() =>
  import('./pages/BusinessProfilePage').then((m) => ({ default: m.BusinessProfilePage }))
);
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage }))
);
const AiGeneratorPage = lazy(() =>
  import('./pages/AiGeneratorPage').then((m) => ({ default: m.AiGeneratorPage }))
);
const QrPlaquePage = lazy(() =>
  import('./pages/QrPlaquePage').then((m) => ({ default: m.QrPlaquePage }))
);
const FeedbacksInboxPage = lazy(() =>
  import('./pages/FeedbacksInboxPage').then((m) => ({ default: m.FeedbacksInboxPage }))
);
const AdminRadarPage = lazy(() =>
  import('./pages/AdminRadarPage').then((m) => ({ default: m.AdminRadarPage }))
);

const FullScreenLoader: React.FC = () => (
  <div className="flex min-h-screen items-center justify-center bg-slate-50">
    <div className="flex flex-col items-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
      <p className="text-xs font-semibold text-slate-500">Carregando RankLocal...</p>
    </div>
  </div>
);

const ProtectedRoute: React.FC<{ requireBusiness?: boolean; children: React.ReactNode }> = ({
  requireBusiness = true,
  children,
}) => {
  const { user, business, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (requireBusiness && !business) return <Navigate to="/onboarding" replace />;
  return <>{children}</>;
};

const RootEntry: React.FC = () => {
  const { user, business, loading } = useAuth();
  const location = useLocation();
  if (loading) return <FullScreenLoader />;
  if (!user) {
    if (location.pathname === '/') return <LandingPage />;
    return <Navigate to="/login" replace />;
  }
  if (!business) return <Navigate to="/onboarding" replace />;
  return <AppLayout />;
};

const PublicOnlyRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, business, loading } = useAuth();
  if (loading) return <FullScreenLoader />;
  if (user) {
    return <Navigate to={business ? '/' : '/onboarding'} replace />;
  }
  return <>{children}</>;
};

export const App: React.FC = () => {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Suspense fallback={<FullScreenLoader />}>
            <Routes>
              {/* Rota Pública Ultrarrápida — Filtro de Estrelas (RF06) */}
              <Route path="/a/:slug" element={<PublicFunnelPage />} />

              {/* Landing Page de Vendas (sempre acessível para preview e compartilhamento) */}
              <Route path="/vendas" element={<LandingPage />} />

              {/* Autenticação (RF01) */}
              <Route
                path="/login"
                element={
                  <PublicOnlyRoute>
                    <LoginPage />
                  </PublicOnlyRoute>
                }
              />

              {/* Onboarding Inicial (RF02) */}
              <Route
                path="/onboarding"
                element={
                  <ProtectedRoute requireBusiness={false}>
                    <BusinessProfilePage isOnboarding />
                  </ProtectedRoute>
                }
              />

              {/* Raiz: Landing Page para visitantes deslogados | Dashboard para logados */}
              <Route path="/" element={<RootEntry />}>
                <Route index element={<DashboardPage />} />
                <Route path="gerador" element={<AiGeneratorPage />} />
                <Route path="placa-qr" element={<QrPlaquePage />} />
                <Route path="feedbacks" element={<FeedbacksInboxPage />} />
                <Route path="configuracoes" element={<BusinessProfilePage />} />
                <Route path="admin/radar" element={<AdminRadarPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
};

export default App;
