/* Avisos de alarme do Controlador de Cura EDC-26.
   Este arquivo fica no celular e mostra o aviso quando o controlador manda, mesmo com o aplicativo fechado. */
'use strict';
const N = new URL(self.location.href).searchParams.get('n') || '2';
const BASE = new URL('./', self.location.href).href;

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch (x) { /* sem texto: usa o aviso geral */ }
  const alarme = d.a !== 0, chegou = Date.now();
  e.waitUntil(self.registration.showNotification(d.t || 'Controlador de Cura: ALARME', {
    body: d.m || 'Confira o controlador.',
    tag: 'cura-n' + N,              // o novo aviso toma o lugar do anterior, sem encher a tela
    renotify: alarme,               // e toca de novo enquanto for alarme
    requireInteraction: alarme,
    silent: false,
    vibrate: alarme ? [600, 200, 600, 200, 600, 200, 1000] : [200],
    icon: BASE + 'icone-cura.png',
    timestamp: Date.now(),
    lang: 'pt-BR',
  }).then(() => d.s && anota({ s: d.s, z: d.z || 0, chegou })).catch(() => {}));
});

// Guarda quando o aviso saiu do controlador e quando chegou aqui: o aplicativo mostra a demora
async function anota(x) {
  const c = await caches.open('avisos-n' + N);
  await c.put(BASE + 'avisos-n' + N + '/' + (x.z ? 'teste' : 'alarme'), new Response(JSON.stringify(x)));
}

// Tocou no aviso: abre o aplicativo, que manda o controlador parar de insistir
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abertas) {
      const u = new URL(c.url);
      if (u.href.startsWith(BASE + 'app.html') && (u.searchParams.get('n') || '') === N) { try { await c.focus(); return; } catch (x) { /* abre outra */ } }
    }
    await self.clients.openWindow(BASE + 'app.html?n=' + N);
  })());
});
