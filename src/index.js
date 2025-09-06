// src/index.js
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Firebase
import { AuthProvider } from './context/AuthContext';

// Web Vitals - Métricas de rendimiento
import reportWebVitals from './reportWebVitals';

// Renderizado
const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);

// 🔥 Medir rendimiento (consola)
reportWebVitals(console.log);

// Opcional: Enviar a analíticas
// function sendToAnalytics({ id, name, value }) {
//   console.log('Web Vitals:', { id, name, value });
// }
// reportWebVitals(sendToAnalytics);