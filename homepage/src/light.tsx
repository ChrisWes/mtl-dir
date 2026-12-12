import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './light.css'
import LightApp from './LightApp.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LightApp />
  </StrictMode>,
)
