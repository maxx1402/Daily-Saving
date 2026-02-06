// Business logic for Daily Savings Pocket
// --------------------------------------
// This file contains all calculations and pure functions.

window.DailyLogic = (function () {
  const EXTRA_MILESTONE_THRESHOLDS = [500, 1000, 5000, 10000];

  // Date helpers
  function todayISO() {
    const now = new Date();
    return now.toISOString().slice(0, 10); // YYYY-MM-DD
  }

  function parseISO(dateStr) {
    return dateStr ? new Date(dateStr + "T00:00:00") : null;
  }

  function diffDays(startISO, endISO) {
    const start = parseISO(startISO);
    const end = parseISO(endISO);
    if (!start || !end) return 0;
    const msPerDay = 24 * 60 * 60 * 1000;
    return Math.floor((end - start) / msPerDay);
  }

  function addDays(dateISO, days) {
    const d = parseISO(dateISO);
    if (!d) return null;
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function monthsToDays(months) {
    // Simple approximation good enough for savings planning UI.
    return months * 30;
  }

  function monthsToHumanLabel(months) {
    if (months < 12) {
      return `${months} month${months === 1 ? "" : "s"}`;
    }
    const years = Math.floor(months / 12);
    const remainingMonths = months % 12;
    if (remainingMonths === 0) {
      return `${years} year${years === 1 ? "" : "s"}`;
    }
    return `${years} yr ${remainingMonths} mo`;
  }

  // Savings logic

  function calculateRequiredDaily(targetAmount, totalDays) {
    if (!targetAmount || !totalDays || totalDays <= 0) return 0;
    return targetAmount / totalDays;
  }

  /**
   * Apply a daily saving entry.
   *
   * Rules:
   * IF entered_amount > daily_minimum:
   *   main_savings += daily_minimum
   *   extra_savings += (entered_amount - daily_minimum)
   * ELSE:
   *   main_savings += entered_amount
   *
   * Returns:
   * {
   *   newState,
   *   logEntry,
   *   crossedMilestone: number | null
   * }
   */
  function applyDailyEntry(currentState, settings, enteredAmount) {
    const safeAmount = Math.max(0, Number(enteredAmount) || 0);
    const dailyMin = Number(settings.dailyMinimum);
    let mainPortion = 0;
    let extraPortion = 0;

    if (safeAmount > dailyMin) {
      mainPortion = dailyMin;
      extraPortion = safeAmount - dailyMin;
    } else {
      mainPortion = safeAmount;
      extraPortion = 0;
    }

    const newMain = currentState.mainSavings + mainPortion;
    const newExtra = currentState.extraSavings + extraPortion;

    const dateISO = todayISO();

    // Streak calculation (consecutive days with any entry)
    let streakCount = currentState.streakCount || 0;
    if (!currentState.lastEntryDate) {
      streakCount = safeAmount > 0 ? 1 : 0;
    } else {
      const daysSinceLast = diffDays(currentState.lastEntryDate, dateISO);
      if (daysSinceLast === 0) {
        // same-day update: do not change streak
      } else if (daysSinceLast === 1) {
        streakCount = safeAmount > 0 ? streakCount + 1 : streakCount;
      } else if (daysSinceLast > 1) {
        streakCount = safeAmount > 0 ? 1 : 0;
      }
    }

    // Extra milestone detection
    let crossedMilestone = null;
    let nextIndex = currentState.nextExtraMilestoneIndex || 0;
    if (extraPortion > 0 && nextIndex < EXTRA_MILESTONE_THRESHOLDS.length) {
      const threshold = EXTRA_MILESTONE_THRESHOLDS[nextIndex];
      if (newExtra >= threshold) {
        crossedMilestone = threshold;
        nextIndex += 1;
      }
    }

    const newState = {
      ...currentState,
      mainSavings: newMain,
      extraSavings: newExtra,
      lastEntryDate: dateISO,
      streakCount,
      nextExtraMilestoneIndex: nextIndex
    };

    const logEntry = {
      date: dateISO,
      enteredAmount: safeAmount,
      mainPortion,
      extraPortion
    };

    return { newState, logEntry, crossedMilestone };
  }

  // Analytics

  function computeCombined(state) {
    return (state.mainSavings || 0) + (state.extraSavings || 0);
  }

  function computeRemaining(targetAmount, mainSavings) {
    return Math.max(0, Number(targetAmount) - (mainSavings || 0));
  }

  function computeDaysRemaining(settings, state) {
    if (!settings || !state.startDate) return 0;
    const totalDays = monthsToDays(settings.durationMonths);
    const elapsed = diffDays(state.startDate, todayISO());
    return Math.max(0, totalDays - elapsed);
  }

  function computeMonthlySummary(history) {
    if (!history || history.length === 0) {
      return {
        monthKey: null,
        total: 0
      };
    }
    const today = new Date();
    const currentKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}`;
    let total = 0;
    history.forEach((row) => {
      if (!row.date) return;
      const key = row.date.slice(0, 7); // YYYY-MM
      if (key === currentKey) {
        total += (row.enteredAmount || 0);
      }
    });
    return { monthKey: currentKey, total };
  }

  function computeBestSavingDay(history) {
    if (!history || history.length === 0) return null;
    let best = null;
    history.forEach((row) => {
      if (!row) return;
      if (!best || (row.enteredAmount || 0) > (best.enteredAmount || 0)) {
        best = row;
      }
    });
    return best;
  }

  return {
    EXTRA_MILESTONE_THRESHOLDS,
    todayISO,
    parseISO,
    diffDays,
    addDays,
    monthsToDays,
    monthsToHumanLabel,
    calculateRequiredDaily,
    applyDailyEntry,
    computeCombined,
    computeRemaining,
    computeDaysRemaining,
    computeMonthlySummary,
    computeBestSavingDay
  };
})();

