require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const path = require("path");
require("./cron/planExpiryCron");
const { connectRedis } = require("./config/redisClient");

const app = express();

connectDB();
connectRedis();

app.use(cors());
app.use(express.json());

// connectRedis();

app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// Routes
app.use("/api/admin", require("./routes/adminRoutes"));
app.use("/api/user", require("./routes/userRoutes"));

//  Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});

module.exports = app;

// Developed 50+ scalable REST APIs for OTT streaming platform using Node.js and Express.js
// Implemented JWT based authentication system supporting guest and user login
// Designed multi-profile system (Main + Kids profile) with age based content filtering
// Built subscription and plan management system including free and premium plans
// Integrated Stripe Payment Gateway for subscription purchase and payment history
// Implemented Continue Watching system using unified watch tracking model
// Built Watchlist, Reviews, Likes and Reaction APIs for user engagement
// Developed Content discovery system including Trending, New Releases, Movies and Web Series
// Implemnted Redis caching to improve API performance and reduce database load
// Built download system for movies and episodes with download tracking
// Implemented search system by title and language for faster content discovery
// Added rate limiting for login APIs to prevent abuse and brute force attacks
// Designed notification system for user activity and profile updates
// Optimized MongoDB queries using aggregation pipelines and indexing

// OTT Streaming Platform Backend
// Tech: Node.js | Express.js | MongoDB | Redis | Stripe
// Developed scalable backend APIs for OTT streaming application
// Implemented JWT authentication with guest and registered user roles
// Built subscription system with Stripe payment integration
// Designed multi-profile user management system
// Impemented watch history, continue watching and download features
// Optimized APIs using Redis caching and MongoDB aggregation
// Developed search, watchlist and content recommendation APIs