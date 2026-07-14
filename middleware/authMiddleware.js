const jwt = require("jsonwebtoken");

const authMiddleware = (roles = []) => {
    // roles string bhi ho sakta hai ("admin")
    if (typeof roles === "string") {
        roles = [roles];
    }

    return (req, res, next) => {
        try {
            const authHeader = req.headers.authorization;
            const token = authHeader && authHeader.split(" ")[1];

            if (!token) {
                return res.status(401).json({
                    success: false,
                    message: "Access Denied: No token provided",
                });
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // req.user attach
            req.user = decoded;

            // console.log(req.user)

            //  ROLE CHECK
            if (roles.length && !roles.includes(decoded.role)) {
                return res.status(403).json({
                    success: false,
                    message: "Access Denied: Insufficient permissions",
                });
            }

            next();
        } catch (err) {
            if (err.name === "TokenExpiredError") {
                return res.status(401).json({
                    success: false,
                    message: "Token expired. Please login again.",
                });
            }
            return res.status(401).json({
                success: false,
                message: "Invalid Token",
            });
        }
    };
};

module.exports = authMiddleware;
