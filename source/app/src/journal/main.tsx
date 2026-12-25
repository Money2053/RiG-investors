import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import JournalApp from './Journal'
import '../academy/academy.css'

createRoot(document.getElementById('root')!).render(<StrictMode><JournalApp /></StrictMode>)
