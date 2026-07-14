const mongoose = require("mongoose");

const contentTypeSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true
        },

        code: {
            type: String,
            required: true,
            uppercase: true,
            unique: true
        },

        has_season: {
            type: Boolean,
            default: false
        },

        // has_episode: {
        //     type: Boolean,
        //     default: false
        // },

        status: {
            type: String,
            enum: ["ACTIVE", "INACTIVE"],
            default: "ACTIVE"
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("ContentType", contentTypeSchema);
