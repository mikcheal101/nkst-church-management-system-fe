import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import './index.css'
import App from './App'
import { AuthProvider } from './context/AuthContext'
import './shared/i18n/i18n'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <AuthProvider>
      <App />
      <Toaster
        position="bottom-right"
        toastOptions={{
          duration: 5000,
          success: { duration: 4000 },
          error: { duration: 9000 },
        }}
      />
    </AuthProvider>
  </BrowserRouter>,
)
