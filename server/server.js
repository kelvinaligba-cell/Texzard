
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const http = require("http");
const jwt = require("jsonwebtoken");
const { Server } = require("socket.io");

const db = require("./database");

const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const messageRoutes = require("./routes/messages");

const app = express();
const server = http.createServer(app);

// ======================================
// SERVER CONFIGURATION
// ======================================

const PORT = process.env.PORT || 5000;

if (!process.env.JWT_SECRET) {
    console.error("ERROR: JWT_SECRET is missing from your environment.");
    process.exit(1);
}

// ======================================
// CORS CONFIGURATION
// ======================================

const allowedOrigins = [
    "http://localhost:5500",
    "http://127.0.0.1:5500",
    "http://localhost:5501",
    "http://127.0.0.1:5501",
    process.env.FRONTEND_URL
].filter(Boolean);

const corsOptions = {
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: false
};

// Normal API requests
app.use(cors(corsOptions));

// Handle JSON and form data
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({
    extended: true,
    limit: "1mb"
}));

// ======================================
// SOCKET.IO CONFIGURATION
// ======================================

const io = new Server(server, {
    cors: corsOptions
});

app.set("io", io);

// ======================================
// API ROUTES
// ======================================

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/messages", messageRoutes);

// ======================================
// SERVER HEALTH CHECK
// ======================================

app.get("/", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Texzard Server is running ⚡",
        status: "online"
    });
});

// ======================================
// SOCKET.IO JWT AUTHENTICATION
// ======================================

io.use((socket, next) => {
    try {
        const token = socket.handshake.auth?.token;

        if (!token) {
            return next(new Error("Authentication required."));
        }

        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        const userId = Number(decoded.sub);

        if (!Number.isInteger(userId) || userId <= 0) {
            return next(new Error("Invalid user account."));
        }

        // Only trust identity from the verified token.
        socket.data.userId = userId;

        next();

    } catch (error) {
        console.error("Socket authentication failed:", error.message);

        next(new Error("Invalid or expired login token."));
    }
});

// ======================================
// SOCKET.IO CONNECTION
// ======================================

io.on("connection", async (socket) => {
    const userId = socket.data.userId;

    console.log(`Authenticated user connected: ${userId}`);

    try {
        // Private notification room
        await socket.join(`user_${userId}`);

        // ==================================
        // JOIN CONVERSATION
        // ==================================

        socket.on("join_conversation", async (data) => {
            try {
                const conversationId = Number(data?.conversationId);

                if (
                    !Number.isInteger(conversationId) ||
                    conversationId <= 0
                ) {
                    socket.emit("conversation_error", {
                        message: "Invalid conversation details."
                    });
                    return;
                }

                // Verify conversation membership
                const [members] = await db.promise().query(
                    `SELECT id
                     FROM conversation_members
                     WHERE conversation_id = ?
                     AND user_id = ?
                     LIMIT 1`,
                    [conversationId, userId]
                );

                if (members.length === 0) {
                    socket.emit("conversation_error", {
                        message: "You are not allowed to join this conversation."
                    });
                    return;
                }

                // Leave previous conversation rooms
                for (const room of socket.rooms) {
                    if (room.startsWith("conversation_")) {
                        await socket.leave(room);
                    }
                }

                // Join authorized conversation
                const roomName = `conversation_${conversationId}`;

                await socket.join(roomName);

                socket.data.conversationId = conversationId;

                socket.emit("conversation_joined", {
                    conversationId
                });

                console.log(`User ${userId} joined ${roomName}`);

            } catch (error) {
                console.error("Conversation room error:", error);

                socket.emit("conversation_error", {
                    message: "Could not join conversation."
                });
            }
        });

        // ==================================
        // TYPING INDICATOR
        // ==================================

        socket.on("typing", () => {
            const conversationId = socket.data.conversationId;

            if (!conversationId) return;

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
            const conversationId = socket.data.conversationId;

            if (!conversationId) return;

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
            const conversationId = socket.data.conversationId;

            if (conversationId) {
                socket.to(`conversation_${conversationId}`).emit(
                    "user_stop_typing",
                    {
                        userId,
                        conversationId
                    }
                );
            }

            console.log(`User disconnected: ${userId}`);
        });

    } catch (error) {
        console.error("Socket connection setup failed:", error);
        socket.disconnect(true);
    }
});

// ======================================
// SERVER ERROR HANDLING
// ======================================

server.on("error", (error) => {
    console.error("Texzard server error:", error.message);
});

// ======================================
// START SERVER
// ======================================

server.listen(PORT, "0.0.0.0", () => {
    console.log("----------------------------------");
    console.log("⚡ TEXZARD SERVER STARTED");
    console.log("----------------------------------");
    console.log(`Port: ${PORT}`);
    console.log("API: http://localhost:" + PORT);
    console.log("Frontend origins allowed:");
    allowedOrigins.forEach(origin => console.log(" - " + origin));
    console.log("----------------------------------");
});
