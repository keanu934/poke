const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

let waitingPlayer = null;

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  /* WAIT FOR SECOND PLAYER */
  if (waitingPlayer && waitingPlayer.connected) {
    const room = waitingPlayer.id + "#" + socket.id;

    socket.join(room);
    waitingPlayer.join(room);

    /* SEND START ONLY WHEN 2 PLAYERS ARE READY */
    io.to(room).emit("startGame", {
      room: room,
      firstTurn: waitingPlayer.id,
    });

    waitingPlayer = null;
  } else {
    waitingPlayer = socket;
    socket.emit("waiting");
  }

  socket.on("playerMove", (data) => {
    socket.to(data.room).emit("enemyMove", data);
  });

  socket.on("disconnect", () => {
    if (waitingPlayer && waitingPlayer.id === socket.id) {
      waitingPlayer = null;
    }

    console.log("Disconnected:", socket.id);
  });
});

const PORT = 3001;
server.listen(PORT, () => {
  console.log("Running on http://localhost:" + PORT);
});
