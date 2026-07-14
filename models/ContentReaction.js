const mongoose = require("mongoose");

const contentReactionSchema = new mongoose.Schema(
    {
        user_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },

        profile_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Profile",
            required: true,
            index: true
        },

        content_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Content",
            required: true,
            index: true
        },

        reaction: {
            type: String,
            enum: ["LIKE"],
            required: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("ContentReaction", contentReactionSchema);