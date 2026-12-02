import { BrowserRouter } from 'react-router-dom'
import { CompetenciaProvider } from '@/app/CompetenciaProvider'
import { AppProviders } from '@/app/providers'
import { AppRoutes } from '@/app/routes'
import { AuthProvider } from '@/features/auth/AuthProvider'

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <AuthProvider>
          <CompetenciaProvider>
            <AppRoutes />
          </CompetenciaProvider>
        </AuthProvider>
      </BrowserRouter>
    </AppProviders>
  )
}
