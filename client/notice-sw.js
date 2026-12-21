// Notification display only; no offline caching or sensitive data on the service worker.
self.addEventListener('notificationclick',event=>{
 event.notification.close();
 event.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(list=>list.length?list[0].focus():self.clients.openWindow('/')));
});
self.addEventListener('push',event=>{
 event.waitUntil(self.registration.showNotification('Our Grand Line',{body:'Có lời chúc mới dành cho bạn. 💌',tag:'grandline-greeting',icon:'/app-icon-192.png'}));
});
