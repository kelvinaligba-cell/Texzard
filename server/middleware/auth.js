
const jwt = require("jsonwebtoken");

function authenticateToken(req, res, next) {

    const authHeader = req.headers["authorization"];

    const token = authHeader && authHeader.split(" ")[1];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Authentication required. Please log in."
        });
    }

    if (!process.env.JWT_SECRET) {
        console.error("JWT_SECRET is missing.");

        return res.status(500).json({
            success: false,
            message: "Authentication is not configured."
        });
    }

    jwt.verify(token, process.env.JWT_SECRET, (error, decoded) => {

        if (error) {
            return res.status(403).json({
                success: false,
                message: "Invalid or expired login token."
            });
        }

        req.user = {
            id: Number(decoded.sub)
        };

        next();

    });

}

module.exports = authenticateToken;