const mongoose = require("mongoose");

const watchlistSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    profile_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Profile",
        required: true
    },
    content_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Content", // movie / series
        required: true
    }
}, { timestamps: true });

// duplicate avoid
watchlistSchema.index(
    { user_id: 1, profile_id: 1, content_id: 1 },
    { unique: true }
);

module.exports = mongoose.model("Watchlist", watchlistSchema);
