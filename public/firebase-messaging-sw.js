importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.8.0/firebase-messaging-compat.js');

// La configuracion llega en la direccion con la que se registra (src/config/firebase.ts)
firebase.initializeApp(Object.fromEntries(new URL(self.location.href).searchParams));

const messaging = firebase.messaging();

// Manejar notificaciones en segundo plano (background)
messaging.onBackgroundMessage((payload) => {
  console.log('[SW] Notificacion recibida en segundo plano:', payload);

  const notificationTitle = payload.notification?.title || 'Nueva notificacion';
  const notificationOptions = {
    body: payload.notification?.body || '',
    icon: '/notaria178.svg',
    badge: '/n.svg',
    data: payload.data // Pasar el data payload a la notificacion
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Manejar clic en la notificacion
self.addEventListener('notificationclick', (event) => {
  console.log('[SW] Notificacion clickeada:', event.notification);

  event.notification.close();

  // Abrir la aplicacion cuando se hace clic en la notificacion
  const workId = event.notification.data?.work_id;
  const urlToOpen = workId
    ? `${self.location.origin}/works/${workId}`
    : self.location.origin;

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // Si ya hay una ventana abierta, enfocarla
      for (const client of clientList) {
        if (client.url.startsWith(self.location.origin) && 'focus' in client) {
          return client.focus().then(() => {
            // Enviar mensaje al cliente para navegar al trabajo
            if (workId) {
              client.postMessage({
                type: 'NAVIGATE_TO_WORK',
                workId: workId
              });
            }
          });
        }
      }
      // Si no, abrir una nueva ventana
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
