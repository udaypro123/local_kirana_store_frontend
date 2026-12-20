import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'
import App from './app/AppRouter'
import { AuthProvider } from '@/shared/contexts/AuthContext'
import { LanguageProvider } from '@/shared/contexts/LanguageContext'
import { ThemeProvider } from '@/shared/contexts/ThemeContext'
import './shared/styles/index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <LanguageProvider>
          <AuthProvider>
            <App />
            <Toaster
              position="bottom-left"
              toastOptions={{
                duration: 3000,
                style: { borderRadius: '10px', fontSize: '14px' }
              }}
            />
          </AuthProvider>
        </LanguageProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
)
