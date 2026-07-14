const mongoose = require("mongoose");

const contentVideoSchema = new mongoose.Schema(
    {
        content_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Content",
            required: true,
        },

        language_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Language",
            required: true,
        },

        video_url: {
            type: String,
            required: true, // HLS / CDN URL
        },

        duration: {
            type: Number, //  SECONDS (not minutes)
            required: true,
        },

        video_type: {
            type: String,
            enum: ["FULL", "TRAILER"],
            default: "FULL",
        },
    },
    {
        timestamps: {
            createdAt: "created_at",
            updatedAt: false,
        },
    }
);

module.exports = mongoose.model("ContentVideo", contentVideoSchema);
