const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trime: true
  },

  email: {
    type: String,
    unique: true,
    trime: true
  },
  phone: { type: String, unique: true },
  password: { type: String, required: true },
  profileImage: { type: String },
  otp: { type: String },
  otpExpiry: { type: String },
  role: {
    type: String,
    enum: ["Admin"],
    default: "Admin"
  },
  status: { type: String, default: "Active" }
}, { timestamps: true });

userSchema.pre("save", function (next) {
  if (this.name && typeof this.name === "string") {
    this.name = this.name
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .map(w => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }
});

module.exports = mongoose.model("User", userSchema);
