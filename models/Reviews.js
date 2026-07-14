const mongoose = require("mongoose");


const reviewSchema = new mongoose.Schema({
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
        ref: "Content", // movie OR series
        required: true,
        index: true
    },

    rating: {
        type: Number,
        min: 1,
        max: 5,
        required: true
    },

    comment: {
        type: String,
        trim: true
    }
}, { timestamps: true });

module.exports = mongoose.model("Reviews", reviewSchema);