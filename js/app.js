// UI wiring for Daily Savings Pocket
// ----------------------------------
// Connects DOM events to business logic, storage, and notifications.

(function () {
  const setupSection = document.getElementById("setup-section");
  const dashboardSection = document.getElementById("dashboard-section");

  const setupForm = document.getElementById("setup-form");
  const targetAmountInput = document.getElementById("targetAmount");
  const dailyMinimumInput = document.getElementById("dailyMinimum");
  const totalDaysInput = document.getElementById("totalDays");
  const requiredDailyInput = document.getElementById("requiredDaily");

  const durationMinusBtn = document.getElementById("durationMinus");
  const durationPlusBtn = document.getElementById("durationPlus");
  const durationValueSpan = document.getElementById("durationValue");
  const durationUnitSpan = document.getElementById("durationUnit");

  const resetConfigBtn = document.getElementById("resetConfig");
  const dailyForm = document.getElementById("daily-form");
  const dailyAmountInput = document.getElementById("dailyAmount");
  const todayInfo = document.getElementById("todayInfo");

  const enableNotifBtn = document.getElementById("enableNotifications");

  const statTargetAmount = document.getElementById("statTargetAmount");
  const statDuration = document.getElementById("statDuration");
  const statDailyMinimum = document.getElementById("statDailyMinimum");
  const statMainSavings = document.getElementById("statMainSavings");
  const statExtraSavings = document.getElementById("statExtraSavings");
  const statCombinedSavings = document.getElementById("statCombinedSavings");
  const statRemaining = document.getElementById("statRemaining");
  const statDaysRemaining = document.getElementById("statDaysRemaining");
  const progressPercent = document.getElementById("progressPercent");
  const progressFill = document.getElementById("progressFill");
  const streakDays = document.getElementById("streakDays");

  const statMonthTotal = document.getElementById("statMonthTotal");
  const statBestDay = document.getElementById("statBestDay");
  const historyBody = document.getElementById("historyBody");

  let settings = null;
  let state = null;
  let history = null;

  const MIN_TARGET = 5000;
  const MAX_TARGET = 300000;
  const MIN_DAILY = 20;
  const MAX_DAILY = 10000;
  const MIN_MONTHS = 1;
  const MAX_MONTHS = 60; // 5 years

  function formatCurrency(value) {
    const num = Number(value) || 0;
    return "₹" + num.toLocaleString("en-IN", { maximumFractionDigits: 0 });
  }

  function formatDateLabel(dateISO) {
    if (!dateISO) return "—";
    const d = DailyLogic.parseISO(dateISO);
    if (!d) return dateISO;
    return d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  }

  function loadAll() {
    settings = DailyStorage.loadSettings();
    state = DailyStorage.loadState();
    history = DailyStorage.loadHistory();
  }

  function saveAll() {
    DailyStorage.saveSettings(settings);
    DailyStorage.saveState(state);
    DailyStorage.saveHistory(history);
  }

  function setDurationMonths(months) {
    const clamped = Math.min(MAX_MONTHS, Math.max(MIN_MONTHS, months));
    durationValueSpan.textContent = clamped;
    durationUnitSpan.textContent = clamped === 1 ? "month" : "months";
    if (settings) {
      settings.durationMonths = clamped;
    }
    updateDerivedFields();
  }

  function getDurationMonths() {
    return Number(durationValueSpan.textContent) || MIN_MONTHS;
  }

  function updateDerivedFields() {
    const target = Number(targetAmountInput.value) || 0;
    const months = getDurationMonths();
    const totalDays = DailyLogic.monthsToDays(months);
    totalDaysInput.value = totalDays ? `${totalDays} days` : "";
    const required = DailyLogic.calculateRequiredDaily(target, totalDays);
    requiredDailyInput.value = required
      ? `${formatCurrency(Math.round(required))} / day`
      : "";
  }

  function validateSetupForm() {
    const target = Number(targetAmountInput.value) || 0;
    const dailyMin = Number(dailyMinimumInput.value) || 0;
    if (target < MIN_TARGET || target > MAX_TARGET) {
      alert(`Target must be between ₹${MIN_TARGET.toLocaleString("en-IN")} and ₹${MAX_TARGET.toLocaleString("en-IN")}.`);
      return false;
    }
    if (dailyMin < MIN_DAILY || dailyMin > MAX_DAILY) {
      alert(`Daily minimum must be between ₹${MIN_DAILY} and ₹${MAX_DAILY}.`);
      return false;
    }
    return true;
  }

  function applySettingsToUI() {
    if (!settings) return;
    targetAmountInput.value = settings.targetAmount;
    dailyMinimumInput.value = settings.dailyMinimum;
    setDurationMonths(settings.durationMonths || MIN_MONTHS);

    statTargetAmount.textContent = formatCurrency(settings.targetAmount);
    statDailyMinimum.textContent = formatCurrency(settings.dailyMinimum);
    statDuration.textContent = DailyLogic.monthsToHumanLabel(settings.durationMonths);

    const totalDays = DailyLogic.monthsToDays(settings.durationMonths);
    totalDaysInput.value = `${totalDays} days`;
    const required = DailyLogic.calculateRequiredDaily(settings.targetAmount, totalDays);
    requiredDailyInput.value = `${formatCurrency(Math.round(required))} / day`;

    const todayLabel = formatDateLabel(DailyLogic.todayISO());
    todayInfo.textContent = `Logging for ${todayLabel}. Daily minimum rule: ${formatCurrency(
      settings.dailyMinimum
    )}.`;
  }

  function applyStateToUI() {
    if (!state || !settings) return;
    statMainSavings.textContent = formatCurrency(state.mainSavings);
    statExtraSavings.textContent = formatCurrency(state.extraSavings);
    const combined = DailyLogic.computeCombined(state);
    statCombinedSavings.textContent = formatCurrency(combined);
    const remaining = DailyLogic.computeRemaining(settings.targetAmount, state.mainSavings);
    statRemaining.textContent = formatCurrency(remaining);

    const daysRemaining = DailyLogic.computeDaysRemaining(settings, state);
    statDaysRemaining.textContent = daysRemaining;

    const progress = Math.min(100, Math.round((state.mainSavings / settings.targetAmount) * 100)) || 0;
    progressPercent.textContent = `${progress}%`;
    progressFill.style.width = `${progress}%`;

    streakDays.textContent = state.streakCount || 0;
  }

  function applyHistoryToUI() {
    historyBody.innerHTML = "";
    if (!history || history.length === 0) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");
      cell.colSpan = 4;
      cell.textContent = "No entries yet.";
      cell.style.color = "#9ca3af";
      row.appendChild(cell);
      historyBody.appendChild(row);
    } else {
      history
        .slice()
        .reverse()
        .forEach((item) => {
          const row = document.createElement("tr");
          const dateTd = document.createElement("td");
          const enteredTd = document.createElement("td");
          const mainTd = document.createElement("td");
          const extraTd = document.createElement("td");

          dateTd.textContent = formatDateLabel(item.date);
          enteredTd.textContent = formatCurrency(item.enteredAmount);
          mainTd.textContent = formatCurrency(item.mainPortion);
          extraTd.textContent = formatCurrency(item.extraPortion);

          row.appendChild(dateTd);
          row.appendChild(enteredTd);
          row.appendChild(mainTd);
          row.appendChild(extraTd);

          historyBody.appendChild(row);
        });
    }

    const monthly = DailyLogic.computeMonthlySummary(history);
    statMonthTotal.textContent = formatCurrency(monthly.total || 0);

    const best = DailyLogic.computeBestSavingDay(history);
    if (best && best.enteredAmount > 0) {
      statBestDay.textContent = `${formatCurrency(best.enteredAmount)} on ${formatDateLabel(
        best.date
      )}`;
    } else {
      statBestDay.textContent = "—";
    }
  }

  function showSetup() {
    setupSection.style.display = "";
    dashboardSection.style.display = "none";
  }

  function showDashboard() {
    setupSection.style.display = "none";
    dashboardSection.style.display = "";
  }

  // Event handlers

  durationMinusBtn.addEventListener("click", () => {
    const current = getDurationMonths();
    setDurationMonths(current - 1);
  });

  durationPlusBtn.addEventListener("click", () => {
    const current = getDurationMonths();
    setDurationMonths(current + 1);
  });

  targetAmountInput.addEventListener("input", updateDerivedFields);
  dailyMinimumInput.addEventListener("input", () => {
    const value = Number(dailyMinimumInput.value) || 0;
    if (value > MAX_DAILY) {
      dailyMinimumInput.value = MAX_DAILY;
    }
    if (value < 0) {
      dailyMinimumInput.value = "";
    }
  });

  setupForm.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!validateSetupForm()) return;

    const target = Number(targetAmountInput.value);
    const dailyMin = Number(dailyMinimumInput.value);
    const durationMonths = getDurationMonths();
    const startDate = DailyLogic.todayISO();

    settings = {
      targetAmount: target,
      dailyMinimum: dailyMin,
      durationMonths,
      startDate
    };

    state = {
      mainSavings: 0,
      extraSavings: 0,
      startDate,
      nextExtraMilestoneIndex: 0,
      lastEntryDate: null,
      streakCount: 0
    };

    history = [];

    saveAll();
    applySettingsToUI();
    applyStateToUI();
    applyHistoryToUI();
    showDashboard();

    // Try to schedule / show daily reminder on first setup
    DailyNotifications.maybeSendDailyReminder(settings);
  });

  resetConfigBtn.addEventListener("click", () => {
    const confirmed = confirm("Reset goal setup? Your savings history will be cleared from this device.");
    if (!confirmed) return;
    DailyStorage.clearAll();
    loadAll();
    showSetup();
  });

  dailyForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!settings || !state) {
      alert("Please set up your goal first.");
      return;
    }
    const amount = Number(dailyAmountInput.value) || 0;
    if (amount <= 0) {
      alert("Please enter an amount greater than 0.");
      return;
    }

    const result = DailyLogic.applyDailyEntry(state, settings, amount);
    state = result.newState;

    // If an entry already exists for today, replace it instead of duplicating.
    const today = DailyLogic.todayISO();
    const existingIndex = history.findIndex((row) => row.date === today);
    if (existingIndex >= 0) {
      history[existingIndex] = result.logEntry;
    } else {
      history.push(result.logEntry);
    }

    saveAll();
    applyStateToUI();
    applyHistoryToUI();

    dailyAmountInput.value = "";

    if (result.crossedMilestone) {
      await DailyNotifications.showMilestoneNotification(result.crossedMilestone, state.extraSavings);
    }
  });

  enableNotifBtn.addEventListener("click", async () => {
    const permission = await DailyNotifications.initAndRequestPermission();
    if (permission === "granted") {
      alert("Notifications enabled. You will get daily reminders when you open the app and milestone alerts.");
      if (settings) {
        DailyNotifications.maybeSendDailyReminder(settings);
      }
    } else if (permission === "denied") {
      alert("Notifications are blocked in this browser. You can change this from site settings.");
    }
  });

  // Initialisation

  function init() {
    loadAll();

    if (settings) {
      applySettingsToUI();
      applyStateToUI();
      applyHistoryToUI();
      showDashboard();
      DailyNotifications.maybeSendDailyReminder(settings);
    } else {
      setDurationMonths(1);
      showSetup();
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();

