var CACHE = "ripple-v10";
var FILES = ["./", "index.html", "style.css", "app.js", "manifest.json", "AH-Regular.ttf", "AH-Bold.ttf",
  "hw-caveat.ttf", "hw-patrick.ttf", "hw-indie.ttf", "hw-kalam.ttf", "hw-shadows.ttf", "hw-reenie.ttf", "hw-handlee.ttf", "hw-gloria.ttf", "hw-architects.ttf", "hw-dancing.ttf",
  "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(function (hit) {
    return hit || fetch(e.request).then(function (res) {
      var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); return res;
    }).catch(function () { return caches.match("index.html"); });
  }));
});
self.addEventListener("notificationclick", function (e) {
  e.notification.close();
  var href = (e.notification.data && e.notification.data.href) || "#/home";
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(function (cs) {
    if (cs.length) { cs[0].postMessage({ href: href }); return cs[0].focus(); }
    return self.clients.openWindow("./" + href);
  }));
});
