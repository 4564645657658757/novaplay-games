const games = [
  { id: "reflex", title: "Reflex Rush", category: "Arcade", players: "1.284", art: "linear-gradient(135deg,#ff6b5e,#9e356f)", type: "reflex" },
  { id: "orbit", title: "Orbit Dash", category: "Velocità", players: "986", art: "linear-gradient(135deg,#6bbcff,#4a3fb3)", type: "orbit" },
  { id: "memory", title: "Memory Matrix", category: "Puzzle", players: "742", art: "linear-gradient(135deg,#51d6a5,#16765f)", type: "memory" },
  { id: "arena", title: "Neon Arena", category: "Azione", players: "620", art: "linear-gradient(135deg,#b76cff,#6630bb)", type: "arena" },
];

const rankings = {
  week: [
    ["NovaKing", "8.420"], ["LunaV", "8.150"], ["TurboMax", "7.980"], ["PixelWolf", "7.640"],
    ["IceDragon", "7.310"], ["Zeno", "6.990"], ["Mika", "6.740"], ["SkyRacer", "6.510"],
  ],
  month: [
    ["LunaV", "31.600"], ["NovaKing", "30.940"], ["TurboMax", "29.880"], ["Shadow_7", "28.420"],
    ["IceDragon", "27.160"], ["PixelWolf", "26.720"], ["Zeno", "25.980"], ["Mika", "24.610"],
  ],
  all: [
    ["Shadow_7", "188.420"], ["NovaKing", "176.810"], ["LunaV", "169.350"], ["TurboMax", "152.900"],
    ["IceDragon", "148.220"], ["PixelWolf", "141.760"], ["Zeno", "137.300"], ["Mika", "130.480"],
  ],
};

const gameGrid = document.querySelector("#gameGrid");
const favoritesGrid = document.querySelector("#favoritesGrid");

function gameCard(game) {
  return `<button class="game-card" data-game="${game.id}" aria-label="Gioca a ${game.title}">
    <div class="game-art" style="--art:${game.art}"></div>
    <div class="game-info">
      <h3>${game.title}</h3>
      <p>${game.category}</p>
      <div class="game-meta"><span>● ${game.players}</span><span>★ 92%</span></div>
    </div>
  </button>`;
}

gameGrid.innerHTML = games.map(gameCard).join("");
favoritesGrid.innerHTML = [...games].reverse().slice(0, 3).map(gameCard).join("");

function showToast(message) {
  const toast = document.querySelector("#toast");
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2200);
}

document.querySelectorAll(".game-card").forEach(card => {
  card.addEventListener("click", () => openGame(card.dataset.game));
});

function setView(view) {
  document.querySelectorAll(".view").forEach(el => el.classList.toggle("active", el.id === `${view}View`));
  document.querySelectorAll(".nav-link").forEach(el => el.classList.toggle("active", el.dataset.view === view));
  if (view === "leaderboard") renderLeaderboard(document.querySelector("#periodSelect").value);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

document.querySelectorAll(".nav-link").forEach(button => button.addEventListener("click", () => setView(button.dataset.view)));
document.querySelector("#homeButton").addEventListener("click", () => setView("discover"));
document.querySelector("#randomGame").addEventListener("click", () => openGame(games[Math.floor(Math.random() * games.length)].id));
document.querySelector("#avatarButton").addEventListener("click", () => showToast("Profilo: Giocatore 01"));

function renderLeaderboard(period) {
  const rows = rankings[period];
  const podiumOrder = [rows[1], rows[0], rows[2]];
  document.querySelector("#podium").innerHTML = podiumOrder.map((row, index) => {
    const place = index === 0 ? "second" : index === 1 ? "first" : "third";
    const rank = index === 0 ? 2 : index === 1 ? 1 : 3;
    return `<div class="podium-player ${place}">
      <div class="podium-avatar" style="--avatar:hsl(${rank * 72} 55% 52%)">${row[0][0]}</div>
      <strong>${row[0]}</strong><span>${row[1]} punti</span>
    </div>`;
  }).join("");
  document.querySelector("#rankingRows").innerHTML = rows.map((row, index) =>
    `<div class="ranking-row">
      <span>#${index + 1}</span>
      <div class="player-cell"><div class="mini-avatar" style="--avatar:hsl(${index * 49} 45% 48%)">${row[0][0]}</div><strong>${row[0]}</strong></div>
      <span>${row[1]}</span>
    </div>`).join("");
}
document.querySelector("#periodSelect").addEventListener("change", event => renderLeaderboard(event.target.value));
renderLeaderboard("week");

const dialog = document.querySelector("#gameDialog");
const canvas = document.querySelector("#gameCanvas");
const ctx = canvas.getContext("2d");
const overlay = document.querySelector("#gameOverlay");
let activeGame = null;
let running = false;
let paused = false;
let score = 0;
let timeLeft = 30;
let timer = null;
let targets = [];
let frame = null;
let mouse = { x: 0, y: 0 };

function openGame(id) {
  activeGame = games.find(game => game.id === id);
  document.querySelector("#gameTitle").textContent = activeGame.title;
  document.querySelector("#gameCategory").textContent = activeGame.category;
  document.querySelector("#overlayTitle").textContent = "Pronto?";
  document.querySelector("#overlayText").textContent = "Completa la sfida prima che finisca il tempo.";
  document.querySelector("#startGame").textContent = "Gioca";
  document.querySelector("#pauseGame").textContent = "Pausa";
  score = 0;
  timeLeft = 30;
  running = false;
  paused = false;
  document.querySelector("#scoreValue").textContent = "0";
  document.querySelector("#timeValue").textContent = "30.0";
  overlay.classList.remove("hidden");
  drawBackdrop();
  dialog.showModal();
}

document.querySelector("#closeGame").addEventListener("click", () => {
  running = false;
  clearInterval(timer);
  cancelAnimationFrame(frame);
  dialog.close();
});

document.querySelector("#startGame").addEventListener("click", () => startGame());
document.querySelector("#pauseGame").addEventListener("click", () => {
  if (!running) return;
  paused = !paused;
  document.querySelector("#pauseGame").textContent = paused ? "Riprendi" : "Pausa";
  overlay.classList.toggle("hidden", !paused);
  if (paused) {
    document.querySelector("#overlayTitle").textContent = "In pausa";
    document.querySelector("#overlayText").textContent = "Riprendi quando sei pronto.";
  }
});

function startGame() {
  running = true;
  paused = false;
  score = 0;
  timeLeft = 30;
  targets = [];
  document.querySelector("#scoreValue").textContent = "0";
  document.querySelector("#timeValue").textContent = "30.0";
  document.querySelector("#pauseGame").textContent = "Pausa";
  overlay.classList.add("hidden");

  clearInterval(timer);
  timer = setInterval(() => {
    if (!paused) {
      timeLeft = Math.max(0, timeLeft - .1);
      document.querySelector("#timeValue").textContent = timeLeft.toFixed(1);
      if (timeLeft <= 0) endGame();
    }
  }, 100);

  cancelAnimationFrame(frame);
  if (activeGame.type === "memory") createMemory();
  loop();
}

function endGame() {
  running = false;
  clearInterval(timer);
  cancelAnimationFrame(frame);
  overlay.classList.remove("hidden");
  document.querySelector("#overlayTitle").textContent = `Punteggio: ${score}`;
  document.querySelector("#overlayText").textContent = `Hai guadagnato ${score * 2} punti esperienza.`;
  document.querySelector("#startGame").textContent = "Gioca ancora";
  const coins = document.querySelector("#coinCount");
  const current = Number(coins.textContent.replace(",", ""));
  coins.textContent = (current + Math.max(10, score)).toLocaleString("it-IT");
  showToast(`+${Math.max(10, score)} stelle`);
}

function drawBackdrop() {
  ctx.fillStyle = "#11151d";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = "rgba(255,255,255,.05)";
  ctx.lineWidth = 1;
  for (let x = 0; x < canvas.width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke(); }
  for (let y = 0; y < canvas.height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke(); }
}

canvas.addEventListener("pointermove", event => {
  const rect = canvas.getBoundingClientRect();
  mouse.x = (event.clientX - rect.left) * canvas.width / rect.width;
  mouse.y = (event.clientY - rect.top) * canvas.height / rect.height;
});

canvas.addEventListener("pointerdown", event => {
  if (!running || paused) return;
  const rect = canvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * canvas.width / rect.width;
  const y = (event.clientY - rect.top) * canvas.height / rect.height;
  if (activeGame.type === "memory") hitMemory(x, y);
  else {
    let hit = false;
    for (let i = targets.length - 1; i >= 0; i--) {
      const target = targets[i];
      if (Math.hypot(x - target.x, y - target.y) < target.r) {
        targets.splice(i, 1);
        score += 10;
        document.querySelector("#scoreValue").textContent = score;
        hit = true;
        break;
      }
    }
    if (!hit && activeGame.type === "orbit") {
      score = Math.max(0, score - 5);
      document.querySelector("#scoreValue").textContent = score;
    }
  }
});

function createTarget() {
  targets.push({
    x: 40 + Math.random() * (canvas.width - 80),
    y: 40 + Math.random() * (canvas.height - 80),
    r: activeGame.type === "arena" ? 22 + Math.random() * 10 : 28 + Math.random() * 22,
    life: 70,
  });
  if (targets.length > 5) targets.shift();
}

let memory = [];
let memoryOpen = [];
function createMemory() {
  memory = [];
  const colors = ["#25d366","#8d68ff","#ff6b5e","#ffc857","#51d6a5","#6bbcff"];
  const deck = [...colors, ...colors].sort(() => Math.random() - .5);
  for (let i = 0; i < deck.length; i++) {
    const col = i % 4;
    const row = Math.floor(i / 4);
    memory.push({ x: 160 + col * 120, y: 65 + row * 120, w: 96, h: 96, color: deck[i], open: false, found: false });
  }
  memoryOpen = [];
}

function hitMemory(x, y) {
  const card = memory.find(c => !c.found && x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h);
  if (!card || card.open) return;
  card.open = true;
  memoryOpen.push(card);
  if (memoryOpen.length === 2) {
    if (memoryOpen[0].color === memoryOpen[1].color) {
      memoryOpen.forEach(c => c.found = true);
      score += 20;
      memoryOpen = [];
    } else {
      setTimeout(() => memoryOpen.forEach(c => c.open = false), 500);
      memoryOpen = [];
    }
    document.querySelector("#scoreValue").textContent = score;
  }
}

function loop() {
  if (!running) return;
  drawBackdrop();
  if (activeGame.type === "memory") {
    memory.forEach(card => {
      ctx.fillStyle = card.found ? "#25d366" : card.open ? card.color : "#292e3a";
      ctx.beginPath();
      ctx.roundRect(card.x, card.y, card.w, card.h, 12);
      ctx.fill();
      if (card.found) {
        ctx.fillStyle = "#10261b";
        ctx.font = "900 30px system-ui";
        ctx.textAlign = "center";
        ctx.fillText("✓", card.x + card.w / 2, card.y + 62);
      }
    });
  } else {
    if (!paused) {
      if (Math.random() < (activeGame.type === "arena" ? .055 : .035)) createTarget();
      targets.forEach(target => {
        target.life--;
        if (activeGame.type === "arena") {
          target.x += (mouse.x - target.x) * .012;
          target.y += (mouse.y - target.y) * .012;
        }
      });
      targets = targets.filter(target => target.life > 0);
    }
    targets.forEach((target, index) => {
      const hue = activeGame.type === "reflex" ? 145 : activeGame.type === "orbit" ? 215 : 280;
      ctx.fillStyle = `hsla(${hue}, 75%, 60%, ${.55 + (target.life % 20) / 50})`;
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.9)";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(target.x, target.y, target.r * .62, 0, Math.PI * 2);
      ctx.stroke();
    });
  }
  frame = requestAnimationFrame(loop);
}
