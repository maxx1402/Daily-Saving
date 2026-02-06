// Service Worker for Daily Savings Pocket
// ---------------------------------------
// Keeps scope minimal: only handles notifications triggered
// from the main application via postMessage.

self.addEventListener("install", (event) => {
  // Activate immediately for a smoother dev experience.
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("message", (event) => {
  const data = event.data || {};
  if (!data.type) return;

  if (data.type === "DAILY_REMINDER") {
    const dailyMin = data.dailyMinimum || 0;
    const body =
      dailyMin > 0
        ? `Time for today’s saving. Remember your daily minimum: ₹${dailyMin.toLocaleString("en-IN")}.`
        : "Time for today’s saving. Log your amount in Daily Savings Pocket.";

    event.waitUntil(
      self.registration.showNotification("Daily Savings – Reminder", {
        body,
        tag: data.tag || "daily-savings-reminder",
        icon: "icons/icon-192.png",
        badge: "icons/badge-72.png"
      })
    );
  }

  if (data.type === "MILESTONE") {
    const milestone = data.milestoneAmount || 0;
    const extra = data.extraBalance || 0;
    const body =
      milestone > 0
        ? `Congrats! Your extra savings pocket just crossed ₹${milestone.toLocaleString(
            "en-IN"
          )}. Current extra balance: ₹${extra.toLocaleString("en-IN")}.`
        : "Great job! Your extra savings pocket hit a new milestone.";

    event.waitUntil(
      self.registration.showNotification("Daily Savings – Milestone unlocked", {
        body,
        tag: data.tag || "daily-savings-milestone",
        icon: "icons/icon-192.png",
        badge: "icons/badge-72.png"
      })
    );
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ("focus" in client) {
            return client.focus();
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow("./");
        }
      })
  );
});

