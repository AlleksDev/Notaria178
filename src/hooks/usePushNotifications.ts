import { getPushMessaging, requestPushToken } from "../config/firebase";
import { API_URL } from "../config/api";
import axios from "axios";

export const usePushNotifications = () => {
  const requestPermissionAndGetToken = async () => {
    try {
      const messaging = await getPushMessaging();
      if (!messaging) return;

      const permission = await Notification.requestPermission();

      if (permission === "granted") {
        console.log("[FCM] Permiso de notificaciones concedido");

        const currentToken = await requestPushToken(messaging);

        if (currentToken) {
          console.log("[FCM] Token obtenido:", currentToken.substring(0, 20) + "...");

          // Registrar el token en el backend
          await registerTokenInBackend(currentToken);

          return currentToken;
        } else {
          console.warn("[FCM] No se pudo obtener el token FCM");
        }
      } else {
        console.warn("[FCM] El usuario denego el permiso para notificaciones");
      }
    } catch (error) {
      console.error("[FCM] Error al obtener token FCM:", error);
    }
  };

  const registerTokenInBackend = async (fcmToken: string) => {
    try {
      const token = localStorage.getItem("notaria-auth");
      if (!token) {
        console.warn("[FCM] No hay token de autenticacion, no se puede registrar FCM token");
        return;
      }

      // Parsear el token de localStorage (Zustand persist)
      const authData = JSON.parse(token);
      const jwtToken = authData?.state?.token;

      if (!jwtToken) {
        console.warn("[FCM] No se encontro JWT token en authStore");
        return;
      }

      await axios.put(
        `${API_URL}/notifications/device-token`,
        {
          fcm_token: fcmToken,
          device_type: "web"
        },
        {
          headers: {
            Authorization: `Bearer ${jwtToken}`
          }
        }
      );

      console.log("[FCM] Token registrado exitosamente en el backend");
    } catch (error) {
      console.error("[FCM] Error registrando token en backend:", error);
    }
  };

  return { requestPermissionAndGetToken };
};
