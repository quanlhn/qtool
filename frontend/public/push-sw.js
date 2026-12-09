/* Personal Toolbox push service worker (feature 006, research R2). No Firebase SDK, no external scripts.
 * FCM delivers data-only messages: {data: {title, body, link}}. When a tab of the site is visible, the in-web
 * inbox shows it (postMessage → refresh); otherwise a system notification opens the internal link on click. */
const safeLink = (link) =>
  typeof link === "string" &&
  link.startsWith("/") &&
  !link.startsWith("//") &&
  !link.startsWith("/\\")
    ? link
    : "/";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim()),
);

self.addEventListener("push", (event) => {
  let data = {};
  try {
    const payload = event.data ? event.data.json() : {};
    data = payload.data || payload;
  } catch (e) {
    data = {};
  }
  const link = safeLink(data.link);
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        const visible = clients.filter((c) => c.visibilityState === "visible");
        if (visible.length) {
          visible.forEach((c) => c.postMessage({ type: "push" }));
          return undefined;
        }
        return self.registration.showNotification(
          String(data.title || "Personal Toolbox"),
          { body: String(data.body || ""), data: { link }, tag: link },
        );
      }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(
    safeLink(event.notification.data && event.notification.data.link),
    self.location.origin,
  ).href;
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        const client = clients.find((c) => "focus" in c);
        if (!client) return self.clients.openWindow(url);
        return client
          .focus()
          .then((c) => (c.navigate ? c.navigate(url) : null))
          .catch(() => self.clients.openWindow(url));
      }),
  );
});
