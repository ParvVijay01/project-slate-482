const mongoose = require("mongoose");

const batchSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      unique: true,
    },
    capacity: {
      type: Number,
      default: 180,
    },
    currentStrength: {
      type: Number,
      default: 0,
    },
    timing: {
      type: String,
      enum: ["MORNING", "EVENING"],
      default: "EVENING",
    },
    isAdmissionOpen: {
      type: Boolean,
      default: true,
    },
    medium: {
      type: String,
      enum: ["ENGLISH", "HINDI", "COMBINED"],
      default: "ENGLISH",
    },
    gender: {
      type: String,
      enum: ["MALE", "FEMALE", "COMBINED"],
      default: "MALE",
    },

    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    feeDueDateMaxLimit: { type: Date, required: true },
    machine_code: { type: Number, default: 0 },
    class: { type: String, required: true, lowercase: true, trim: true },
    priority: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);
batchSchema.virtual("duration").get(function () {
  const ms = this.endDate - this.startDate;
  return Math.ceil(ms / (1000 * 60 * 60 * 24));
});
batchSchema.set("toJSON", { virtuals: true });

// const batch = await Batch.findById(id).lean({ virtuals: true });
// console.log(batch.duration); // → e.g. 30 (days)

module.exports = mongoose.model("Batch", batchSchema);
