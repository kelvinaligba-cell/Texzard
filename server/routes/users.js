
const express = require("express");
const router = express.Router();

const db = require("../database");

// SEARCH USERS BY USERNAME
router.get("/search", async (req, res) => {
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
             LIMIT 20`,
            [searchTerm]
        );

        res.json({
            success: true,
            users
        });

    } catch (error) {
        console.error("User search error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to search users."
        });
    }
});

module.exports = router;
