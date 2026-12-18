import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

import "@fontsource-variable/manrope/index.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
