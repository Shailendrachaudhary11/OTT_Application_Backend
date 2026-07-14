const mongoose = require("mongoose");

const downloadSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "UserApp",
        required: true
    },

    profileId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Profile",
        required: true
    },

    contentId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Content",
        required: true
    },

    seasonId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Season",
        default: null
    },

    episodeId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Episode",
        default: null
    },

    contentType: {
        type: String,
        enum: ["MOVIE", "EPISODE"],
        required: true
    },

    downloadedAt: {
        type: Date,
        default: Date.now
    },
   
}, { timestamps: true });

module.exports = mongoose.model("Download", downloadSchema);