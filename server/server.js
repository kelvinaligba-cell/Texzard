
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");
const { Server } = require("socket.io");

const db = require("./database");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const messageRoutes = require("./routes/messages");

const app = express();

const server = http.createServer(app);

const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.set("io", io);

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

app.get("/", (req, res) => {
    res.send("Texzard Server is running 🚀");
});


// ======================================
// SOCKET.IO CONNECTION
// ======================================

io.on("connection", (socket) => {

    console.log("A user connected to Texzard ⚡");


    // ==================================
    // JOIN CONVERSATION
    // ==================================


socket.on("join_conversation", async (data) => {

    try {

        const conversationId = Number(data.conversationId);
        const userId = Number(data.userId);

        if (
            !Number.isInteger(conversationId) ||
            conversationId <= 0 ||
            !Number.isInteger(userId) ||
            userId <= 0
        ) {
            socket.emit("conversation_error", {
                message: "Invalid conversation details."
            });

            return;
        }

        const [members] = await db.promise().query(
            `SELECT id
             FROM conversation_members
             WHERE conversation_id = ?
             AND user_id = ?`,
            [conversationId, userId]
        );

        if (members.length === 0) {

            socket.emit("conversation_error", {
                message: "You are not allowed to join this conversation."
            });

            return;
        }

        // Leave previous active conversation rooms only
        for (const room of socket.rooms) {

            if (room.startsWith("conversation_")) {
                await socket.leave(room);
            }

        }

        // Join personal notification room
        const personalRoom = `user_${userId}`;

        await socket.join(personalRoom);

        // Join active conversation room
        const roomName = `conversation_${conversationId}`;

        await socket.join(roomName);

        socket.data.userId = userId;
        socket.data.conversationId = conversationId;

        socket.emit("conversation_joined", {
            conversationId
        });

        console.log(
            `User ${userId} joined ${personalRoom} and ${roomName}`
        );

    } catch (error) {

        console.error("Socket room error:", error);

        socket.emit("conversation_error", {
            message: "Could not join conversation."
        });

    }

});


    // ==================================
    // TYPING INDICATOR
    // ==================================

    socket.on("typing", (data) => {


        console.log("TYPING EVENT RECEIVED:", socket.data.userId);

        const userId = socket.data.userId;
        const conversationId = socket.data.conversationId;

        if (!userId || !conversationId) return;

        socket.to(`conversation_${conversationId}`).emit(
            "user_typing",
            {
                userId,
                conversationId
            }
        );

    });


    // ==================================
    // STOP TYPING
    // ==================================

   socket.on("stop_typing", () => {

    const userId = socket.data.userId;
    const conversationId = socket.data.conversationId;

    if (!userId || !conversationId) return;

    socket.to(`conversation_${conversationId}`).emit(
        "user_stop_typing",
        {
            userId,
            conversationId
        }
    );

});


    // ==================================
    // DISCONNECT
    // ==================================

    socket.on("disconnect", () => {

        const userId = socket.data.userId;
        const conversationId = socket.data.conversationId;

        if (userId && conversationId) {

            socket.to(`conversation_${conversationId}`).emit(
                "user_stop_typing",
                {
                    userId,
                    conversationId
                }
            );

        }

        console.log("A user disconnected from Texzard");

    });

});


// ======================================
// START SERVER
// ======================================

const PORT = 5000;

server.listen(PORT, () => {
    console.log(`Texzard Server running on port ${PORT}`);
});
