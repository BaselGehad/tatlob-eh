importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.2/firebase-messaging-compat.js');
firebase.initializeApp({apiKey:'AIzaSyAtz1DfA0x9s_6yo7-8RPeJ6xQCHR-iphM',authDomain:'tatlob-eh.firebaseapp.com',projectId:'tatlob-eh',storageBucket:'tatlob-eh.firebasestorage.app',messagingSenderId:'709756570861',appId:'1:709756570861:web:8e2bc0d66c2191aa4690e4'});
var m=firebase.messaging();
m.onBackgroundMessage(function(p){var d=p.data||{};self.registration.showNotification(d.title||'تطلب إيه',{body:d.body||'',icon:'/tatlob-eh/icon180.png',data:{url:d.url||'/tatlob-eh/'}})});
self.addEventListener('notificationclick',function(e){e.notification.close();e.waitUntil(clients.openWindow(e.notification.data.url))});
