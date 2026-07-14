
const mongoose = require("mongoose");

const episodeSchema = new mongoose.Schema(
    {
        content_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Content",
            required: true,
            index: true
        },

        season_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Season",
            required: true,
            index: true
        },

        episode_number: {
            type: Number,
            required: true
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        description: {
            type: String,
            trim: true
        },

        is_deleted: {
            type: Boolean,
            default: false
        },

        deletedAt: { type: Date, default: null },

        status: {
            type: String,
            enum: ["DRAFT", "READY", "PUBLISHED"],
            default: "DRAFT",
            index: true
        }
    },
    {
        timestamps: true
    }
);

// One episode number per season
episodeSchema.index(
    { season_id: 1, episode_number: 1 },
    { unique: true }
);

module.exports = mongoose.model("Episode", episodeSchema);