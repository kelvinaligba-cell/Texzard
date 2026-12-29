
const express = require("express");
const router = express.Router();

const db = require("../database");
const authenticateToken = require("../middleware/auth");

// ======================================
// SEARCH USERS BY USERNAME
// JWT PROTECTED
// ======================================

router.get("/search", authenticateToken, async (req, res) => {

    try {

        const username = (req.query.username || "").trim();

        if (username.length < 2) {
            return res.status(400).json({
                success: false,
                message: "Enter at least 2 characters."
            });
        }

        const searchTerm = `%${username}%`;

        const [users] = await db.promise().query(
            `SELECT id, fullname, username, profile_picture, status
             FROM users
             WHERE username LIKE ?
             AND id != ?
             LIMIT 20`,
            [searchTerm, req.user.id]
        );

        return res.json({
            success: true,
            users
        });

    } catch (error) {

        console.error("User search error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to search users."
        });

    }

});

module.exports = router;
