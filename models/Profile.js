const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "UserApp",
        required: true
    },

    name: {
        type: String,
        required: true,
        trim: true
    },

    avatar: {
        type: String,
        default: null
    },

    profile_type: {
        type: String,
        enum: ["MAIN", "KIDS"],
        required: true,
    },

    age: {
        type: Number,
    },

    is_visible: {
        type: Boolean,
        default: true
    },

    is_primary: {
        type: Boolean,
        default: false
    },

    is_selected: {
        type: Boolean,
        default: false
    }


}, { timestamps: true });

module.exports = mongoose.model("Profile", profileSchema);
