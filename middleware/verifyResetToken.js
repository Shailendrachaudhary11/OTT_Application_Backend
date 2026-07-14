const jwt = require("jsonwebtoken");

// Middleware to verify reset password token only
const verifyResetToken = (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({ success: false, message: "Authorization token required" });
        }

        const token = authHeader.split(" ")[1];
        if (!token) return res.status(401).json({ success: false, message: "Token missing" });

        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        // Only allow reset_password purpose
        if (decoded.purpose !== "reset_password") {
            return res.status(403).json({ success: false, message: "Invalid token for password reset" });
        }

        req.userId = decoded.userId;
        next();

    } catch (error) {
        return res.status(401).json({ success: false, message: "Invalid or expired token" });
    }
};

module.exports = verifyResetToken;
