const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        parent_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            default: null // null = MAIN CATEGORY
        },

        // icon_url: {
        //     type: String
        // },

        status: {
            type: String,
            enum: ["ACTIVE", "INACTIVE"],
            default: "ACTIVE"
        }
    },
    { timestamps: true }
);

categorySchema.index({ name: 1, parent_id: 1 }, { unique: true });

categorySchema.pre("save", function (next) {
    if (this.name && typeof this.name === "string") {
        this.name = this.name
            .toLowerCase()
            .trim()
            .split(/\s+/)
            .map(w => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
    }
});

module.exports = mongoose.model("Category", categorySchema);
