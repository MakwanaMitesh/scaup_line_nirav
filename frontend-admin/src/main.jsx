import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import axios from 'axios';
import App from './App';
import { AuthProvider } from './context/AuthContext';
import './index.css';

// Set base URL from environment or default to relative path
if (import.meta.env.VITE_API_BASE_URL) {
  axios.defaults.baseURL = import.meta.env.VITE_API_BASE_URL;
}

const rawAdminBase = import.meta.env.VITE_ADMIN_BASE || '/';
const routerBasename = rawAdminBase.length > 1 && rawAdminBase.endsWith('/') ? rawAdminBase.slice(0, -1) : rawAdminBase;

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter basename={routerBasename}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
