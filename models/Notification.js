const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        // kis user ko notification
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "UserApp",
            required: true
        },

        // multi-profile OTT (Netflix type)
        profileId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Profile",
            default: null
        },

        title: {
            type: String,
            required: true,
            trim: true
        },

        message: {
            type: String,
            required: true
        },
        
        // kis type ka notification
        type: {
            type: String,
            enum: [
                "SYSTEM",     // app updates, maintenance
                "CONTENT",    // new movie / episode
                "PLAN",       // plan expiry / upgrade
                "PAYMENT",    // payment success / failed
                "WATCH",      // continue watching reminder
                "ADMIN"       // admin messages
            ],
            required: true
        },

        // kis cheez se related hai
        reference: {
            referenceId: {
                type: mongoose.Schema.Types.ObjectId,
                default: null
            },
            referenceType: {
                type: String,
                default: null
            }
        },

        // read / unread
        isRead: {
            type: Boolean,
            default: false
        },

        // soft delete
        isDeleted: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true // createdAt, updatedAt
    }
);

module.exports = mongoose.model("Notification", notificationSchema);