import { initializeApp } from "firebase/app";
import { getMessaging, getToken, isSupported, type Messaging } from "firebase/messaging";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

let messaging: Promise<Messaging | null> | undefined;

// Los avisos del navegador son opcionales: sin configurar Firebase, o en un navegador
// que no los admite, devuelve null y el resto del sistema funciona igual.
export const getPushMessaging = (): Promise<Messaging | null> => {
  messaging ??= (async () => {
    const { apiKey, projectId, messagingSenderId, appId } = firebaseConfig;
    if (!apiKey || !projectId || !messagingSenderId || !appId) return null;
    try {
      return (await isSupported()) ? getMessaging(initializeApp(firebaseConfig)) : null;
    } catch (error) {
      console.warn("[FCM] Avisos del navegador desactivados:", error);
      return null;
    }
  })();
  return messaging;
};

// El service worker no puede leer las variables VITE_*, así que recibe la configuración
// en su dirección. El alcance es el que usa Firebase, para sustituir al ya instalado.
export const requestPushToken = async (push: Messaging): Promise<string> => {
  const query = new URLSearchParams(
    Object.entries(firebaseConfig).filter((entry): entry is [string, string] => Boolean(entry[1])),
  );
  const serviceWorkerRegistration = await navigator.serviceWorker.register(
    `/firebase-messaging-sw.js?${query}`,
    { scope: "/firebase-cloud-messaging-push-scope" },
  );
  return getToken(push, {
    vapidKey: import.meta.env.VITE_FIREBASE_VAPID_KEY,
    serviceWorkerRegistration,
  });
};
