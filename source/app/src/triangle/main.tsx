import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import Triangle from './Triangle'
import '../academy/academy.css'

createRoot(document.getElementById('root')!).render(<StrictMode><Triangle /></StrictMode>)
