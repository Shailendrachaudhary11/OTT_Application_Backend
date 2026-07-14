// models/Payment.js
const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "UserApp",
        required: true
    },

    plan_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Plan",
        required: true
    },

    amount: {
        type: Number,
        required: true
    },

    currency: {
        type: String,
        default: "INR"
    },

    provider: {
        type: String,
        enum: ["STRIPE", "DUMMY"],
        default: "STRIPE"
    },

    transaction_id: {
        type: String   // Stripe session ID / future Razorpay ID
    },

    status: {
        type: String,
        enum: ["PENDING", "SUCCESS", "FAILED"],
        default: "CREATED"
    },

    type: {
        type: String,
        enum: ["PURCHASE", "UPGRADE", "AUTO_RENEWAL"],
        default: "PURCHASE"
    },



}, { timestamps: true });

module.exports = mongoose.model("Payment", paymentSchema);
