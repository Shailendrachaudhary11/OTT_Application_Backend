const { client } = require("../config/redisClient");

const rateLimitGuestLogin = async (req, res, next) => {
    try {
        // Use IP as key because guest has no account
        const key = `guestLogin:${req.ip}`;

        // Increment the counter
        const attempts = await client.incr(key);

        // If first attempt, set expiry (1 minute)
        if (attempts === 1) {
            await client.expire(key, 60);
        }

        // Limit: 5 requests per minute
        if (attempts > 5) {
            return res.status(429).json({
                success: false,
                message: "Too many guest login attempts. Try again after 1 minute."
            });
        }

        next(); // Allowed
    } catch (err) {
        console.error("Rate limiter error:", err);
        next(); // If Redis fails, allow request
    }
};

module.exports = rateLimitGuestLogin;