// Shows notifications from the server, also when the site is closed.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

const openTabs = () => self.clients.matchAll({ type: "window", includeUncontrolled: true });

self.addEventListener("push", (event) => {
  const { title, body, link, tag } = event.data?.json() ?? {};
  const show = self.registration.showNotification(title || "زانستگەی جودی", {
    body,
    tag,
    icon: "/notification.png",
    lang: "ckb",
    dir: "rtl",
    data: { link },
  });
  // Open pages update the bell.
  const tell = openTabs().then((tabs) => tabs.forEach((tab) => tab.postMessage("notification")));
  event.waitUntil(Promise.all([show, tell]));
});

// A click opens the page of the notification, in the open tab when there is one.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const { pathname, search, hash } = new URL(event.notification.data?.link || "/notifications", self.location.origin);
  const page = self.location.origin + pathname + search + hash;
  const open = async () => {
    const tabs = await openTabs();
    // Never leave an exam or the staff panel for a notification.
    const tab = tabs.find((row) => !/^\/(admin|attempts)(\/|$)/.test(new URL(row.url).pathname));
    const moved = await tab?.navigate(page).catch(() => null);
    return moved ? moved.focus() : self.clients.openWindow(page);
  };
  event.waitUntil(open());
});
