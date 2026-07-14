const mongoose = require("mongoose");

const seasonSchema = new mongoose.Schema({
    content_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Content",
        required: true
    },

    season_number: {
        type: Number,
        required: true
    },

    title: String,

    is_deleted: {
        type: Boolean,
        default: false
    },


    deletedAt: { type: Date, default: null },


    status: {
        type: String,
        enum: ["DRAFT", "READY", "PUBLISHED"],
        default: "DRAFT"
    }
}, { timestamps: true });

seasonSchema.index({ content_id: 1, season_number: 1 }, { unique: true });

module.exports = mongoose.model("Season", seasonSchema);
