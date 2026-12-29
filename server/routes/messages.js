
const express = require("express");
const router = express.Router();

const db = require("../database");


// ======================================
// CREATE OR FIND A CONVERSATION
// ======================================

router.post("/conversations", async (req, res) => {
    try {
        const { userId, otherUserId } = req.body;

        if (
            !Number.isInteger(Number(userId)) ||
            !Number.isInteger(Number(otherUserId)) ||
            Number(userId) <= 0 ||
            Number(otherUserId) <= 0 ||
            Number(userId) === Number(otherUserId)
        ) {
            return res.status(400).json({
                message: "Invalid user IDs."
            });
        }

        const [users] = await db.promise().query(
            "SELECT id FROM users WHERE id IN (?, ?)",
            [userId, otherUserId]
        );

        if (users.length !== 2) {
            return res.status(404).json({
                message: "One or both users were not found."
            });
        }

        const [existing] = await db.promise().query(
            `SELECT c.id
             FROM conversations c
             JOIN conversation_members m1
                ON c.id = m1.conversation_id
             JOIN conversation_members m2
                ON c.id = m2.conversation_id
             WHERE m1.user_id = ?
             AND m2.user_id = ?
             AND (
                SELECT COUNT(*)
                FROM conversation_members
                WHERE conversation_id = c.id
             ) = 2
             LIMIT 1`,
            [userId, otherUserId]
        );

        if (existing.length > 0) {
            return res.json({
                success: true,
                conversationId: existing[0].id,
                existing: true
            });
        }

        const [conversation] = await db.promise().query(
            "INSERT INTO conversations () VALUES ()"
        );

        const conversationId = conversation.insertId;

        await db.promise().query(
            `INSERT INTO conversation_members
             (conversation_id, user_id)
             VALUES (?, ?), (?, ?)`,
            [conversationId, userId, conversationId, otherUserId]
        );

        res.status(201).json({
            success: true,
            conversationId,
            existing: false
        });

    } catch (error) {
        console.error("Conversation error:", error);

        res.status(500).json({
            message: "Could not create conversation."
        });
    }
});


// ======================================
// GET ALL CONVERSATIONS FOR A USER
// ======================================


router.get("/conversations/:userId", async (req, res) => {
    try {
        const userId = Number(req.params.userId);

        if (!Number.isInteger(userId) || userId <= 0) {
            return res.status(400).json({
                message: "Invalid user ID."
            });
        }

        const [conversations] = await db.promise().query(
            `SELECT
                c.id AS conversation_id,
                u.id AS user_id,
                u.fullname,
                u.username,
                u.profile_picture,
                u.status,

                (
                    SELECT message_text
                    FROM messages
                    WHERE conversation_id = c.id
                    ORDER BY created_at DESC, id DESC
                    LIMIT 1
                ) AS last_message,

                (
                    SELECT created_at
                    FROM messages
                    WHERE conversation_id = c.id
                    ORDER BY created_at DESC, id DESC
                    LIMIT 1
                ) AS last_message_at,

                (
                    SELECT COUNT(*)
                    FROM messages
                    WHERE conversation_id = c.id
                    AND sender_id != ?
                    AND read_at IS NULL
                ) AS unread_count

             FROM conversation_members mine

             JOIN conversations c
                ON c.id = mine.conversation_id

             JOIN conversation_members other
                ON other.conversation_id = c.id
                AND other.user_id != mine.user_id

             JOIN users u
                ON u.id = other.user_id

             WHERE mine.user_id = ?

             ORDER BY COALESCE(
                (
                    SELECT MAX(created_at)
                    FROM messages
                    WHERE conversation_id = c.id
                ),
                c.created_at
             ) DESC`,
            [userId, userId]
        );

        res.json({
            success: true,
            conversations
        });

    } catch (error) {
        console.error("Get conversations error:", error);

        res.status(500).json({
            message: "Could not load conversations."
        });
    }
});



// ======================================
// SEND A MESSAGE
// ======================================


router.post("/conversations/:conversationId/messages", async (req, res) => {
    try {
        const conversationId = Number(req.params.conversationId);
        const { senderId, messageText } = req.body;

        if (
            !Number.isInteger(conversationId) ||
            conversationId <= 0 ||
            !Number.isInteger(Number(senderId)) ||
            Number(senderId) <= 0 ||
            typeof messageText !== "string" ||
            !messageText.trim()
        ) {
            return res.status(400).json({
                message: "Please provide a valid message."
            });
        }

        // GET CONVERSATION MEMBERS
        const [members] = await db.promise().query(
            `SELECT user_id
             FROM conversation_members
             WHERE conversation_id = ?`,
            [conversationId]
        );

        const senderIsMember = members.some(
            member => Number(member.user_id) === Number(senderId)
        );

        if (!senderIsMember) {
            return res.status(403).json({
                message: "You are not a member of this conversation."
            });
        }

        // FIND THE OTHER PARTICIPANT
        const recipient = members.find(
            member => Number(member.user_id) !== Number(senderId)
        );

        // SAVE MESSAGE
        const [result] = await db.promise().query(
            `INSERT INTO messages
             (conversation_id, sender_id, message_text)
             VALUES (?, ?, ?)`,
            [conversationId, senderId, messageText.trim()]
        );

        // GET SAVED MESSAGE
        const [savedMessages] = await db.promise().query(
            `SELECT
                m.id,
                m.conversation_id,
                m.sender_id,
                m.message_text,
                m.message_type,
                m.is_edited,
                m.created_at,
                m.delivered_at,
                m.read_at,
                u.fullname,
                u.username
             FROM messages m
             JOIN users u ON u.id = m.sender_id
             WHERE m.id = ?`,
            [result.insertId]
        );

        const savedMessage = savedMessages[0];

        // SEND REAL-TIME NOTIFICATION
        const io = req.app.get("io");

        if (io) {

            let notification = io.to(
                `conversation_${conversationId}`
            );

            if (recipient) {
                notification = notification.to(
                    `user_${recipient.user_id}`
                );
            }

            notification.emit("new_message", savedMessage);

        }

        res.status(201).json({
            success: true,
            message: "Message sent successfully.",
            messageId: result.insertId
        });

    } catch (error) {
        console.error("Send message error:", error);

        res.status(500).json({
            message: "Could not send message."
        });
    }
});


// ======================================
// MARK MESSAGES AS DELIVERED
// ======================================

router.post("/conversations/:conversationId/delivered", async (req, res) => {
    try {
        const conversationId = Number(req.params.conversationId);
        const { userId } = req.body;

        if (
            !Number.isInteger(conversationId) ||
            conversationId <= 0 ||
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid details."
            });
        }

        const [members] = await db.promise().query(
            `SELECT id
             FROM conversation_members
             WHERE conversation_id = ?
             AND user_id = ?`,
            [conversationId, userId]
        );

        if (!members.length) {
            return res.status(403).json({
                message: "Not a conversation member."
            });
        }

        await db.promise().query(
            `UPDATE messages
             SET delivered_at = CURRENT_TIMESTAMP
             WHERE conversation_id = ?
             AND sender_id != ?
             AND delivered_at IS NULL`,
            [conversationId, userId]
        );

        const io = req.app.get("io");

        if (io) {
            io.to(`conversation_${conversationId}`)
                .emit("messages_delivered", {
                    conversationId,
                    userId: Number(userId)
                });
        }

        res.json({ success: true });

    } catch (error) {
        console.error("Delivery update error:", error);

        res.status(500).json({
            message: "Could not update delivery status."
        });
    }
});


// ======================================
// MARK MESSAGES AS READ
// ======================================

router.post("/conversations/:conversationId/read", async (req, res) => {
    try {
        const conversationId = Number(req.params.conversationId);
        const { userId } = req.body;

        if (
            !Number.isInteger(conversationId) ||
            conversationId <= 0 ||
            !Number.isInteger(Number(userId)) ||
            Number(userId) <= 0
        ) {
            return res.status(400).json({
                message: "Invalid details."
            });
        }

        const [members] = await db.promise().query(
            `SELECT id
             FROM conversation_members
             WHERE conversation_id = ?
             AND user_id = ?`,
            [conversationId, userId]
        );

        if (!members.length) {
            return res.status(403).json({
                message: "Not a conversation member."
            });
        }

        await db.promise().query(
            `UPDATE messages
             SET
                delivered_at = COALESCE(delivered_at, CURRENT_TIMESTAMP),
                read_at = CURRENT_TIMESTAMP
             WHERE conversation_id = ?
             AND sender_id != ?
             AND read_at IS NULL`,
            [conversationId, userId]
        );

        const io = req.app.get("io");

        if (io) {
            io.to(`conversation_${conversationId}`)
                .emit("messages_read", {
                    conversationId,
                    userId: Number(userId)
                });
        }

        res.json({ success: true });

    } catch (error) {
        console.error("Read update error:", error);

        res.status(500).json({
            message: "Could not update read status."
        });
    }
});


// ======================================
// GET MESSAGES IN A CONVERSATION
// ======================================

router.get("/conversations/:conversationId/messages", async (req, res) => {
    try {
        const conversationId = Number(req.params.conversationId);
        const userId = Number(req.query.userId);

        if (
            !Number.isInteger(conversationId) ||
            conversationId <= 0 ||
            !Number.isInteger(userId) ||
            userId <= 0
        ) {
            return res.status(400).json({
                message: "Invalid conversation or user ID."
            });
        }

        const [members] = await db.promise().query(
            `SELECT id
             FROM conversation_members
             WHERE conversation_id = ?
             AND user_id = ?`,
            [conversationId, userId]
        );

        if (!members.length) {
            return res.status(403).json({
                message: "You cannot access this conversation."
            });
        }

        const [messages] = await db.promise().query(
            `SELECT
                m.id,
                m.conversation_id,
                m.sender_id,
                m.message_text,
                m.message_type,
                m.is_edited,
                m.created_at,
                m.delivered_at,
                m.read_at,
                u.fullname,
                u.username
             FROM messages m
             JOIN users u ON u.id = m.sender_id
             WHERE m.conversation_id = ?
             ORDER BY m.created_at ASC, m.id ASC`,
            [conversationId]
        );

        res.json({
            success: true,
            messages
        });

    } catch (error) {
        console.error("Load messages error:", error);

        res.status(500).json({
            message: "Could not load messages."
        });
    }
});


module.exports = router;
