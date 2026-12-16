'use strict';
self.addEventListener('notificationclick', event => {
  const day = event.notification && event.notification.data && event.notification.data.day;
  event.notification.close();
  event.waitUntil((async () => {
    const clientsList = await self.clients.matchAll({type:'window', includeUncontrolled:true});
    for (const client of clientsList) {
      if ('focus' in client) {
        await client.focus();
        if (day) client.postMessage({type:'MEUDIA_GO_DAY', day});
        return;
      }
    }
    if (self.clients.openWindow) await self.clients.openWindow('./');
  })());
});
