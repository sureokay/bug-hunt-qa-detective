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
    hunterResults: document.getElementById("hunter-results-screen"),
    dungeonIntro: document.getElementById("dungeon-intro-screen"),
    dungeonGame: document.getElementById("dungeon-game-screen"),
    dungeonResults: document.getElementById("dungeon-results-screen"),
    pipelineIntro: document.getElementById("pipeline-intro-screen"),
    pipelineGame: document.getElementById("pipeline-game-screen"),
    pipelineResults: document.getElementById("pipeline-results-screen"),
    word: document.getElementById("word-screen")
  };
  const screenRoutes = {
    start: "",
    levels: "bug-hunt",
    howTo: "",
    game: "bug-hunt",
    complete: "bug-hunt",
    final: "bug-hunt",
    hunterIntro: "hallucination-hunter",
    hunterGame: "hallucination-hunter",
    hunterResults: "hallucination-hunter",
    dungeonIntro: "dungeon-edge-cases",
    dungeonGame: "dungeon-edge-cases",
    dungeonResults: "dungeon-edge-cases",
    pipelineIntro: "pipeline-panic",
    pipelineGame: "pipeline-panic",
    pipelineResults: "pipeline-panic",
    word: "word-ladder-of-tech"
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
  const dungeonRooms = Array.isArray(window.DUNGEON_ROOMS) ? window.DUNGEON_ROOMS : [];
  const dungeonCards = Array.isArray(window.DUNGEON_TEST_CARDS) ? window.DUNGEON_TEST_CARDS : [];
  const pipelineStages = Array.isArray(window.PIPELINE_STAGES) ? window.PIPELINE_STAGES : [];
  const pipelineDefenses = Array.isArray(window.PIPELINE_DEFENSES) ? window.PIPELINE_DEFENSES : [];
  const pipelineWaves = Array.isArray(window.PIPELINE_WAVES) ? window.PIPELINE_WAVES : [];
  const dailyWords = Array.isArray(window.DAILY_TECH_WORDS) ? window.DAILY_TECH_WORDS : [];
  const dailyGuessSet = new Set(Array.isArray(window.DAILY_TECH_GUESSES) ? window.DAILY_TECH_GUESSES : []);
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
  let dungeonRoomIndex = 0;
  let dungeonHearts = 4;
  let dungeonScore = 0;
  let dungeonCleared = 0;
  let dungeonRoomLocked = false;
  let pipelineWaveIndex = 0;
  let pipelineTowerSlots = [];
  let pipelineSelectedDefense = null;
  let pipelineHealth = 5;
  let pipelineStopped = 0;
  let pipelineScore = 0;
  let pipelineThreats = [];
  let pipelineTick = -1;
  let pipelineTimer = null;
  let pipelineRunning = false;
  let pipelinePhase = "planning";
  let pipelineWavesCleared = 0;
  let dailyWordProgress = null;
  let dailyWordDate = "";
  let dailyWordAnswer = null;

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
        hunterLeaderboard: sanitizeHunterLeaderboard(stored.hunterLeaderboard),
        dailyWord: sanitizeDailyWord(stored.dailyWord)
      };
    } catch {
      storageIssue = "Saved progress could not be read. You can still play, but progress may not persist.";
      return emptyProgress();
    }
  }

  function emptyProgress() {
    return {
      completed: [],
      bestScores: {},
      campaignResults: {},
      hunterLeaderboard: [],
      dailyWord: { activeDate: "", guesses: [], completedDate: "", result: "", streak: 0, bestStreak: 0 }
    };
  }

  function isValidUtcDate(value) {
    return typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)
      && !Number.isNaN(Date.parse(`${value}T00:00:00Z`))
      && new Date(`${value}T00:00:00Z`).toISOString().slice(0, 10) === value;
  }

  function sanitizeDailyWord(raw) {
    const empty = { activeDate: "", guesses: [], completedDate: "", result: "", streak: 0, bestStreak: 0 };
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return empty;
    const activeDate = isValidUtcDate(raw.activeDate) ? raw.activeDate : "";
    const completedDate = isValidUtcDate(raw.completedDate) ? raw.completedDate : "";
    const guesses = Array.isArray(raw.guesses)
      ? raw.guesses.filter((guess) => typeof guess === "string" && /^[A-Z]{5}$/.test(guess) && dailyGuessSet.has(guess)).slice(0, 6)
      : [];
    let result = raw.result === "won" || raw.result === "lost" ? raw.result : "";
    let savedCompletedDate = completedDate;
    let streak = Number.isInteger(raw.streak) && raw.streak >= 0 ? Math.min(raw.streak, 100000) : 0;
    if (!result && activeDate && guesses.length === 6) {
      result = "lost";
      savedCompletedDate = activeDate;
      streak = 0;
    }
    const completed = Boolean(result && savedCompletedDate && savedCompletedDate === activeDate);
    const bestStreak = Number.isInteger(raw.bestStreak) && raw.bestStreak >= 0 ? Math.min(raw.bestStreak, 100000) : 0;
    return {
      activeDate,
      guesses,
      completedDate: savedCompletedDate,
      result: completed ? result : "",
      streak,
      bestStreak: Math.max(streak, bestStreak)
    };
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
    if (name !== "pipelineGame") stopPipelineTimer();
    Object.keys(screens).forEach((key) => {
      screens[key].hidden = key !== name;
    });
    const route = screenRoutes[name];
    const desiredHash = route ? `#${route}` : "";
    if (window.location.hash !== desiredHash) {
      window.history.replaceState(null, "", `${window.location.pathname}${window.location.search}${desiredHash}`);
    }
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
    if (!window.confirm("Reset all saved progress, case scores, campaign results, Hallucination Hunter scores, and Word Ladder streak in this browser? This cannot be undone.")) {
      status.textContent = "Reset cancelled. Your progress is unchanged.";
      return;
    }

    try {
      window.localStorage.removeItem(STORAGE_KEY);
      savedProgress = emptyProgress();
      dailyWordProgress = savedProgress.dailyWord;
      storageIssue = "";
      showStorageIssue();
      renderLevels();
      updateFinalResults();
      renderHunterLeaderboard();
      status.textContent = "Saved progress, scores, campaign results, Hallucination Hunter scores, and Word Ladder streak were reset.";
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

  function startDungeonRun() {
    if (dungeonRooms.length === 0 || dungeonCards.length === 0) return;
    dungeonRoomIndex = 0;
    dungeonHearts = 4;
    dungeonScore = 0;
    dungeonCleared = 0;
    startDungeonRoom();
  }

  function renderDungeonProgress() {
    const progress = document.getElementById("dungeon-progress");
    progress.replaceChildren();
    dungeonRooms.forEach((room, index) => {
      const step = document.createElement("span");
      step.className = "dungeon-step";
      if (index < dungeonCleared) step.classList.add("is-cleared");
      else if (index === dungeonRoomIndex) step.classList.add("is-current");
      step.textContent = String(index + 1).padStart(2, "0");
      progress.append(step);
    });
  }

  function updateDungeonHud() {
    const health = document.getElementById("dungeon-health");
    health.textContent = `${"♥ ".repeat(dungeonHearts)}${"♡ ".repeat(4 - dungeonHearts)}`.trim();
    health.setAttribute("aria-label", `${dungeonHearts} of 4 health remaining`);
    document.getElementById("dungeon-score").textContent = String(dungeonScore);
    document.getElementById("dungeon-room-count").textContent = `${dungeonRoomIndex + 1} / ${dungeonRooms.length}`;
  }

  function startDungeonRoom() {
    const room = dungeonRooms[dungeonRoomIndex];
    dungeonRoomLocked = false;
    updateDungeonHud();
    renderDungeonProgress();
    document.getElementById("dungeon-enemy").textContent = room.enemy;
    document.getElementById("dungeon-issue").textContent = room.issue;
    document.getElementById("dungeon-feedback").hidden = true;
    const cards = document.getElementById("dungeon-cards");
    cards.replaceChildren();
    dungeonCards.forEach((card) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "dungeon-test-card";
      const title = document.createElement("strong");
      title.textContent = card.title;
      const sample = document.createElement("code");
      sample.textContent = card.sample;
      const description = document.createElement("small");
      description.textContent = card.description;
      button.append(title, sample, description);
      button.addEventListener("click", () => submitDungeonCard(card.id));
      cards.append(button);
    });
    document.getElementById("dungeon-next").textContent = "Next room →";
    showScreen("dungeonGame");
  }

  function submitDungeonCard(cardId) {
    if (dungeonRoomLocked) return;
    dungeonRoomLocked = true;
    const room = dungeonRooms[dungeonRoomIndex];
    const correct = cardId === room.weakness;
    document.querySelectorAll(".dungeon-test-card").forEach((button, index) => {
      button.disabled = true;
      const card = dungeonCards[index];
      if (card.id === room.weakness) button.classList.add("is-correct");
      else if (card.id === cardId) button.classList.add("is-wrong");
    });
    const title = document.getElementById("dungeon-feedback-title");
    if (correct) {
      dungeonCleared += 1;
      const points = 100 + dungeonRoomIndex * 40;
      dungeonScore += points;
      title.textContent = `Defect defeated — +${points} points!`;
    } else {
      dungeonHearts = Math.max(0, dungeonHearts - 1);
      title.textContent = `The defect hit back — ${dungeonHearts} health left.`;
    }
    updateDungeonHud();
    renderDungeonProgress();
    document.getElementById("dungeon-explanation").textContent = room.explanation;
    document.getElementById("dungeon-next").textContent =
      dungeonHearts === 0 || dungeonRoomIndex === dungeonRooms.length - 1 ? "See run results →" : "Next room →";
    document.getElementById("dungeon-feedback").hidden = false;
    document.getElementById("dungeon-next").focus({ preventScroll: true });
  }

  function finishDungeonRun() {
    const escaped = dungeonHearts > 0 && dungeonCleared === dungeonRooms.length;
    document.getElementById("dungeon-final-cleared").textContent = `${dungeonCleared} / ${dungeonRooms.length}`;
    document.getElementById("dungeon-final-health").textContent = `${dungeonHearts} / 4`;
    document.getElementById("dungeon-final-score").textContent = String(dungeonScore);
    document.getElementById("dungeon-results-message").textContent = escaped
      ? "Dungeon cleared! Every edge case is a chance to learn what the system really accepts."
      : `Run complete. You defeated ${dungeonCleared} of ${dungeonRooms.length} defects. Review each explanation and take another test run.`;
    showScreen("dungeonResults");
  }

  function advanceDungeonRoom() {
    if (!dungeonRoomLocked) return;
    if (dungeonHearts === 0 || dungeonRoomIndex === dungeonRooms.length - 1) {
      finishDungeonRun();
      return;
    }
    dungeonRoomIndex += 1;
    startDungeonRoom();
  }

  function renderPipelineDefensePreview() {
    const preview = document.getElementById("pipeline-defense-preview");
    preview.replaceChildren();
    pipelineDefenses.forEach((defense) => {
      const item = document.createElement("div");
      item.className = "pipeline-preview-item";
      const symbol = document.createElement("span");
      symbol.textContent = defense.symbol;
      const copy = document.createElement("span");
      const name = document.createElement("strong");
      name.textContent = defense.title;
      const description = document.createElement("small");
      description.textContent = defense.description;
      copy.append(name, description);
      item.append(symbol, copy);
      preview.append(item);
    });
  }

  function startPipelineRun() {
    if (pipelineWaves.length === 0 || pipelineDefenses.length === 0 || pipelineStages.length === 0) return;
    pipelineWaveIndex = 0;
    pipelineHealth = 5;
    pipelineStopped = 0;
    pipelineScore = 0;
    pipelineWavesCleared = 0;
    setupPipelineWave();
  }

  function setupPipelineWave() {
    stopPipelineTimer();
    pipelineRunning = false;
    pipelineTowerSlots = pipelineStages.map(() => null);
    pipelineSelectedDefense = null;
    pipelineTick = -1;
    pipelinePhase = "planning";
    const wave = pipelineWaves[pipelineWaveIndex];
    pipelineThreats = wave.threats.map((threat, index) => ({
      ...threat,
      spawnAt: index,
      entered: false,
      stageIndex: -1,
      resolved: false
    }));
    document.getElementById("pipeline-wave-count").textContent = `${pipelineWaveIndex + 1} / ${pipelineWaves.length}`;
    document.getElementById("pipeline-wave-title").textContent = wave.name;
    document.getElementById("pipeline-incoming").textContent = `Incoming: ${wave.threats.map((threat) => threat.name).join(" · ")}`;
    document.getElementById("pipeline-feedback").textContent = "Choose defenses that counter the incoming threats.";
    document.getElementById("pipeline-wave-start").textContent = `Launch wave ${pipelineWaveIndex + 1} →`;
    document.getElementById("pipeline-instruction").textContent = "Select a defense, then place it on a stage. You can set up to three per wave.";
    updatePipelineHud();
    renderPipelineDefensePicker();
    renderPipelineTrack();
    showScreen("pipelineGame");
  }

  function updatePipelineHud() {
    const health = document.getElementById("pipeline-health");
    health.textContent = `${"♥ ".repeat(pipelineHealth)}${"♡ ".repeat(5 - pipelineHealth)}`.trim();
    health.setAttribute("aria-label", `${pipelineHealth} of 5 system health remaining`);
    document.getElementById("pipeline-stopped").textContent = String(pipelineStopped);
    document.getElementById("pipeline-score").textContent = String(pipelineScore);
  }

  function renderPipelineDefensePicker() {
    const picker = document.getElementById("pipeline-defense-picker");
    picker.replaceChildren();
    pipelineDefenses.forEach((defense) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "pipeline-defense";
      button.setAttribute("aria-pressed", "false");
      const symbol = document.createElement("span");
      symbol.className = "pipeline-defense-symbol";
      symbol.textContent = defense.symbol;
      const title = document.createElement("strong");
      title.textContent = defense.title;
      const description = document.createElement("small");
      description.textContent = defense.description;
      button.append(symbol, title, description);
      button.addEventListener("click", () => {
        if (pipelineRunning) return;
        pipelineSelectedDefense = defense.id;
        updatePipelineTrack();
      });
      picker.append(button);
    });
    updatePipelineControls();
  }

  function renderPipelineTrack() {
    const track = document.getElementById("pipeline-track");
    track.replaceChildren();
    pipelineStages.forEach((stage, index) => {
      const slot = document.createElement("button");
      slot.type = "button";
      slot.className = "pipeline-slot";
      slot.setAttribute("aria-label", `${stage} stage, no defense placed`);
      const number = document.createElement("span");
      number.className = "pipeline-stage-number";
      number.textContent = `STAGE 0${index + 1}`;
      const title = document.createElement("strong");
      title.className = "pipeline-stage-title";
      title.textContent = stage;
      const defense = document.createElement("span");
      defense.className = "pipeline-stage-defense";
      defense.textContent = "No defense";
      const enemies = document.createElement("span");
      enemies.className = "pipeline-enemies";
      enemies.setAttribute("aria-label", "No threats at this stage");
      slot.append(number, title, defense, enemies);
      slot.addEventListener("click", () => placePipelineDefense(index));
      track.append(slot);
    });
    updatePipelineTrack();
  }

  function updatePipelineTrack() {
    const slots = document.querySelectorAll(".pipeline-slot");
    const defenseCount = pipelineTowerSlots.filter(Boolean).length;
    slots.forEach((slot, index) => {
      const defenseId = pipelineTowerSlots[index];
      const defense = pipelineDefenses.find((item) => item.id === defenseId);
      slot.querySelector(".pipeline-stage-defense").textContent = defense
        ? `${defense.symbol} ${defense.title}`
        : "Select to place";
      slot.setAttribute("aria-label", `${pipelineStages[index]} stage, ${defense ? defense.title : "no defense placed"}`);
      slot.disabled = pipelinePhase !== "planning" || pipelineRunning
        || (!defense && (!pipelineSelectedDefense || defenseCount >= 3));
      slot.classList.toggle("has-defense", Boolean(defense));
    });
    const count = `${defenseCount} / 3 defenses placed`;
    if (pipelinePhase === "planning") {
      document.getElementById("pipeline-instruction").textContent =
        `${pipelineSelectedDefense ? `Selected: ${pipelineDefenses.find((item) => item.id === pipelineSelectedDefense).title}.` : "Select a defense, then place it on a stage."} ${count}. Select a filled stage to remove its defense.`;
    }
    updatePipelineControls();
  }

  function updatePipelineControls() {
    document.querySelectorAll(".pipeline-defense").forEach((button, index) => {
      const defense = pipelineDefenses[index];
      button.setAttribute("aria-pressed", String(defense.id === pipelineSelectedDefense));
      button.disabled = pipelineRunning || pipelinePhase !== "planning";
      button.classList.toggle("is-selected", defense.id === pipelineSelectedDefense);
    });
    const launch = document.getElementById("pipeline-wave-start");
    launch.disabled = pipelineRunning;
    if (pipelinePhase === "between") {
      launch.textContent = `Plan wave ${pipelineWaveIndex + 1} →`;
    }
  }

  function placePipelineDefense(stageIndex) {
    if (pipelineRunning || pipelinePhase !== "planning") return;
    if (pipelineTowerSlots[stageIndex]) {
      pipelineTowerSlots[stageIndex] = null;
      updatePipelineTrack();
      return;
    }
    const placed = pipelineTowerSlots.filter(Boolean).length;
    if (!pipelineSelectedDefense || placed >= 3) return;
    pipelineTowerSlots[stageIndex] = pipelineSelectedDefense;
    pipelineSelectedDefense = null;
    updatePipelineTrack();
  }

  function launchPipelineWave() {
    if (pipelineRunning) return;
    if (pipelinePhase === "between") {
      pipelineWaveIndex += 1;
      setupPipelineWave();
      return;
    }
    pipelineRunning = true;
    pipelinePhase = "running";
    document.getElementById("pipeline-feedback").textContent = "Commit moving through the pipeline…";
    document.getElementById("pipeline-wave-start").disabled = true;
    updatePipelineTrack();
    pipelineTimer = window.setInterval(advancePipelineTick, 700);
  }

  function advancePipelineTick() {
    pipelineTick += 1;
    pipelineThreats.forEach((threat) => {
      if (threat.resolved || threat.spawnAt > pipelineTick) return;
      if (!threat.entered) {
        threat.entered = true;
        threat.stageIndex = 0;
      } else {
        threat.stageIndex += 1;
      }
      if (threat.stageIndex >= pipelineStages.length) {
        threat.resolved = true;
        pipelineHealth = Math.max(0, pipelineHealth - 1);
        document.getElementById("pipeline-feedback").textContent = `${threat.name} reached production. System health is down.`;
        return;
      }
      const defense = pipelineDefenses.find((item) => item.id === pipelineTowerSlots[threat.stageIndex]);
      if (defense && defense.catches.includes(threat.type)) {
        threat.resolved = true;
        pipelineStopped += 1;
        pipelineScore += 100;
        document.getElementById("pipeline-feedback").textContent = `${defense.title} stopped ${threat.name} at ${pipelineStages[threat.stageIndex]}.`;
      }
    });
    updatePipelineHud();
    renderPipelineTokens();
    if (pipelineHealth === 0) {
      finishPipelineRun(false);
    } else if (pipelineThreats.every((threat) => threat.resolved)) {
      finishPipelineWave();
    }
  }

  function renderPipelineTokens() {
    document.querySelectorAll(".pipeline-enemies").forEach((container) => {
      container.replaceChildren();
      container.setAttribute("aria-label", "No threats at this stage");
    });
    pipelineThreats.forEach((threat) => {
      if (!threat.entered || threat.resolved) return;
      const container = document.querySelectorAll(".pipeline-enemies")[threat.stageIndex];
      const token = document.createElement("span");
      token.className = "pipeline-enemy-token";
      token.setAttribute("role", "img");
      token.setAttribute("aria-label", threat.name);
      token.textContent = threat.symbol;
      container.append(token);
      container.setAttribute("aria-label", `${threat.name} at this stage`);
    });
  }

  function finishPipelineWave() {
    stopPipelineTimer();
    pipelineRunning = false;
    pipelineWavesCleared += 1;
    if (pipelineWaveIndex === pipelineWaves.length - 1) {
      finishPipelineRun(true);
      return;
    }
    pipelinePhase = "between";
    document.getElementById("pipeline-feedback").textContent = "Wave contained. Review the next threat mix and reconfigure your defenses.";
    document.getElementById("pipeline-wave-start").disabled = false;
    updatePipelineTrack();
  }

  function finishPipelineRun(deployed) {
    stopPipelineTimer();
    pipelineRunning = false;
    document.getElementById("pipeline-final-waves").textContent = `${pipelineWavesCleared} / ${pipelineWaves.length}`;
    document.getElementById("pipeline-final-stopped").textContent = String(pipelineStopped);
    document.getElementById("pipeline-final-score").textContent = String(pipelineScore);
    const totalThreats = pipelineWaves.reduce((total, wave) => total + wave.threats.length, 0);
    document.getElementById("pipeline-results-message").textContent = deployed
      ? `Release defended. Your checks stopped ${pipelineStopped} of ${totalThreats} threats across the pipeline.`
      : `System health reached zero after ${pipelineWavesCleared} cleared waves. Adjust your stage coverage and try the release again.`;
    showScreen("pipelineResults");
  }

  function stopPipelineTimer() {
    if (pipelineTimer !== null) {
      window.clearInterval(pipelineTimer);
      pipelineTimer = null;
    }
  }

  function getUtcDate() {
    return new Date().toISOString().slice(0, 10);
  }

  function getPreviousUtcDate(date) {
    return new Date(Date.parse(`${date}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
  }

  function getDailyWord(date) {
    const day = Math.floor(Date.parse(`${date}T00:00:00Z`) / 86400000);
    return dailyWords[((day % dailyWords.length) + dailyWords.length) % dailyWords.length];
  }

  function openDailyWord() {
    if (dailyWords.length === 0 || dailyGuessSet.size === 0) return;
    dailyWordDate = getUtcDate();
    dailyWordAnswer = getDailyWord(dailyWordDate);
    dailyWordProgress = savedProgress.dailyWord;
    if (dailyWordProgress.activeDate !== dailyWordDate) {
      dailyWordProgress.activeDate = dailyWordDate;
      dailyWordProgress.guesses = [];
      dailyWordProgress.result = "";
      if (dailyWordProgress.completedDate !== getPreviousUtcDate(dailyWordDate)) {
        dailyWordProgress.streak = 0;
      }
      savedProgress.dailyWord = dailyWordProgress;
      saveProgress();
    }
    renderDailyWord();
    showScreen("word");
  }

  function scoreDailyWordGuess(guess, answer) {
    const result = Array(guess.length).fill("absent");
    const remaining = {};
    for (let index = 0; index < answer.length; index += 1) {
      if (guess[index] === answer[index]) {
        result[index] = "correct";
      } else {
        remaining[answer[index]] = (remaining[answer[index]] || 0) + 1;
      }
    }
    for (let index = 0; index < guess.length; index += 1) {
      if (result[index] === "correct") continue;
      if (remaining[guess[index]] > 0) {
        result[index] = "present";
        remaining[guess[index]] -= 1;
      }
    }
    return result;
  }

  function renderDailyWord() {
    const result = document.getElementById("word-result");
    const complete = Boolean(dailyWordProgress.result);
    document.getElementById("word-date").textContent =
      new Date(`${dailyWordDate}T00:00:00Z`).toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
    document.getElementById("word-clue-text").textContent = dailyWordAnswer.clue;
    document.getElementById("word-streak").textContent = `${dailyWordProgress.streak} ${dailyWordProgress.streak === 1 ? "day" : "days"}`;
    document.getElementById("word-best-streak").textContent = String(dailyWordProgress.bestStreak);
    const board = document.getElementById("word-board");
    board.replaceChildren();
    for (let rowIndex = 0; rowIndex < 6; rowIndex += 1) {
      const guess = dailyWordProgress.guesses[rowIndex] || "";
      const row = document.createElement("div");
      row.className = "word-row";
      row.setAttribute("role", "group");
      row.setAttribute("aria-label", `Guess ${rowIndex + 1} of 6`);
      const statuses = guess ? scoreDailyWordGuess(guess, dailyWordAnswer.word) : [];
      for (let column = 0; column < 5; column += 1) {
        const cell = document.createElement("span");
        cell.className = "word-cell";
        const letter = guess[column] || "";
        cell.textContent = letter;
        if (letter) {
          cell.classList.add(`is-${statuses[column]}`);
          cell.setAttribute("aria-label", `${letter}, ${statuses[column]}`);
        } else {
          cell.setAttribute("aria-label", "Empty");
        }
        row.append(cell);
      }
      board.append(row);
    }
    const input = document.getElementById("word-input");
    input.disabled = complete;
    document.getElementById("word-submit").disabled = complete;
    result.hidden = !complete;
    if (complete) {
      const won = dailyWordProgress.result === "won";
      const attempts = dailyWordProgress.guesses.length;
      document.getElementById("word-result-summary").textContent = won
        ? `Solved in ${attempts} ${attempts === 1 ? "guess" : "guesses"}! Today's word was ${dailyWordAnswer.word}.`
        : `No guesses left. Today's word was ${dailyWordAnswer.word}; review the color clues for next time.`;
      document.getElementById("word-feedback").textContent = won ? "Puzzle solved for today." : "Today's puzzle is complete.";
      document.getElementById("word-share-text").value = createWordShareGrid();
      document.getElementById("word-share-text").hidden = true;
      document.getElementById("word-share-label").hidden = true;
      document.getElementById("word-share-status").textContent = "";
    } else {
      document.getElementById("word-feedback").textContent = "Enter a five-letter word from the tech vocabulary list.";
      input.value = "";
    }
  }

  function createWordShareGrid() {
    const squares = { correct: "🟩", present: "🟨", absent: "⬛" };
    const rows = dailyWordProgress.guesses.map((guess) =>
      scoreDailyWordGuess(guess, dailyWordAnswer.word).map((status) => squares[status]).join("")
    );
    const outcome = dailyWordProgress.result === "won" ? `${dailyWordProgress.guesses.length}/6` : "X/6";
    return `Word Ladder of Tech · ${dailyWordDate} · ${outcome}\n${rows.join("\n")}`;
  }

  function finishDailyWord(won) {
    if (dailyWordProgress.completedDate !== dailyWordDate) {
      if (won) {
        dailyWordProgress.streak = dailyWordProgress.completedDate === getPreviousUtcDate(dailyWordDate)
          ? dailyWordProgress.streak + 1
          : 1;
        dailyWordProgress.bestStreak = Math.max(dailyWordProgress.bestStreak, dailyWordProgress.streak);
      } else {
        dailyWordProgress.streak = 0;
      }
      dailyWordProgress.completedDate = dailyWordDate;
      dailyWordProgress.result = won ? "won" : "lost";
    }
    savedProgress.dailyWord = dailyWordProgress;
    saveProgress();
    renderDailyWord();
  }

  function submitDailyWordGuess(event) {
    event.preventDefault();
    if (!dailyWordProgress || dailyWordProgress.result) return;
    const input = document.getElementById("word-input");
    const guess = input.value.trim().toUpperCase();
    if (!/^[A-Z]{5}$/.test(guess)) {
      document.getElementById("word-feedback").textContent = "Enter exactly five letters.";
      input.focus();
      return;
    }
    if (!dailyGuessSet.has(guess)) {
      document.getElementById("word-feedback").textContent = "That word is not in today's tech vocabulary list. Try another.";
      input.focus();
      return;
    }
    if (dailyWordProgress.guesses.includes(guess)) {
      document.getElementById("word-feedback").textContent = "You already tried that word. Choose a different guess.";
      input.select();
      return;
    }
    dailyWordProgress.guesses.push(guess);
    savedProgress.dailyWord = dailyWordProgress;
    if (guess === dailyWordAnswer.word) {
      finishDailyWord(true);
    } else if (dailyWordProgress.guesses.length === 6) {
      finishDailyWord(false);
    } else {
      saveProgress();
      renderDailyWord();
      document.getElementById("word-feedback").textContent =
        `Guess ${dailyWordProgress.guesses.length} of 6 recorded. Green is correct; yellow is in the word, but in another spot.`;
      document.getElementById("word-input").focus();
    }
  }

  async function copyDailyWordResult() {
    const shareText = document.getElementById("word-share-text");
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== "function") {
        throw new Error("Clipboard access is unavailable.");
      }
      await navigator.clipboard.writeText(shareText.value);
      document.getElementById("word-share-status").textContent = "Result copied. Share it without revealing the word.";
    } catch {
      shareText.hidden = false;
      document.getElementById("word-share-label").hidden = false;
      shareText.focus();
      shareText.select();
      document.getElementById("word-share-status").textContent = "Clipboard access was unavailable. The result text is selected so you can copy it manually.";
    }
  }

  document.getElementById("dungeon-open").addEventListener("click", () => showScreen("dungeonIntro"));
  document.getElementById("dungeon-back").addEventListener("click", () => showScreen("start"));
  document.getElementById("dungeon-start").addEventListener("click", startDungeonRun);
  document.getElementById("dungeon-quit").addEventListener("click", () => showScreen("dungeonIntro"));
  document.getElementById("dungeon-next").addEventListener("click", advanceDungeonRoom);
  document.getElementById("dungeon-replay").addEventListener("click", startDungeonRun);
  document.getElementById("dungeon-results-home").addEventListener("click", () => showScreen("start"));

  document.getElementById("pipeline-open").addEventListener("click", () => {
    renderPipelineDefensePreview();
    showScreen("pipelineIntro");
  });
  document.getElementById("pipeline-back").addEventListener("click", () => showScreen("start"));
  document.getElementById("pipeline-start").addEventListener("click", startPipelineRun);
  document.getElementById("pipeline-quit").addEventListener("click", () => showScreen("pipelineIntro"));
  document.getElementById("pipeline-wave-start").addEventListener("click", launchPipelineWave);
  document.getElementById("pipeline-replay").addEventListener("click", startPipelineRun);
  document.getElementById("pipeline-results-home").addEventListener("click", () => showScreen("start"));

  document.getElementById("word-open").addEventListener("click", openDailyWord);
  document.getElementById("word-quit").addEventListener("click", () => showScreen("start"));
  document.getElementById("word-form").addEventListener("submit", submitDailyWordGuess);
  document.getElementById("word-copy").addEventListener("click", copyDailyWordResult);

  function routeFromHash() {
    switch (window.location.hash.slice(1)) {
      case "bug-hunt":
        renderLevels();
        showScreen("levels");
        break;
      case "hallucination-hunter":
        renderHunterLeaderboard();
        showScreen("hunterIntro");
        break;
      case "dungeon-edge-cases":
        showScreen("dungeonIntro");
        break;
      case "pipeline-panic":
        renderPipelineDefensePreview();
        showScreen("pipelineIntro");
        break;
      case "word-ladder-of-tech":
        openDailyWord();
        break;
      default:
        showScreen("start");
    }
  }

  window.addEventListener("hashchange", routeFromHash);

  if (levels.length === 0) {
    document.getElementById("start-button").disabled = true;
    setFeedback("No case files are available.", "wrong");
  }
  document.getElementById("hunter-start").disabled = hunterRounds.length === 0;
  document.getElementById("dungeon-start").disabled = dungeonRooms.length === 0 || dungeonCards.length === 0;
  document.getElementById("pipeline-start").disabled =
    pipelineWaves.length === 0 || pipelineDefenses.length === 0 || pipelineStages.length === 0;
  document.getElementById("word-submit").disabled = dailyWords.length === 0 || dailyGuessSet.size === 0;
  routeFromHash();
  showStorageIssue();
})();
