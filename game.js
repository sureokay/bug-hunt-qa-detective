(function () {
  "use strict";

  const screens = {
    start: document.getElementById("start-screen"),
    levels: document.getElementById("level-screen"),
    game: document.getElementById("game-screen"),
    complete: document.getElementById("complete-screen")
  };
  const mockApp = document.getElementById("mock-app");
  const levelList = document.getElementById("level-list");
  const feedback = document.getElementById("game-feedback");
  const STORAGE_KEY = "bug-hunt-progress-v1";
  const SEVERITY_POINTS = { Critical: 200, Major: 150, Minor: 100, Trivial: 50 };
  const REPORT_COMPLETION_BONUS = 25;
  const levels = Array.isArray(window.GAME_LEVELS) ? window.GAME_LEVELS : [];

  let storageIssue = "";
  let savedProgress = readProgress();
  let currentLevel = null;
  let foundBugs = new Set();
  let pendingReport = null;
  let score = 0;
  let penalties = 0;
  let flagMode = false;

  function readProgress() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { completed: [], bestScores: {} };
      const stored = JSON.parse(raw);
      if (!stored || typeof stored !== "object" || Array.isArray(stored)) {
        throw new Error("Saved progress has an unexpected format.");
      }
      return {
        completed: Array.isArray(stored.completed) ? stored.completed.filter((id) => typeof id === "string") : [],
        bestScores: stored.bestScores && typeof stored.bestScores === "object" ? stored.bestScores : {}
      };
    } catch {
      storageIssue = "Saved progress could not be read. You can still play, but progress may not persist.";
      return { completed: [], bestScores: {} };
    }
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
    Object.keys(screens).forEach((key) => {
      screens[key].hidden = key !== name;
    });
    window.scrollTo(0, 0);
  }

  function setFeedback(message, state) {
    const paragraph = feedback.querySelector("p");
    paragraph.textContent = message;
    feedback.classList.toggle("is-correct", state === "correct");
    feedback.classList.toggle("is-wrong", state === "wrong");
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
      count.textContent = `${level.bugs.length} hidden bugs`;
      bottom.append(action, count);
      button.append(top, title, description, bottom);
      button.addEventListener("click", () => startLevel(level));
      levelList.append(button);
    });
  }

  function startLevel(level) {
    currentLevel = level;
    foundBugs = new Set();
    pendingReport = null;
    score = 0;
    penalties = 0;
    flagMode = false;

    resetReportPanel();
    document.getElementById("game-case-number").textContent = `CASE ${String(levels.indexOf(level) + 1).padStart(2, "0")}`;
    document.getElementById("game-title").textContent = level.title;
    document.getElementById("game-description").textContent = level.description;
    mockApp.replaceChildren(parseTrustedFragment(level.appHtml));
    initializeTargets();
    updateHud();
    updateMode();
    renderFoundBugs();
    setFeedback("Case loaded. Take a closer look at the app.", "");
    showScreen("game");
    document.getElementById("mock-app").focus({ preventScroll: true });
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
    } else {
      setFeedback("Sign-in submitted. Check whether the app explains what happened.", "");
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
    if (!savedProgress.completed.includes(currentLevel.id)) savedProgress.completed.push(currentLevel.id);
    const best = Number(savedProgress.bestScores[currentLevel.id]) || 0;
    savedProgress.bestScores[currentLevel.id] = Math.max(best, score);
    saveProgress();
    renderLevels();

    const maxScore = currentLevel.bugs.reduce((total, bug) => total + (SEVERITY_POINTS[bug.severity] || 100) + REPORT_COMPLETION_BONUS, 0);
    const ratio = maxScore === 0 ? 0 : score / maxScore;
    const stars = ratio >= 0.85 ? 3 : ratio >= 0.55 ? 2 : 1;
    document.getElementById("complete-description").textContent = stars === 3
      ? "Every defect uncovered. Your attention to detail is top-notch."
      : "You found every bug. A careful second pass can help you earn even more points.";
    if (storageIssue) {
      document.getElementById("complete-description").textContent += ` ${storageIssue}`;
    }
    document.getElementById("final-score").textContent = String(score);
    document.getElementById("final-found").textContent = `${foundBugs.size} / ${currentLevel.bugs.length}`;
    document.getElementById("final-penalties").textContent = String(penalties);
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
    nextButton.hidden = !next;
    nextButton.textContent = next ? `Next case  →` : "Play again";
    nextButton.onclick = () => next ? startLevel(next) : showScreen("levels");
    showScreen("complete");
    document.getElementById("complete-title").focus();
  }

  document.getElementById("start-button").addEventListener("click", () => {
    renderLevels();
    showScreen("levels");
  });
  document.getElementById("back-home").addEventListener("click", () => showScreen("start"));
  document.getElementById("brand-home").addEventListener("click", (event) => {
    event.preventDefault();
    showScreen("start");
  });
  document.getElementById("back-to-levels").addEventListener("click", () => {
    renderLevels();
    showScreen("levels");
  });
  document.getElementById("complete-to-levels").addEventListener("click", () => {
    renderLevels();
    showScreen("levels");
  });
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

  if (levels.length === 0) {
    document.getElementById("start-button").disabled = true;
    setFeedback("No case files are available.", "wrong");
  }
  showStorageIssue();
})();
