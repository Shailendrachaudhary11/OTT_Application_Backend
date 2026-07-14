const { client } = require("../config/redisClient");

const rateLimitLogin = async (req, res, next) => {
    try {
        const { phone } = req.body;

        const key = `login:${phone}`;

        const attempts = await client.incr(key);

        if (attempts === 1) {
            await client.expire(key, 60); // 1 minute window
        }

        if (attempts > 5) {
            return res.status(429).json({
                success: false,
                message: "Too many login attempts. Try again after 1 minute."
            });
        }

        next();
    } catch (error) {
        next();
    }
};

module.exports = rateLimitLogin;