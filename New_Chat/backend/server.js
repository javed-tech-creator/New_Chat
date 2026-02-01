import express from "express";
import http from "http";
import { Server } from "socket.io";
import mongoose from "mongoose";
import cors from "cors";
import User from "./models/User.js";
import Message from "./models/Message.js";

const app = express();
const server = http.createServer(app);

mongoose.connect("mongodb://127.0.0.1:27017/chat_db");

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    credentials: true,
  },
});

app.use(cors());
app.use(express.json());

const onlineUsers = {}; // userId -> socketId

io.on("connection", (socket) => {
  console.log("Connected:", socket.id);

  socket.on("register", (userId) => {
    onlineUsers[userId] = socket.id;
    console.log("User online:", userId);
  });

  socket.on("send_message", async ({ sender, receiver, text }) => {
    const message = await Message.create({ sender, receiver, text });

    const receiverSocket = onlineUsers[receiver];
    if (receiverSocket) {
      io.to(receiverSocket).emit("receive_message", message);
    }
  });

  socket.on("disconnect", () => {
    for (const key in onlineUsers) {
      if (onlineUsers[key] === socket.id) {
        delete onlineUsers[key];
      }
    }
  });
});

app.get("/users", async (req, res) => {
  const users = await User.find();
  res.json(users);
});

app.get("/messages/:user1/:user2", async (req, res) => {
  const { user1, user2 } = req.params;

  const messages = await Message.find({
    $or: [
      { sender: user1, receiver: user2 },
      { sender: user2, receiver: user1 },
    ],
  }).sort({ createdAt: 1 });

  res.json(messages);
});

server.listen(5000, () => {
  console.log("Server running on 5000");
});
