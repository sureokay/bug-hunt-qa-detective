(function () {
  "use strict";

  const screens = {
    start: document.getElementById("start-screen"),
    levels: document.getElementById("level-screen"),
    howTo: document.getElementById("how-to-screen"),
    game: document.getElementById("game-screen"),
    complete: document.getElementById("complete-screen"),
    final: document.getElementById("final-screen"),
    hunterIntro: document.getElementById("hunter-intro-screen"),
    hunterGame: document.getElementById("hunter-game-screen"),
    hunterResults: document.getElementById("hunter-results-screen")
  };
  const mockApp = document.getElementById("mock-app");
  const levelList = document.getElementById("level-list");
  const feedback = document.getElementById("game-feedback");
  const STORAGE_KEY = "bug-hunt-progress-v1";
  const SEVERITY_POINTS = { Critical: 200, Major: 150, Minor: 100, Trivial: 50 };
  const REPORT_COMPLETION_BONUS = 25;
  const HINT_COST = 50;
  const HINTS_PER_LEVEL = 3;
  const TIME_BONUS_PER_SECOND = 2;
  const levels = Array.isArray(window.GAME_LEVELS) ? window.GAME_LEVELS : [];
  const hunterRounds = Array.isArray(window.HALLUCINATION_ROUNDS) ? window.HALLUCINATION_ROUNDS : [];
  const mockTimeouts = new Set();

  let storageIssue = "";
  let savedProgress = readProgress();
  let currentLevel = null;
  let nextLevel = null;
  let foundBugs = new Set();
  let hintedBugs = new Set();
  let pendingReport = null;
  let score = 0;
  let penalties = 0;
  let flagMode = false;
  let hintsRemaining = HINTS_PER_LEVEL;
  let timedModeActive = false;
  let remainingTime = 0;
  let timeBonus = 0;
  let timerInterval = null;
  let hintTimeout = null;
  let hintTarget = null;
  let hunterTimer = null;
  let hunterSecondsLeft = 0;
  let hunterRoundIndex = 0;
  let hunterScore = 0;
  let hunterStreak = 0;
  let hunterBestStreak = 0;
  let hunterCorrect = 0;
  let hunterRoundLocked = false;

  function readProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return emptyProgress();
      const stored = JSON.parse(raw);
      if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
        throw new Error("Saved progress has an unexpected format.");
      }
      const completed = Array.isArray(stored.completed)
        ? stored.completed.filter((id) => typeof id === "string" && levels.some((level) => level.id === id))
        : [];
      const bestScores = {};
      if (stored.bestScores && typeof stored.bestScores === "object" && !Array.isArray(stored.bestScores)) {
        levels.forEach((level) => {
          const value = Number(stored.bestScores[level.id]);
          if (Number.isFinite(value) && value >= 0) bestScores[level.id] = value;
        });
      }
      return {
        completed: [...new Set(completed)],
        bestScores,
        campaignResults: sanitizeCampaignResults(stored.campaignResults),
        hunterLeaderboard: sanitizeHunterLeaderboard(stored.hunterLeaderboard)
      };
    } catch {
      storageIssue = "Saved progress could not be read. You can still play, but progress may not persist.";
      return emptyProgress();
    }
  }

  function emptyProgress() {
    return { completed: [], bestScores: {}, campaignResults: {}, hunterLeaderboard: [] };
  }

  function sanitizeHunterLeaderboard(rawScores) {
    if (!Array.isArray(rawScores)) return [];
    return rawScores
      .filter((run) => run && typeof run === "object" && !Array.isArray(run)
        && Number.isInteger(run.score) && run.score >= 0
        && Number.isInteger(run.correct) && run.correct >= 0 && run.correct <= hunterRounds.length
        && Number.isInteger(run.bestStreak) && run.bestStreak >= 0 && run.bestStreak <= hunterRounds.length
        && Number.isFinite(run.playedAt) && run.playedAt > 0)
      .map((run) => ({
        score: run.score,
        correct: run.correct,
        bestStreak: run.bestStreak,
        playedAt: run.playedAt
      }))
      .sort((first, second) => second.score - first.score || second.correct - first.correct || first.playedAt - second.playedAt)
      .slice(0, 5);
  }

  function sanitizeCampaignResults(rawResults) {
    const clean = {};
    if (!rawResults || typeof rawResults !== "object" || Array.isArray(rawResults)) return clean;
    levels.forEach((level) => {
      const result = rawResults[level.id];
      if (!result || typeof result !== "object" || Array.isArray(result)) return;
      const scoreValue = Number(result.score);
      const bugsFound = Number(result.bugsFound);
      const wrongFlags = Number(result.wrongFlags);
      if (!Number.isFinite(scoreValue) || scoreValue < 0
        || !Number.isInteger(bugsFound) || bugsFound < 0 || bugsFound > level.bugs.length
        || !Number.isInteger(wrongFlags) || wrongFlags < 0) return;
      clean[level.id] = { score: scoreValue, bugsFound, wrongFlags };
    });
    return clean;
  }

  function showStorageIssue() {
    const note = document.getElementById("storage-note");
    note.textContent = storageIssue;
    note.hidden = !storageIssue;
  }

  function saveProgress() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(savedProgress));
    } catch {
      storageIssue = "Progress could not be saved in this browser. You can keep playing this session.";
      showStorageIssue();
    }
  }

  function showScreen(name) {
    if (name !== "hunterGame") stopHunterTimer();
    Object.keys(screens).forEach((key) => {
      screens[key].hidden = key !== name;
    });
    const heading = screens[name].querySelector("h1");
    if (heading) heading.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  function setFeedback(message, state) {
    const paragraph = feedback.querySelector("p");
    paragraph.textContent = message;
    feedback.classList.toggle("is-correct", state === "correct");
    feedback.classList.toggle("is-wrong", state === "wrong");
  }

  function formatTime(seconds) {
    const minutes = Math.floor(seconds / 60);
    const remainder = seconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }

  function renderLevels() {
    levelList.replaceChildren();
    levels.forEach((level, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "level-card";
      button.setAttribute("aria-label", `Open case ${index + 1}: ${level.title}`);

      const top = document.createElement("span");
      top.className = "level-card-top";
      const caseNumber = document.createElement("span");
      caseNumber.textContent = `CASE ${String(index + 1).padStart(2, "0")}`;
      const status = document.createElement("span");
      status.className = "level-status";
      status.textContent = savedProgress.completed.includes(level.id) ? "SOLVED ✓" : "OPEN";
      top.append(caseNumber, status);

      const title = document.createElement("h2");
      title.textContent = level.title;
      const description = document.createElement("p");
      description.textContent = level.description;
      const bottom = document.createElement("span");
      bottom.className = "level-card-bottom";
      const action = document.createElement("span");
      action.textContent = "Investigate →";
      const count = document.createElement("span");
      count.textContent = `${level.bugs.length} bugs · ${formatTime(level.timeLimitSeconds)} timed`;
      bottom.append(action, count);
      button.append(top, title, description, bottom);
      button.addEventListener("click", () => startLevel(level));
      levelList.append(button);
    });
  }

  function startLevel(level) {
    stopTimer();
    clearHint();
    clearMockTimeouts();
    currentLevel = level;
    nextLevel = null;
    foundBugs = new Set();
    hintedBugs = new Set();
    pendingReport = null;
    score = 0;
    penalties = 0;
    flagMode = false;
    hintsRemaining = HINTS_PER_LEVEL;
    timedModeActive = document.getElementById("timed-mode").checked;
    remainingTime = timedModeActive ? level.timeLimitSeconds : 0;
    timeBonus = 0;

    resetReportPanel();
    document.getElementById("game-case-number").textContent = `CASE ${String(levels.indexOf(level) + 1).padStart(2, "0")}`;
    document.getElementById("game-title").textContent = level.title;
    document.getElementById("game-description").textContent = level.description;
    mockApp.replaceChildren(parseTrustedFragment(level.appHtml));
    initializeTargets();
    updateHud();
    updateTimerHud();
    updateHintAvailability();
    updateMode();
    renderFoundBugs();
    setFeedback("Case loaded. Take a closer look at the app.", "");
    showScreen("game");
    document.getElementById("mock-app").focus({ preventScroll: true });
    startTimer();
  }

  function parseTrustedFragment(markup) {
    const parsed = new DOMParser().parseFromString(markup, "text/html");
    const fragment = document.createDocumentFragment();
    Array.from(parsed.body.childNodes).forEach((node) => {
      fragment.append(document.importNode(node, true));
    });
    return fragment;
  }

  function initializeTargets() {
    currentLevel.bugs.forEach((bug) => {
      const target = mockApp.querySelector(bug.target);
      if (!target) {
        throw new Error(`Missing target "${bug.target}" in case "${currentLevel.id}".`);
      }
      if (!target.matches("button, input, select, textarea, a, [tabindex]")) {
        target.tabIndex = 0;
      }
      target.dataset.bugFocus = "true";
    });
  }

  function updateHud() {
    document.getElementById("score-value").textContent = String(score);
    document.getElementById("found-value").textContent = String(foundBugs.size);
    document.getElementById("total-value").textContent = String(currentLevel.bugs.length);
    document.getElementById("penalty-value").textContent = String(penalties);
    document.getElementById("notes-count").textContent = `${foundBugs.size} / ${currentLevel.bugs.length}`;
  }

  function updateTimerHud() {
    const timerHud = document.getElementById("timer-hud");
    timerHud.hidden = !timedModeActive;
    if (timedModeActive) {
      document.getElementById("timer-value").textContent = formatTime(remainingTime);
    }
  }

  function stopTimer() {
    if (timerInterval !== null) {
      window.clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function clearMockTimeouts() {
    mockTimeouts.forEach((timeout) => window.clearTimeout(timeout));
    mockTimeouts.clear();
  }

  function scheduleMockUpdate(callback, delay) {
    let timeout;
    timeout = window.setTimeout(() => {
      mockTimeouts.delete(timeout);
      if (mockApp.isConnected) callback();
    }, delay);
    mockTimeouts.add(timeout);
  }

  function startTimer() {
    if (!timedModeActive || remainingTime <= 0) return;
    timerInterval = window.setInterval(() => {
      remainingTime = Math.max(0, remainingTime - 1);
      updateTimerHud();
      if (remainingTime === 0) {
        stopTimer();
        if (!pendingReport) {
          setFeedback("Time is up. Keep investigating; this case can still be completed without a time bonus.", "wrong");
        }
      }
    }, 1000);
  }

  function clearHint() {
    if (hintTimeout !== null) {
      window.clearTimeout(hintTimeout);
      hintTimeout = null;
    }
    if (hintTarget) {
      hintTarget.classList.remove("hint-highlight");
      hintTarget = null;
    }
  }

  function updateHintAvailability() {
    const candidates = currentLevel
      ? currentLevel.bugs.filter((bug) => !foundBugs.has(bug.id) && !hintedBugs.has(bug.id))
      : [];
    const button = document.getElementById("hint-button");
    const hintTip = document.getElementById("hint-tip");
    document.getElementById("hint-count").textContent = String(hintsRemaining);
    button.disabled = hintsRemaining === 0 || candidates.length === 0 || Boolean(pendingReport);
    button.setAttribute("aria-label", `Use a hint, ${hintsRemaining} remaining, costs ${HINT_COST} points`);
    if (hintsRemaining === 0) {
      hintTip.textContent = "No hints remain for this case.";
    } else if (candidates.length === 0) {
      hintTip.textContent = "You have found every bug in this case.";
    } else {
      hintTip.textContent = "Three hints per case. Each briefly highlights a new bug area and costs up to 50 points.";
    }
  }

  function useHint() {
    if (!currentLevel || pendingReport || hintsRemaining === 0) return;
    const bug = currentLevel.bugs.find((item) => !foundBugs.has(item.id) && !hintedBugs.has(item.id));
    if (!bug) {
      updateHintAvailability();
      return;
    }

    clearHint();
    hintedBugs.add(bug.id);
    hintsRemaining -= 1;
    const pointsLost = Math.min(score, HINT_COST);
    score -= pointsLost;
    const target = mockApp.querySelector(bug.target);
    target.classList.add("hint-highlight");
    target.scrollIntoView({ block: "center", behavior: "auto" });
    hintTarget = target;
    hintTimeout = window.setTimeout(clearHint, 1800);
    updateHud();
    updateHintAvailability();
    setFeedback(pointsLost
      ? `Hint used: −${pointsLost} points. Inspect the highlighted area.`
      : "Hint used. Your score is already at zero, so no points were deducted.", "");
  }

  function updateMode() {
    const toggle = document.getElementById("mode-toggle");
    const title = document.getElementById("mode-title");
    const description = document.getElementById("mode-description");
    const tip = document.getElementById("mode-tip");
    toggle.setAttribute("aria-pressed", String(flagMode));
    mockApp.classList.toggle("flag-mode", flagMode);
    if (flagMode) {
      title.textContent = "Flag mode";
      description.textContent = "Select the suspicious element";
      tip.textContent = "Click a suspicious element, or focus it and press Enter or Space to flag it.";
    } else {
      title.textContent = "Investigate mode";
      description.textContent = "Interact with the app";
      tip.textContent = "Try the controls first. Switch to Flag mode when you’re ready to report a bug.";
    }
  }

  function renderFoundBugs() {
    const list = document.getElementById("found-list");
    list.replaceChildren();
    currentLevel.bugs.forEach((bug) => {
      if (!foundBugs.has(bug.id)) return;
      const item = document.createElement("li");
      item.className = "found-note";
      item.textContent = bug.title;
      list.append(item);
    });
  }

  function bugForTarget(target) {
    return currentLevel.bugs.find((bug) => target.matches(bug.target));
  }

  function handleFlag(target) {
    if (pendingReport) {
      setFeedback("Submit or skip the open bug report before flagging another element.", "");
      return;
    }

    const bug = bugForTarget(target);
    if (bug && foundBugs.has(bug.id)) {
      setFeedback("You already recorded this bug. Keep looking for another one.", "");
      return;
    }
    if (!bug) {
      penalties += 1;
      score = Math.max(0, score - 25);
      updateHud();
      setFeedback("No defect found here. That’s a 25-point penalty—inspect another element.", "wrong");
      return;
    }

    foundBugs.add(bug.id);
    pendingReport = { bug, target };
    target.classList.add("bug-highlight");
    target.setAttribute("aria-describedby", "game-feedback");
    updateHud();
    updateHintAvailability();
    renderFoundBugs();
    showReportPanel();
    setFeedback(`${bug.title} identified. Write a report to score this finding.`, "correct");
  }

  function resetReportPanel() {
    const form = document.getElementById("report-form");
    form.reset();
    form.hidden = true;
    document.getElementById("report-result").hidden = true;
    document.getElementById("bug-report-panel").hidden = true;
  }

  function showReportPanel() {
    resetReportPanel();
    document.getElementById("bug-report-panel").hidden = false;
    document.getElementById("report-form").hidden = false;
    document.getElementById("report-title").focus();
  }

  function showReportResult(message, bug) {
    document.getElementById("report-form").hidden = true;
    document.getElementById("report-score").textContent = message;
    document.getElementById("answer-severity").textContent = bug.severity;
    document.getElementById("answer-category").textContent = bug.category;
    document.getElementById("answer-explanation").textContent = bug.explanation;
    document.getElementById("report-result").hidden = false;
    document.getElementById("continue-investigation").focus();
  }

  function submitReport(event) {
    event.preventDefault();
    if (!pendingReport) return;

    const titleInput = document.getElementById("report-title");
    const stepsInput = document.getElementById("report-steps");
    const title = titleInput.value.slice(0, 80).trim();
    const steps = stepsInput.value.slice(0, 300).trim();
    titleInput.value = title;
    stepsInput.value = steps;

    const bug = pendingReport.bug;
    const severityMatch = document.getElementById("report-severity").value === bug.severity;
    const categoryMatch = document.getElementById("report-category").value === bug.category;
    const matchCount = Number(severityMatch) + Number(categoryMatch);
    const basePoints = SEVERITY_POINTS[bug.severity] || 100;
    const reportPoints = matchCount === 2 ? basePoints : matchCount === 1 ? Math.floor(basePoints / 2) : 0;
    const hasCompleteDescription = title.length > 0 && steps.length > 0;
    const bonus = hasCompleteDescription ? REPORT_COMPLETION_BONUS : 0;
    score += reportPoints + bonus;
    updateHud();

    let resultMessage = `Report score: ${reportPoints} points (${matchCount} of 2 fields correct).`;
    if (bonus) resultMessage += ` Complete report bonus: +${bonus}.`;
    showReportResult(resultMessage, bug);
    setFeedback("Report scored. Review the correct answer, then continue the investigation.", "correct");
  }

  function skipReport() {
    if (!pendingReport) return;
    const bug = pendingReport.bug;
    const skipPoints = Math.floor((SEVERITY_POINTS[bug.severity] || 100) * 0.25);
    score += skipPoints;
    updateHud();
    showReportResult(`Report skipped. You earned ${skipPoints} points; a completed report can score more.`, bug);
    setFeedback("Report skipped. Review the correct answer, then continue the investigation.", "");
  }

  function continueInvestigation() {
    if (!pendingReport) return;
    pendingReport = null;
    document.getElementById("bug-report-panel").hidden = true;
    updateHintAvailability();
    if (foundBugs.size === currentLevel.bugs.length) {
      completeLevel();
      return;
    }
    setFeedback("Report filed. Continue testing the mock app.", "");
    document.getElementById("mode-toggle").focus();
  }

  function handleMockAction(action, target) {
    switch (action) {
      case "decrement":
      case "increment": {
        const quantity = mockApp.querySelector("#cart-quantity");
        const change = action === "increment" ? 1 : -1;
        quantity.value = String(Number(quantity.value) + change);
        const subtotal = mockApp.querySelector("#cart-subtotal");
        subtotal.textContent = `$${(Number(quantity.value) * 24).toFixed(2)}`;
        setFeedback(`Quantity changed to ${quantity.value}. Check that the cart still behaves correctly.`, "");
        break;
      }
      case "remove-item":
        setFeedback("Remove was selected. Check whether the item left the cart.", "");
        break;
      case "checkout":
        setFeedback("Checkout is a mock action in this case. Continue inspecting the cart.", "");
        break;
      case "inert-link":
        setFeedback("This link is part of the mock app and does not navigate.", "");
        break;
      case "setting-toggle":
        setFeedback("The setting changed on screen. Reopen this case to check whether it persisted.", "");
        break;
      case "save-settings":
        mockApp.querySelector("#settings-status").textContent = "Settings saved!";
        setFeedback("The mock app reports a save. Reopen this case and verify the preference.", "");
        break;
      case "page-next":
        mockApp.querySelector("#pagination-summary").textContent = "Showing 12–20 of 20 results · Page 2 of 2";
        mockApp.querySelector("#page-next").disabled = true;
        mockApp.querySelector("#page-previous").disabled = false;
        setFeedback("Next page selected. Check whether the result range is continuous.", "");
        break;
      case "page-previous":
        mockApp.querySelector("#pagination-summary").textContent = "Showing 1–10 of 20 results · Page 1 of 2";
        mockApp.querySelector("#page-next").disabled = false;
        mockApp.querySelector("#page-previous").disabled = true;
        setFeedback("Previous page selected.", "");
        break;
      case "apply-credit": {
        const applied = (Number(mockApp.dataset.appliedCredit) || 0) + 10;
        mockApp.dataset.appliedCredit = String(applied);
        scheduleMockUpdate(() => {
          mockApp.querySelector("#credit-applied").textContent = `Applied: $${applied.toFixed(2)}`;
          mockApp.querySelector("#checkout-total").textContent = `$${Math.max(0, 48.7 - applied).toFixed(2)}`;
          mockApp.querySelector("#payment-status").textContent = "Gift credit applied.";
        }, 220);
        setFeedback("Gift credit requested. Try rapid clicks and check whether it is applied more than once.", "");
        break;
      }
      case "place-order":
        mockApp.querySelector("#payment-status").textContent = "Demo order submitted. No payment was processed.";
        setFeedback("Sandbox checkout only. Check that the summary and authorization amounts agree.", "");
        break;
      case "retry-all": {
        const batch = (Number(mockApp.dataset.retryBatches) || 0) + 1;
        mockApp.dataset.retryBatches = String(batch);
        scheduleMockUpdate(() => {
          mockApp.querySelector("#retry-count").textContent = `${3 + batch * 3} pending`;
          mockApp.querySelector("#api-status").textContent = `Retry batch ${batch} finished.`;
        }, batch % 2 === 1 ? 300 : 80);
        setFeedback("Retry requested. Test rapid clicks and compare the queue with its entries.", "");
        break;
      }
      default:
        if (target.closest("#login-submit")) {
          setFeedback("Sign-in submitted. Check whether the app explains what happened.", "");
        }
    }
  }

  mockApp.addEventListener("click", (event) => {
    const target = event.target instanceof Element ? event.target : event.target.parentElement;
    if (!target) return;

    if (flagMode) {
      event.preventDefault();
      event.stopPropagation();
      const candidate = target.closest("[data-bug-focus]");
      if (candidate && mockApp.contains(candidate)) handleFlag(candidate);
      else handleFlag(target);
      return;
    }

    const actionTarget = target.closest("[data-action]");
    if (actionTarget && mockApp.contains(actionTarget)) {
      const action = actionTarget.dataset.action;
      if (action === "inert-link") event.preventDefault();
      handleMockAction(action, actionTarget);
      return;
    }
    if (target.closest("#login-submit")) {
      event.preventDefault();
      setFeedback("Sign-in submitted. Check whether the app explains what happened.", "");
    }
  });

  mockApp.addEventListener("submit", (event) => {
    event.preventDefault();
    if (flagMode) {
      handleFlag(document.activeElement);
      return;
    }
    if (event.target.id === "discount-form") {
      const code = mockApp.querySelector("#discount-code").value.trim().toUpperCase();
      const result = mockApp.querySelector("#discount-result");
      result.textContent = code === "SAVE10" ? "Code applied!" : "That code could not be applied.";
      setFeedback(code === "SAVE10" ? "A valid code was accepted. Check whether the price changed." : "Try the demo code SAVE10, then inspect the summary.", "");
    } else if (event.target.id === "booking-form") {
      const email = mockApp.querySelector("#booking-email").value;
      mockApp.querySelector("#booking-confirmation").textContent = email
        ? `Demo reservation accepted. Contact on file: ${email}`
        : "Demo reservation accepted.";
      setFeedback("Reservation submitted to the local demo. Check the confirmation for exposed details.", "");
    } else if (event.target.id === "profile-form") {
      const name = mockApp.querySelector("#profile-name").value.slice(0, 80);
      const bio = mockApp.querySelector("#profile-bio").value.slice(0, 150);
      const saveNumber = (Number(mockApp.dataset.profileSaveNumber) || 0) + 1;
      mockApp.dataset.profileSaveNumber = String(saveNumber);
      scheduleMockUpdate(() => {
        mockApp.querySelector("#profile-preview-name").textContent = name;
        mockApp.querySelector("#profile-preview-bio").textContent = bio;
        mockApp.querySelector("#profile-status").textContent = "Profile saved.";
      }, saveNumber % 2 === 1 ? 300 : 80);
      setFeedback("Profile save requested. Try editing and saving twice quickly to check for stale updates.", "");
    } else if (event.target.id === "search-form") {
      setFeedback("Search submitted. Check whether the results update or show an empty state.", "");
    } else {
      setFeedback("Sign-in submitted. Check whether the app explains what happened.", "");
    }
  });

  mockApp.addEventListener("input", (event) => {
    if (event.target.id === "profile-bio") {
      mockApp.querySelector("#bio-counter").textContent = `${event.target.value.length + 1} / 150`;
    }
  });

  mockApp.addEventListener("keydown", (event) => {
    if (!flagMode || (event.key !== "Enter" && event.key !== " ")) return;
    const target = event.target instanceof Element ? event.target : null;
    if (!target || target.closest("button, input, select, textarea, a")) return;
    const candidate = target.closest("[data-bug-focus]");
    if (!candidate) return;
    event.preventDefault();
    handleFlag(candidate);
  });

  function completeLevel() {
    if (!currentLevel || foundBugs.size !== currentLevel.bugs.length) return;
    stopTimer();
    clearHint();
    clearMockTimeouts();
    if (timedModeActive && remainingTime > 0) {
      timeBonus = remainingTime * TIME_BONUS_PER_SECOND;
      score += timeBonus;
      updateHud();
    }
    if (!savedProgress.completed.includes(currentLevel.id)) savedProgress.completed.push(currentLevel.id);
    const best = Number(savedProgress.bestScores[currentLevel.id]) || 0;
    savedProgress.bestScores[currentLevel.id] = Math.max(best, score);
    savedProgress.campaignResults[currentLevel.id] = {
      score,
      bugsFound: foundBugs.size,
      wrongFlags: penalties
    };
    saveProgress();
    renderLevels();

    const maxScore = currentLevel.bugs.reduce((total, bug) => total + (SEVERITY_POINTS[bug.severity] || 100) + REPORT_COMPLETION_BONUS, 0)
      + (timedModeActive ? currentLevel.timeLimitSeconds * TIME_BONUS_PER_SECOND : 0);
    const ratio = maxScore === 0 ? 0 : score / maxScore;
    const stars = ratio >= 0.85 ? 3 : ratio >= 0.55 ? 2 : 1;
    let completionMessage = stars === 3
      ? "Every defect uncovered. Your attention to detail is top-notch."
      : "You found every bug. A careful second pass can help you earn even more points.";
    if (timedModeActive) {
      completionMessage += timeBonus > 0 ? ` Time bonus: +${timeBonus} points.` : " No time bonus this run.";
    }
    document.getElementById("complete-description").textContent = completionMessage;
    if (storageIssue) {
      document.getElementById("complete-description").textContent += ` ${storageIssue}`;
    }
    document.getElementById("final-score").textContent = String(score);
    document.getElementById("final-found").textContent = `${foundBugs.size} / ${currentLevel.bugs.length}`;
    document.getElementById("final-penalties").textContent = String(penalties);
    document.getElementById("timed-result").hidden = !timedModeActive;
    document.getElementById("final-time-bonus").textContent = `+${timeBonus}`;
    const rating = document.getElementById("star-rating");
    rating.replaceChildren();
    for (let index = 0; index < 3; index += 1) {
      const star = document.createElement("span");
      star.textContent = index < stars ? "★" : "☆";
      if (index >= stars) star.className = "empty-star";
      rating.append(star);
    }
    rating.setAttribute("aria-label", `${stars} out of 3 stars`);

    const levelIndex = levels.indexOf(currentLevel);
    const next = levels[levelIndex + 1];
    const nextButton = document.getElementById("next-case");
    nextButton.hidden = false;
    nextButton.textContent = next ? "Next case  →" : "Final results  →";
    nextLevel = next || null;
    showScreen("complete");
  }

  function campaignSummary() {
    const records = levels.map((level) => savedProgress.campaignResults[level.id]).filter(Boolean);
    const bugsFoundTotal = records.reduce((total, result) => total + result.bugsFound, 0);
    const wrongFlagsTotal = records.reduce((total, result) => total + result.wrongFlags, 0);
    const totalAttempts = bugsFoundTotal + wrongFlagsTotal;
    return {
      completedLevels: records.length,
      totalScore: records.reduce((total, result) => total + result.score, 0),
      bugsFound: bugsFoundTotal,
      totalBugs: levels.reduce((total, level) => total + level.bugs.length, 0),
      accuracy: totalAttempts === 0 ? 0 : Math.round((bugsFoundTotal / totalAttempts) * 100)
    };
  }

  function qaRank(accuracy) {
    if (accuracy >= 95) return "Principal QA";
    if (accuracy >= 90) return "Lead QA";
    if (accuracy >= 80) return "Senior QA";
    if (accuracy >= 70) return "QA Analyst";
    if (accuracy >= 60) return "Junior QA";
    return "Intern QA";
  }

  function updateFinalResults() {
    const summary = campaignSummary();
    document.getElementById("campaign-score").textContent = String(summary.totalScore);
    document.getElementById("campaign-bugs").textContent = `${summary.bugsFound} / ${summary.totalBugs}`;
    document.getElementById("campaign-accuracy").textContent = `${summary.accuracy}%`;
    document.getElementById("qa-rank").textContent = qaRank(summary.accuracy);
    document.getElementById("final-description").textContent =
      `${summary.completedLevels} of ${levels.length} cases completed. Accuracy is based on correctly flagged bugs versus all flag attempts.`;
  }

  function showFinalResults() {
    updateFinalResults();
    document.getElementById("reset-status").textContent = "";
    showScreen("final");
  }

  function resetProgress() {
    const status = document.getElementById("reset-status");
    if (!window.confirm("Reset all saved progress, case scores, campaign results, and Hallucination Hunter local scores in this browser? This cannot be undone.")) {
      status.textContent = "Reset cancelled. Your progress is unchanged.";
      return;
    }

    try {
      window.localStorage.removeItem(STORAGE_KEY);
      savedProgress = emptyProgress();
      storageIssue = "";
      showStorageIssue();
      renderLevels();
      updateFinalResults();
      renderHunterLeaderboard();
      status.textContent = "Saved progress, scores, campaign results, and local Hallucination Hunter scores were reset.";
    } catch {
      status.textContent = "Progress could not be reset in this browser. Check local storage permissions and try again.";
    }
  }

  document.getElementById("start-button").addEventListener("click", () => {
    renderLevels();
    showScreen("levels");
  });
  function leaveLevel(screen) {
    stopTimer();
    clearHint();
    clearMockTimeouts();
    pendingReport = null;
    resetReportPanel();
    showScreen(screen);
  }

  document.getElementById("how-to-button").addEventListener("click", () => showScreen("howTo"));
  document.getElementById("how-to-cases").addEventListener("click", () => {
    renderLevels();
    showScreen("levels");
  });
  document.getElementById("how-to-back").addEventListener("click", () => showScreen("start"));
  document.getElementById("back-home").addEventListener("click", () => leaveLevel("start"));
  document.getElementById("brand-home").addEventListener("click", (event) => {
    event.preventDefault();
    leaveLevel("start");
  });
  document.getElementById("back-to-levels").addEventListener("click", () => {
    leaveLevel("levels");
    renderLevels();
  });
  document.getElementById("complete-to-levels").addEventListener("click", () => {
    renderLevels();
    showScreen("levels");
  });
  document.getElementById("next-case").addEventListener("click", () => {
    if (nextLevel) startLevel(nextLevel);
    else showFinalResults();
  });
  document.getElementById("results-to-levels").addEventListener("click", () => {
    renderLevels();
    showScreen("levels");
  });
  document.getElementById("reset-progress").addEventListener("click", resetProgress);
  document.getElementById("mode-toggle").addEventListener("click", () => {
    flagMode = !flagMode;
    updateMode();
    setFeedback(flagMode ? "Flag mode on. Select the element you believe is defective." : "Investigate mode on. Test the mock app controls.", "");
  });
  document.getElementById("restart-level").addEventListener("click", () => {
    if (currentLevel) startLevel(currentLevel);
  });
  document.getElementById("report-form").addEventListener("submit", submitReport);
  document.getElementById("skip-report").addEventListener("click", skipReport);
  document.getElementById("continue-investigation").addEventListener("click", continueInvestigation);
  document.getElementById("hint-button").addEventListener("click", useHint);

  function stopHunterTimer() {
    if (hunterTimer !== null) {
      window.clearInterval(hunterTimer);
      hunterTimer = null;
    }
  }

  function renderHunterLeaderboard() {
    const list = document.getElementById("hunter-leaderboard");
    const note = document.getElementById("hunter-board-note");
    list.replaceChildren();
    const records = savedProgress.hunterLeaderboard;
    if (records.length === 0) {
      const empty = document.createElement("li");
      empty.className = "hunter-board-empty";
      empty.textContent = "No runs yet. Set the first personal best!";
      list.append(empty);
      note.textContent = "Scores are saved in this browser only. There is no global leaderboard or analytics.";
      return;
    }
    records.forEach((record, index) => {
      const item = document.createElement("li");
      const rank = document.createElement("span");
      rank.className = "hunter-board-rank";
      rank.textContent = `0${index + 1}`;
      const label = document.createElement("span");
      label.className = "hunter-board-label";
      label.textContent = `${record.correct}/${hunterRounds.length} claims · streak ${record.bestStreak}`;
      const points = document.createElement("strong");
      points.textContent = `${record.score} pts`;
      item.append(rank, label, points);
      list.append(item);
    });
    note.textContent = "Top runs are saved in this browser only. This is not a shared or global leaderboard.";
  }

  function startHunterHunt() {
    if (hunterRounds.length === 0) {
      document.getElementById("hunter-board-note").textContent = "No practice rounds are available.";
      return;
    }
    hunterRoundIndex = 0;
    hunterScore = 0;
    hunterStreak = 0;
    hunterBestStreak = 0;
    hunterCorrect = 0;
    startHunterRound();
  }

  function startHunterRound() {
    stopHunterTimer();
    hunterRoundLocked = false;
    const round = hunterRounds[hunterRoundIndex];
    hunterSecondsLeft = Math.max(12, 30 - hunterRoundIndex * 2);
    document.getElementById("hunter-round-count").textContent = `${hunterRoundIndex + 1} / ${hunterRounds.length}`;
    document.getElementById("hunter-score").textContent = String(hunterScore);
    document.getElementById("hunter-streak").textContent = String(hunterStreak);
    document.getElementById("hunter-timer").textContent = String(hunterSecondsLeft);
    document.getElementById("hunter-topic").textContent = round.topic;
    document.getElementById("hunter-difficulty").textContent = round.difficulty;
    document.getElementById("hunter-progress-bar").style.width = `${(hunterRoundIndex / hunterRounds.length) * 100}%`;
    const feedbackPanel = document.getElementById("hunter-feedback");
    feedbackPanel.hidden = true;
    const claims = document.getElementById("hunter-claims");
    claims.replaceChildren();
    round.claims.forEach((claim, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "hunter-claim";
      const number = document.createElement("span");
      number.className = "hunter-claim-number";
      number.textContent = `0${index + 1}`;
      const text = document.createElement("span");
      text.className = "hunter-claim-text";
      text.textContent = claim;
      button.append(number, text);
      button.addEventListener("click", () => submitHunterClaim(index));
      claims.append(button);
    });
    showScreen("hunterGame");
    hunterTimer = window.setInterval(() => {
      hunterSecondsLeft = Math.max(0, hunterSecondsLeft - 1);
      document.getElementById("hunter-timer").textContent = String(hunterSecondsLeft);
      if (hunterSecondsLeft === 0) submitHunterClaim(null);
    }, 1000);
  }

  function submitHunterClaim(selectedIndex) {
    if (hunterRoundLocked) return;
    hunterRoundLocked = true;
    stopHunterTimer();
    document.getElementById("hunter-progress-bar").style.width = `${((hunterRoundIndex + 1) / hunterRounds.length) * 100}%`;
    const round = hunterRounds[hunterRoundIndex];
    const isCorrect = selectedIndex === round.answerIndex;
    const claims = document.querySelectorAll(".hunter-claim");
    claims.forEach((button, index) => {
      button.disabled = true;
      if (index === round.answerIndex) button.classList.add("is-correct");
      else if (index === selectedIndex) button.classList.add("is-wrong");
    });
    const feedbackTitle = document.getElementById("hunter-feedback-title");
    if (isCorrect) {
      hunterCorrect += 1;
      hunterStreak += 1;
      hunterBestStreak = Math.max(hunterBestStreak, hunterStreak);
      const basePoints = 80 + hunterRoundIndex * 20;
      const streakBonus = Math.min((hunterStreak - 1) * 15, 60);
      const timeBonus = Math.floor(hunterSecondsLeft / 2);
      const earned = basePoints + streakBonus + timeBonus;
      hunterScore += earned;
      feedbackTitle.textContent = `Correct — +${earned} points${streakBonus ? ` (${streakBonus} streak bonus)` : ""}.`;
      document.getElementById("hunter-streak").textContent = String(hunterStreak);
    } else {
      hunterStreak = 0;
      feedbackTitle.textContent = selectedIndex === null ? "Time is up — the unreliable claim is revealed." : "Not quite — the unreliable claim is highlighted.";
      document.getElementById("hunter-streak").textContent = "0";
    }
    document.getElementById("hunter-score").textContent = String(hunterScore);
    document.getElementById("hunter-explanation").textContent = round.explanation;
    document.getElementById("hunter-next").textContent = hunterRoundIndex === hunterRounds.length - 1 ? "See my results →" : "Next round →";
    document.getElementById("hunter-feedback").hidden = false;
    document.getElementById("hunter-next").focus({ preventScroll: true });
  }

  function advanceHunterRound() {
    if (!hunterRoundLocked) return;
    hunterRoundIndex += 1;
    if (hunterRoundIndex >= hunterRounds.length) {
      finishHunterHunt();
      return;
    }
    startHunterRound();
  }

  function finishHunterHunt() {
    stopHunterTimer();
    const record = {
      score: hunterScore,
      correct: hunterCorrect,
      bestStreak: hunterBestStreak,
      playedAt: Date.now()
    };
    savedProgress.hunterLeaderboard.push(record);
    savedProgress.hunterLeaderboard = sanitizeHunterLeaderboard(savedProgress.hunterLeaderboard);
    saveProgress();
    document.getElementById("hunter-final-score").textContent = String(hunterScore);
    document.getElementById("hunter-final-correct").textContent = `${hunterCorrect} / ${hunterRounds.length}`;
    document.getElementById("hunter-final-streak").textContent = String(hunterBestStreak);
    document.getElementById("hunter-results-message").textContent =
      hunterCorrect === hunterRounds.length
        ? "Flawless investigation. You caught every unreliable claim."
        : `${hunterCorrect === 0 ? "Keep practicing your verification habits." : "Nice investigation."} You caught ${hunterCorrect} of ${hunterRounds.length} unreliable claims; review the explanations and try another run.`;
    document.getElementById("hunter-save-status").textContent = storageIssue
      ? "Run complete. " + storageIssue
      : "Your score was added to this browser's personal-best board.";
    renderHunterLeaderboard();
    showScreen("hunterResults");
  }

  document.getElementById("hunter-open").addEventListener("click", () => {
    renderHunterLeaderboard();
    showScreen("hunterIntro");
  });
  document.getElementById("hunter-back").addEventListener("click", () => showScreen("start"));
  document.getElementById("hunter-start").addEventListener("click", startHunterHunt);
  document.getElementById("hunter-next").addEventListener("click", advanceHunterRound);
  document.getElementById("hunter-quit").addEventListener("click", () => showScreen("hunterIntro"));
  document.getElementById("hunter-play-again").addEventListener("click", startHunterHunt);
  document.getElementById("hunter-results-home").addEventListener("click", () => showScreen("start"));

  if (levels.length === 0) {
    document.getElementById("start-button").disabled = true;
    setFeedback("No case files are available.", "wrong");
  }
  document.getElementById("hunter-start").disabled = hunterRounds.length === 0;
  showStorageIssue();
})();
