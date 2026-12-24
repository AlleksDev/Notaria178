// src/store/session.ts
import { useAuthStore } from './authStore';
import { useNotificationStore } from './notificationStore';

/** Cierra la sesión en este navegador y borra lo que quedó guardado del usuario. */
export const endSession = () => {
  useAuthStore.getState().logout();
  useNotificationStore.getState().clearAll();
};
