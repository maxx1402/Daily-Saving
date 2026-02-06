// Notifications & Service Worker integration
// ------------------------------------------
// This file abstracts browser Notification + Service Worker usage.
//
// NOTE: Real background scheduled notifications without a backend
// are limited in browsers today. This implementation focuses on:
// - Asking for permission and registering a service worker
// - Showing daily reminder notifications when the user opens the app
// - Showing milestone notifications when extra savings cross thresholds

window.DailyNotifications = (function () {
  const DAILY_REMINDER_TAG = "daily-savings-reminder";
  const MILESTONE_TAG = "daily-savings-milestone";

  function isSupported() {
    return "Notification" in window && "serviceWorker" in navigator;
  }

  async function registerServiceWorker() {
    if (!isSupported()) return null;
    try {
      const reg = await navigator.serviceWorker.register("./sw.js");
      return reg;
    } catch (e) {
      console.warn("Service worker registration failed", e);
      return null;
    }
  }

  async function ensurePermission() {
    if (!isSupported()) {
      alert("Notifications are not supported in this browser.");
      return "unsupported";
    }

    if (Notification.permission === "granted") return "granted";
    if (Notification.permission === "denied") return "denied";

    const result = await Notification.requestPermission();
    return result;
  }

  async function initAndRequestPermission() {
    const permission = await ensurePermission();
    if (permission === "granted") {
      await registerServiceWorker();
    }
    const notifState = DailyStorage.loadNotificationState();
    DailyStorage.saveNotificationState({
      ...notifState,
      permission
    });
    return permission;
  }

  async function getRegistration() {
    if (!isSupported()) return null;
    const reg = await navigator.serviceWorker.getRegistration();
    return reg || registerServiceWorker();
  }

  // Fire-and-forget helpers that message the service worker.

  async function showDailyReminder(dailyMinimum) {
    if (!isSupported() || Notification.permission !== "granted") return;
    const reg = await getRegistration();
    if (!reg || !reg.active) return;
    reg.active.postMessage({
      type: "DAILY_REMINDER",
      tag: DAILY_REMINDER_TAG,
      dailyMinimum
    });
  }

  async function showMilestoneNotification(milestoneAmount, extraBalance) {
    if (!isSupported() || Notification.permission !== "granted") return;
    const reg = await getRegistration();
    if (!reg || !reg.active) return;
    reg.active.postMessage({
      type: "MILESTONE",
      tag: MILESTONE_TAG,
      milestoneAmount,
      extraBalance
    });
  }

  // Daily scheduling logic (client-side only)
  //
  // Without a backend, we cannot guarantee exact-time background runs.
  // Strategy:
  // - When the user opens the app, check the lastReminderDate in LocalStorage.
  // - If it's a different day and permission is granted, immediately show a reminder.

  async function maybeSendDailyReminder(settings) {
    if (!settings) return;
    const notifState = DailyStorage.loadNotificationState();
    if (notifState.permission !== "granted") return;
    const today = new Date().toISOString().slice(0, 10);
    if (notifState.lastDailyReminderDate === today) return;

    await showDailyReminder(settings.dailyMinimum);
    DailyStorage.saveNotificationState({
      ...notifState,
      lastDailyReminderDate: today
    });
  }

  return {
    isSupported,
    initAndRequestPermission,
    maybeSendDailyReminder,
    showMilestoneNotification
  };
})();

