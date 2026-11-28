import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Hub from './Hub.jsx'
import './index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Hub />
  </StrictMode>,
)
