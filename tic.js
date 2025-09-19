const urlParams = new URLSearchParams(window.location.search);
const roomId = urlParams.get("room") || "defaultRoom";
const gameRef = firebase.database().ref("game/" + roomId);

// ✅ Firebase config with databaseURL added
const firebaseConfig = {
  apiKey: "AIzaSyCob4OCYyiWDqDF_z-VSVNc7Mf0157dDvM",
  authDomain: "tic-tac-toe-game-a7a01.firebaseapp.com",
  databaseURL: "https://tic-tac-toe-game-a7a01-default-rtdb.firebaseio.com",
  projectId: "tic-tac-toe-game-a7a01",
  storageBucket: "tic-tac-toe-game-a7a01.appspot.com",
  messagingSenderId: "110826800500",
  appId: "1:110826800500:web:05fb9d5092166ded04d821",
  measurementId: "G-LB24X9CFG3"
};

firebase.initializeApp(firebaseConfig);

const board = document.getElementById("board");
const status = document.getElementById("status");
const playerInfo = document.getElementById("playerInfo");

let playerSymbol = null;
let isMyTurn = false;
let winningCells = [];
let playerName = localStorage.getItem("playerName") || "Player";
let emoji = localStorage.getItem("emoji") || "❌";

// Create board UI
for (let i = 0; i < 9; i++) {
  const cell = document.createElement("div");
  cell.className = "cell";
  cell.dataset.index = i;
  cell.addEventListener("click", () => makeMove(i));
  board.appendChild(cell);
}

// Assign player
gameRef.child("players").once("value").then(snapshot => {
  const players = snapshot.val() || {};

  if (!players.X) {
    playerSymbol = "X";
  } else if (!players.O) {
    playerSymbol = "O";
  } else {
    playerSymbol = "Spectator";
    status.textContent = "You're spectating this game.";
    return;
  }

  gameRef.child(`players/${playerSymbol}`).set({ name: playerName, emoji });
  gameRef.child(`players/${playerSymbol}`).onDisconnect().remove();
  playerInfo.textContent = `You are ${playerName} (${playerSymbol}) ${emoji}`;
});

// Sync game state
gameRef.on("value", snapshot => {
  const data = snapshot.val();

  if (!data) {
    gameRef.set({
      board: Array(9).fill(""),
      turn: "X",
      winner: null,
      players: {}
    });
    return;
  }

  updateBoard(data.board);

  if (data.winner) {
    status.textContent = data.winner === "Draw"
      ? "It's a draw!"
      : `Player ${data.winner} wins!`;
    winningCells = data.winningCells || [];
    highlightWinningCells();
  } else if (playerSymbol !== "Spectator") {
    isMyTurn = (data.turn === playerSymbol);
    status.textContent = isMyTurn
      ? `Your turn (${playerSymbol})`
      : `Opponent's turn (${data.turn})`;
  }
});

// Make move
function makeMove(index) {
  gameRef.transaction(data => {
    if (!data || !data.board || data.board[index] !== "" || data.winner || data.turn !== playerSymbol) return;

    data.board[index] = emoji;
    const result = checkWinner(data.board);
    data.turn = result ? null : (playerSymbol === "X" ? "O" : "X");
    data.winner = result?.winner || null;
    data.winningCells = result?.cells || [];
    return data;
  });
}

// Update board
function updateBoard(boardArray) {
  document.querySelectorAll(".cell").forEach(cell => {
    const i = cell.dataset.index;
    cell.textContent = boardArray[i];
    cell.className = "cell";
    if (winningCells.includes(Number(i))) cell.classList.add("win");
  });
}

// Highlight winning cells
function highlightWinningCells() {
  winningCells.forEach(i => {
    document.querySelector(`.cell[data-index="${i}"]`).classList.add("win");
  });
}

// Check winner
function checkWinner(board) {
  const wins = [
    [0,1,2], [3,4,5], [6,7,8],
    [0,3,6], [1,4,7], [2,5,8],
    [0,4,8], [2,4,6]
  ];
  for (let [a,b,c] of wins) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], cells: [a, b, c] };
    }
  }
  if (board.every(cell => cell !== "")) return { winner: "Draw", cells: [] };
  return null;
}

// Remove player on exit
window.addEventListener("beforeunload", () => {
  if (playerSymbol && playerSymbol !== "Spectator") {
    gameRef.child(`players/${playerSymbol}`).remove();
  }
});

// Reset game
function resetGame() {
  if (playerSymbol !== "X") return;
  gameRef.once("value").then(snapshot => {
    const data = snapshot.val();
    gameRef.set({
      board: Array(9).fill(""),
      turn: "X",
      winner: null,
      players: data.players
    });
  });
}

// Show room
document.getElementById("roomDisplay").textContent = "Room: " + roomId;
document.getElementById("joinScreen").style.display = "none";
document.getElementById("gameScreen").style.display = "block";

// Store name and emoji
function createGame() {
  const name = document.getElementById("playerNameInput").value.trim() || "Player";
  const em = document.getElementById("emojiInput").value.trim() || "❌";
  localStorage.setItem("playerName", name);
  localStorage.setItem("emoji", em);
  const roomId = Math.random().toString(36).substr(2, 6);
  window.location.href = "index.html?room=" + roomId;
}

function joinGame() {
  const name = document.getElementById("playerNameInput").value.trim() || "Player";
  const em = document.getElementById("emojiInput").value.trim() || "❌";
  localStorage.setItem("playerName", name);
  localStorage.setItem("emoji", em);
  const roomId = document.getElementById("roomInput").value.trim();
  if (roomId) {
    window.location.href = "index.html?room=" + roomId;
  }
}
