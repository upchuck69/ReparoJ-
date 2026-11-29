import { Navigate, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute({
  children,
  permitirSemPerfil = false,
}: {
  children: ReactNode;
  permitirSemPerfil?: boolean;
}) {
  const { firebaseUser, perfil, carregando, precisaCompletarPerfil } = useAuth();
  const location = useLocation();

  if (carregando) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-blue-700 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-slate-600">Verificando sessão...</p>
        </div>
      </div>
    );
  }

  if (!firebaseUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (precisaCompletarPerfil && !permitirSemPerfil) {
    return <Navigate to="/completar-perfil" replace />;
  }

  if (!permitirSemPerfil && !perfil) {
    return <Navigate to="/completar-perfil" replace />;
  }

  return <>{children}</>;
}
