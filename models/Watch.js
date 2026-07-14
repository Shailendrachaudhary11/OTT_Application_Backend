
const mongoose = require("mongoose");

const watchSchema = new mongoose.Schema(
    {
        user_id: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
        profile_id: { type: mongoose.Schema.Types.ObjectId, ref: "Profile", required: true },

        content_id: { type: mongoose.Schema.Types.ObjectId, ref: "Content", required: true },
        season_id: { type: mongoose.Schema.Types.ObjectId, ref: "Season", default: null },
        episode_id: { type: mongoose.Schema.Types.ObjectId, ref: "Episode", default: null },

        language_id: { type: mongoose.Schema.Types.ObjectId, ref: "Language", required: true },
        playable_type: { type: String, enum: ["MOVIE", "EPISODE"], required: true },

        watched_duration: { type: Number, default: 0 },
        last_position: { type: Number, default: 0 },
        total_duration: { type: Number, required: true },

        completion_rate: { type: Number, default: 0 },
        is_completed: { type: Boolean, default: false },
        last_watched_at: { type: Date, default: Date.now },

        // IMPORTANT FLAGS
        show_in_continue: { type: Boolean, default: true },
    },
    { timestamps: true }
);

// Composite index for uniqueness
watchSchema.index(
    { profile_id: 1, playable_type: 1, episode_id: 1, content_id: 1, language_id: 1 },
    { unique: true }
);

module.exports = mongoose.model("Watch", watchSchema);
