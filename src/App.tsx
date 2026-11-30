import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { CadastroPage } from './pages/CadastroPage';
import { ChamadoDetalhePage } from './pages/ChamadoDetalhePage';
import { ChamadosPage } from './pages/ChamadosPage';
import { ComoFuncionaPage } from './pages/ComoFuncionaPage';
import { CompletarPerfilPage } from './pages/CompletarPerfilPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { PainelPage } from './pages/PainelPage';
import { PlanosPage } from './pages/PlanosPage';
import { PerfilPage } from './pages/PerfilPage';
import { RecuperarSenhaPage } from './pages/RecuperarSenhaPage';
import { SobrePage } from './pages/SobrePage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Rotas públicas */}
            <Route path="/" element={<HomePage />} />
            <Route path="/sobre" element={<SobrePage />} />
            <Route path="/como-funciona" element={<ComoFuncionaPage />} />
            <Route path="/planos" element={<PlanosPage />} />
            <Route path="/cadastro" element={<CadastroPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/recuperar-senha" element={<RecuperarSenhaPage />} />

            {/* Conclusão de cadastro via Google */}
            <Route
              path="/completar-perfil"
              element={
                <ProtectedRoute permitirSemPerfil>
                  <CompletarPerfilPage />
                </ProtectedRoute>
              }
            />

            {/* Rotas protegidas */}
            <Route
              path="/painel"
              element={
                <ProtectedRoute>
                  <PainelPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chamados"
              element={
                <ProtectedRoute>
                  <ChamadosPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/chamados/:id"
              element={
                <ProtectedRoute>
                  <ChamadoDetalhePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/perfil"
              element={
                <ProtectedRoute>
                  <PerfilPage />
                </ProtectedRoute>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
