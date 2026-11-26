// src/main.tsx
import 'bootstrap/dist/css/bootstrap.min.css';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { Provider } from 'react-redux' 
import { store } from './store'        

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>           {/* <-- Обернули */}
      <App />
    </Provider>
  </StrictMode>,
)