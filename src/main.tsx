import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import './shared/i18n/i18n'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, refetchOnWindowFocus: false },
    mutations: { retry: 0 },
  },
})

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <BrowserRouter>
      <AuthProvider>
        <App />
        <Toaster
          position="top-right"
          gutter={12}
          containerClassName="toaster-container"
          toastOptions={{
            duration: 4000,
            success: { duration: 3000 },
            error: { duration: 7000 },
            className: 'toast',
            style: {
              background: '#fff',
              color: '#1a1a1a',
              padding: '0.875rem 1rem',
              borderRadius: '10px',
              boxShadow: '0 8px 24px rgba(0,0,0,0.15), 0 2px 8px rgba(0,0,0,0.08)',
              fontSize: '0.875rem',
              lineHeight: '1.5',
              maxWidth: '420px',
              border: '1px solid #d7ccc8',
              display: 'flex',
              alignItems: 'center',
              gap: '0.625rem',
            },
            success: { duration: 3000, iconTheme: { primary: '#2e7d32', secondary: '#fff' } },
            error: { duration: 7000, iconTheme: { primary: '#c62828', secondary: '#fff' } },
          }}
        />
      </AuthProvider>
    </BrowserRouter>
  </QueryClientProvider>,
)
