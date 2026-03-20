const socket = io();

let room = null;
let myTurn = false;
let gameStarted = false;
let myId = null;
let specialCooldown = 0;
let musicStarted = false;

const player = { hp: 100, attack: 20, defense: 10 };
const enemy = { hp: 100, attack: 20, defense: 10 };

socket.on("connect", () => {
  myId = socket.id;
});

socket.on("waiting", () => {
  gameStarted = false;
  myTurn = false;
  updateTurnText("Waiting for opponent...");
  setButtons(false);
});

socket.on("startGame", (data) => {
  room = data.room;
  gameStarted = true;

  if (data.firstTurn === myId) {
    myTurn = true;
    updateTurnText("Battle Start! Your turn!");
  } else {
    myTurn = false;
    updateTurnText("Battle Start! Enemy's turn...");
  }

  setButtons(myTurn);
  updateSpecialButton();
  updateUI();
});

socket.on("enemyMove", (data) => {
  if (!gameStarted) return;

  myTurn = true;

  if (data.type === "attack") {
    player.hp = Math.max(0, player.hp - data.damage);
    log("Enemy hit for " + data.damage);
    playHitSound();
  }

  if (data.type === "special") {
    player.hp = Math.max(0, player.hp - data.damage);
    log("Enemy used SPECIAL for " + data.damage);
    playHitSound();
  }

  updateUI();

  if (player.hp === 0) {
    playFaintSound();
    declareWinner("Enemy");
    return;
  }

  if (specialCooldown > 0) {
    specialCooldown--;
  }

  setButtons(true);
  updateSpecialButton();
  updateTurnText("Your turn!");
});

function setButtons(enabled) {
  document.querySelectorAll("button").forEach((btn) => {
    btn.disabled = !enabled;
  });
  updateSpecialButton();
}

function updateSpecialButton() {
  const btn = document.getElementById("specialBtn");

  if (!gameStarted) {
    btn.disabled = true;
    btn.innerText = "Special";
    return;
  }

  if (specialCooldown > 0) {
    btn.disabled = true;
    btn.innerText = "Special (" + specialCooldown + ")";
  } else {
    btn.disabled = !myTurn;
    btn.innerText = "Special";
  }
}

function startMusic() {
  if (musicStarted) return;
  const music = document.getElementById("battleMusic");
  music.volume = 0.8;
  music.play();
  musicStarted = true;
}

function playHitSound() {
  const s = document.getElementById("hitSound");
  s.volume = 0.4;
  s.currentTime = 0;
  s.play();
}

function playFaintSound() {
  const s = document.getElementById("faintSound");
  s.volume = 0.4;
  s.play();
}

function playerAttack() {
  if (!myTurn || !gameStarted) return;

  startMusic();
  myTurn = false;
  setButtons(false);

  const dmg = Math.floor(player.attack + Math.random() * 5);
  enemy.hp = Math.max(0, enemy.hp - dmg);

  log("You hit for " + dmg);
  playHitSound();

  socket.emit("playerMove", {
    room,
    type: "attack",
    damage: dmg,
  });

  updateUI();

  if (enemy.hp === 0) {
    playFaintSound();
    declareWinner("You");
    return;
  }

  updateTurnText("Enemy turn...");
}

function specialMove() {
  if (!myTurn || specialCooldown > 0 || !gameStarted) return;

  startMusic();
  myTurn = false;
  setButtons(false);

  const dmg = Math.floor(player.attack * 1.8);
  enemy.hp = Math.max(0, enemy.hp - dmg);

  log("You used SPECIAL for " + dmg);
  playHitSound();

  specialCooldown = 3;

  socket.emit("playerMove", {
    room,
    type: "special",
    damage: dmg,
  });

  updateUI();
  updateSpecialButton();

  if (enemy.hp === 0) {
    playFaintSound();
    declareWinner("You");
    return;
  }

  updateTurnText("Enemy turn...");
}

function defend() {
  if (!myTurn || !gameStarted) return;

  startMusic();
  myTurn = false;
  setButtons(false);

  player.defense += 5;
  log("You defended");

  socket.emit("playerMove", { room, type: "defend" });

  updateTurnText("Enemy turn...");
}

function updateUI() {
  document.getElementById("playerHP").innerText = player.hp;
  document.getElementById("enemyHP").innerText = enemy.hp;
}

function log(text) {
  document.getElementById("log").innerHTML += text + "<br>";
}

function updateTurnText(text) {
  document.getElementById("turnText").innerText = text;
}

function declareWinner(w) {
  document.getElementById("winner").innerText = "🏆 " + w + " wins!";
  setButtons(false);
}
