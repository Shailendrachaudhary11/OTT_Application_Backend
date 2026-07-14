const mongoose = require("mongoose");

const planSchema = new mongoose.Schema(
    {
        // INTERNAL LOGIC CODE (never shown to user)
        code: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true
            // e.g. FREE, BASIC_HD, PREMIUM_4K, MOBILE_ONLY
        },

        price: {
            type: Number,
            required: true,
            min: 0
        },

        duration_days: {
            type: Number,
            required: true,
            min: 0 // 0 = free forever
        },

        ads: {
            type: Boolean,
            default: true
        },

        ads_frequency: {
            type: Number,
            default: 0,
            min: 0,
            max: 6
        },

        max_profiles: {
            type: Number,
            default: 1,
            min: 1,
            max: 6
        },

        video_quality: {
            type: String,
            enum: ["SD", "HD", "FHD", "4K"],
            default: "SD"
        },

        downloads_allowed: {
            type: Boolean,
            default: false

        },

        is_active: {
            type: Boolean,
            default: true
        }
    },
    { timestamps: true }
);

module.exports = mongoose.model("Plan", planSchema);
