const mongoose = require("mongoose");

const contentSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            unique: true,
            trim: true
        },

        description: {
            type: String,
            required: true,
            trim: true
        },

        type: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "ContentType",
            required: true
        },

        release_date: {
            type: Date,
            required: true
        },

        age_rating: {
            type: String,
            required: true
        },

        is_premium: {
            type: Boolean,
            default: false
        },

        poster_url: {
            type: String,
            required: true
        },

        categories: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Category"
            }
        ],

        main_category: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "Category"
            }
        ],

        status: {
            type: String,
            enum: ["DRAFT", "TRAILER_ONLY", "UPCOMING", "READY", "PUBLISHED"],
            default: "DRAFT"
        },

        is_deleted: {
            type: Boolean,
            default: false
        },

        deletedAt: { type: Date, default: null },

        created_by: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        }
    },
    { timestamps: true }
);

contentSchema.pre("save", function (next) {
    if (this.title && typeof this.title === "string") {
        this.title = this.title
            .toLowerCase()
            .trim()
            .split(/\s+/)
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
    }
});

// contentSchema.index({ slug: 1 }, { unique: true });

module.exports = mongoose.model("Content", contentSchema);
