import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './app/App'
import { initAuth } from './auth/session'
import { LoadingScreen } from './components/ui/LoadingScreen'
import './styles/main.scss'

const root = createRoot(document.getElementById('root')!)
root.render(<LoadingScreen />)

// Initialize before BrowserRouter reads the URL; Keycloak may consume its callback.
void initAuth().then(() => {
  root.render(
    <StrictMode>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </StrictMode>,
  )
})
