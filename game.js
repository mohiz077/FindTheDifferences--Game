/**
 * Find The Differences Game
 * Level Selection & Locking System
 */

// -----------------------------------------------------
// Level Data Structure
// -----------------------------------------------------
const levelData = {
  1: {
    original: "assets/images/level1_original.png",
    modified: "assets/images/level1_modified.png",
    differences: [
      { id: 1, cx: 11, cy: 33 }, // Bulb
      { id: 2, cx: 48, cy: 18 }, // Window
      { id: 3, cx: 83, cy: 62 }, // Table Lamp
    ],
  },
  2: {
    original: "assets/images/level2_original.png",
    modified: "assets/images/level2_modified.png",
    differences: [
      { id: 1, cx: 82, cy: 10 }, // Wall Crack
      { id: 2, cx: 75, cy: 52 }, // Hanging Bag
      { id: 3, cx: 5, cy: 82 }, // Cat Sticker
      { id: 4, cx: 85, cy: 80 }, // Bucket Color
    ],
  },
  3: {
    original: "assets/images/level3_original.png",
    modified: "assets/images/level3_modified.png",
    differences: [
      { id: 1, cx: 15, cy: 18 }, // Hanging Lamps
      { id: 2, cx: 16, cy: 75 }, // Bed/Boy Center
      { id: 3, cx: 50, cy: 78 }, // Round Table
      { id: 4, cx: 72, cy: 76 }, // Red Clock
      { id: 5, cx: 82, cy: 22 }, // Shelf Lights
    ],
  },
};

const MAX_LEVELS = 100;
const ITEMS_PER_PAGE = 10;
let unlockedLevel = 1;
let currentLevel = 1;
let currentPage = 1;

let currentDifferences = [];
let foundDifferences = [];
let totalDifferences = 0;
let lives = 3;

// Sound System
const sounds = {
  bgm: new Audio("assets/sounds/bgm.mp3"),
  ding: new Audio("assets/sounds/ding.mp3"),
  buzz: new Audio("assets/sounds/buzz.mp3"),
  winSound: new Audio("assets/sounds/win.mp3"),
  wrongSound: new Audio("assets/sounds/wrong.mp3"),
  failedSound: new Audio("assets/sounds/failed.mp3"),
};
sounds.bgm.loop = true;

function playSound(type) {
  if (isMuted) return;
  if (type === "bgm") {
    sounds.bgm.play().catch((e) => console.log("BGM play prevented", e));
  } else {
    const sfx = sounds[type];
    sfx.volume = type === "buzz" ? 0.3 : 1.0;
    sfx.currentTime = 0;
    sfx.play().catch((e) => { });
  }
}

// -----------------------------------------------------
// DOM Elements
// -----------------------------------------------------
const screens = {
  start: document.getElementById("start-screen"),
  levelSelect: document.getElementById("level-select-screen"),
  game: document.getElementById("game-screen"),
};

// Start Screen
const btnPlay = document.getElementById("btn-play");

// Level Select Screen
const levelGrid = document.getElementById("level-grid");
const btnBackStart = document.getElementById("btn-back-start");
const btnPrevPage = document.getElementById("btn-prev-page");
const btnNextPage = document.getElementById("btn-next-page");

// Game Screen
const levelTitle = document.getElementById("level-title");
const counterEl = document.getElementById("counter");
const livesEl = document.getElementById("lives-counter");
const messageEl = document.getElementById("game-message");
const messageTextEl = document.getElementById("game-message-text");
const btnNextLevel = document.getElementById("btn-next-level");
const btnTryAgain = document.getElementById("btn-try-again");
const btnBackMenu = document.getElementById("btn-back-menu");
const instructionEl = document.querySelector(".instruction");

const originalImg = document.getElementById("original-image");
const modifiedImg = document.getElementById("modified-image");
const modifiedContainer = document.getElementById("modified-container");

// -----------------------------------------------------
// Screen Management
// -----------------------------------------------------
function showScreen(screenName) {
  Object.values(screens).forEach((screen) => screen.classList.remove("active"));
  screens[screenName].classList.add("active");
}

// -----------------------------------------------------
// Initialization
// -----------------------------------------------------
function init() {
  buildLevelGrid();

  // Start Screen Listeners
  btnPlay.addEventListener("click", () => {
    playSound("bgm");
    currentPage = Math.ceil(unlockedLevel / ITEMS_PER_PAGE);
    if (currentPage < 1) currentPage = 1;
    if (currentPage > Math.ceil(MAX_LEVELS / ITEMS_PER_PAGE))
      currentPage = Math.ceil(MAX_LEVELS / ITEMS_PER_PAGE);
    buildLevelGrid();
    showScreen("levelSelect");
  });

  // Level Select Listeners
  btnPrevPage.addEventListener("click", () => changePage(-1));
  btnNextPage.addEventListener("click", () => changePage(1));

  btnBackStart.addEventListener("click", () => {
    showScreen("start");
  });

  // Game Screen Listeners
  btnBackMenu.addEventListener("click", () => {
    showScreen("levelSelect");
  });

  btnNextLevel.addEventListener("click", () => {
    // Only load the level select again, which feels natural
    showScreen("levelSelect");
  });

  if (btnTryAgain) {
    btnTryAgain.addEventListener("click", () => {
      loadLevel(currentLevel);
    });
  }

  // Interactive Game Board
  modifiedContainer.addEventListener("click", handleGameClick);
  modifiedContainer.addEventListener("touchstart", (e) => {
    if (e.cancelable) {
      e.preventDefault();
    }
    if (e.touches && e.touches.length > 0) {
      handleGameClick(e.touches[0]);
    }
  }, { passive: false });
}

// -----------------------------------------------------
// Level Grid & Pagination
// -----------------------------------------------------
function changePage(delta) {
  const totalPages = Math.ceil(MAX_LEVELS / ITEMS_PER_PAGE);
  const newPage = currentPage + delta;

  if (newPage >= 1 && newPage <= totalPages) {
    const slideOutOffset = delta > 0 ? "-20px" : "20px";
    const slideInOffset = delta > 0 ? "20px" : "-20px";

    // Fade out
    levelGrid.style.transition = "opacity 0.3s ease, transform 0.3s ease";
    levelGrid.style.opacity = "0";
    levelGrid.style.transform = `translateX(${slideOutOffset})`;

    setTimeout(() => {
      currentPage = newPage;
      buildLevelGrid();

      // Reset position to other side without transition
      levelGrid.style.transition = "none";
      levelGrid.style.transform = `translateX(${slideInOffset})`;

      // Force reflow
      void levelGrid.offsetWidth;

      // Animate in
      levelGrid.style.transition = "opacity 0.3s ease, transform 0.3s ease";
      levelGrid.style.opacity = "1";
      levelGrid.style.transform = "translateX(0)";
    }, 300);
  }
}

function buildLevelGrid() {
  levelGrid.innerHTML = "";

  const startLevel = (currentPage - 1) * ITEMS_PER_PAGE + 1;
  const endLevel = Math.min(startLevel + ITEMS_PER_PAGE - 1, MAX_LEVELS);

  for (let i = startLevel; i <= endLevel; i++) {
    const btn = document.createElement("button");
    btn.classList.add("btn", "level-btn");

    if (i < unlockedLevel && i <= 3) {
      btn.classList.add("completed");
      btn.innerHTML = `<svg class="icon-check" viewBox="0 0 24 24" width="36" height="36"><path d="M20 6L9 17l-5-5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    } else if (i === unlockedLevel && i <= 3) {
      btn.classList.add("current");
      btn.innerHTML = `<span>${i}</span>`;
    } else {
      btn.classList.add("locked");
      btn.disabled = true;
      btn.innerHTML = `<span>${i}</span>
      <span class="level-icon">
        <svg class="silver-lock" viewBox="0 0 24 24" width="18" height="18">
          <rect x="5" y="10" width="14" height="11" rx="2" class="lock-body" stroke-width="1.5"/>
          <path d="M8 10V6C8 3.79 9.79 2 12 2C14.21 2 16 3.79 16 6V10" fill="none" class="lock-shackle" stroke-width="2.5" stroke-linecap="round"/>
          <circle cx="12" cy="15" r="1.5" fill="#0f172a"/>
        </svg>
      </span>`;
    }

    btn.addEventListener("click", () => {
      if (i <= 3) {
        loadLevel(i);
      }
    });

    levelGrid.appendChild(btn);
  }

  btnPrevPage.disabled = currentPage === 1;
  btnNextPage.disabled = currentPage === Math.ceil(MAX_LEVELS / ITEMS_PER_PAGE);
}

// -----------------------------------------------------
// Game Logic
// -----------------------------------------------------
function loadLevel(levelNum) {
  currentLevel = levelNum;
  const data = levelData[levelNum];

  // Reset State
  foundDifferences = [];
  currentDifferences = data.differences;
  totalDifferences = currentDifferences.length;
  lives = 3;

  // Update DOM
  levelTitle.textContent = `Level ${levelNum}`;
  originalImg.src = data.original;
  modifiedImg.src = data.modified;

  // Clear previous markers
  const markers = modifiedContainer.querySelectorAll(".difference-marker");
  markers.forEach((m) => m.remove());

  updateGameUI();

  // Reset End Game visuals
  messageEl.classList.remove("show", "game-over");
  modifiedImg.style.cursor = "crosshair";
  if (instructionEl) instructionEl.style.display = "block";

  showScreen("game");
}

function handleGameClick(event) {
  if (foundDifferences.length >= totalDifferences) return;

  const rect = modifiedImg.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const y = event.clientY - rect.top;

  if (x < 0 || y < 0 || x > rect.width || y > rect.height) return;

  const xPct = (x / rect.width) * 100;
  const yPct = (y / rect.height) * 100;

  checkZoneClick(xPct, yPct, x, y);
}

function checkZoneClick(xPct, yPct, absoluteX, absoluteY) {
  let hit = false;
  const RADIUS_PCT = 18; // Greatly expanded 18% euclidean radius to heavily embrace entire objects

  for (const diff of currentDifferences) {
    if (foundDifferences.includes(diff.id)) continue;

    // Euclidean distance checking representing a geometric circle overlay
    const dist = Math.hypot(xPct - diff.cx, yPct - diff.cy);

    if (dist <= RADIUS_PCT) {
      handleDifferenceFound(diff);
      playSound("ding");
      hit = true;
      break;
    }
  }

  if (!hit) {
    showIncorrectFeedback(absoluteX, absoluteY);
    lives--;
    updateGameUI();
    if (lives <= 0) {
      handleGameOver();
    }
  }
}

function handleDifferenceFound(diff) {
  foundDifferences.push(diff.id);

  highlightZone(diff, modifiedContainer);
  updateGameUI();

  if (foundDifferences.length === totalDifferences) {
    handleLevelComplete();
  }
}

function updateGameUI() {
  counterEl.textContent = `${foundDifferences.length} / ${totalDifferences}`;
  if (livesEl) {
    livesEl.textContent = "❤️".repeat(lives) + "🖤".repeat(3 - lives);
  }
}

function handleGameOver() {
  playSound("failedSound");
  modifiedImg.style.cursor = "default";
  if (instructionEl) instructionEl.style.display = "none";

  messageTextEl.textContent = "Game Over! 💔";
  messageTextEl.style.color = "#ef4444";

  btnNextLevel.style.display = "none";
  if (btnTryAgain) btnTryAgain.style.display = "inline-block";

  messageEl.classList.add("game-over", "show");

  // Disable further clicks
  currentDifferences = [];
}

function handleLevelComplete() {
  playSound("winSound");
  modifiedImg.style.cursor = "default";
  if (instructionEl) instructionEl.style.display = "none";

  // Unlock next level if applicable
  if (currentLevel === unlockedLevel && currentLevel < 3) {
    unlockedLevel++;
    buildLevelGrid(); // Refresh grid to unlock button
  }

  // Determine message
  messageTextEl.textContent = "Level Complete! 🎉";
  messageTextEl.style.color = "var(--success-color)";
  btnNextLevel.style.display = "inline-block";
  if (btnTryAgain) btnTryAgain.style.display = "none";

  messageEl.classList.add("show");
  launchConfetti();
}

function launchConfetti() {
  const colors = [
    "#f8fafc",
    "#38bdf8",
    "#818cf8",
    "#c084fc",
    "#f472b6",
    "#fb7185",
    "#10b981",
  ];
  for (let i = 0; i < 80; i++) {
    const confetti = document.createElement("div");
    confetti.classList.add("confetti");
    confetti.style.left = Math.random() * 100 + "vw";
    confetti.style.backgroundColor =
      colors[Math.floor(Math.random() * colors.length)];
    confetti.style.animationDuration = Math.random() * 3 + 2 + "s";
    confetti.style.transform = `translateX(${Math.random() * 100 - 50}px)`;
    document.body.appendChild(confetti);

    setTimeout(() => {
      if (confetti.parentNode) confetti.parentNode.removeChild(confetti);
    }, 4000);
  }
}

// -----------------------------------------------------
// Visual Validation Feedback
// -----------------------------------------------------
// Correct: Render circle at exact predefined center point matching the underlying diff center
function highlightZone(diff, container) {
  const marker = document.createElement("div");
  marker.classList.add("difference-marker");
  marker.style.position = "absolute";

  // Explicitly forced at predefined center coordinate percentages to remain perfectly planted visually
  marker.style.left = `${diff.cx}%`;
  marker.style.top = `${diff.cy}%`;

  marker.style.width = "120px";
  marker.style.height = "120px";
  marker.style.border = "4px solid #10b981";
  marker.style.borderRadius = "50%";
  marker.style.transform = "translate(-50%, -50%)";
  marker.style.pointerEvents = "none";
  marker.style.boxShadow = "0 0 10px rgba(16, 185, 129, 0.5)";
  marker.style.zIndex = "10";

  container.appendChild(marker);
}

// Incorrect: Brief Red 'X' safely evaluated to direct relative DOM location hit
function showIncorrectFeedback(renderedX, renderedY) {
  playSound("wrongSound");
  const errorMarker = document.createElement("div");

  errorMarker.style.position = "absolute";
  errorMarker.style.left = `${renderedX}px`;
  errorMarker.style.top = `${renderedY}px`;
  errorMarker.style.width = "40px";
  errorMarker.style.height = "40px";
  errorMarker.style.transform = "translate(-50%, -50%) scale(0.8)";
  errorMarker.style.color = "#ef4444";
  errorMarker.style.fontSize = "36px";
  errorMarker.style.fontWeight = "bold";
  errorMarker.style.display = "flex";
  errorMarker.style.alignItems = "center";
  errorMarker.style.justifyContent = "center";
  errorMarker.textContent = "✗";
  errorMarker.style.pointerEvents = "none";
  errorMarker.style.transition = "opacity 0.4s ease, transform 0.4s ease";
  errorMarker.style.textShadow = "0 0 10px rgba(239, 68, 68, 0.8)";
  errorMarker.style.zIndex = "100";

  modifiedContainer.appendChild(errorMarker);

  requestAnimationFrame(() => {
    errorMarker.style.transform = "translate(-50%, -50%) scale(1.5)";
    errorMarker.style.opacity = "0";
  });

  setTimeout(() => {
    if (modifiedContainer.contains(errorMarker)) {
      errorMarker.remove();
    }
  }, 400);
}

// Bootstrapper kick-off
init();

/* -----------------------------------------------------
   UI Interactions & Theme Handling
----------------------------------------------------- */
const themeBtn = document.getElementById("btn-theme-toggle");
const muteBtn = document.getElementById("btn-mute-toggle");
const themeOverlay = document.getElementById("theme-overlay");

let isDark = true; // :root defaults to deep space dark layout
if (themeBtn && themeOverlay) {
  themeBtn.addEventListener("click", () => {
    isDark = !isDark;

    // Get target coordinate for overlay clip-path origin
    const rect = themeBtn.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;

    themeOverlay.style.transition = "none";
    themeOverlay.style.clipPath = `circle(0px at ${x}px ${y}px)`;
    themeOverlay.style.background = isDark ? "#0f172a" : "#f8fafc";

    // Animate to full screen
    requestAnimationFrame(() => {
      themeOverlay.style.transition =
        "clip-path 0.7s cubic-bezier(0.645, 0.045, 0.355, 1)";
      themeOverlay.style.clipPath = `circle(150vw at ${x}px ${y}px)`;
    });

    // Swap actual theme underneath right before masking drops
    setTimeout(() => {
      document.documentElement.setAttribute(
        "data-theme",
        isDark ? "dark" : "light",
      );
      themeBtn.textContent = isDark ? "☀️" : "🌙";

      themeOverlay.style.transition = "none";
      themeOverlay.style.clipPath = `circle(0px at ${x}px ${y}px)`;
    }, 700);
  });
}

let isMuted = false;
if (muteBtn) {
  muteBtn.addEventListener("click", () => {
    isMuted = !isMuted;
    muteBtn.textContent = isMuted ? "🔇" : "🔊";
    if (isMuted) {
      Object.values(sounds).forEach((s) => s.pause());
    } else {
      if (!screens.start.classList.contains("active")) {
        sounds.bgm.play().catch((e) => { });
      }
    }
  });
}

function initAudio() {
  sounds.bgm.play().catch((e) => console.log("BGM play prevented", e));
}

const audioHint = document.createElement("p");
audioHint.textContent = "";
audioHint.classList.add("audio-hint");
screens.start.appendChild(audioHint);

function handleFirstInteraction() {
  if (!isMuted) {
    initAudio();
  }
  if (audioHint && audioHint.parentNode) {
    audioHint.style.opacity = "0";
  }
  window.removeEventListener("click", handleFirstInteraction);
  window.removeEventListener("touchstart", handleFirstInteraction);
}

window.addEventListener("click", handleFirstInteraction);
window.addEventListener("touchstart", handleFirstInteraction, { passive: true });

// JavaScript Mouse-Tracking Pupil logic successfully cleaned away into CSS CSS-keyframes
