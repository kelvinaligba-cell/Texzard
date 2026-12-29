
const express = require("express");
const router = express.Router();

const db = require("../database");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");

const sendVerificationEmail = require("../emails/mailer");
const generateVerificationCode = require("../utils/codeGenerator");


// ================================
// REGISTER USER
// ================================

router.post("/register", async (req, res) => {

    const { fullname, username, email, password } = req.body || {};

    if (!fullname || !username || !email || !password) {
        return res.status(400).json({
            message: "Please fill all fields"
        });
    }

    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(cleanUsername)) {
        return res.status(400).json({
            message: "Username must be 3–20 characters and contain only letters, numbers, and underscores."
        });
    }

    try {

        // Check existing email
        const [existingUsers] = await db.promise().query(
            "SELECT id FROM users WHERE email = ?",
            [cleanEmail]
        );

        if (existingUsers.length > 0) {
            return res.status(400).json({
                message: "Email already registered"
            });
        }

        // Check existing username
        const [existingUsernames] = await db.promise().query(
            "SELECT id FROM users WHERE username = ?",
            [cleanUsername]
        );

        if (existingUsernames.length > 0) {
            return res.status(400).json({
                message: "This username is already taken. Please choose another."
            });
        }

        // Check pending registrations for duplicate username
        const [pendingUsernames] = await db.promise().query(
            "SELECT id FROM email_verifications WHERE username = ? AND expires_at > NOW()",
            [cleanUsername]
        );

        if (pendingUsernames.length > 0) {
            return res.status(400).json({
                message: "This username is currently being used for another pending registration."
            });
        }

        const code = generateVerificationCode();
        const hashedPassword = await bcrypt.hash(password, 10);

        await db.promise().query(
            "DELETE FROM email_verifications WHERE email = ?",
            [cleanEmail]
        );

        await db.promise().query(
            `INSERT INTO email_verifications
            (fullname, username, email, password, code, expires_at)
            VALUES (?, ?, ?, ?, ?, DATE_ADD(NOW(), INTERVAL 5 MINUTE))`,
            [fullname.trim(), cleanUsername, cleanEmail, hashedPassword, code]
        );

        await sendVerificationEmail(cleanEmail, code);

        return res.json({
            message: "Verification code sent to your email"
        });

    } catch (error) {

        console.log("Registration error:", error);

        return res.status(500).json({
            message: "Registration failed"
        });

    }

});


// ================================
// VERIFY EMAIL
// ================================

router.post("/verify", async (req, res) => {

    const { email, code } = req.body || {};

    if (!email || !code) {
        return res.status(400).json({
            message: "Email and verification code are required"
        });
    }

    const cleanEmail = email.trim().toLowerCase();

    try {

        const [verification] = await db.promise().query(
            `SELECT * FROM email_verifications
            WHERE email = ? AND code = ?
            AND expires_at > NOW()`,
            [cleanEmail, code.trim()]
        );

        if (verification.length === 0) {
            return res.status(400).json({
                message: "Invalid or expired verification code"
            });
        }

        const user = verification[0];

        // Check whether email is already registered
        const [existingUsers] = await db.promise().query(
            "SELECT id FROM users WHERE email = ?",
            [cleanEmail]
        );

        if (existingUsers.length > 0) {

            await db.promise().query(
                "DELETE FROM email_verifications WHERE email = ?",
                [cleanEmail]
            );

            return res.status(400).json({
                message: "Email already registered"
            });
        }

        // Check whether username was taken meanwhile
        const [existingUsernames] = await db.promise().query(
            "SELECT id FROM users WHERE username = ?",
            [user.username]
        );

        if (existingUsernames.length > 0) {
            return res.status(400).json({
                message: "This username has already been taken. Please register again with another username."
            });
        }

        // Create verified account
        await db.promise().query(
            `INSERT INTO users (fullname, username, email, password)
            VALUES (?, ?, ?, ?)`,
            [user.fullname, user.username, user.email, user.password]
        );

        await db.promise().query(
            "DELETE FROM email_verifications WHERE email = ?",
            [cleanEmail]
        );

        return res.json({
            message: "Email verified and account created successfully"
        });

    } catch (error) {

        console.log("Verification error:", error);

        return res.status(500).json({
            message: "Email verification failed"
        });

    }

});


// ================================
// LOGIN USER
// ================================


router.post("/login", async (req, res) => {

    const { email, password } = req.body || {};

    if (!email || !password) {
        return res.status(400).json({
            message: "Please enter your email and password"
        });
    }

    // Make sure the JWT secret exists
    if (!process.env.JWT_SECRET) {
        console.error("JWT_SECRET is missing from .env");

        return res.status(500).json({
            message: "Server authentication is not configured"
        });
    }

    try {

        const [users] = await db.promise().query(
            `SELECT id, fullname, username, email, password
            FROM users WHERE email = ?`,
            [email.trim().toLowerCase()]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: "Incorrect email or password"
            });
        }

        const user = users[0];

        const passwordMatch = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatch) {
            return res.status(401).json({
                message: "Incorrect email or password"
            });
        }

        // Create a secure login token
        const token = jwt.sign(
            {
                sub: String(user.id)
            },
            process.env.JWT_SECRET,
            {
                expiresIn: "1h"
            }
        );

        return res.json({
            success: true,
            message: "Login successful!",
            token: token,
            user: {
                id: user.id,
                fullname: user.fullname,
                username: user.username,
                email: user.email
            }
        });

    } catch (error) {

        console.log("Login error:", error);

        return res.status(500).json({
            message: "Login failed. Please try again."
        });

    }

});



// ================================
// EXPORT ROUTER
// ================================

module.exports = router;
