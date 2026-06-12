/* ==========================================================================
   AI Architect Roadmap Tracker (app.js - Gamified V2)
   Logic: Sound Synthesis, Fullscreen takeovers, Nuclear Strikes, Mascot Chaos
   ========================================================================== */

// Storage Keys
const STORAGE_KEY = 'ai_architect_roadmap_progress_gamified_v2';
const THEME_KEY = 'ai_architect_theme';
const SCROLL_KEY = 'ai_architect_last_scroll';
const STREAK_KEY = 'ai_architect_streak';
const STREAK_DATE_KEY = 'ai_architect_streak_date';
const AURA_KEY = 'ai_architect_aura';
const LEVEL_KEY = 'ai_architect_level';

// State Variables
let progressState = {};
let phaseCompletes = {};
let totalCheckedCounter = 0;
let johnPorkInterval = null;
let activeTheme = 'dark';
let auraPoints = 0;
let level = 1;
let lastScrolledPhase = '';
let activeTakeover = false; // block checks while takeover is rendering
let completedTaskIds = new Set();
let completedTaskCount = 0;
let phaseProgressCache = new Map();
let mascotChaosTimer = null;
let mascotSpeakTimer = null;
let nuclearAutoCloseTimer = null;
let finalEventTimers = null;
let uncheckCombo = 0;
let roastCloseTimer = null;

// Web Audio API Synthesis Engine
let audioCtx = null;
function getAudioContext() {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playTone(freq, type, duration, delay = 0) {
  try {
    const ctx = getAudioContext();
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + delay);
    
    gainNode.gain.setValueAtTime(0.12, ctx.currentTime + delay);
    gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
    
    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    
    osc.start(ctx.currentTime + delay);
    osc.stop(ctx.currentTime + delay + duration);
  } catch (e) {}
}

function runCelebrationConfetti(durationMs, particleCount = 3) {
  const endTime = performance.now() + durationMs;

  function burst() {
    if (!fireConfetti || document.hidden || performance.now() >= endTime) return;

    fireConfetti({ particleCount, angle: 60, spread: 55, origin: { x: 0 } });
    fireConfetti({ particleCount, angle: 120, spread: 55, origin: { x: 1 } });
    setTimeout(burst, 70);
  }

  burst();
}

const sounds = {
  check: () => {
    playTone(523.25, 'sine', 0.1, 0);     // C5
    playTone(659.25, 'sine', 0.1, 0.05);  // E5
    playTone(784.00, 'sine', 0.18, 0.1);  // G5
  },
  levelUp: () => {
    const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 784.00, 1046.50];
    notes.forEach((f, i) => {
      playTone(f, 'triangle', 0.25, i * 0.08);
    });
  },
  victory: () => {
    const victoryNotes = [523.25, 523.25, 523.25, 523.25, 659.25, 592.00, 784.00, 1046.50];
    victoryNotes.forEach((f, i) => {
      playTone(f, 'sine', 0.35, i * 0.12);
    });
  },
  quizCorrect: () => {
    playTone(880, 'sine', 0.1, 0);
    playTone(1320, 'sine', 0.2, 0.06);
  },
  quizWrong: () => {
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(180, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(90, ctx.currentTime + 0.3);
      gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.3);
    } catch (e) {}
  },
  porkCalling: () => {
    playTone(380, 'square', 0.15, 0);
    playTone(420, 'square', 0.15, 0.05);
    playTone(380, 'square', 0.15, 0.2);
    playTone(420, 'square', 0.15, 0.25);
  },
  boo: () => {
    playTone(180, 'triangle', 0.4, 0);
    playTone(150, 'triangle', 0.4, 0.1);
    playTone(110, 'sawtooth', 0.5, 0.2);
  },
  buzzer: () => {
    playTone(170, 'square', 0.45, 0);
    playTone(120, 'sawtooth', 0.55, 0.12);
    playTone(85, 'square', 0.65, 0.28);
  },
  siren: () => {
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(300, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 0.8);
      osc.frequency.linearRampToValueAtTime(300, ctx.currentTime + 1.6);
      osc.frequency.linearRampToValueAtTime(800, ctx.currentTime + 2.4);
      osc.frequency.linearRampToValueAtTime(300, ctx.currentTime + 3.2);
      gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 3.2);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 3.2);
    } catch (e) {}
  },
  explosion: () => {
    try {
      const ctx = getAudioContext();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(120, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(30, ctx.currentTime + 0.8);
      gainNode.gain.setValueAtTime(0.25, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.8);
    } catch (e) {}
  }
};

// Mascot Advice Warnings
const mascotTips = [
  "Bro learns AsyncIO faster than Ohio can collapse. Keep cooking!",
  "Generators are just memory-efficient magic. Yield is built different.",
  "Cross-encoders in reranking are literally built different. Full query attention!",
  "Tung Tung recommends reviewing yesterday's notes to keep your streak alive.",
  "Cappuccino Assassino is typing out gRPC Protobuf definitions right now.",
  "Quandale Dingle just pushed directly to main. Don't be like Dingle.",
  "Tralalero Tralala dance matches the rhythm of a balanced binary search tree.",
  "Skibidi Toilet is analyzing your database query indexing plans. EXPLAIN is your friend.",
  "Gigachad doesn't use stackoverflow, he reads raw CPython C source code.",
  "Ohio Boss says: Docker Compose makes multi-container scaling look like child's play."
];

// Ohio Exam Quiz Database
const quizDatabase = [
  {
    q: "What does the self-attention mechanism in Transformers accomplish?",
    opts: [
      "It checks if your model is a certified Sigma.",
      "It computes context-weighted vector representations by checking Queries, Keys, and Values.",
      "It redirects your search vector databases to Ohio.",
      "It dials John Pork's direct hotline."
    ],
    ans: 1
  },
  {
    q: "What is the primary benefit of Redis in a FastAPI deployment?",
    opts: [
      "It allows you to bypass network errors in Ohio.",
      "It caches expensive operations/model responses in memory to lower response latency.",
      "It plays Tralalero dance music to your async tasks.",
      "It feeds the Bombardiro Crocodilo on server start."
    ],
    ans: 1
  },
  {
    q: "What is QLoRA?",
    opts: [
      "Quantized Low-Rank Adaptation, allowing 4-bit weight fine-tuning of large models.",
      "A specific coffee formulation crafted by Ballerina Cappuccina.",
      "A local database used by the Skibidi toilet.",
      "A GCP Cloud Run autoscaler model."
    ],
    ans: 0
  },
  {
    q: "Why are generators (yield) preferred for reading large log files in Python?",
    opts: [
      "They boost your total Aura to level 5000 instantly.",
      "They stream chunks lazily, avoiding full-file RAM overflows.",
      "They run synchronous threads inside the asyncio loop.",
      "They invite Quandale Dingle to parse strings."
    ],
    ans: 1
  },
  {
    q: "What happens when you block Python's AsyncIO Event Loop with time.sleep()?",
    opts: [
      "The event loop splits into parallel multi-processes.",
      "All concurrent asynchronous tasks stall because the single thread is blocked.",
      "Gigachad logs in and resolves your GIL block.",
      "Your network connections automatically fall back to REST."
    ],
    ans: 1
  },
  {
    q: "What is BM25 in RAG architectures?",
    opts: [
      "A sparse lexical retrieval algorithm measuring word frequencies across documents.",
      "The registration number of the Ohio Boss's car.",
      "A vector index algorithm used in neo4j graphs.",
      "A specialized GCP Vertex AI training image."
    ],
    ans: 0
  },
  {
    q: "What does a Cross-Encoder do in document retrieval?",
    opts: [
      "Computes complete query-document cross-attention to output a precise similarity score.",
      "Transfers document variables to Redis.",
      "Runs Docker setups on Kubernetes clusters.",
      "Validates gRPC Protobuf payloads on streaming inputs."
    ],
    ans: 0
  },
  {
    q: "What is the CAP Theorem in distributed databases?",
    opts: [
      "You cannot have Consistency, Availability, and Partition Tolerance at the same time.",
      "Toilets in Ohio must always remain sigma and consistent.",
      "The CPU, RAM, and GPU capacities must balance.",
      "A standard GCP IAM security certificate."
    ],
    ans: 0
  },
  {
    q: "What is the purpose of Kubernetes HPA?",
    opts: [
      "Stands for High-Performance Aura.",
      "Horizontally scales the number of Pods based on CPU or memory thresholds.",
      "Validates gRPC Protobuf payloads.",
      "Optimizes hyperparameter search spaces."
    ],
    ans: 1
  },
  {
    q: "What does Direct Preference Optimization (DPO) do in LLM training?",
    opts: [
      "Aligns model outputs to human preference data without complex RLHF reward loops.",
      "Quantizes model weights to 4-bit sizes.",
      "Initializes custom transformers inside Scikit-learn pipelines.",
      "Distributes inference requests across vLLM engines."
    ],
    ans: 0
  }
];

// Phase Completions descriptions
const phaseCelebrations = {
  0: { title: "ESCAPED OHIO 🚪", desc: "CS Foundations complete! You are no longer an Ohio NPC. Your Big-O models are optimized." },
  1: { title: "CERTIFIED SIGMA 🐍", desc: "Python Mastery achieved! Core internals, memory managers, and async Event loops obey your calls." },
  2: { title: "TOILET SCIENTIST 🚽", desc: "ML Foundations conquered! Regression, boosting trees, and PCA segmentations are under control." },
  3: { title: "TRALALERO SCHOLAR 🎩", desc: "Math structures solved! Bayes rule gradients and matrices transformations unlocked." },
  4: { title: "TUNG TUNG DISCIPLE 🌅", desc: "Deep Learning completed! Custom neural nets and PyTorch backprops are running." },
  5: { title: "ATTENTION COMMANDER 👁️", desc: "Transformers fine-tuned! LoRA and attention vectors successfully aligned." },
  6: { title: "BACKEND OVERLORD 🚀", desc: "THE BIGGEST GAP IN THE MAP CLOSED! Concurrency, FastAPI, SQL transactions, and Kafka event queues are fully functional." },
  7: { title: "RAG GOBLIN 👺", desc: "Retrieval complete! GraphRAG, vector databases, and semantic routing deployed." },
  8: { title: "INFERENCE EMPEROR ⚡", desc: "Inference systems optimized. KV Caches, speculative decoding, and vLLM Continuous batching are live." },
  9: { title: "MLOPS VETERAN 🐳", desc: "Dockerized, orchestrated via Kubernetes, and GCP Vertices deployed. Infrastructure is robust." },
  10: { title: "CTO OF SKIBIDI INDUSTRIES 👑", desc: "SENIOR ARCHITECT STATUS ACHIEVED! LangGraph multi-agent networks, system design patterns, and CAP selections solved." }
};

const roastWarnings = [
  "TRAITOR DETECTED",
  "KNOWLEDGE HAS LEFT THE CHAT",
  "SIGMA STATUS REVOKED",
  "SKILL ISSUE CONFIRMED",
  "OHIO BEHAVIOR DETECTED",
  "AURA COLLAPSE IN PROGRESS"
];

const roastReports = [
  { title: "EMERGENCY ALERT", copy: "This user voluntarily forgot Python.\nScientists are investigating." },
  { title: "BREAKING NEWS", copy: "Local engineer loses battle against a checkbox.\nWitnesses disappointed." },
  { title: "TUNG TUNG TUNG SAHUR REPORT", copy: "Sahur looked at your progress.\nSahur walked away." },
  { title: "SKIBIDI COURT VERDICT", copy: "After reviewing the evidence, the court has concluded:\nSkill Issue." },
  { title: "OHIO UNIVERSITY UPDATE", copy: "Your degree has been downgraded.\nCurrent qualification: Professional Tutorial Watcher." },
  { title: "RAG ENGINEERING LICENSE REVOKED", copy: "Reason:\nCouldn't commit to one checkbox." },
  { title: "MEMORY LEAK DETECTED", copy: "Knowledge unexpectedly disappeared.\nGarbage collector refuses responsibility." }
];

const extremeRoasts = [
  { title: "FBI OPEN UP", copy: "We received reports of educational sabotage." },
  { title: "NASA ALERT", copy: "A massive drop in intelligence has been detected." },
  { title: "WORLDWIDE NEWS", copy: "A completed topic was unchecked.\nEconomists predict recession." },
  { title: "AI ARCHITECT STATUS REMOVED", copy: "Current rank:\nIntern of Ohio." },
  { title: "CHATGPT IS DISAPPOINTED", copy: "Even the garbage collector had more commitment." }
];

const roastCharacters = [
  { avatar: "🚽", name: "Skibidi Toilet", quote: "Bro learned it and then refunded the knowledge." },
  { avatar: "🥁", name: "Tung Tung Sahur", quote: "I woke up at 4AM for this?" },
  { avatar: "🐊", name: "Bombardiro Crocodilo", quote: "Even my bombs are more consistent." },
  { avatar: "🎩", name: "Tralalero Tralala", quote: "Imagine losing progress intentionally." },
  { avatar: "🗿", name: "Gigachad", quote: "I would never uncheck that." }
];

const roastStats = [
  ["Days since last bad decision", "0"],
  ["Consistency", "Under Investigation"],
  ["Motivation", "404 Not Found"],
  ["Discipline", "Connection Timed Out"],
  ["Aura", "Bankrupt"]
];

const roastVoiceLines = [
  "Bro rage quit a checkbox.",
  "You were literally winning.",
  "The checkbox believed in you.",
  "Your progress bar is crying.",
  "Even Stack Overflow can't help this one.",
  "That's one way to optimize backwards.",
  "Achievement unlocked: Self-Sabotage."
];

const auraMockery = ["SIGMA DOWNGRADE", "KNOWLEDGE EVICTED", "XP REFUND ISSUED"];

// DOM Elements
const loadingScreen = document.getElementById('loading-screen');
const loadingMsg = document.getElementById('loading-msg');
const themeToggleBtn = document.getElementById('theme-toggle');
const sidebarNav = document.getElementById('sidebar-nav');
const globalProgressBar = document.getElementById('global-progress-bar');
const globalCountText = document.getElementById('global-count');
const streakValText = document.getElementById('streak-val');
const streakTitleText = document.getElementById('streak-title');
const resumeBanner = document.getElementById('resume-banner');
const resumeBtn = document.getElementById('resume-btn');
const celebrationOverlay = document.getElementById('celebration-overlay');
const celebrationTitle = document.getElementById('celebration-title');
const celebrationSubtitle = document.getElementById('celebration-subtitle');
const nukePhaseName = document.getElementById('nuke-phase-name');
const mascot = document.getElementById('mascot');
const mascotBubble = document.getElementById('mascot-bubble');
const levelUpModal = document.getElementById('level-up-modal');
const levelUpNumText = document.getElementById('level-up-num');
const levelUpRankText = document.getElementById('level-up-rank');
const johnPorkModal = document.getElementById('john-pork-modal');
const quizModal = document.getElementById('quiz-modal');
const quizQuestionText = document.getElementById('quiz-question');
const quizOptionsBox = document.getElementById('quiz-options');
const quizFeedbackText = document.getElementById('quiz-feedback');
const auraTotalText = document.getElementById('aura-total');
const auraRankText = document.getElementById('aura-rank');
const auraLevelText = document.getElementById('aura-level');
const phasesContainer = document.getElementById('phases-container');
const phaseCards = Array.from(document.querySelectorAll('section.phase-card'));
const taskCheckboxes = Array.from(document.querySelectorAll('.task-item input[type="checkbox"]'));
const phaseCheckboxes = new Map(
  phaseCards.map(phase => [
    phase,
    Array.from(phase.querySelectorAll('.task-item input[type="checkbox"]'))
  ])
);
const celebrationCanvas = document.createElement('canvas');
celebrationCanvas.className = 'celebration-canvas';
document.body.appendChild(celebrationCanvas);
const fireConfetti = typeof window.confetti === 'function'
  ? window.confetti.create(celebrationCanvas, { resize: true, useWorker: true })
  : null;

// V2 Event Overlay Elements
const takeoverLayer = document.getElementById('brainrot-takeover-layer');
const skibidiScreen = document.getElementById('takeover-skibidi');
const sahurScreen = document.getElementById('takeover-sahur');
const tralaleroScreen = document.getElementById('takeover-tralalero');
const crocodiloScreen = document.getElementById('takeover-crocodilo');
const nuclearScreen = document.getElementById('takeover-nuclear');
const finalScreen = document.getElementById('takeover-final');
const nuclearContinueBtn = document.getElementById('nuclear-continue-btn');
const finalContinueBtn = document.getElementById('final-continue-btn');

const crocPlane = document.getElementById('croc-plane');
const bombDropZone = document.getElementById('bomb-drop-zone');

// V2 Punishment Screen Elements
const punishBoo = document.getElementById('punish-boo');
const punishSkill = document.getElementById('punish-skill');
const punishSahur = document.getElementById('punish-sahur');
const punishRegression = document.getElementById('punish-regression');
const punishTraitor = document.getElementById('punish-traitor');
const punishBankruptcy = document.getElementById('punish-bankruptcy');
const roastTribunal = document.getElementById('roast-tribunal');
const roastAlertLabel = document.getElementById('roast-alert-label');
const roastWarning = document.getElementById('roast-warning');
const roastReportTitle = document.getElementById('roast-report-title');
const roastReportCopy = document.getElementById('roast-report-copy');
const roastCharacterAvatar = document.getElementById('roast-character-avatar');
const roastCharacterName = document.getElementById('roast-character-name');
const roastCharacterQuote = document.getElementById('roast-character-quote');
const roastAuraLoss = document.getElementById('roast-aura-loss');
const roastStatLabel = document.getElementById('roast-stat-label');
const roastStatValue = document.getElementById('roast-stat-value');
const roastCombo = document.getElementById('roast-combo');
const roastVoiceLine = document.getElementById('roast-voice-line');
const roastDismissBtn = document.getElementById('roast-dismiss-btn');

// 1. Initial Launch
document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.hash) {
    document.body.classList.add('virtualize-phases');
  }

  initLoadingScreen();
  initTheme();
  loadProgress();
  initSidebar();
  updateProgress(true);
  initEventListeners();
  initScrollSpy();
  initStreak();
  initKonamiCode();
  checkScrollRestore();
  restoreHashTarget();
  
  // Start mascot chaos clock
  startMascotChaosClock();
  startMascotSpeechClock();
});

function restoreHashTarget() {
  if (!window.location.hash) return;

  const target = document.getElementById(window.location.hash.slice(1));
  if (!target) return;

  window.addEventListener('load', () => {
    const previousScrollBehavior = document.documentElement.style.scrollBehavior;
    document.documentElement.style.scrollBehavior = 'auto';
    target.scrollIntoView({ block: 'start', behavior: 'auto' });

    requestAnimationFrame(() => {
      document.documentElement.style.scrollBehavior = previousScrollBehavior;
    });
  }, { once: true });
}

function initLoadingScreen() {
  const messages = [
    "Summoning Tralalero...",
    "Generating Sigma Energy...",
    "Consulting Ancient Skibidi Wisdom...",
    "Locating Brain Cells...",
    "Calculating Aura..."
  ];
  let msgIdx = 0;
  
  const msgInterval = setInterval(() => {
    msgIdx = (msgIdx + 1) % messages.length;
    loadingMsg.textContent = messages[msgIdx];
  }, 600);
  
  setTimeout(() => {
    clearInterval(msgInterval);
    loadingScreen.style.opacity = '0';
    setTimeout(() => {
      loadingScreen.style.display = 'none';
      triggerMascotSpeak("Loading complete, Sigma! Conquering Ohio now.");
    }, 500);
  }, 2500);
}

// 2. Theme Managers
function initTheme() {
  activeTheme = localStorage.getItem(THEME_KEY) || 'dark';
  document.documentElement.setAttribute('data-theme', activeTheme);
}

function toggleTheme() {
  activeTheme = activeTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', activeTheme);
  localStorage.setItem(THEME_KEY, activeTheme);
}

// 3. Load Progress
function loadProgress() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    progressState = saved ? JSON.parse(saved) : {};
    
    auraPoints = parseInt(localStorage.getItem(AURA_KEY) || '0');
    level = parseInt(localStorage.getItem(LEVEL_KEY) || '1');
  } catch (e) {
    console.error("Failed to load progress states", e);
    progressState = {};
    auraPoints = 0;
    level = 1;
  }
  
  completedTaskIds.clear();
  taskCheckboxes.forEach(checkbox => {
    if (progressState[checkbox.dataset.id]) {
      checkbox.checked = true;
      completedTaskIds.add(checkbox.dataset.id);
    }
  });
}

// 4. Save Progress
function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progressState));
  localStorage.setItem(AURA_KEY, auraPoints.toString());
  localStorage.setItem(LEVEL_KEY, level.toString());
}

function updateTaskProgressState(checkbox) {
  progressState[checkbox.dataset.id] = checkbox.checked;

  if (checkbox.checked) {
    completedTaskIds.add(checkbox.dataset.id);
  } else {
    completedTaskIds.delete(checkbox.dataset.id);
  }
}

// 5. Dynamic Left Sidebar
function initSidebar() {
  sidebarNav.innerHTML = '';
  phaseCards.forEach(phase => {
    const id = phase.id;
    const index = phase.dataset.phaseIndex;
    const titleEl = phase.querySelector('h2');
    const title = titleEl ? titleEl.textContent : `Phase ${index}`;
    
    const navItem = document.createElement('a');
    navItem.className = 'nav-item';
    navItem.id = `nav-${id}`;
    navItem.href = `#${id}`;
    
    navItem.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById(id).scrollIntoView({ behavior: 'smooth', block: 'start' });
      localStorage.setItem(SCROLL_KEY, id);
    });

    const metaDiv = document.createElement('div');
    metaDiv.className = 'nav-item-meta';
    
    const numSpan = document.createElement('span');
    numSpan.className = 'nav-item-num';
    numSpan.textContent = `P.${index}`;
    
    const titleSpan = document.createElement('span');
    titleSpan.className = 'nav-item-title';
    titleSpan.textContent = title;
    
    metaDiv.appendChild(numSpan);
    metaDiv.appendChild(titleSpan);
    
    const badgeSpan = document.createElement('span');
    badgeSpan.className = 'nav-progress-badge';
    badgeSpan.id = `badge-${id}`;
    badgeSpan.textContent = '0%';
    
    navItem.appendChild(metaDiv);
    navItem.appendChild(badgeSpan);
    sidebarNav.appendChild(navItem);
  });
}

// 6. Stats & Aura Calculations
function getAuraRank(aura) {
  if (aura < 100) return "NPC";
  if (aura < 250) return "Ohio Citizen";
  if (aura < 500) return "Skibidi Intern";
  if (aura < 800) return "Sigma Apprentice";
  if (aura < 1200) return "Aura Farmer";
  if (aura < 1800) return "Brainrot Engineer";
  if (aura < 2500) return "Skibidi Architect";
  if (aura < 3500) return "Tralalero Master";
  if (aura < 5000) return "Ohio Overlord";
  return "AI Emperor";
}

function checkLevelUp(oldAura, newAura) {
  const oldLvl = Math.floor(Math.sqrt(oldAura / 100)) + 1;
  const newLvl = Math.floor(Math.sqrt(newAura / 100)) + 1;
  
  if (newLvl > oldLvl) {
    level = newLvl;
    triggerLevelUp(newLvl);
  }
}

function updatePhaseProgress(phase, isInitialLoad) {
    const id = phase.id;
    const phaseIndex = phase.dataset.phaseIndex;
    const checkboxes = phaseCheckboxes.get(phase);
    const phaseTotal = checkboxes.length;
    let phaseCompleted = 0;
    
    checkboxes.forEach(checkbox => {
      if (checkbox.checked) {
        phaseCompleted++;
      }
    });

    const previousCompleted = phaseProgressCache.get(phase)?.completed || 0;
    completedTaskCount += phaseCompleted - previousCompleted;
    phaseProgressCache.set(phase, { completed: phaseCompleted, total: phaseTotal });
    
    const phasePercent = phaseTotal > 0 ? Math.round((phaseCompleted / phaseTotal) * 100) : 0;
    
    const metricCircle = phase.querySelector('.metric-circle');
    const percentageText = phase.querySelector('.percentage-text');
    if (metricCircle && percentageText) {
      metricCircle.style.background = `conic-gradient(var(--accent) ${phasePercent * 3.6}deg, var(--border-color) 0deg)`;
      percentageText.textContent = `${phasePercent}%`;
    }
    
    const sidebarBadge = document.getElementById(`badge-${id}`);
    const sidebarNavItem = document.getElementById(`nav-${id}`);
    if (sidebarBadge) {
      sidebarBadge.textContent = `${phasePercent}%`;
    }
    if (sidebarNavItem) {
      if (phasePercent === 100) {
        sidebarNavItem.classList.add('completed');
        sidebarNavItem.classList.remove('in-progress');
      } else if (phasePercent > 0) {
        sidebarNavItem.classList.add('in-progress');
        sidebarNavItem.classList.remove('completed');
      } else {
        sidebarNavItem.classList.remove('completed', 'in-progress');
      }
    }
    
    // Check Phase Completion Achievements
    if (!isInitialLoad && phasePercent === 100 && !phaseCompletes[phaseIndex]) {
      phaseCompletes[phaseIndex] = true;
      triggerNuclearStrike(phaseIndex, phase.querySelector('h2').textContent);
    } else if (phasePercent < 100) {
      phaseCompletes[phaseIndex] = false;
    }
    
    if (isInitialLoad && phasePercent === 100) {
      phaseCompletes[phaseIndex] = true;
    }
}

function updateProgress(isInitialLoad = false, changedPhase = null) {
  if (isInitialLoad || phaseProgressCache.size === 0) {
    completedTaskCount = 0;
    phaseProgressCache.clear();
    phaseCards.forEach(phase => updatePhaseProgress(phase, isInitialLoad));
  } else if (changedPhase) {
    updatePhaseProgress(changedPhase, false);
  }
  
  // XP level parameters
  const currentLvlXP = (level - 1) * (level - 1) * 100;
  const nextLvlXP = level * level * 100;
  const range = nextLvlXP - currentLvlXP;
  const earned = auraPoints - currentLvlXP;
  const globalPercent = range > 0 ? Math.max(0, Math.min(100, Math.round((earned / range) * 100))) : 0;
  
  globalProgressBar.style.width = `${globalPercent}%`;
  globalCountText.textContent = `${completedTaskCount} / ${taskCheckboxes.length} Sub-topics Mastered`;
  
  auraTotalText.textContent = auraPoints;
  auraRankText.textContent = getAuraRank(auraPoints);
  auraLevelText.textContent = level;
  
  updateAchievementsList(completedTaskCount, taskCheckboxes.length);
  
  // Check if EVERYTHING is completed
  if (!isInitialLoad && completedTaskCount === taskCheckboxes.length && taskCheckboxes.length > 0) {
    triggerFinalBrainrot();
  }
}

// 7. Achievement Checkers
function updateAchievementsList(completedCount, totalCount) {
  let streak = parseInt(localStorage.getItem(STREAK_KEY) || '1');
  const achs = {
    firstCell: completedCount >= 1,
    escapeOhio: phaseCompletes[0] === true,
    nukeStudent: completedCount >= 10,
    tungDisciple: streak >= 30,
    skibidiScientist: phaseCompletes[2] === true,
    ragGoblin: phaseCompletes[7] === true,
    aiEmperor: completedCount === totalCount && totalCount > 0
  };
  
  const mapping = {
    firstCell: 'ach-first-cell',
    escapeOhio: 'ach-escape-ohio',
    nukeStudent: 'ach-nuke-student',
    tungDisciple: 'ach-tung-disciple',
    skibidiScientist: 'ach-skibidi-scientist',
    ragGoblin: 'ach-rag-goblin',
    aiEmperor: 'ach-ai-emperor'
  };
  
  Object.keys(achs).forEach(key => {
    const el = document.getElementById(mapping[key]);
    if (el) {
      if (achs[key]) {
        if (el.classList.contains('locked')) {
          el.classList.remove('locked');
          el.classList.add('unlocked');
          triggerToast("🏆 ACHIEVEMENT UNLOCKED", el.querySelector('h4').textContent);
        }
      } else {
        el.classList.add('locked');
        el.classList.remove('unlocked');
      }
    }
  });
}

// 8. Dynamic Takeover Event routers
function handleCheckboxToggle(e) {
  if (activeTakeover) {
    e.preventDefault();
    e.target.checked = !e.target.checked;
    return;
  }
  
  const isChecked = e.target.checked;
  const changedPhase = e.target.closest('section.phase-card');
  const difficulty = e.target.dataset.difficulty || 'easy';
  
  let xpGain = 0;
  if (difficulty === 'easy') xpGain = 25;
  else if (difficulty === 'medium') xpGain = 50;
  else if (difficulty === 'hard') xpGain = 100;
  
  const oldAura = auraPoints;
  
  if (isChecked) {
    uncheckCombo = 0;

    // Add XP
    auraPoints += xpGain;
    totalCheckedCounter++;
    
    // Block layout
    activeTakeover = true;
    
    // Run Random Fullscreen Takeover Event
    triggerFullscreenTakeover(difficulty, xpGain);
    
    // Check level scaling
    checkLevelUp(oldAura, auraPoints);
    
    // Trigger Random Events periodically
    if (totalCheckedCounter > 0) {
      if (totalCheckedCounter % 12 === 0) {
        setTimeout(triggerJohnPorkCall, 2600);
      } else if (totalCheckedCounter % 5 === 0) {
        setTimeout(triggerOhioExam, 2600);
      } else if (totalCheckedCounter % 7 === 0) {
        setTimeout(triggerTungSahurReward, 2600);
      }
    }
  } else {
    // Subtract XP
    auraPoints = Math.max(0, auraPoints - xpGain);
    activeTakeover = true;
    
    // Trigger Uncheck Punishment Screen
    triggerUncheckPunishment(difficulty, xpGain, e.target.closest('.task-item')?.querySelector('.task-text')?.textContent);
    
    checkLevelUp(auraPoints, auraPoints);
  }
  
  updateTaskProgressState(e.target);
  saveProgress();
  updateProgress(false, changedPhase);
  updateStreak();
  
  // Track scroll section
  const phaseId = e.target.dataset.phase;
  localStorage.setItem(SCROLL_KEY, `phase-${phaseId}`);
}

// Fullscreen completion takeovers
function triggerFullscreenTakeover(difficulty, xp) {
  // Randomly choose a takeover template: Skibidi, Sahur, Tralalero, Crocodilo
  const choice = Math.floor(Math.random() * 4);
  takeoverLayer.classList.add('takeover-active');
  
  if (choice === 0) {
    // Skibidi
    skibidiScreen.classList.add('active');
    sounds.check();
    fireConfetti?.({ particleCount: 30, spread: 40 });
    
    setTimeout(() => {
      skibidiScreen.classList.remove('active');
      takeoverLayer.classList.remove('takeover-active');
      activeTakeover = false;
    }, 1500);
  } else if (choice === 1) {
    // Sahur
    sahurScreen.classList.add('active');
    sounds.check();
    playTone(660, 'sine', 0.1, 0);
    playTone(660, 'sine', 0.1, 0.15);
    playTone(660, 'sine', 0.1, 0.3);
    
    setTimeout(() => {
      sahurScreen.classList.remove('active');
      takeoverLayer.classList.remove('takeover-active');
      activeTakeover = false;
    }, 1500);
  } else if (choice === 2) {
    // Tralalero
    tralaleroScreen.classList.add('active');
    sounds.victory();
    
    // Sparkles
    const interval = setInterval(() => {
      fireConfetti?.({ particleCount: 5, angle: 60, spread: 55, origin: { x: 0 } });
      fireConfetti?.({ particleCount: 5, angle: 120, spread: 55, origin: { x: 1 } });
    }, 200);
    
    setTimeout(() => {
      clearInterval(interval);
      tralaleroScreen.classList.remove('active');
      takeoverLayer.classList.remove('takeover-active');
      activeTakeover = false;
    }, 1800);
  } else {
    // Crocodilo Bombardment Airstrike
    crocodiloScreen.classList.add('active');
    sounds.siren();
    
    // Spawn dropping bombs
    const rect = bombDropZone.getBoundingClientRect();
    for (let i = 0; i < 5; i++) {
      setTimeout(() => {
        const bomb = document.createElement('div');
        bomb.className = 'falling-bomb';
        bomb.textContent = '💣';
        bomb.style.left = `${Math.random() * 80 + 10}%`;
        bombDropZone.appendChild(bomb);
        
        // Explosion sound when bomb hits
        setTimeout(() => {
          sounds.explosion();
          // shake takeover screen
          crocodiloScreen.style.animation = 'shake-gentle 0.3s ease';
          setTimeout(() => {
            crocodiloScreen.style.animation = '';
          }, 300);
          fireConfetti?.({ particleCount: 10, origin: { x: parseFloat(bomb.style.left)/100, y: 0.85 } });
        }, 800);
        
        setTimeout(() => bombDropZone.removeChild(bomb), 1200);
      }, i * 250);
    }
    
    setTimeout(() => {
      crocodiloScreen.classList.remove('active');
      takeoverLayer.classList.remove('takeover-active');
      activeTakeover = false;
    }, 2500);
  }
}

function pickRandom(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function getUncheckComboVerdict(combo) {
  if (combo >= 20) return "WORLD RECORD FOR GOING BACKWARDS";
  if (combo >= 15) return "PERMANENT MEME COURT TRIAL";
  if (combo >= 10) return "PUBLIC ENEMY OF PRODUCTIVITY";
  if (combo >= 5) return "OHIO CITIZEN RANK";
  if (combo >= 3) return "SKILL ISSUE DETECTED";
  return "GENTLE MOCKERY";
}

// Uncheck punishment trigger V3
function triggerUncheckPunishment(difficulty, xp, taskName = "a completed topic") {
  closeRoastTribunal();
  uncheckCombo++;

  const isExtreme = Math.random() < 0.05;
  const report = pickRandom(isExtreme ? extremeRoasts : roastReports);
  const character = pickRandom(roastCharacters);
  const [statLabel, statValue] = pickRandom(roastStats);
  const auraLabel = pickRandom(auraMockery);

  roastAlertLabel.textContent = isExtreme ? "EXTREME EDUCATIONAL EMERGENCY" : report.title;
  roastWarning.textContent = pickRandom(roastWarnings);
  roastReportTitle.textContent = report.title;
  roastReportCopy.textContent = `${report.copy}\n\nEvidence: ${taskName}`;
  roastCharacterAvatar.textContent = character.avatar;
  roastCharacterName.textContent = character.name;
  roastCharacterQuote.textContent = `"${character.quote}"`;
  roastAuraLoss.textContent = `-${xp} AURA · ${auraLabel}`;
  roastStatLabel.textContent = statLabel;
  roastStatValue.textContent = statValue;
  roastCombo.textContent = `${getUncheckComboVerdict(uncheckCombo)} · ${uncheckCombo}x`;
  roastVoiceLine.textContent = `"${pickRandom(roastVoiceLines)}"`;
  roastTribunal.classList.toggle('extreme', isExtreme);

  takeoverLayer.classList.add('takeover-active');
  roastTribunal.classList.add('active');
  document.body.classList.add('punishment-shake');
  globalProgressBar.classList.add('aura-regression');
  sounds.buzzer();

  setTimeout(() => document.body.classList.remove('punishment-shake'), 650);
  setTimeout(() => globalProgressBar.classList.remove('aura-regression'), 1900);
  roastDismissBtn.focus({ preventScroll: true });
  roastCloseTimer = setTimeout(closeRoastTribunal, isExtreme ? 9000 : 6500);
}

function closeRoastTribunal() {
  clearTimeout(roastCloseTimer);
  roastCloseTimer = null;
  document.body.classList.remove('punishment-shake', 'punishment-grayscale');
  globalProgressBar.classList.remove('aura-regression');
  roastTribunal.classList.remove('active', 'extreme');

  if (!nuclearScreen.classList.contains('active') && !finalScreen.classList.contains('active')) {
    takeoverLayer.classList.remove('takeover-active');
    activeTakeover = false;
  }
}

// 10-Step Nuclear Strike Section Completion
function triggerNuclearStrike(phaseIdx, phaseTitle) {
  closeNuclearStrike();
  activeTakeover = true;
  takeoverLayer.classList.add('takeover-active');
  
  sounds.siren();
  nuclearScreen.classList.add('active');
  
  setTimeout(() => {
    sounds.explosion();
    document.body.classList.add('shake-violent');
    setTimeout(() => document.body.classList.remove('shake-violent'), 1500);
  }, 2000);
  
  const config = phaseCelebrations[phaseIdx] || { title: "SECTION ELIMINATED", desc: "Phase complete!" };
  nukePhaseName.textContent = `${phaseTitle} ELIMINATED`;
  
  const oldAura = auraPoints;
  auraPoints += 1000;
  
  setTimeout(() => {
    runCelebrationConfetti(2000, 5);
  }, 2300);
  
  checkLevelUp(oldAura, auraPoints);
  saveProgress();
  updateProgress(false);

  nuclearContinueBtn.focus({ preventScroll: true });
  nuclearAutoCloseTimer = setTimeout(closeNuclearStrike, 12000);
}

function closeNuclearStrike() {
  clearTimeout(nuclearAutoCloseTimer);
  nuclearAutoCloseTimer = null;
  document.body.classList.remove('shake-violent');
  nuclearScreen.classList.remove('active');

  if (!finalScreen.classList.contains('active')) {
    takeoverLayer.classList.remove('takeover-active');
    activeTakeover = false;
  }
}

// The Final Brainrot World Ending Event
function triggerFinalBrainrot() {
  closeFinalBrainrot();
  activeTakeover = true;
  takeoverLayer.classList.add('takeover-active');
  finalScreen.classList.add('active');
  
  sounds.siren();
  const alertInterval = setInterval(sounds.siren, 3200);
  const explosionInterval = setInterval(sounds.explosion, 1500);
  
  const rainZone = document.getElementById('final-rain-zone');
  const emojiList = ['🚽', '🌅', '🎩', '✈️', '💣', '💥', '🐷', '🦆', '💃', '🐊', '👑', '🗿', '☠️'];
  
  const spawnTimer = setInterval(() => {
    const emoji = document.createElement('div');
    emoji.className = 'final-falling-emoji';
    emoji.textContent = emojiList[Math.floor(Math.random() * emojiList.length)];
    emoji.style.left = `${Math.random() * 95}%`;
    emoji.style.fontSize = `${Math.random() * 30 + 20}px`;
    rainZone.appendChild(emoji);
    
    setTimeout(() => rainZone.removeChild(emoji), 2300);
  }, 80);
  
  finalEventTimers = { alertInterval, explosionInterval, spawnTimer };
  finalContinueBtn.focus({ preventScroll: true });
}

function closeFinalBrainrot() {
  if (finalEventTimers) {
    clearInterval(finalEventTimers.alertInterval);
    clearInterval(finalEventTimers.explosionInterval);
    clearInterval(finalEventTimers.spawnTimer);
    finalEventTimers = null;
  }

  finalScreen.classList.remove('active');
  document.getElementById('final-rain-zone').replaceChildren();

  if (!nuclearScreen.classList.contains('active')) {
    takeoverLayer.classList.remove('takeover-active');
    activeTakeover = false;
  }
}

// Mascot Chaos Clock
function startMascotChaosClock() {
  clearTimeout(mascotChaosTimer);
  if (document.hidden) return;

  mascotChaosTimer = setTimeout(() => {
    if (Math.random() < 0.3 && !activeTakeover) {
      triggerMascotChaosEvent();
    }
    startMascotChaosClock();
  }, 30000);
}

function triggerMascotChaosEvent() {
  const choices = ['run', 'fall', 'peek', 'block'];
  const mode = choices[Math.floor(Math.random() * choices.length)];
  
  mascot.className = 'mascot-container';
  
  if (mode === 'run') {
    mascot.classList.add('chaos-run');
    sounds.porkCalling();
    setTimeout(() => {
      mascot.className = 'mascot-container';
    }, 2500);
  } else if (mode === 'fall') {
    mascot.classList.add('chaos-fall');
    sounds.boo();
    setTimeout(() => {
      mascot.className = 'mascot-container';
    }, 3000);
  } else if (mode === 'peek') {
    mascot.classList.add('chaos-peek');
    triggerMascotSpeak("Peeking at your query optimizations... Lookin' clean!");
    setTimeout(() => {
      mascot.className = 'mascot-container';
    }, 3000);
  } else {
    mascot.classList.add('chaos-block');
    sounds.porkCalling();
    
    const blocker = document.createElement('div');
    blocker.className = 'mascot-blocker-overlay';
    blocker.innerHTML = `<span class="mascot-block-text">🚨 INTERRUPTING SIGMA 🚨</span>`;
    document.body.appendChild(blocker);
    
    setTimeout(() => {
      document.body.removeChild(blocker);
      mascot.className = 'mascot-container';
    }, 2000);
  }
}

// Toast Notifications
function triggerToast(title, desc, sticker = '🏆') {
  let container = document.getElementById('toast-box-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-box-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  
  const toast = document.createElement('div');
  toast.className = 'toast-item';
  toast.innerHTML = `
    <div class="toast-char-sticker">${sticker}</div>
    <div class="toast-details">
      <h4>${title}</h4>
      <p>${desc}</p>
    </div>
  `;
  container.appendChild(toast);
  
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(-20px)';
    setTimeout(() => {
      if (container.contains(toast)) container.removeChild(toast);
    }, 300);
  }, 2500);
}

function triggerCheckToast(diff, aura) {
  const alerts = {
    easy: [
      { text: "Ohio NPC defeated!", stick: "🦆" },
      { text: "Tung Tung Sahur approves.", stick: "🌅" },
      { text: "Certified Sigma increase.", stick: "🗿" }
    ],
    medium: [
      { text: "Skibidi apprentice grind!", stick: "🚽" },
      { text: "Crocodilo Bombardiro scales!", stick: "🐊" },
      { text: "Brain cells aligning...", stick: "🧠" }
    ],
    hard: [
      { text: "Escape Ohio speedrun!", stick: "👑" },
      { text: "Cappuccino Assassino satisfied.", stick: "☕" },
      { text: "Architect matrix updated!", stick: "🎩" }
    ]
  };
  
  const list = alerts[diff] || alerts.easy;
  const choice = list[Math.floor(Math.random() * list.length)];
  triggerToast(choice.text, `+${aura} Aura Points earned.`, choice.stick);
}

// John Pork Ringing Event
function triggerJohnPorkCall() {
  if (activeTakeover) return;
  sounds.porkCalling();
  johnPorkInterval = setInterval(sounds.porkCalling, 2000);
  
  johnPorkModal.classList.add('open');
}

function answerJohnPork() {
  clearInterval(johnPorkInterval);
  johnPorkModal.classList.remove('open');
  
  const oldAura = auraPoints;
  auraPoints += 50;
  
  sounds.check();
  triggerToast("John Pork Approved", "+50 Aura. Bro answered the call.", "🐷");
  fireConfetti?.({ particleCount: 30, spread: 40 });
  
  checkLevelUp(oldAura, auraPoints);
  saveProgress();
  updateProgress(false);
}

function declineJohnPork() {
  clearInterval(johnPorkInterval);
  johnPorkModal.classList.remove('open');
  triggerToast("Call Declined", "You hung up on the Ohio boss.", "🔇");
}

// Ohio Exam Quiz
let activeQuizAns = 0;
function triggerOhioExam() {
  if (activeTakeover) return;
  const quizIdx = Math.floor(Math.random() * quizDatabase.length);
  const quiz = quizDatabase[quizIdx];
  
  quizQuestionText.textContent = quiz.q;
  quizOptionsBox.innerHTML = '';
  quizFeedbackText.className = 'quiz-feedback';
  quizFeedbackText.textContent = '';
  
  activeQuizAns = quiz.ans;
  
  quiz.opts.forEach((opt, idx) => {
    const btn = document.createElement('button');
    btn.className = 'quiz-opt-btn';
    btn.textContent = `${idx + 1}. ${opt}`;
    btn.onclick = () => checkQuizAnswer(idx, btn);
    quizOptionsBox.appendChild(btn);
  });
  
  quizModal.classList.add('open');
}

function checkQuizAnswer(selectedIdx, btnElement) {
  document.querySelectorAll('.quiz-opt-btn').forEach(btn => btn.disabled = true);
  
  if (selectedIdx === activeQuizAns) {
    btnElement.classList.add('correct');
    quizFeedbackText.textContent = "CORRECT! +100 AURA. OHIO EXAM PASSED.";
    quizFeedbackText.className = "quiz-feedback correct";
    
    sounds.quizCorrect();
    const oldAura = auraPoints;
    auraPoints += 100;
    
    fireConfetti?.({ particleCount: 40, spread: 50 });
    
    checkLevelUp(oldAura, auraPoints);
    saveProgress();
    updateProgress(false);
  } else {
    btnElement.classList.add('wrong');
    const correctBtn = quizOptionsBox.children[activeQuizAns];
    if (correctBtn) correctBtn.classList.add('correct');
    
    quizFeedbackText.textContent = "INCORRECT! 0 AURA. OHIO NPC STATUS RETAINED.";
    quizFeedbackText.className = "quiz-feedback wrong";
    sounds.quizWrong();
  }
  
  setTimeout(() => {
    closeQuiz();
  }, 1800);
}

function closeQuiz() {
  quizModal.classList.remove('open');
}

// Mascot reward trigger
function triggerTungSahurReward() {
  if (activeTakeover) return;
  const rewards = [75, 100, 150];
  const amt = rewards[Math.floor(Math.random() * rewards.length)];
  const oldAura = auraPoints;
  auraPoints += amt;
  
  triggerMascotSpeak(`Tung Tung Sahur appears! Claim +${amt} Aura points. Keep grinding!`);
  fireConfetti?.({ particleCount: 35, spread: 45 });
  sounds.check();
  
  checkLevelUp(oldAura, auraPoints);
  saveProgress();
  updateProgress(false);
}

// Floating Mascot Emitter
let mascotTimeout = null;
function triggerMascotSpeak(forcedText = null) {
  const bubble = mascotBubble;
  const bubbleText = forcedText || mascotTips[Math.floor(Math.random() * mascotTips.length)];
  
  bubble.textContent = bubbleText;
  mascot.classList.add('talk');
  
  if (mascotTimeout) clearTimeout(mascotTimeout);
  mascotTimeout = setTimeout(() => {
    mascot.classList.remove('talk');
  }, 5000);
}

function startMascotSpeechClock() {
  clearTimeout(mascotSpeakTimer);
  if (document.hidden) return;

  mascotSpeakTimer = setTimeout(() => {
    if (!mascot.classList.contains('talk') && !mascot.className.includes('chaos')) {
      triggerMascotSpeak();
    }
    startMascotSpeechClock();
  }, 45000);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clearTimeout(mascotChaosTimer);
    clearTimeout(mascotSpeakTimer);
    return;
  }

  startMascotChaosClock();
  startMascotSpeechClock();
});

// Level Up display trigger
function triggerLevelUp(newLvl) {
  levelUpNumText.textContent = newLvl;
  
  const rank = getAuraRank(auraPoints);
  levelUpRankText.textContent = `${rank} ACHIEVED`;
  
  sounds.levelUp();
  levelUpModal.classList.add('open');
  
  runCelebrationConfetti(1500, 3);
}

function closeLevelUp() {
  levelUpModal.classList.remove('open');
}

// Click events mappings
function initEventListeners() {
  themeToggleBtn.addEventListener('click', toggleTheme);
  nuclearContinueBtn.addEventListener('click', closeNuclearStrike);
  finalContinueBtn.addEventListener('click', closeFinalBrainrot);
  roastDismissBtn.addEventListener('click', closeRoastTribunal);

  nuclearScreen.addEventListener('click', event => {
    if (event.target === nuclearScreen) closeNuclearStrike();
  });

  finalScreen.addEventListener('click', event => {
    if (event.target === finalScreen) closeFinalBrainrot();
  });

  roastTribunal.addEventListener('click', event => {
    if (event.target === roastTribunal) closeRoastTribunal();
  });

  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape') return;

    if (roastTribunal.classList.contains('active')) {
      closeRoastTribunal();
    } else if (nuclearScreen.classList.contains('active')) {
      closeNuclearStrike();
    } else if (finalScreen.classList.contains('active')) {
      closeFinalBrainrot();
    }
  });
  
  phasesContainer.addEventListener('change', event => {
    if (event.target.matches('.task-item input[type="checkbox"]')) {
      handleCheckboxToggle(event);
    }
  });
  
  resumeBtn.addEventListener('click', () => {
    const lastPhaseId = localStorage.getItem(SCROLL_KEY);
    if (lastPhaseId) {
      const targetElement = document.getElementById(lastPhaseId);
      if (targetElement) {
        targetElement.scrollIntoView({ behavior: 'smooth', block: 'start' });
        targetElement.classList.add('pulse-highlight');
        setTimeout(() => targetElement.classList.remove('pulse-highlight'), 1500);
      }
    }
    resumeBanner.style.display = 'none';
  });
}

// Scroll Spy navigation binding
function initScrollSpy() {
  const navItems = document.querySelectorAll('.sidebar-nav .nav-item');
  
  const observerOptions = {
    root: null,
    rootMargin: '-20% 0px -60% 0px',
    threshold: 0
  };
  
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.id;
        navItems.forEach(item => item.classList.remove('active'));
        
        const activeNav = document.getElementById(`nav-${id}`);
        if (activeNav) {
          activeNav.classList.add('active');
          lastScrolledPhase = id;
          localStorage.setItem(SCROLL_KEY, id);
        }
      }
    });
  }, observerOptions);
  
  phaseCards.forEach(phase => observer.observe(phase));
}

// Streak Tracker
function initStreak() {
  let streak = parseInt(localStorage.getItem(STREAK_KEY) || '1');
  const lastDateStr = localStorage.getItem(STREAK_DATE_KEY);
  const todayStr = new Date().toDateString();
  
  if (lastDateStr) {
    const lastDate = new Date(lastDateStr);
    const today = new Date(todayStr);
    const diffTime = Math.abs(today - lastDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays > 1) {
      streak = 1;
      localStorage.setItem(STREAK_KEY, '1');
    }
  }
  
  localStorage.setItem(STREAK_DATE_KEY, todayStr);
  updateStreakDisplay(streak);
}

function updateStreak() {
  const lastDateStr = localStorage.getItem(STREAK_DATE_KEY);
  const todayStr = new Date().toDateString();
  let streak = parseInt(localStorage.getItem(STREAK_KEY) || '1');
  
  if (lastDateStr && lastDateStr !== todayStr) {
    const lastDate = new Date(lastDateStr);
    const today = new Date(todayStr);
    const diffTime = Math.abs(today - lastDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) {
      streak += 1;
      localStorage.setItem(STREAK_KEY, streak.toString());
      triggerToast("STREAK INCREASED! 🔥", `You are on a ${streak} day learning streak.`, "🔥");
    }
  }
  
  localStorage.setItem(STREAK_DATE_KEY, todayStr);
  updateStreakDisplay(streak);
}

function updateStreakDisplay(streak) {
  let title = "Baby Sigma";
  if (streak >= 365) title = "Touch Grass Failed";
  else if (streak >= 100) title = "Skibidi Sage";
  else if (streak >= 30) title = "Brainrot Veteran";
  else if (streak >= 7) title = "Tung Apprentice";
  
  streakValText.textContent = streak;
  streakTitleText.innerHTML = `🔥 ${title} (<span id="streak-val">${streak}</span>d Streak)`;
}

// Scroll restore hooks
function checkScrollRestore() {
  const lastPhaseId = localStorage.getItem(SCROLL_KEY);
  if (lastPhaseId) {
    const targetElement = document.getElementById(lastPhaseId);
    if (targetElement && window.scrollY < 200) {
      const phaseTitle = targetElement.querySelector('h2').textContent;
      resumeBanner.querySelector('p').textContent = `Resume learning at: ${phaseTitle}.`;
      resumeBanner.style.display = 'flex';
    }
  }
}

// Modal open/close rhythm
function openScheduleModal() {
  document.getElementById('schedule-modal').classList.add('open');
}

function closeScheduleModal() {
  document.getElementById('schedule-modal').classList.remove('open');
}

// Mini-confetti fallback loops
function triggerMiniConfetti(event) {
  if (fireConfetti) {
    const x = event.clientX / window.innerWidth;
    const y = event.clientY / window.innerHeight;
    fireConfetti({
      particleCount: 15,
      spread: 30,
      origin: { x, y },
      colors: ['#818cf8', '#ff007f', '#00f0ff', '#39ff14']
    });
  } else {
    createJsFallbackConfetti(event.clientX, event.clientY, 10);
  }
}

function createJsFallbackConfetti(x, y, count) {
  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100vw';
  canvas.style.height = '100vh';
  canvas.style.pointerEvents = 'none';
  canvas.style.zIndex = '999';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const colors = ['#818cf8', '#ff007f', '#00f0ff', '#39ff14'];

  for (let i = 0; i < count; i++) {
    particles.push({
      x: x,
      y: y,
      vx: (Math.random() - 0.5) * 6,
      vy: (Math.random() - 0.5) * 6 - 3,
      size: Math.random() * 5 + 3,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
      gravity: 0.15
    });
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    let alive = false;

    particles.forEach(p => {
      if (p.alpha <= 0) return;
      alive = true;

      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.alpha -= 0.02;

      ctx.save();
      ctx.globalAlpha = p.alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    if (alive) {
      requestAnimationFrame(draw);
    } else {
      document.body.removeChild(canvas);
    }
  }
  draw();
}

// Konami Egg Code
function initKonamiCode() {
  const keys = [];
  const code = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
  
  window.addEventListener('keydown', (e) => {
    keys.push(e.key.toLowerCase());
    keys.splice(-code.length - 1, keys.length - code.length);
    
    if (keys.join(',') === code.join(',')) {
      triggerUltimateBrainrot();
    }
  });
}

const konamiCanvas = document.getElementById('konami-canvas');
const konamiCtx = konamiCanvas.getContext('2d');
let konamiParticles = [];
let konamiActive = false;

function initKonamiCanvas() {
  konamiCanvas.width = window.innerWidth;
  konamiCanvas.height = window.innerHeight;
}

window.addEventListener('resize', () => {
  if (konamiActive) initKonamiCanvas();
});

class KonamiParticle {
  constructor() {
    this.emojis = ['🚽', '🐊', '🍕', '👑', '👽', '💀', '💩', '😎', '🐷', '🤡'];
    this.emoji = this.emojis[Math.floor(Math.random() * this.emojis.length)];
    this.x = Math.random() * konamiCanvas.width;
    this.y = konamiCanvas.height + 50;
    this.vy = -(Math.random() * 4 + 2);
    this.vx = (Math.random() - 0.5) * 3;
    this.size = Math.random() * 20 + 20;
    this.rot = Math.random() * Math.PI * 2;
    this.rotSpeed = (Math.random() - 0.5) * 0.05;
  }
  
  update() {
    this.y += this.vy;
    this.x += this.vx;
    this.rot += this.rotSpeed;
  }
  
  draw() {
    konamiCtx.save();
    konamiCtx.translate(this.x, this.y);
    konamiCtx.rotate(this.rot);
    konamiCtx.font = `${this.size}px sans-serif`;
    konamiCtx.textAlign = 'center';
    konamiCtx.textBaseline = 'middle';
    konamiCtx.fillText(this.emoji, 0, 0);
    konamiCtx.restore();
  }
}

function konamiLoop() {
  if (!konamiActive) return;
  konamiCtx.clearRect(0, 0, konamiCanvas.width, konamiCanvas.height);
  
  if (konamiParticles.length < 35 && Math.random() < 0.2) {
    konamiParticles.push(new KonamiParticle());
  }
  
  for (let i = konamiParticles.length - 1; i >= 0; i--) {
    const p = konamiParticles[i];
    p.update();
    p.draw();
    if (p.y < -50) {
      konamiParticles.splice(i, 1);
    }
  }
  
  requestAnimationFrame(konamiLoop);
}

function triggerUltimateBrainrot() {
  konamiActive = !konamiActive;
  
  if (konamiActive) {
    initKonamiCanvas();
    konamiCanvas.style.display = 'block';
    document.body.classList.add('ultimate-brainrot-active');
    triggerToast("ULTIMATE BRAINROT UNLOCKED", "Konami code triggered. Ohio has fully collapsed.", "💀");
    sounds.victory();
    konamiLoop();
  } else {
    konamiCanvas.style.display = 'none';
    document.body.classList.remove('ultimate-brainrot-active');
    triggerToast("BRAINROT DISMISSED", "Back to serious AI engineering.", "💼");
  }
}
