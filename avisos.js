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
  // Cada repetição é um aviso novo, e o anterior sai: muitos celulares não tocam quando o mesmo aviso é só atualizado
  const marca = 'cura-n' + N + '-' + chegou;
  e.waitUntil(self.registration.showNotification(d.t || 'Controlador de Cura: ALARME', {
    body: d.m || 'Confira o controlador.',
    tag: marca,
    renotify: true,
    requireInteraction: alarme,
    silent: false,
    vibrate: alarme ? [600, 200, 600, 200, 600, 200, 1000] : [200],
    icon: BASE + 'icone-cura.png',
    timestamp: Date.now(),
    lang: 'pt-BR',
  }).then(() => limpa(marca)).then(() => d.s && anota({ s: d.s, z: d.z || 0, a: d.a, chegou })).catch(() => {}));
});

async function limpa(menos) {
  for (const n of await self.registration.getNotifications()) if (n.tag !== menos) n.close();
}

// Guarda quando o aviso saiu do controlador e quando chegou aqui: o aplicativo mostra a demora
async function anota(x) {
  const c = await caches.open('avisos-n' + N), k = BASE + 'avisos-n' + N + '/' + (x.z ? 'teste' : 'alarme');
  if (!x.z) {                                           // quantos chegaram neste alarme (até 15 min entre um e outro)
    const r = await c.match(k), v = r ? await r.json() : null;
    if (x.a === 0) { if (v) await c.put(k, new Response(JSON.stringify({ ...v, fim: 1 }))); return; }      // voltou ao normal: o próximo começa outra conta
    x.vezes = v && !v.fim && x.chegou - v.chegou < 1000000 ? (v.vezes || 1) + 1 : 1;
    x.pri = x.vezes > 1 ? v.pri || v.chegou : x.chegou;
  }
  await c.put(k, new Response(JSON.stringify(x)));
}

// Tocou no aviso: abre o aplicativo, que manda o controlador parar de insistir
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    await limpa('');
    const abertas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of abertas) {
      const u = new URL(c.url);
      if (u.href.startsWith(BASE + 'app.html') && (u.searchParams.get('n') || '') === N) { try { await c.focus(); return; } catch (x) { /* abre outra */ } }
    }
    await self.clients.openWindow(BASE + 'app.html?n=' + N);
  })());
});
