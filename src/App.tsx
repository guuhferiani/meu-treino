import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/contexts/AuthContext'
import { Layout } from '@/components/Layout'
import { LoginPage } from '@/pages/LoginPage'
import { CadastroPage } from '@/pages/CadastroPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { TreinosPage } from '@/pages/TreinosPage'
import { TreinoFormPage } from '@/pages/TreinoFormPage'
import { ExecutarTreinoPage } from '@/pages/ExecutarTreinoPage'
import { PerfilPage } from '@/pages/PerfilPage'
import { EvolucaoPage } from '@/pages/EvolucaoPage'

function ProtectedRoute({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-sm text-slate-400">
        Carregando Meu Treino...
      </div>
    )
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  return <>{children}</>
}

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/cadastro" element={<CadastroPage />} />

          <Route
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route path="/" element={<DashboardPage />} />
            <Route path="/treinos" element={<TreinosPage />} />
            <Route path="/treinos/novo" element={<TreinoFormPage />} />
            <Route path="/treinos/:id/editar" element={<TreinoFormPage />} />
            <Route path="/treinos/:id/executar" element={<ExecutarTreinoPage />} />
            <Route path="/evolucao" element={<EvolucaoPage />} />
            <Route path="/perfil" element={<PerfilPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
