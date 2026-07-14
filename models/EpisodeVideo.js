const mongoose = require("mongoose");

const episodeVideoSchema = new mongoose.Schema(
    {
        episode_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Episode",
            required: true,
            index: true
        },

        language_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Language",
            required: true,
            index: true
        },

        duration: {
            type: Number, // seconds
            required: true
        },

        video_url: {
            type: String,
            required: true
        }
    },
    {
        timestamps: true
    }
);

// One language video per episode
episodeVideoSchema.index(
    { episode_id: 1, language_id: 1 },
    { unique: true }
);

module.exports = mongoose.model("EpisodeVideo", episodeVideoSchema);