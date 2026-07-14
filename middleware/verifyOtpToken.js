const jwt = require("jsonwebtoken");

const verifyOtpToken = (req, res, next) => {
    try {
        //  Token lena (Authorization: Bearer TOKEN)
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Authorization token required"
            });
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return res.status(401).json({
                success: false,
                message: "Token missing"
            });
        }

        //  Token verify
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        //  Purpose check
        if (
            decoded.purpose !== "otp_verify"
        ) {
            return res.status(403).json({
                success: false,
                message: "Invalid token purpose"
            });
        }


        //  user id attach
        req.userId = decoded.userId;

        next();

    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

module.exports = verifyOtpToken;