import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { AppRouter } from './app/router'
import { PersistenceGate } from './app/PersistenceGate'
import './shared/styles/tokens.css'
import './shared/styles/global.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PersistenceGate>
      <AppRouter />
    </PersistenceGate>
  </StrictMode>,
)
