const mongoose = require("mongoose");

const adsSchema = new mongoose.Schema(
  {
    // Internal ad code (never shown to user)
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      immutable: true // AD_001, AD_PRE_01
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    // Video URL (mp4 / hls ad)
    ad_url: {
      type: String,
      required: true
    },

    // PRE_ROLL | MID_ROLL | POST_ROLL
    // ad_type: {
    //   type: String,
    //   enum: ["PRE_ROLL", "MID_ROLL", "POST_ROLL"],
    //   required: true
    // },

    // ad duration in seconds
    duration_seconds: {
      type: Number,
      required: true,
      min: 1
    },

    // skippable ad?
    is_skippable: {
      type: Boolean,
      default: false
    },

    // skip after how many seconds
    skip_after_seconds: {
      type: Number
    },

    // Targeting (optional)
    // min_plan_price: {
    //     type: Number,
    //     default: 0
    // },

    // max_plan_price: {
    //     type: Number,
    //     default: null
    // },

    // Ad active or paused
    is_active: {
      type: Boolean,
      default: true
    },

    // Impression cap (per day / campaign)
    // max_impressions: {
    //     type: Number,
    //     default: 0 // 0 = unlimited
    // },

    // impressions_served: {
    //     type: Number,
    //     default: 0
    // }
  },
  { timestamps: true }
);

// Indexes (performance)
// adsSchema.index({ ad_type: 1 });
adsSchema.index({ is_active: 1 });
adsSchema.index({ code: 1 });

module.exports = mongoose.model("Ads", adsSchema);