// src/config/axios.ts
import axios from 'axios';
import { endSession } from '../store/session';
import { API_URL } from './api';

export const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(
  (config) => {
    const authStorage = localStorage.getItem('notaria-auth');
    if (authStorage && config.headers) {
      const { state } = JSON.parse(authStorage);
      if (state.token) {
        config.headers.Authorization = `Bearer ${state.token}`;
      }
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // Al iniciar sesión, 401 es una contraseña incorrecta: el formulario la muestra.
    const isLogin = error.config?.url === '/users/login';
    if (error.response?.status === 401 && !isLogin) {
      endSession();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);