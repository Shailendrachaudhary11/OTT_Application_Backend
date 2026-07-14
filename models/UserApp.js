

const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
    phone: {
        type: String
    },

    status: {
        type: String,
        enum: ["Active", "InActive"],
        default: "Active"
    },

    plan: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Plan",
        default: null
    },

    plan_start_date: Date,
    plan_end_date: Date,

    auto_renewal: {
        type: Boolean,
        default: false
    }

}, { timestamps: true });

module.exports = mongoose.model("UserApp", userSchema);
