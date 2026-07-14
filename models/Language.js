const mongoose = require("mongoose");

const languageSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
            unique: true,
        },

        code: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            unique: true, // hi, en, ta
        },

        status: {
            type: String,
            enum: ["ACTIVE", "INACTIVE"],
            default: "ACTIVE",
        },
    },
    { timestamps: true }
);

languageSchema.pre("save", function (next) {
    if (this.name && typeof this.name === "string") {
        this.name = this.name
            .toLowerCase()
            .trim()
            .split(/\s+/)
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
    }
});

module.exports = mongoose.model("Language", languageSchema);
