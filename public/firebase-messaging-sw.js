// Firebase Cloud Messaging Service Worker
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/9.0.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyA9or1K0pHEqVvruDQKc14cJ4clyAcv5uo",
  authDomain: "munnowatchprime.firebaseapp.com",
  databaseURL: "https://munnowatchprime-default-rtdb.firebaseio.com",
  projectId: "munnowatchprime",
  storageBucket: "munnowatchprime.appspot.com",
  messagingSenderId: "801919227631",
  appId: "1:801919227631:web:aba213143c0607153a6d1a"
});

const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log('Received background message:', payload);
  
  const notificationTitle = payload.notification?.title || payload.data?.title || 'MunoStream';
  const notificationOptions = {
    body: payload.notification?.body || payload.data?.message || '',
    icon: payload.data?.poster || '/favicon.ico',
    badge: '/favicon.ico',
    image: payload.data?.poster,
    data: payload.data,
    vibrate: [200, 100, 200],
    tag: payload.data?.movieId || 'munostream-notification',
    requireInteraction: true,
    actions: [
      { action: 'open', title: 'Open App' },
      { action: 'dismiss', title: 'Dismiss' }
    ]
  };

  self.registration.showNotification(notificationTitle, notificationOptions);
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  if (event.action === 'dismiss') return;
  
  const movieId = event.notification.data?.movieId;
  const urlToOpen = movieId ? `/movie/${movieId}` : '/';
  
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.focus();
          client.navigate(urlToOpen);
          return;
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});
