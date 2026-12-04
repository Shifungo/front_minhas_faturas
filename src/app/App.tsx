import { BrowserRouter } from 'react-router-dom'
import { CompetenciaProvider } from '@/app/CompetenciaProvider'
import { AppProviders } from '@/app/providers'
import { AppRoutes } from '@/app/routes'
import { TitularProvider } from '@/app/TitularProvider'
import { AuthProvider } from '@/features/auth/AuthProvider'

export function App() {
  return (
    <AppProviders>
      <BrowserRouter>
        <AuthProvider>
          <CompetenciaProvider>
            <TitularProvider>
              <AppRoutes />
            </TitularProvider>
          </CompetenciaProvider>
        </AuthProvider>
      </BrowserRouter>
    </AppProviders>
  )
}
