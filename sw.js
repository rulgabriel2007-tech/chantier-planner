/* Service worker de Chantier Planner
   À CHAQUE modification de index.html, manifest.json ou des icônes :
   augmentez le numéro ci-dessous (v1 -> v2 -> v3...) puis publiez. */
const CACHE = "chantier-planner-v7";

const FICHIERS = [
  "./",
  "index.html",
  "manifest.json",
  "chantiers.json",
  "icon-192.png",
  "icon-512.png"
];

/* Installation : on met les fichiers de l'application en cache */
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(FICHIERS)).then(() => self.skipWaiting())
  );
});

/* Activation : on supprime les anciens caches (autres numéros de version) */
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((noms) => Promise.all(noms.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  /* chantiers.json : réseau d'abord, cache en secours */
  if (url.pathname.endsWith("/chantiers.json")) {
    event.respondWith(
      fetch(req)
        .then((rep) => {
          if (rep.ok) {
            const copie = rep.clone();
            caches.open(CACHE).then((cache) => cache.put("chantiers.json", copie));
          }
          return rep;
        })
        .catch(() => caches.match("chantiers.json"))
    );
    return;
  }

  /* Pages : réseau d'abord (pour voir les mises à jour), cache si hors ligne */
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then((rep) => {
          if (rep.ok) {
            const copie = rep.clone();
            caches.open(CACHE).then((cache) => cache.put("index.html", copie));
          }
          return rep;
        })
        .catch(() => caches.match("index.html").then((r) => r || caches.match("./")))
    );
    return;
  }

  /* Autres fichiers (icônes, manifeste) : cache d'abord, réseau sinon */
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then((r) => r || fetch(req))
  );
});
