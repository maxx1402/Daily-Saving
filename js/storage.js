// Storage handling for Daily Savings Pocket
// -----------------------------------------
// Keeps all LocalStorage reads/writes in one place so it is
// easy to change later when moving to backend or IndexedDB.

window.DailyStorage = (function () {
  const STORAGE_KEYS = {
    SETTINGS: "dailySavings_settings",
    STATE: "dailySavings_state",
    HISTORY: "dailySavings_history",
    NOTIFICATION: "dailySavings_notifications"
  };

  const DEFAULTS = {
    settings: null,
    state: {
      mainSavings: 0,
      extraSavings: 0,
      startDate: null,
      // index into EXTRA_MILESTONE_THRESHOLDS in logic.js
      nextExtraMilestoneIndex: 0,
      lastEntryDate: null,
      streakCount: 0
    },
    history: [],
    notification: {
      permission: "default", // "default" | "granted" | "denied"
      lastDailyReminderDate: null
    }
  };

  function safeParse(json, fallback) {
    try {
      return json ? JSON.parse(json) : fallback;
    } catch (e) {
      console.warn("Failed to parse stored JSON", e);
      return fallback;
    }
  }

  // Public API

  function loadSettings() {
    return safeParse(localStorage.getItem(STORAGE_KEYS.SETTINGS), DEFAULTS.settings);
  }

  function saveSettings(settings) {
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
  }

  function loadState() {
    const stored = safeParse(localStorage.getItem(STORAGE_KEYS.STATE), null);
    if (!stored) {
      return { ...DEFAULTS.state };
    }
    return { ...DEFAULTS.state, ...stored };
  }

  function saveState(state) {
    localStorage.setItem(STORAGE_KEYS.STATE, JSON.stringify(state));
  }

  function loadHistory() {
    return safeParse(localStorage.getItem(STORAGE_KEYS.HISTORY), DEFAULTS.history);
  }

  function saveHistory(history) {
    localStorage.setItem(STORAGE_KEYS.HISTORY, JSON.stringify(history));
  }

  function loadNotificationState() {
    const stored = safeParse(localStorage.getItem(STORAGE_KEYS.NOTIFICATION), null);
    if (!stored) {
      return { ...DEFAULTS.notification };
    }
    return { ...DEFAULTS.notification, ...stored };
  }

  function saveNotificationState(notificationState) {
    localStorage.setItem(STORAGE_KEYS.NOTIFICATION, JSON.stringify(notificationState));
  }

  function clearAll() {
    localStorage.removeItem(STORAGE_KEYS.SETTINGS);
    localStorage.removeItem(STORAGE_KEYS.STATE);
    localStorage.removeItem(STORAGE_KEYS.HISTORY);
    // keep notification settings so user does not get re-prompted every time
  }

  return {
    STORAGE_KEYS,
    loadSettings,
    saveSettings,
    loadState,
    saveState,
    loadHistory,
    saveHistory,
    loadNotificationState,
    saveNotificationState,
    clearAll
  };
})();

