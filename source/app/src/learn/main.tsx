import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import LearnApp from './Learn'
import '../academy/academy.css'

createRoot(document.getElementById('root')!).render(<StrictMode><LearnApp /></StrictMode>)
